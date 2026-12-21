import type { Store } from "@prisma/client";
import { hasPharmacistPhoto, type PharmacistPhotoInfo } from "./photo";

export type PharmacistInfo = PharmacistPhotoInfo & {
  id?: string;
  name: string;
  qualification?: string | null;
  regNumber: string;
};

export type PharmacistInput = PharmacistInfo | PharmacistInfo[] | null | undefined;

function toPharmacistList(p: PharmacistInput): PharmacistInfo[] {
  if (!p) return [];
  return Array.isArray(p) ? p : [p];
}

export type ComplianceCheck = {
  label: string;
  done: boolean;
  hint?: string;
};

const STOCK_FRESH_DAYS = 7;

export function daysSince(date: Date): number {
  return Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Calendar day number in India Standard Time (IST has no daylight saving). */
function istDay(ms: number): number {
  return Math.floor((ms + IST_OFFSET_MS) / DAY_MS);
}

/**
 * Human "today / yesterday / N days ago" label for a stock-update time, counted
 * in India calendar days so it always agrees with the IST date shown beside it.
 * (Counting 24-hour blocks made 11 pm yesterday read as "today".)
 */
export function relativeDays(date: Date): string {
  const d = istDay(Date.now()) - istDay(date.getTime());
  if (d <= 0) return "today";
  if (d === 1) return "yesterday";
  return `${d} days ago`;
}

/** Format a date in India Standard Time so it reads correctly regardless of the
 * server's timezone (the server runs in UTC). */
export function formatDateIST(date: Date): string {
  return date.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
}

/** Date and time in India Standard Time (the server clock is UTC). */
export function formatDateTimeIST(date: Date): string {
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** Fresh = updated within the last 7 full days (exact time, not whole days —
 * comparing floored days let stock up to 7 days 23 hours old count as fresh). */
export function stockIsFresh(stockUpdatedAt: Date | null, now: number = Date.now()): boolean {
  if (!stockUpdatedAt) return false;
  return now - stockUpdatedAt.getTime() <= STOCK_FRESH_DAYS * 24 * 60 * 60 * 1000;
}

export function buildChecklist(
  store: Store,
  pharmacist: PharmacistInput,
): ComplianceCheck[] {
  const list = toPharmacistList(pharmacist);
  return [
    { label: "Store name", done: store.name.trim().length > 0 },
    {
      label: "Drug licence number(s)",
      done: store.licenceNumbers.trim().length > 0,
      hint: "e.g. Form 20B and Form 21B numbers",
    },
    { label: "Licence holder name", done: store.licenceHolder.trim().length > 0 },
    { label: "Premises address", done: store.address.trim().length > 0 },
    { label: "Pharmacist name", done: list.some((p) => p.name.trim().length > 0) },
    {
      label: "Pharmacist registration number",
      done: list.some((p) => p.regNumber.trim().length > 0),
    },
    {
      label: "Pharmacist photograph",
      done: list.some((p) => hasPharmacistPhoto(p)),
    },
    {
      label: "Stock added & updated this week",
      done: stockIsFresh(store.stockUpdatedAt),
      hint: `Add or confirm your stock at least every ${STOCK_FRESH_DAYS} days`,
    },
    {
      label: "Website published",
      done: store.published,
      hint: "MediStore publishes your page once everything above is filled",
    },
  ];
}

export const STOCK_FRESH_WINDOW_DAYS = STOCK_FRESH_DAYS;

/**
 * What still stops a store from honestly being called FSDA-compliant: every
 * checklist item except "Website published". Empty = compliant. Drives the
 * public "compliant" claims and the admin's pre-publish warning.
 */
export function complianceGaps(store: Store, pharmacist: PharmacistInput): string[] {
  return buildChecklist(store, pharmacist)
    .filter((c) => !c.done && c.label !== "Website published")
    .map((c) => c.label);
}
