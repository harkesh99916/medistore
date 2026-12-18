"use client";

import { useState } from "react";
import { StockTableView, STOCK_PAGE_SIZE } from "./StockTableView";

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
  /** One medicine card in the phone layout (the table is shown from `sm` up). */
  card?: string;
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
  // Render a page at a time: a big store (thousands of medicines) would
  // otherwise put tens of thousands of rows in the page and re-render them all
  // on every keystroke. Search still covers the full list.
  const [shown, setShown] = useState(STOCK_PAGE_SIZE);
  const query = q.trim().toLowerCase();
  const filtered = query
    ? items.filter((i) =>
        [i.name, i.brand, i.manufacturer, i.generic].some((f) =>
          (f ?? "").toLowerCase().includes(query),
        ),
      )
    : items;

  return (
    <div>
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setShown(STOCK_PAGE_SIZE);
        }}
        placeholder="Search medicine, brand or salt…"
        aria-label="Search stock"
        className={theme.searchInput}
      />
      <StockTableView
        items={filtered.slice(0, shown)}
        isHospital={isHospital}
        theme={theme}
        allItemsCount={items.length}
      />
      {filtered.length > shown && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
          <span className="opacity-70">
            Showing {shown.toLocaleString("en-IN")} of {filtered.length.toLocaleString("en-IN")} medicines
          </span>
          <button
            type="button"
            onClick={() => setShown((n) => n + STOCK_PAGE_SIZE)}
            className="rounded-lg border border-current px-4 py-2 font-semibold opacity-80 hover:opacity-100"
          >
            Show {Math.min(STOCK_PAGE_SIZE, filtered.length - shown)} more
          </button>
        </div>
      )}
    </div>
  );
}
