import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { relativeDays, formatDateIST, stockIsFresh } from "@/lib/compliance";
import { pharmacistPhotoSrc, shopImageSrc } from "@/lib/photo";
import { digitsOnly } from "@/lib/whatsapp";
import { OwnerBar } from "@/components/OwnerBar";
import type { CatalogProduct } from "./ProductCard";
import {
  renderTemplate,
  isTemplateKey,
  type TemplateData,
  type TemplateKey,
} from "./templates";

export const dynamic = "force-dynamic";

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

  // Drafts are hidden from the public, but the signed-in owner may preview their
  // own store before publishing (the dashboard links here).
  let isDraftPreview = false;
  if (!store.published) {
    const session = await getSession();
    if (session?.storeId === store.id) {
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
  const orderDigits = digitsOnly(store.whatsappNumber || store.phone || "") || null;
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
          Draft preview — this page is not published yet. Only you can see it. Publish it in
          Store details to make it public.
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
