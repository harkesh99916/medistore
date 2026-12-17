"use client";

import { useState } from "react";
import { ProductCard, catalogCategories, type CatalogProduct } from "./ProductCard";

/**
 * Interactive catalog with category tabs (used on the live store page). The
 * static, hydration-free variant for gallery previews lives in ProductCatalogView.
 */
export function ProductCatalog({
  products,
  whatsappDigits,
}: {
  products: CatalogProduct[];
  whatsappDigits: string | null;
}) {
  const categories = catalogCategories(products);
  const [active, setActive] = useState(categories[0] ?? "");
  const shown = products.filter((p) => p.category === active);

  return (
    <div>
      <div className="mb-8 flex flex-wrap justify-center gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setActive(c)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              c === active
                ? "bg-emerald-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <h3 className="mb-4 text-xl font-bold text-slate-900">{active}</h3>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((p) => (
          <ProductCard key={p.id} p={p} whatsappDigits={whatsappDigits} />
        ))}
      </div>
    </div>
  );
}
