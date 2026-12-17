import { ProductCard, catalogCategories, type CatalogProduct } from "./ProductCard";

/**
 * Static, server-renderable catalog (no "use client", no state): every category
 * shown as its own headed section. Used by the gallery preview so the preview
 * iframe does zero React hydration (mirrors StockTableView vs StockTable).
 */
export function ProductCatalogView({
  products,
  whatsappDigits,
}: {
  products: CatalogProduct[];
  whatsappDigits: string | null;
}) {
  const categories = catalogCategories(products);
  return (
    <div className="space-y-10">
      {categories.map((category) => (
        <div key={category}>
          <h3 className="mb-4 text-xl font-bold text-slate-900">{category}</h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products
              .filter((p) => p.category === category)
              .map((p) => (
                <ProductCard key={p.id} p={p} whatsappDigits={whatsappDigits} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
