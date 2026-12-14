import type { StockRow, StockTheme } from "./StockTable";

/**
 * Pure, server-renderable stock table (no "use client", no state).
 * Shared by the interactive `StockTable` (which adds the search box + filtering)
 * and by the non-interactive gallery previews, where rendering zero client
 * components keeps the preview iframe free of any React hydration.
 */
export function StockTableView({
  items,
  isHospital,
  theme,
  allItemsCount,
}: {
  items: StockRow[];
  isHospital: boolean;
  theme: StockTheme;
  /** Total stock count, so the empty message can tell "no stock" from "no match". */
  allItemsCount?: number;
}) {
  const cols = isHospital ? 7 : 5;
  const total = allItemsCount ?? items.length;

  return (
    <div className={theme.wrap}>
      <table className="w-full text-left text-sm">
        <thead className={theme.thead}>
          <tr>
            <th className={theme.th}>Medicine</th>
            <th className={theme.th}>Manufacturer</th>
            <th className={theme.th}>Generic</th>
            <th className={theme.th}>MRP (₹)</th>
            {isHospital && <th className={theme.th}>PTR (₹)</th>}
            {isHospital && <th className={theme.th}>PTC (₹)</th>}
            <th className={theme.th}>In stock</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={cols} className={theme.empty}>
                {total === 0
                  ? "No stock uploaded yet."
                  : "No medicines match your search."}
              </td>
            </tr>
          ) : (
            items.map((item, i) => (
              <tr key={item.id} className={i % 2 ? theme.trAlt : theme.trBase}>
                <td className={`${theme.td} font-medium`}>
                  {item.name}
                  {item.brand ? <span className="opacity-50"> · {item.brand}</span> : null}
                </td>
                <td className={`${theme.td} opacity-80`}>{item.manufacturer || "—"}</td>
                <td className={`${theme.td} opacity-80`}>{item.generic || "—"}</td>
                <td className={theme.td}>{item.mrp != null ? item.mrp.toFixed(2) : "—"}</td>
                {isHospital && (
                  <td className={theme.td}>{item.ptr != null ? item.ptr.toFixed(2) : "—"}</td>
                )}
                {isHospital && (
                  <td className={theme.td}>{item.ptc != null ? item.ptc.toFixed(2) : "—"}</td>
                )}
                <td className={theme.td}>{item.quantity != null ? item.quantity : "—"}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
