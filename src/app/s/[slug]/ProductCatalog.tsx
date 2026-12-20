"use client";

import { useState } from "react";
import {
  ProductCard,
  catalogCategories,
  DEFAULT_CATALOG_THEME,
  type CatalogProduct,
  type CatalogTheme,
} from "./ProductCard";

/**
 * Interactive catalog with category tabs (used on the live store page). The
 * static, hydration-free variant for gallery previews lives in ProductCatalogView.
 */
export function ProductCatalog({
  products,
  whatsappDigits,
  theme = DEFAULT_CATALOG_THEME,
}: {
  products: CatalogProduct[];
  whatsappDigits: string | null;
  theme?: CatalogTheme;
}) {
  const categories = catalogCategories(products);
  const [active, setActive] = useState(categories[0] ?? "");
  const current = categories.includes(active) ? active : (categories[0] ?? "");
  const shown = products.filter((p) => p.category === current);

  return (
    <div>
      {/* Category tabs: one swipeable row on phones, wrapped and centred on wider screens. */}
      <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mb-8 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setActive(c)}
            className={`shrink-0 whitespace-nowrap transition ${c === current ? theme.tabActive : theme.tabIdle}`}
          >
            {c}
          </button>
        ))}
      </div>

      <h3 className={theme.heading}>{current}</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {shown.map((p) => (
          <ProductCard key={p.id} p={p} whatsappDigits={whatsappDigits} theme={theme} />
        ))}
      </div>
    </div>
  );
}
