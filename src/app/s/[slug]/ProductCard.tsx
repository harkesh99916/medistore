import { productPhotoSrc } from "@/lib/photo";

export type CatalogProduct = {
  id: string;
  name: string;
  category: string;
  sellingPrice: number;
  mrp: number | null;
  description: string | null;
  outOfStock: boolean;
  imageMime: string | null;
  imageUrl: string | null;
  imageVersion: number;
};

/**
 * One product card for the public "Shop" catalog. Pure and serializable-safe, so
 * it renders identically in the interactive (client) catalog and the static
 * (server) preview — no "use client", no hydration of its own.
 */
export function ProductCard({
  p,
  whatsappDigits,
}: {
  p: CatalogProduct;
  whatsappDigits: string | null;
}) {
  const src = productPhotoSrc(p.id, { imageMime: p.imageMime, imageUrl: p.imageUrl }, p.imageVersion);
  const discount =
    p.mrp != null && p.mrp > p.sellingPrice ? Math.round((1 - p.sellingPrice / p.mrp) * 100) : null;
  const orderHref =
    !p.outOfStock && whatsappDigits
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hi, I'd like to order: ${p.name}`)}`
      : null;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3">
      <div className="relative mb-3 overflow-hidden rounded-xl bg-slate-50">
        {discount != null && (
          <span className="absolute left-2 top-2 z-10 rounded bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
            {discount}% OFF
          </span>
        )}
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={p.name} className="h-40 w-full object-contain" />
        ) : (
          <div className="flex h-40 w-full items-center justify-center text-slate-300">No image</div>
        )}
      </div>

      <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-slate-800">{p.name}</h3>

      <div className="mt-1 flex items-center gap-2">
        <span className="font-bold text-slate-900">₹{p.sellingPrice.toFixed(0)}</span>
        {p.mrp != null && p.mrp > p.sellingPrice && (
          <span className="text-sm text-slate-400 line-through">₹{p.mrp.toFixed(0)}</span>
        )}
      </div>

      {p.description && (
        <p className="mt-1 line-clamp-2 text-xs text-slate-400">{p.description}</p>
      )}

      <div className="mt-3">
        {p.outOfStock ? (
          <span className="inline-block rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-400">
            Out of stock
          </span>
        ) : orderHref ? (
          <a
            href={orderHref}
            target="_blank"
            rel="noreferrer"
            className="inline-block rounded-lg border border-emerald-600 px-4 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            ADD
          </a>
        ) : (
          <span className="inline-block rounded-lg border border-slate-200 px-4 py-1.5 text-sm font-semibold text-slate-400">
            Ask at counter
          </span>
        )}
      </div>
    </div>
  );
}

/** Unique categories in first-seen order. */
export function catalogCategories(products: CatalogProduct[]): string[] {
  return [...new Set(products.map((p) => p.category))];
}
