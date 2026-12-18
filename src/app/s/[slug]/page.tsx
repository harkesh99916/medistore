import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { relativeDays, formatDateIST, stockIsFresh, complianceGaps } from "@/lib/compliance";
import { pharmacistPhotoSrc, shopImageSrc } from "@/lib/photo";
import { whatsappDigits } from "@/lib/whatsapp";
import { OwnerBar } from "@/components/OwnerBar";
import type { CatalogProduct } from "./ProductCard";
import {
  renderTemplate,
  isTemplateKey,
  type TemplateData,
  type TemplateKey,
} from "./templates";

export const dynamic = "force-dynamic";

/**
 * Each store page is the store's own website, so its browser tab, search result
 * and WhatsApp/link preview must name the store — not MediStore. Drafts and
 * unknown slugs stay out of search engines.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await prisma.store.findUnique({
    where: { slug },
    select: { id: true, name: true, address: true, published: true, isHospital: true },
  });
  if (!store) {
    return { title: "Store not found", robots: { index: false, follow: false } };
  }
  if (!store.published) {
    // Same rule as the page: only the owner and the admin may see a draft, and
    // they get the real name in the tab. Drafts are never indexed.
    const session = await getSession();
    const canPreview = !!session && (session.isAdmin || session.storeId === store.id);
    return {
      title: canPreview ? `${store.name} (draft)` : "Store not found",
      robots: { index: false, follow: false },
    };
  }
  const kind = store.isHospital ? "Hospital pharmacy" : "Medical store";
  const place = store.address.replace(/\s+/g, " ").trim();
  const description =
    `${kind}${place ? ` at ${place}` : ""}. Drug licence, registered pharmacist and ` +
    `current medicine stock, published for UP FSDA transparency.`;
  return {
    title: store.name,
    description: description.length > 300 ? `${description.slice(0, 297)}...` : description,
    openGraph: { title: store.name, description, type: "website" },
  };
}

export default async function StorePublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string; preview?: string }>;
}) {
  const { slug } = await params;
  const { t, preview } = await searchParams;

  const store = await prisma.store.findUnique({
    where: { slug },
    include: {
      pharmacist: {
        select: { name: true, regNumber: true, photoUrl: true, photoMime: true },
      },
      stockItems: { orderBy: { name: "asc" } },
      products: { orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] },
    },
  });

  if (!store) notFound();

  // Drafts are hidden from the public, but the signed-in owner (from the
  // dashboard) and the admin (from the admin panel) may preview them.
  let isDraftPreview = false;
  if (!store.published) {
    const session = await getSession();
    if (session && (session.isAdmin || session.storeId === store.id)) {
      isDraftPreview = true;
    } else {
      notFound();
    }
  }

  const fresh = stockIsFresh(store.stockUpdatedAt);
  const photoSrc = pharmacistPhotoSrc(store.id, store.pharmacist, store.updatedAt.getTime());

  // Public "Shop" catalog — store products grouped by category (separate from stock).
  const catalogProducts: CatalogProduct[] = store.products.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    sellingPrice: p.sellingPrice,
    mrp: p.mrp,
    description: p.description,
    outOfStock: p.outOfStock,
    imageMime: p.imageMime,
    imageUrl: p.imageUrl,
    imageVersion: p.updatedAt.getTime(),
  }));
  const orderDigits = whatsappDigits(store.whatsappNumber || store.phone) || null;
  const shopSrc = shopImageSrc(store.id, store, store.updatedAt.getTime());
  const isPreview = preview === "1";

  // `?t=<template>` previews any design without changing the saved choice.
  const template: TemplateKey = isTemplateKey(t)
    ? t
    : isTemplateKey(store.template)
      ? store.template
      : "classic";

  const data: TemplateData = {
    name: store.name,
    slug: store.slug,
    address: store.address,
    phone: store.phone,
    isHospital: store.isHospital,
    licenceNumbers: store.licenceNumbers,
    licenceHolder: store.licenceHolder,
    pharmacistName: store.pharmacist?.name ?? "",
    pharmacistReg: store.pharmacist?.regNumber ?? "",
    photoSrc,
    stockItems: store.stockItems.map((i) => ({
      id: i.id,
      name: i.name,
      brand: i.brand,
      manufacturer: i.manufacturer,
      generic: i.generic,
      mrp: i.mrp,
      ptr: i.ptr,
      ptc: i.ptc,
      quantity: i.quantity,
    })),
    fresh,
    compliant: complianceGaps(store, store.pharmacist).length === 0,
    // Storefront photo: the hero background in most designs (null when unset).
    shopImageSrc: shopSrc,
    stockLabel: store.stockUpdatedAt
      ? `Last updated ${relativeDays(store.stockUpdatedAt)} — ${formatDateIST(store.stockUpdatedAt)}`
      : "Stock not yet added",
    products: catalogProducts,
    whatsappDigits: orderDigits,
    preview: isPreview,
  };

  return (
    // overflow-x-clip (not -hidden) so the templates' sticky navbars keep working.
    <div className="min-h-screen overflow-x-clip bg-white">
      {isDraftPreview && (
        <div className="bg-amber-500 px-4 py-2 text-center text-sm font-semibold text-white">
          Draft preview — this page is not published yet, so only you (and MediStore) can see
          it. MediStore will publish it once the store details are complete.
        </div>
      )}
      {/* Signed-in owner/admin only; public visitors see just the store's own site. */}
      {!isPreview && <OwnerBar />}
      {/* Each template is a complete website: its own branded navbar, sections,
          shop, stock register and footer (with the FSDA disclaimer). */}
      <main>{renderTemplate(template, data)}</main>
    </div>
  );
}
