"use client";

import { useState } from "react";

export type StockRow = {
  id: string;
  name: string;
  brand: string | null;
  manufacturer: string | null;
  generic: string | null;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  quantity: number | null;
};

/** Per-template styling for the stock table (all plain strings so it can cross the
 * server → client boundary). */
export type StockTheme = {
  wrap: string;
  thead: string;
  th: string;
  trBase: string;
  trAlt: string;
  td: string;
  empty: string;
  searchInput: string;
};

export function StockTable({
  items,
  isHospital,
  theme,
}: {
  items: StockRow[];
  isHospital: boolean;
  theme: StockTheme;
}) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const filtered = query
    ? items.filter((i) =>
        [i.name, i.brand, i.manufacturer, i.generic].some((f) =>
          (f ?? "").toLowerCase().includes(query),
        ),
      )
    : items;

  const cols = isHospital ? 7 : 5;

  return (
    <div>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search medicine, brand or salt…"
        aria-label="Search stock"
        className={theme.searchInput}
      />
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
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={cols} className={theme.empty}>
                  {items.length === 0
                    ? "No stock uploaded yet."
                    : "No medicines match your search."}
                </td>
              </tr>
            ) : (
              filtered.map((item, i) => (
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
    </div>
  );
}
