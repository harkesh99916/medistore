import Papa from "papaparse";

export type StockRow = {
  name: string;
  manufacturer?: string;
  brand?: string;
  generic?: string;
  mrp?: number;
  ptr?: number;
  ptc?: number;
  quantity?: number;
};

function toNumber(v?: string): number | undefined {
  if (!v) return undefined;
  const n = parseFloat(v.replace(/[^0-9.]/g, ""));
  return Number.isNaN(n) ? undefined : n;
}

function toInt(v?: string): number | undefined {
  if (!v) return undefined;
  const n = parseInt(v.replace(/[^0-9]/g, ""), 10);
  return Number.isNaN(n) ? undefined : n;
}

/**
 * Parse a stock CSV exported from billing software or filled from our template.
 * Column headers are matched case-insensitively and a few common aliases are
 * accepted (medicine/product for name, salt for generic, qty/stock for quantity).
 */
export function parseStockCsv(text: string): StockRow[] {
  const { data } = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  return data
    .map((r) => ({
      name: (r.name || r.medicine || r.product || "").trim(),
      manufacturer: r.manufacturer?.trim() || undefined,
      brand: r.brand?.trim() || undefined,
      generic: (r.generic || r.salt || "").trim() || undefined,
      mrp: toNumber(r.mrp),
      ptr: toNumber(r.ptr),
      ptc: toNumber(r.ptc),
      quantity: toInt(r.quantity || r.qty || r.stock),
    }))
    .filter((r) => r.name.length > 0);
}
