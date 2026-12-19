"use server";

import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { createSession, destroySession, getSession, requireAdmin } from "@/lib/auth";
import { MAX_PHOTO_BYTES, isAllowedPhotoMime, checkExternalImageUrl } from "@/lib/photo";
import { sendReminderForStore } from "@/lib/reminders";
import { rateLimit, clientIpFrom } from "@/lib/ratelimit";
import { periodMonthIST } from "@/lib/billing";
import { complianceGaps } from "@/lib/compliance";
import {
  parseTable,
  detectSource,
  autoMap,
  mapRows,
  MAX_IMPORT_ROWS,
  MAX_IMPORT_BYTES,
  UnsupportedFileError,
  cleanName,
  nameKey,
  type Mapping,
} from "@/lib/import";
import { slugify, normalizeCustomSlug } from "@/lib/slug";
import { matchCategory } from "@/lib/categories";

/** Result of adminCreateStoreAction, for the client create form (useActionState). */
export type NewStoreState = {
  error?: string;
  ok?: boolean;
  slug?: string;
  storeId?: string;
} | null;

/**
 * Admin-only: create a store and the owner login that manages it. Public
 * self-signup has been removed — only the admin reaches this. Returns the new
 * slug/id (instead of redirecting) so the client form can offer a "welcome on
 * WhatsApp" message with the login details the admin just entered.
 */
export async function adminCreateStoreAction(
  _prev: NewStoreState,
  formData: FormData,
): Promise<NewStoreState> {
  await requireAdmin();

  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const storeName = String(formData.get("storeName") || "").trim();
  const monthlyFee = parseNum(formData.get("monthlyFee")) ?? 500;
  const ownerWhatsapp = String(formData.get("ownerWhatsapp") || "").trim() || null;

  const webAddress = String(formData.get("webAddress") || "").trim();

  if (!email || !password || !storeName) return { error: "missing" };
  if (password.length < 6) return { error: "weak" };

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "exists" };

  // Web address: the admin's own choice (must be free), else one made from the
  // name (Hindi is transliterated), with a short suffix if that's taken.
  let slug: string;
  if (webAddress) {
    const custom = normalizeCustomSlug(webAddress);
    if (!custom) return { error: "badslug" };
    if (await prisma.store.findUnique({ where: { slug: custom } })) return { error: "slugtaken" };
    slug = custom;
  } else {
    const base = slugify(storeName);
    slug = base;
    for (let i = 0; i < 5 && (await prisma.store.findUnique({ where: { slug } })); i++) {
      slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // Create the store and its owner user atomically; roll back the store if the
  // user insert loses a race on the email.
  let storeId: string;
  try {
    storeId = await prisma.$transaction(async (tx) => {
      const store = await tx.store.create({
        data: {
          slug,
          name: storeName,
          licenceNumbers: "",
          licenceHolder: "",
          address: "",
          monthlyFee,
          whatsappNumber: ownerWhatsapp,
        },
      });
      await tx.user.create({
        data: { email, password: passwordHash, storeId: store.id },
      });
      return store.id;
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      // Lost a race on a unique field: say which one.
      const target = JSON.stringify(e.meta?.target ?? "");
      return { error: target.includes("slug") ? "slugtaken" : "exists" };
    }
    throw e;
  }

  revalidatePath("/admin");
  return { ok: true, slug, storeId };
}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  // Rate-limit per IP+email (5 / 10 min), per IP overall (30 / 10 min), and per
  // email from anywhere (20 / 10 min). The per-email cap holds even if an
  // attacker cycles through many IPs, so one account can't be brute-forced.
  const ip = clientIpFrom((await headers()).get("x-forwarded-for"));
  const window = 10 * 60 * 1000;
  if (
    !rateLimit(`login:${ip}:${email}`, 5, window) ||
    !rateLimit(`login-ip:${ip}`, 30, window) ||
    !rateLimit(`login-email:${email}`, 20, window)
  ) {
    redirect("/login?error=ratelimited");
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    redirect("/login?error=invalid");
  }

  // The single admin account owns no store and lands on the admin panel.
  if (user!.isAdmin) {
    await createSession({ userId: user!.id, storeId: "", isAdmin: true });
    redirect("/admin");
  }

  if (!user!.storeId) {
    // A non-admin with no store has nothing to manage.
    redirect("/login?error=invalid");
  }

  await createSession({ userId: user!.id, storeId: user!.storeId!, isAdmin: false });
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

/**
 * Change the signed-in user's password (admin or store owner). Requires the
 * current password; the new one must be at least 6 chars and confirmed.
 */
export async function changePasswordAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const current = String(formData.get("current") || "");
  const next = String(formData.get("new") || "");
  const confirm = String(formData.get("confirm") || "");
  const back = "/account/password";

  if (!current || !next) redirect(`${back}?error=missing`);
  if (next.length < 6) redirect(`${back}?error=weak`);
  if (next !== confirm) redirect(`${back}?error=mismatch`);

  const user = await prisma.user.findUnique({ where: { id: session!.userId } });
  if (!user || !(await bcrypt.compare(current, user.password))) {
    redirect(`${back}?error=wrong`);
  }
  if (await bcrypt.compare(next, user!.password)) {
    redirect(`${back}?error=same`);
  }

  await prisma.user.update({
    where: { id: session!.userId },
    data: { password: await bcrypt.hash(next, 10), passwordChangedAt: new Date() },
  });
  // Every older session (other devices) is now rejected; give this browser a
  // fresh one so the person who just changed it stays signed in.
  await createSession(session!);

  redirect(`${back}?ok=1`);
}

/**
 * Read a pasted external image link: empty → null, a usable https:// image
 * link → that link; anything else sends the user back with an error instead
 * of saving a link that can never display.
 */
function imageLinkField(formData: FormData, field: string, back: string): string | null {
  const r = checkExternalImageUrl(String(formData.get(field) || ""));
  if (!r.ok) redirect(`${back}?error=${r.reason === "sharepage" ? "photoshare" : "photourl"}`);
  return r.url;
}

export async function updateStoreAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  // The name is the store's heading, browser title and QR-standee text — never
  // save it blank (a name of only spaces passes the browser's `required`).
  const storeName = String(formData.get("name") || "").trim();
  if (!storeName) redirect("/dashboard/store?error=noname");

  // --- pharmacist photo handling -----------------------------------------
  const removePhoto = formData.get("removePhoto") === "on";
  const photoUrlInput = imageLinkField(formData, "pharmacistPhotoUrl", "/dashboard/store");
  const file = formData.get("pharmacistPhotoFile") as File | null;

  // undefined => leave the stored image unchanged; null => clear it.
  const photoFields: { photoData?: Uint8Array<ArrayBuffer> | null; photoMime?: string | null } = {};

  if (removePhoto) {
    photoFields.photoData = null;
    photoFields.photoMime = null;
  }

  if (file && file.size > 0) {
    if (!isAllowedPhotoMime(file.type)) {
      redirect("/dashboard/store?error=phototype");
    }
    if (file.size > MAX_PHOTO_BYTES) {
      redirect("/dashboard/store?error=photosize");
    }
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer.byteLength);
    bytes.set(new Uint8Array(buffer));
    photoFields.photoData = bytes;
    photoFields.photoMime = file.type;
  }

  // --- storefront/shop cover photo handling ------------------------------
  const removeShopImage = formData.get("removeShopImage") === "on";
  const shopImageUrlInput = imageLinkField(formData, "shopImageUrl", "/dashboard/store");
  const shopFile = formData.get("shopImageFile") as File | null;

  const shopFields: {
    shopImageData?: Uint8Array<ArrayBuffer> | null;
    shopImageMime?: string | null;
    shopImageUrl?: string | null;
  } = {};

  if (removeShopImage) {
    shopFields.shopImageData = null;
    shopFields.shopImageMime = null;
  }

  if (shopFile && shopFile.size > 0) {
    if (!isAllowedPhotoMime(shopFile.type)) {
      redirect("/dashboard/store?error=phototype");
    }
    if (shopFile.size > MAX_PHOTO_BYTES) {
      redirect("/dashboard/store?error=photosize");
    }
    const buffer = await shopFile.arrayBuffer();
    const bytes = new Uint8Array(buffer.byteLength);
    bytes.set(new Uint8Array(buffer));
    shopFields.shopImageData = bytes;
    shopFields.shopImageMime = shopFile.type;
  }
  shopFields.shopImageUrl = removeShopImage ? null : shopImageUrlInput;

  // An upload outranks a link, so a NEW link pasted while an old upload exists
  // was silently ignored. A changed link now replaces the upload.
  const current = await prisma.store.findUnique({
    where: { id: session!.storeId },
    select: { shopImageUrl: true, pharmacist: { select: { photoUrl: true } } },
  });
  if (!removeShopImage && shopFields.shopImageData === undefined && shopImageUrlInput &&
      shopImageUrlInput !== current?.shopImageUrl) {
    shopFields.shopImageData = null;
    shopFields.shopImageMime = null;
  }
  if (!removePhoto && photoFields.photoData === undefined && photoUrlInput &&
      photoUrlInput !== current?.pharmacist?.photoUrl) {
    photoFields.photoData = null;
    photoFields.photoMime = null;
  }

  const TEMPLATE_KEYS = ["classic", "modern", "minimal", "bold", "clinical", "warm", "royal"];
  const templateInput = String(formData.get("template") || "").trim();
  const template = TEMPLATE_KEYS.includes(templateInput) ? templateInput : "classic";

  // NB: `published` is deliberately not set here — only the admin publishes or
  // unpublishes a store (e.g. for non-payment), so an owner save can't undo it.
  await prisma.store.update({
    where: { id: session!.storeId },
    data: {
      name: storeName,
      licenceNumbers: String(formData.get("licenceNumbers") || "").trim(),
      licenceHolder: String(formData.get("licenceHolder") || "").trim(),
      address: String(formData.get("address") || "").trim(),
      phone: String(formData.get("phone") || "").trim() || null,
      isHospital: formData.get("isHospital") === "on",
      template,
      ...shopFields,
    },
  });

  const name = String(formData.get("pharmacistName") || "").trim();
  const regNumber = String(formData.get("pharmacistReg") || "").trim();
  const photoUrl = removePhoto ? null : photoUrlInput;

  await prisma.pharmacist.upsert({
    where: { storeId: session!.storeId },
    create: { storeId: session!.storeId, name, regNumber, photoUrl, ...photoFields },
    update: { name, regNumber, photoUrl, ...photoFields },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/store");
  redirect("/dashboard/store?saved=1");
}

export async function updateReminderSettingsAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  await prisma.store.update({
    where: { id: session!.storeId },
    data: {
      whatsappNumber: String(formData.get("whatsappNumber") || "").trim() || null,
      whatsappOptIn: formData.get("whatsappOptIn") === "on",
    },
  });

  revalidatePath("/dashboard/reminders");
  redirect("/dashboard/reminders?saved=1");
}

const TEST_REMINDERS_PER_HOUR = 3;
const TEST_REMINDER_WINDOW_MS = 60 * 60 * 1000;

export async function sendTestReminderAction() {
  const session = await getSession();
  if (!session) redirect("/login");

  // Each real send costs money and pings the shop's phone: at most 3 messages
  // per store per hour (counted from the reminder log, so it holds across
  // server restarts and processes).
  const recent = await prisma.reminderLog.count({
    where: { storeId: session!.storeId, createdAt: { gte: new Date(Date.now() - TEST_REMINDER_WINDOW_MS) } },
  });
  if (recent >= TEST_REMINDERS_PER_HOUR) redirect("/dashboard/reminders?tested=limited");

  const outcome = await sendReminderForStore(session!.storeId);
  revalidatePath("/dashboard/reminders");
  // A failure with no WhatsApp number isn't a send error — guide the user to add one.
  const status =
    outcome.status === "failed" && outcome.detail === "No WhatsApp number"
      ? "nonumber"
      : outcome.status;
  redirect(`/dashboard/reminders?tested=${status}`);
}

// Marks stock as refreshed now — the weekly-freshness source of truth.
async function touchStock(storeId: string) {
  await prisma.store.update({
    where: { id: storeId },
    data: { stockUpdatedAt: new Date() },
  });
}

function parseNum(v: FormDataEntryValue | null): number | null {
  const n = parseFloat(String(v ?? "").replace(/[^0-9.]/g, ""));
  return Number.isNaN(n) ? null : n;
}

function parseQty(v: FormDataEntryValue | null): number {
  const n = parseInt(String(v ?? "").replace(/[^0-9]/g, ""), 10);
  return Number.isNaN(n) ? 0 : n;
}

export async function addStockItemAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const name = cleanName(String(formData.get("name") || ""));
  if (!name) return;

  const quantity = parseQty(formData.get("quantity"));

  // If this medicine is already in stock, add to its quantity instead of duplicating.
  const existing = await prisma.stockItem.findFirst({
    where: { storeId: session!.storeId, name },
  });

  if (existing) {
    await prisma.stockItem.update({
      where: { id: existing.id },
      data: { quantity: (existing.quantity ?? 0) + quantity },
    });
  } else {
    await prisma.stockItem.create({
      data: {
        storeId: session!.storeId,
        name,
        manufacturer: String(formData.get("manufacturer") || "").trim() || null,
        brand: String(formData.get("brand") || "").trim() || null,
        generic: String(formData.get("generic") || "").trim() || null,
        mrp: parseNum(formData.get("mrp")),
        unit: String(formData.get("unit") || "").trim() || null,
        quantity,
      },
    });
  }

  await touchStock(session!.storeId);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/stock");
}

export async function updateStockQtyAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const id = String(formData.get("id") || "");
  const quantity = parseQty(formData.get("quantity"));

  // Scope the update to this store's own items.
  await prisma.stockItem.updateMany({
    where: { id, storeId: session!.storeId },
    data: { quantity },
  });

  await touchStock(session!.storeId);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/stock");
}

export async function removeStockItemAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const id = String(formData.get("id") || "");
  await prisma.stockItem.deleteMany({ where: { id, storeId: session!.storeId } });

  await touchStock(session!.storeId);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/stock");
}

export async function importStockFileAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    redirect("/dashboard/stock?error=nofile");
  }
  if (file!.size > MAX_IMPORT_BYTES) {
    redirect("/dashboard/stock?error=toobig");
  }

  const name = file!.name || "upload.csv";
  let parsed: Awaited<ReturnType<typeof parseTable>>;
  try {
    parsed = await parseTable(name, await file!.arrayBuffer());
  } catch (e) {
    if (e instanceof UnsupportedFileError) redirect(`/dashboard/stock?error=${e.code}`);
    throw e;
  }
  const { headers: cols, rows, totalRows } = parsed;

  if (cols.length === 0 || rows.length === 0) {
    redirect("/dashboard/stock?error=empty");
  }
  // Refuse rather than silently import only the first MAX_IMPORT_ROWS — in
  // "replace" mode that would delete every medicine past the cut-off.
  if (totalRows > MAX_IMPORT_ROWS) {
    redirect(`/dashboard/stock?error=toomany&rows=${totalRows}`);
  }

  const source = detectSource(cols);
  const mapping = autoMap(cols);

  const job = await prisma.importJob.create({
    data: {
      storeId: session!.storeId,
      source,
      headers: JSON.stringify(cols),
      rows: JSON.stringify(rows),
      mapping: JSON.stringify(mapping),
    },
  });

  redirect(`/dashboard/stock/import/${job.id}`);
}

export async function confirmImportAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const jobId = String(formData.get("jobId") || "");
  // Default to the non-destructive mode if somehow absent (the UI always sends it).
  const mode = String(formData.get("mode") || "merge"); // "replace" | "merge"

  let mapping: Mapping = {};
  try {
    mapping = JSON.parse(String(formData.get("mapping") || "{}"));
  } catch {
    mapping = {};
  }

  const job = await prisma.importJob.findFirst({
    where: { id: jobId, storeId: session!.storeId },
  });
  if (!job) redirect("/dashboard/stock?error=empty");

  const rows: string[][] = JSON.parse(job!.rows);
  const mapped = mapRows(rows, mapping);
  if (mapped.length === 0) {
    redirect(`/dashboard/stock/import/${jobId}?error=nomap`);
  }

  // Combine duplicate medicine names within the uploaded file: sum quantities and
  // keep the first non-empty value for every other field. Without this, a name
  // listed twice would create duplicate rows (replace) or lose a quantity because
  // both updates run against the same pre-fetch snapshot (merge).
  // Names match ignoring capitals and extra spaces ("DOLO  650" = "Dolo 650").
  const byNameInFile = new Map<string, (typeof mapped)[number]>();
  for (const item of mapped) {
    const prev = byNameInFile.get(nameKey(item.name));
    if (!prev) {
      byNameInFile.set(nameKey(item.name), { ...item });
      continue;
    }
    prev.quantity = (prev.quantity ?? 0) + (item.quantity ?? 0);
    prev.manufacturer ??= item.manufacturer;
    prev.brand ??= item.brand;
    prev.generic ??= item.generic;
    prev.mrp ??= item.mrp;
    prev.ptr ??= item.ptr;
    prev.ptc ??= item.ptc;
    prev.unit ??= item.unit;
  }
  const items = [...byNameInFile.values()];

  if (mode === "merge") {
    // Fetch existing items once, then apply all changes in a single transaction
    // (avoids N+1 queries and partial writes on mid-import failure).
    const existingItems = await prisma.stockItem.findMany({
      where: { storeId: session!.storeId },
    });
    const byName = new Map(existingItems.map((i) => [nameKey(i.name), i]));

    const ops: Prisma.PrismaPromise<unknown>[] = items.map((item) => {
      const existing = byName.get(nameKey(item.name));
      if (existing) {
        return prisma.stockItem.update({
          where: { id: existing.id },
          data: {
            manufacturer: item.manufacturer ?? existing.manufacturer,
            brand: item.brand ?? existing.brand,
            generic: item.generic ?? existing.generic,
            mrp: item.mrp ?? existing.mrp,
            ptr: item.ptr ?? existing.ptr,
            ptc: item.ptc ?? existing.ptc,
            unit: item.unit ?? existing.unit,
            quantity: (existing.quantity ?? 0) + (item.quantity ?? 0),
          },
        });
      }
      return prisma.stockItem.create({ data: { ...item, storeId: session!.storeId } });
    });

    ops.push(
      prisma.store.update({
        where: { id: session!.storeId },
        data: { stockUpdatedAt: new Date() },
      }),
    );

    await prisma.$transaction(ops);
  } else {
    await prisma.$transaction([
      prisma.stockItem.deleteMany({ where: { storeId: session!.storeId } }),
      prisma.stockItem.createMany({
        data: items.map((i) => ({ ...i, storeId: session!.storeId })),
      }),
      prisma.store.update({
        where: { id: session!.storeId },
        data: { stockUpdatedAt: new Date() },
      }),
    ]);
  }

  await prisma.importJob.delete({ where: { id: jobId } });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/stock");
  redirect(`/dashboard/stock?imported=${items.length}`);
}

export async function cancelImportAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const jobId = String(formData.get("jobId") || "");
  await prisma.importJob.deleteMany({ where: { id: jobId, storeId: session!.storeId } });
  redirect("/dashboard/stock");
}

export async function confirmStockAction() {
  const session = await getSession();
  if (!session) redirect("/login");

  await touchStock(session!.storeId);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/stock");
  redirect("/dashboard/stock?confirmed=1");
}

/* -------------------------------------------------------------------------- */
/* Products — the public "Shop" catalog (separate from the FSDA stock register) */
/* -------------------------------------------------------------------------- */

// Reads an uploaded image file / URL / remove-flag into product image fields.
// Returns null (with a redirect already issued) on an invalid file.
async function readProductImageFields(
  formData: FormData,
): Promise<{ imageData?: Uint8Array<ArrayBuffer> | null; imageMime?: string | null; imageUrl?: string | null }> {
  const fields: { imageData?: Uint8Array<ArrayBuffer> | null; imageMime?: string | null; imageUrl?: string | null } = {};

  const removeImage = formData.get("removeImage") === "on";
  const urlInput = imageLinkField(formData, "imageUrl", "/dashboard/products");
  const file = formData.get("imageFile") as File | null;

  if (removeImage) {
    fields.imageData = null;
    fields.imageMime = null;
  }

  if (file && file.size > 0) {
    if (!isAllowedPhotoMime(file.type)) {
      redirect("/dashboard/products?error=phototype");
    }
    if (file.size > MAX_PHOTO_BYTES) {
      redirect("/dashboard/products?error=photosize");
    }
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer.byteLength);
    bytes.set(new Uint8Array(buffer));
    fields.imageData = bytes;
    fields.imageMime = file.type;
  }

  fields.imageUrl = removeImage ? null : urlInput;
  return fields;
}

/** Save under the store's existing spelling of a category ("joint pain" → "Joint Pain"). */
async function storeCategory(storeId: string, input: string, excludeId?: string): Promise<string> {
  if (!input.trim()) return "";
  const rows = await prisma.product.findMany({
    // When editing, ignore the product itself so its own spelling can be fixed.
    where: { storeId, ...(excludeId ? { id: { not: excludeId } } : {}) },
    distinct: ["category"],
    select: { category: true },
  });
  return matchCategory(input, rows.map((r) => r.category));
}

export async function addProductAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const name = String(formData.get("name") || "").trim();
  const category = await storeCategory(session!.storeId, String(formData.get("category") || ""));
  const sellingPrice = parseNum(formData.get("sellingPrice"));
  if (!name || !category || sellingPrice == null) {
    redirect("/dashboard/products?error=missing");
  }

  const image = await readProductImageFields(formData);

  await prisma.product.create({
    data: {
      storeId: session!.storeId,
      name,
      category,
      sellingPrice: sellingPrice!,
      mrp: parseNum(formData.get("mrp")),
      description: String(formData.get("description") || "").trim() || null,
      outOfStock: formData.get("outOfStock") === "on",
      imageUrl: image.imageUrl ?? null,
      imageData: image.imageData ?? null,
      imageMime: image.imageMime ?? null,
    },
  });

  // NB: intentionally does NOT touch stockUpdatedAt — products are separate.
  revalidatePath("/dashboard/products");
  redirect("/dashboard/products?saved=1");
}

export async function updateProductAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const category = await storeCategory(session!.storeId, String(formData.get("category") || ""), id);
  const sellingPrice = parseNum(formData.get("sellingPrice"));
  if (!id || !name || !category || sellingPrice == null) {
    redirect("/dashboard/products?error=missing");
  }

  const image = await readProductImageFields(formData);
  // A changed link replaces an earlier upload (uploads outrank links).
  if (image.imageData === undefined && image.imageUrl) {
    const cur = await prisma.product.findFirst({ where: { id, storeId: session!.storeId }, select: { imageUrl: true } });
    if (cur && image.imageUrl !== cur.imageUrl) {
      image.imageData = null;
      image.imageMime = null;
    }
  }

  // Scope to this store's own products (IDOR-safe).
  await prisma.product.updateMany({
    where: { id, storeId: session!.storeId },
    data: {
      name,
      category,
      sellingPrice: sellingPrice!,
      mrp: parseNum(formData.get("mrp")),
      description: String(formData.get("description") || "").trim() || null,
      outOfStock: formData.get("outOfStock") === "on",
      ...image,
    },
  });

  revalidatePath("/dashboard/products");
  redirect("/dashboard/products?saved=1");
}

export async function removeProductAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const id = String(formData.get("id") || "");
  await prisma.product.deleteMany({ where: { id, storeId: session!.storeId } });

  revalidatePath("/dashboard/products");
  redirect("/dashboard/products?removed=1");
}

/* ========================================================================== */
/* Admin panel — store management + manual payment ledger (admin-only)        */
/* ========================================================================== */

/** Admin: publish / unpublish a store and update its monthly fee. */
export async function adminUpdateStoreAction(formData: FormData) {
  await requireAdmin();
  const storeId = String(formData.get("storeId") || "");
  if (!storeId) redirect("/admin");

  const published = formData.get("published") === "on";
  const monthlyFee = parseNum(formData.get("monthlyFee"));

  // Publishing an incomplete store would show it to the public with missing
  // licence / pharmacist / stock details. Require an explicit "publish anyway".
  if (published && formData.get("publishAnyway") !== "on") {
    const current = await prisma.store.findUnique({
      where: { id: storeId },
      include: { pharmacist: { select: { name: true, regNumber: true, photoUrl: true, photoMime: true } } },
    });
    if (current && !current.published && complianceGaps(current, current.pharmacist).length > 0) {
      redirect(`/admin/stores/${storeId}?error=incomplete`);
    }
  }

  // --- storefront/shop background photo (same handling as the owner form) ---
  const removeShopImage = formData.get("removeShopImage") === "on";
  const shopImageUrlInput = imageLinkField(formData, "shopImageUrl", `/admin/stores/${storeId}`);
  const shopFile = formData.get("shopImageFile") as File | null;

  const shopFields: {
    shopImageData?: Uint8Array<ArrayBuffer> | null;
    shopImageMime?: string | null;
    shopImageUrl?: string | null;
  } = {};

  if (removeShopImage) {
    shopFields.shopImageData = null;
    shopFields.shopImageMime = null;
  }

  if (shopFile && shopFile.size > 0) {
    if (!isAllowedPhotoMime(shopFile.type)) {
      redirect(`/admin/stores/${storeId}?error=phototype`);
    }
    if (shopFile.size > MAX_PHOTO_BYTES) {
      redirect(`/admin/stores/${storeId}?error=photosize`);
    }
    const buffer = await shopFile.arrayBuffer();
    const bytes = new Uint8Array(buffer.byteLength);
    bytes.set(new Uint8Array(buffer));
    shopFields.shopImageData = bytes;
    shopFields.shopImageMime = shopFile.type;
  }
  // Only overwrite the stored URL when removing or when a URL was provided, so a
  // plain publish/fee save doesn't wipe an existing URL.
  if (removeShopImage || shopImageUrlInput !== null) {
    shopFields.shopImageUrl = removeShopImage ? null : shopImageUrlInput;
  }
  // A changed link replaces an earlier upload (uploads outrank links).
  if (!removeShopImage && shopFields.shopImageData === undefined && shopImageUrlInput) {
    const cur = await prisma.store.findUnique({ where: { id: storeId }, select: { shopImageUrl: true } });
    if (shopImageUrlInput !== cur?.shopImageUrl) {
      shopFields.shopImageData = null;
      shopFields.shopImageMime = null;
    }
  }

  await prisma.store.update({
    where: { id: storeId },
    data: {
      published,
      ...(monthlyFee != null ? { monthlyFee } : {}),
      ...shopFields,
    },
  });

  revalidatePath("/admin");
  revalidatePath(`/admin/stores/${storeId}`);
  redirect(`/admin/stores/${storeId}?saved=1`);
}

/**
 * Admin: permanently delete a store, its owner login and all child rows.
 * Requires typing the exact store name to confirm.
 */
export async function adminDeleteStoreAction(formData: FormData) {
  await requireAdmin();
  const storeId = String(formData.get("storeId") || "");
  if (!storeId) redirect("/admin");

  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { name: true } });
  if (!store) redirect("/admin");

  const confirm = String(formData.get("confirm") || "").trim();
  if (confirm !== store!.name.trim()) {
    redirect(`/admin/stores/${storeId}?error=delconfirm`);
  }

  // Children (pharmacist, stock, products, payments, imports, logs, uploads)
  // cascade; the owner User has no cascade, so remove it first.
  await prisma.$transaction([
    prisma.user.deleteMany({ where: { storeId } }),
    prisma.store.delete({ where: { id: storeId } }),
  ]);

  revalidatePath("/admin");
  redirect("/admin?deleted=1");
}

/** Admin: record a payment against a store (paid now, or left due). */
export async function addPaymentAction(formData: FormData) {
  await requireAdmin();
  const storeId = String(formData.get("storeId") || "");
  if (!storeId) redirect("/admin");

  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { monthlyFee: true } });
  if (!store) redirect("/admin");

  const periodMonth = String(formData.get("periodMonth") || "").trim() || periodMonthIST();
  const amount = parseNum(formData.get("amount")) ?? store!.monthlyFee;
  const method = String(formData.get("method") || "").trim() || null;
  const note = String(formData.get("note") || "").trim() || null;
  const markPaid = formData.get("markPaid") === "on";

  await prisma.payment.create({
    data: {
      storeId,
      periodMonth,
      amount,
      method,
      note,
      paidAt: markPaid ? new Date() : null,
    },
  });

  revalidatePath("/admin");
  revalidatePath(`/admin/stores/${storeId}`);
  redirect(`/admin/stores/${storeId}?paid=1`);
}

/** Admin: flip a payment between paid and due. */
export async function togglePaymentPaidAction(formData: FormData) {
  await requireAdmin();
  const paymentId = String(formData.get("paymentId") || "");
  const storeId = String(formData.get("storeId") || "");
  if (!paymentId || !storeId) redirect("/admin");

  const payment = await prisma.payment.findFirst({ where: { id: paymentId, storeId } });
  if (!payment) redirect(`/admin/stores/${storeId}`);

  await prisma.payment.update({
    where: { id: paymentId },
    data: { paidAt: payment!.paidAt ? null : new Date() },
  });

  revalidatePath("/admin");
  revalidatePath(`/admin/stores/${storeId}`);
  redirect(`/admin/stores/${storeId}`);
}

/** Admin: delete a payment record. */
export async function removePaymentAction(formData: FormData) {
  await requireAdmin();
  const paymentId = String(formData.get("paymentId") || "");
  const storeId = String(formData.get("storeId") || "");
  if (!paymentId || !storeId) redirect("/admin");

  await prisma.payment.deleteMany({ where: { id: paymentId, storeId } });

  revalidatePath("/admin");
  revalidatePath(`/admin/stores/${storeId}`);
  redirect(`/admin/stores/${storeId}?premoved=1`);
}

/** Result of adminResetOwnerPasswordAction, for the client form (useActionState). */
export type ResetPasswordState = { password?: string; email?: string; error?: string } | null;

/**
 * Admin: give a store owner a new random password (there is no self-service
 * "forgot password"). Returned to the client to show once — never put in a URL
 * or stored readable.
 */
export async function adminResetOwnerPasswordAction(
  _prev: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  await requireAdmin();
  const storeId = String(formData.get("storeId") || "");
  const owner = storeId
    ? await prisma.user.findFirst({ where: { storeId, isAdmin: false }, select: { id: true, email: true } })
    : null;
  if (!owner) return { error: "This store has no owner login." };

  // 10 characters from an unambiguous alphabet: easy to read out or type.
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const password = Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");

  await prisma.user.update({
    where: { id: owner.id },
    // Logs the owner out on every device (sessions issued before now are rejected).
    data: { password: await bcrypt.hash(password, 10), passwordChangedAt: new Date() },
  });
  return { password, email: owner.email };
}
