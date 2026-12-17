import {
  ProductCard,
  catalogCategories,
  DEFAULT_CATALOG_THEME,
  type CatalogProduct,
  type CatalogTheme,
} from "./ProductCard";

/**
 * Static, server-renderable catalog (no "use client", no state): every category
 * shown as its own headed section. Used by the gallery preview so the preview
 * iframe does zero React hydration (mirrors StockTableView vs StockTable).
 */
export function ProductCatalogView({
  products,
  whatsappDigits,
  theme = DEFAULT_CATALOG_THEME,
}: {
  products: CatalogProduct[];
  whatsappDigits: string | null;
  theme?: CatalogTheme;
}) {
  const categories = catalogCategories(products);
  return (
    <div className="space-y-10">
      {categories.map((category) => (
        <div key={category}>
          <h3 className={theme.heading}>{category}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {products
              .filter((p) => p.category === category)
              .map((p) => (
                <ProductCard key={p.id} p={p} whatsappDigits={whatsappDigits} theme={theme} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
