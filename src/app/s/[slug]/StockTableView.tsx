import type { StockRow, StockTheme } from "./StockTable";

/** Medicines rendered per page of the public stock register (shared by the
 * interactive table and the static previews; lives here, not in the "use client"
 * file, so server code gets the real number). */
export const STOCK_PAGE_SIZE = 100;

const DEFAULT_CARD = "rounded-xl border border-slate-200 bg-white p-4";
const money = (n: number | null) => (n != null ? `₹${n.toFixed(2)}` : "—");

/**
 * Pure, server-renderable stock register (no "use client", no state).
 * Shared by the interactive `StockTable` (which adds the search box + filtering)
 * and by the non-interactive gallery previews, where rendering zero client
 * components keeps the preview iframe free of any React hydration.
 *
 * Phones get a stacked card per medicine (a 5–7 column table is unreadable at
 * 375px); from `sm` up it is the full table.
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
  const emptyText = total === 0 ? "No stock uploaded yet." : "No medicines match your search.";

  return (
    <>
      {/* Phone: one card per medicine */}
      <ul className="space-y-3 sm:hidden">
        {items.length === 0 ? (
          <li className={theme.empty}>{emptyText}</li>
        ) : (
          items.map((item) => (
            <li key={item.id} className={theme.card ?? DEFAULT_CARD}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold leading-snug">
                    {item.name}
                    {item.brand ? <span className="font-normal opacity-60"> · {item.brand}</span> : null}
                  </p>
                  {item.generic && <p className="mt-0.5 break-words text-xs opacity-70">{item.generic}</p>}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold">{money(item.mrp)}</p>
                  <p className="text-xs opacity-60">MRP</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs opacity-70">
                {item.manufacturer && <span className="break-words">{item.manufacturer}</span>}
                <span>In stock: {item.quantity != null ? item.quantity : "—"}</span>
                {isHospital && <span>PTR {money(item.ptr)}</span>}
                {isHospital && <span>PTC {money(item.ptc)}</span>}
              </div>
            </li>
          ))
        )}
      </ul>

      {/* Tablet and up: the full register table */}
      <div className={`hidden sm:block ${theme.wrap}`}>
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
                  {emptyText}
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
    </>
  );
}
