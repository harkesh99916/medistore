import Papa from "papaparse";
import ExcelJS from "exceljs";

export const MAX_IMPORT_ROWS = 5000;
export const MAX_IMPORT_BYTES = 5_000_000; // 5 MB

export type TargetField = {
  key: string;
  label: string;
  required?: boolean;
};

// The columns we can import into. Order is also the auto-map priority order.
export const TARGET_FIELDS: TargetField[] = [
  { key: "name", label: "Medicine name", required: true },
  { key: "quantity", label: "Quantity / Stock" },
  { key: "ptr", label: "PTR (hospital)" },
  { key: "ptc", label: "PTC (hospital)" },
  { key: "mrp", label: "MRP" },
  { key: "manufacturer", label: "Manufacturer / Company" },
  { key: "generic", label: "Generic / Salt" },
  { key: "brand", label: "Brand" },
  { key: "unit", label: "Unit" },
];

// Strong aliases — specific enough to claim a column on the first pass.
const ALIASES: Record<string, string[]> = {
  name: ["item name", "product name", "medicine name", "medicine", "item", "product", "particulars", "description"],
  quantity: ["closing qty", "closing quantity", "stock qty", "stock quantity", "qty", "quantity", "stock"],
  ptr: ["ptr", "purchase rate", "purchase price", "rate to retailer"],
  ptc: ["ptc", "rate to consumer", "mrp to consumer"],
  mrp: ["mrp", "m.r.p", "sale price", "selling price", "sale rate", "closing rate"],
  manufacturer: ["manufacturer", "company", "mfg", "mfr", "maker", "marketed"],
  generic: ["generic", "salt", "composition", "molecule"],
  brand: ["brand"],
  unit: ["uom", "pack size", "pack"],
};

// Broad fallbacks — only applied after every strong alias has had its pick, so
// e.g. a lone "Company Name" column is claimed by manufacturer, not name.
const WEAK_ALIASES: Record<string, string[]> = {
  name: ["name"],
  mrp: ["rate", "price"],
  quantity: ["closing", "balance"],
  unit: ["unit"],
};

/** `rows` is capped at MAX_IMPORT_ROWS; `totalRows` is the real count in the file,
 * so callers can refuse an oversize file instead of silently dropping rows. */
export type ParsedTable = { headers: string[]; rows: string[][]; totalRows: number };
export type Mapping = Record<string, number>; // field -> column index (-1 = unmapped)

function cellToString(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value instanceof Date) return value.toLocaleDateString("en-IN");
  if (typeof value === "object") {
    const v = value as Record<string, unknown>;
    if (typeof v.text === "string") return v.text.trim();
    if (typeof v.result === "string" || typeof v.result === "number") return String(v.result).trim();
    if (Array.isArray(v.richText)) {
      return (v.richText as Array<{ text?: string }>).map((p) => p.text ?? "").join("").trim();
    }
  }
  return String(value).trim();
}

async function parseXlsx(data: ArrayBuffer): Promise<ParsedTable> {
  const wb = new ExcelJS.Workbook();
  // Cast around conflicting Buffer generic definitions (@types/node vs exceljs).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await wb.xlsx.load(Buffer.from(new Uint8Array(data)) as any);
  const ws = wb.worksheets[0];
  if (!ws) return { headers: [], rows: [], totalRows: 0 };

  const colCount = ws.columnCount;
  const table: string[][] = [];
  ws.eachRow((row) => {
    const vals: string[] = [];
    for (let c = 1; c <= colCount; c++) vals.push(cellToString(row.getCell(c).value));
    if (vals.some((v) => v.length > 0)) table.push(vals);
  });

  const headers = table[0] ?? [];
  const rows = table.slice(1, 1 + MAX_IMPORT_ROWS);
  return { headers, rows, totalRows: Math.max(0, table.length - 1) };
}

/**
 * CSV text in the right encoding. Excel's plain "CSV" and many Indian billing
 * programs save in Windows "ANSI" (Windows-1252), not UTF-8; decoding those as
 * UTF-8 turned "®" or "µ" into "�" on the public stock list. Use UTF-8 when the
 * bytes are valid UTF-8, otherwise Windows-1252.
 */
export function decodeCsvText(data: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(data);
  } catch {
    return new TextDecoder("windows-1252").decode(data);
  }
}

/** Thrown for formats we can't read, with a message the owner can act on. */
export class UnsupportedFileError extends Error {
  constructor(public readonly code: "xls") {
    super(code);
  }
}

/** Old binary Excel (.xls, BIFF in an OLE2 container) — exceljs reads only .xlsx. */
function isLegacyXls(filename: string, data: ArrayBuffer): boolean {
  const b = new Uint8Array(data, 0, Math.min(8, data.byteLength));
  const ole = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  return filename.toLowerCase().endsWith(".xls") || (b.length === 8 && ole.every((v, i) => b[i] === v));
}

function parseCsv(data: ArrayBuffer): ParsedTable {
  const text = decodeCsvText(data);
  const { data: rowsRaw } = Papa.parse<string[]>(text, { skipEmptyLines: true });
  const table = rowsRaw.filter((r) => Array.isArray(r) && r.some((c) => String(c).trim().length > 0));
  const headers = (table[0] ?? []).map((h) => String(h).trim());
  const rows = table.slice(1, 1 + MAX_IMPORT_ROWS).map((r) => r.map((c) => String(c).trim()));
  return { headers, rows, totalRows: Math.max(0, table.length - 1) };
}

export async function parseTable(filename: string, data: ArrayBuffer): Promise<ParsedTable> {
  if (isLegacyXls(filename, data)) throw new UnsupportedFileError("xls");
  const lower = filename.toLowerCase();
  if (lower.endsWith(".xlsx")) return parseXlsx(data);
  return parseCsv(data);
}

export function detectSource(headers: string[]): string {
  const h = headers.map((x) => x.toLowerCase());
  const has = (s: string) => h.some((x) => x.includes(s));
  if (has("particulars") && has("closing")) return "Tally";
  if (has("closing qty") || (has("company") && has("batch"))) return "Marg";
  if (has("item name") && (has("sale price") || has("purchase price"))) return "Vyapar";
  return "Generic";
}

export function autoMap(headers: string[]): Mapping {
  const lower = headers.map((h) => h.toLowerCase().trim());
  const used = new Set<number>();
  const mapping: Mapping = {};
  for (const field of TARGET_FIELDS) mapping[field.key] = -1;

  const pick = (aliases: string[] | undefined): number => {
    for (const alias of aliases ?? []) {
      const idx = lower.findIndex((h, i) => !used.has(i) && h.includes(alias));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  // Pass 1: strong aliases claim their columns first.
  for (const field of TARGET_FIELDS) {
    const idx = pick(ALIASES[field.key]);
    if (idx !== -1) {
      mapping[field.key] = idx;
      used.add(idx);
    }
  }
  // Pass 2: broad fallbacks for anything still unmapped.
  for (const field of TARGET_FIELDS) {
    if (mapping[field.key] !== -1) continue;
    const idx = pick(WEAK_ALIASES[field.key]);
    if (idx !== -1) {
      mapping[field.key] = idx;
      used.add(idx);
    }
  }
  return mapping;
}

function toNumber(v: string): number | null {
  const n = parseFloat(v.replace(/[^0-9.]/g, ""));
  return Number.isNaN(n) ? null : n;
}

function toInt(v: string): number | null {
  // Parse as a number first (keeping the decimal point) then round, so a value
  // like "12.5" becomes 13 — not 125 from stripping the dot.
  const n = parseFloat(v.replace(/[^0-9.]/g, ""));
  if (Number.isNaN(n)) return null;
  // Tally/Marg show oversold stock as "-5" or "(5)". Stripping the sign would
  // publish 5 units the store doesn't have — treat it as out of stock instead.
  const negative = /^\s*(-|\(|−)/.test(v) || /-\s*$/.test(v);
  return negative ? 0 : Math.round(n);
}

export type ImportedItem = {
  name: string;
  manufacturer: string | null;
  brand: string | null;
  generic: string | null;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  unit: string | null;
  quantity: number | null;
};

/** Tidy a medicine name: trimmed, single spaces. */
export function cleanName(name: string): string {
  return name.normalize("NFKC").replace(/\s+/g, " ").trim();
}

/**
 * Key for "is this the same medicine?": ignores capitals and extra spaces, so a
 * billing export's "DOLO  650" matches the "Dolo 650" already in stock (the
 * database itself compares names case-insensitively, so Quick Add already did).
 */
export function nameKey(name: string): string {
  return cleanName(name).toLowerCase();
}

export function rowToItem(row: string[], mapping: Mapping): ImportedItem | null {
  const get = (field: string): string => {
    const i = mapping[field];
    return i != null && i >= 0 && i < row.length ? (row[i] ?? "").trim() : "";
  };

  const name = cleanName(get("name"));
  if (!name) return null;

  return {
    name,
    manufacturer: get("manufacturer") || null,
    brand: get("brand") || null,
    generic: get("generic") || null,
    mrp: toNumber(get("mrp")),
    ptr: toNumber(get("ptr")),
    ptc: toNumber(get("ptc")),
    unit: get("unit") || null,
    quantity: toInt(get("quantity")),
  };
}

export function mapRows(rows: string[][], mapping: Mapping): ImportedItem[] {
  return rows.map((r) => rowToItem(r, mapping)).filter((x): x is ImportedItem => x !== null);
}
