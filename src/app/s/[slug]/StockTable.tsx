"use client";

import { useState } from "react";
import { StockTableView } from "./StockTableView";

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
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search medicine, brand or salt…"
        aria-label="Search stock"
        className={theme.searchInput}
      />
      <StockTableView
        items={filtered}
        isHospital={isHospital}
        theme={theme}
        allItemsCount={items.length}
      />
    </div>
  );
}
