import { productPhotoSrc } from "@/lib/photo";
import { formatRupees, discountPercent } from "@/lib/money";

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

/** Per-template styling for the "Shop" catalog. Full class strings (no merging),
 * all plain strings so the theme can cross the server → client boundary. */
export type CatalogTheme = {
  tabActive: string;
  tabIdle: string;
  heading: string;
  card: string;
  title: string;
  price: string;
  add: string;
  badge: string;
};

export const DEFAULT_CATALOG_THEME: CatalogTheme = {
  tabActive: "rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white",
  tabIdle: "rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100",
  heading: "mb-4 text-xl font-bold text-slate-900",
  card: "flex flex-col rounded-2xl border border-slate-200 bg-white p-3",
  title: "line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-slate-800",
  price: "font-bold text-slate-900",
  add: "inline-block rounded-lg border border-emerald-600 px-4 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50",
  badge: "absolute left-2 top-2 z-10 rounded bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white",
};

/**
 * One product card for the public "Shop" catalog. Pure and serializable-safe, so
 * it renders identically in the interactive (client) catalog and the static
 * (server) preview — no "use client", no hydration of its own.
 */
export function ProductCard({
  p,
  whatsappDigits,
  theme = DEFAULT_CATALOG_THEME,
}: {
  p: CatalogProduct;
  whatsappDigits: string | null;
  theme?: CatalogTheme;
}) {
  const src = productPhotoSrc(p.id, { imageMime: p.imageMime, imageUrl: p.imageUrl }, p.imageVersion);
  const discount = discountPercent(p.sellingPrice, p.mrp);
  const orderHref =
    !p.outOfStock && whatsappDigits
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hi, I'd like to order: ${p.name}`)}`
      : null;

  return (
    <div className={theme.card}>
      <div className="relative mb-3 overflow-hidden rounded-xl bg-slate-50">
        {discount != null && <span className={theme.badge}>{discount}% OFF</span>}
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={p.name} className="h-32 w-full object-contain sm:h-40" />
        ) : (
          <div className="flex h-32 w-full items-center justify-center text-slate-300 sm:h-40">No image</div>
        )}
      </div>

      <h3 className={theme.title}>{p.name}</h3>

      <div className="mt-1 flex flex-wrap items-center gap-x-2">
        <span className={theme.price}>{formatRupees(p.sellingPrice)}</span>
        {p.mrp != null && p.mrp > p.sellingPrice && (
          <span className="text-sm text-slate-400 line-through">{formatRupees(p.mrp)}</span>
        )}
      </div>

      {p.description && (
        <p className="mt-1 line-clamp-2 text-xs text-slate-400">{p.description}</p>
      )}

      <div className="mt-auto pt-3">
        {p.outOfStock ? (
          <span className="inline-block rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-400">
            Out of stock
          </span>
        ) : orderHref ? (
          <a href={orderHref} target="_blank" rel="noreferrer" className={theme.add}>
            ADD
          </a>
        ) : (
          <span className="inline-block rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-400">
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
