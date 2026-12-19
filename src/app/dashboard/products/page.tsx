import { redirect } from "next/navigation";
import { unifyCategories } from "@/lib/categories";
import { ImageInput } from "@/components/ImageInput";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { addProductAction, updateProductAction, removeProductAction } from "@/app/actions";
import { productPhotoSrc } from "@/lib/photo";
import { discountPercent } from "@/lib/money";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  missing: "Please fill in name, category and selling price.",
  phototype: "Image must be a JPG, PNG, WEBP or GIF (SVG is not allowed).",
  photosize: "Image is too large. Please use a file under 2 MB.",
  photourl: "That image link won't display. Paste a full link starting with https:// that opens the picture itself.",
  photoshare: "Google Drive / Photos, OneDrive and Dropbox share links open a web page, not a picture. Please upload the photo instead.",
};

// Suggested categories (free text — owners can type their own too).
const CATEGORY_SUGGESTIONS = [
  "Health Drinks & Supplements",
  "Joint Pain",
  "Homeopathic",
  "Protein Powder",
  "Stomach Care",
  "Diabetic Care",
  "Ayurveda",
  "Medical",
];

type ProductRow = {
  id: string;
  name: string;
  category: string;
  sellingPrice: number;
  mrp: number | null;
  description: string | null;
  outOfStock: boolean;
  imageMime: string | null;
  imageUrl: string | null;
  updatedAt: Date;
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; removed?: string; error?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { saved, removed, error } = await searchParams;

  const products = await prisma.product.findMany({
    where: { storeId: session.storeId },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });

  // Group by category for the list below.
  const byCategory = new Map<string, ProductRow[]>();
  for (const p of unifyCategories(products)) {
    const list = byCategory.get(p.category) ?? [];
    list.push(p);
    byCategory.set(p.category, list);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Products</h1>
        <p className="mt-1 text-sm text-slate-500">
          Retail products shown in the <strong>Shop</strong> section of your public page,
          grouped by category with a selling price. This is separate from your compliance
          stock register.
        </p>
      </div>

      {saved && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">Product saved.</p>
      )}
      {removed && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">Product removed.</p>
      )}
      {error && ERRORS[error] && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{ERRORS[error]}</p>
      )}

      <datalist id="category-suggestions">
        {[...byCategory.keys(), ...CATEGORY_SUGGESTIONS.filter((c) => !byCategory.has(c))].map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      {/* Add product */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Add a product</h2>
        <form action={addProductAction} className="space-y-4">
          <ProductFields />
          <button className="rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700">
            Add product
          </button>
        </form>
      </div>

      {/* Existing products, grouped by category */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Your products ({products.length})</h2>
        {products.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No products yet — add your first one above.
          </p>
        ) : (
          <div className="space-y-6">
            {[...byCategory.entries()].map(([category, items]) => (
              <div key={category}>
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                  {category} ({items.length})
                </h3>
                <ul className="divide-y divide-slate-100">
                  {items.map((p) => {
                    const src = productPhotoSrc(p.id, p, p.updatedAt.getTime());
                    const discount = discountPercent(p.sellingPrice, p.mrp);
                    return (
                      <li key={p.id} className="py-3">
                        <div className="flex items-start gap-3">
                          {src ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={src} alt={p.name} className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] text-slate-400">
                              No image
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {p.name}
                              {p.outOfStock && (
                                <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                                  Out of stock
                                </span>
                              )}
                            </p>
                            <p className="text-sm text-slate-600">
                              <span className="font-semibold">₹{p.sellingPrice.toFixed(2)}</span>
                              {p.mrp != null && p.mrp > p.sellingPrice && (
                                <>
                                  {" "}
                                  <span className="text-slate-400 line-through">₹{p.mrp.toFixed(2)}</span>
                                  {discount != null && (
                                    <span className="ml-2 text-xs font-semibold text-emerald-600">
                                      {discount}% OFF
                                    </span>
                                  )}
                                </>
                              )}
                            </p>
                          </div>
                          <form action={removeProductAction}>
                            <input type="hidden" name="id" value={p.id} />
                            <button className="rounded px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50" title="Remove">
                              Remove
                            </button>
                          </form>
                        </div>

                        {/* Edit (collapsed) */}
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs font-semibold text-emerald-600">
                            Edit
                          </summary>
                          <form action={updateProductAction} className="mt-3 space-y-4">
                            <input type="hidden" name="id" value={p.id} />
                            <ProductFields p={p} hasImage={!!src} />
                            <button className="rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700">
                              Save changes
                            </button>
                          </form>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Shared form fields for add + edit (server-rendered; prefilled from `p` when editing).
function ProductFields({ p, hasImage }: { p?: ProductRow; hasImage?: boolean }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium">Product name *</span>
          <input
            name="name"
            defaultValue={p?.name ?? ""}
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Category *</span>
          <input
            name="category"
            list="category-suggestions"
            defaultValue={p?.category ?? ""}
            placeholder="e.g. Joint Pain"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Selling price (₹) *</span>
          <input
            name="sellingPrice"
            type="number"
            step="0.01"
            min={0}
            defaultValue={p?.sellingPrice ?? ""}
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">MRP (₹, optional)</span>
          <input
            name="mrp"
            type="number"
            step="0.01"
            min={0}
            defaultValue={p?.mrp ?? ""}
            placeholder="Shown struck-through for the discount %"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-sm font-medium">Description (optional)</span>
        <textarea
          name="description"
          defaultValue={p?.description ?? ""}
          rows={2}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
        />
      </label>

      <div className="space-y-2">
        <span className="text-sm font-medium">Product image</span>
        <ImageInput name="imageFile" className="block w-full text-sm" />
        <p className="text-xs text-slate-400">Upload a JPG or PNG — large phone photos are resized automatically. Leave empty to keep the current image.</p>
        {hasImage && (
          <label className="flex items-center gap-2 text-xs text-slate-500">
            <input type="checkbox" name="removeImage" className="h-4 w-4 rounded border-slate-300" />
            Remove current image
          </label>
        )}
        <details className="text-xs text-slate-400">
          <summary className="cursor-pointer">Or use an external image URL</summary>
          <input
            name="imageUrl"
            defaultValue={p?.imageUrl ?? ""}
            placeholder="https://..."
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
          />
        </details>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="outOfStock"
          defaultChecked={p?.outOfStock ?? false}
          className="h-4 w-4 rounded border-slate-300"
        />
        Mark as out of stock
      </label>
    </>
  );
}
