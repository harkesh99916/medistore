import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { relativeDays, formatDateIST, stockIsFresh } from "@/lib/compliance";
import { pharmacistPhotoSrc, shopImageSrc } from "@/lib/photo";
import { digitsOnly } from "@/lib/whatsapp";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductCatalog } from "./ProductCatalog";
import { ProductCatalogView } from "./ProductCatalogView";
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
    // When a storefront cover photo is shown above the template, templates that
    // use a large hero photo fall back to their branded placeholder to avoid two
    // big stacked images.
    hasShopImage: !!shopSrc,
    stockLabel: store.stockUpdatedAt
      ? `Last updated ${relativeDays(store.stockUpdatedAt)} — ${formatDateIST(store.stockUpdatedAt)}`
      : "Stock not yet added",
    preview: isPreview,
  };

  return (
    <div className="min-h-screen bg-white">
      {isDraftPreview && (
        <div className="bg-amber-500 px-4 py-2 text-center text-sm font-semibold text-white">
          Draft preview — this page is not published yet. Only you can see it. Publish it in
          Store details to make it public.
        </div>
      )}
      <SiteHeader />
      {/* Each template manages its own section widths (full-bleed bands with
          inner max-w-6xl content), so it reads like a real website. */}
      <main>
        {shopSrc && (
          <section>
            {/* Storefront cover photo. The store name is NOT overlaid here — each
                template's hero renders it as the single <h1> right below. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shopSrc}
              alt={`${store.name} storefront`}
              className="h-56 w-full object-cover sm:h-72 lg:h-80"
            />
          </section>
        )}
        {renderTemplate(template, data)}
        {catalogProducts.length > 0 && (
          <section className="border-t border-slate-100 bg-slate-50">
            <div className="mx-auto max-w-6xl px-6 py-14">
              <h2 className="mb-10 text-center text-3xl font-bold text-slate-900">Categories</h2>
              {isPreview ? (
                <ProductCatalogView products={catalogProducts} whatsappDigits={orderDigits} />
              ) : (
                <ProductCatalog products={catalogProducts} whatsappDigits={orderDigits} />
              )}
            </div>
          </section>
        )}
      </main>
      <SiteFooter standeeSlug={store.slug} />
    </div>
  );
}
