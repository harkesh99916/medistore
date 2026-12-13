import type { Store } from "@prisma/client";
import { hasPharmacistPhoto, type PharmacistPhotoInfo } from "./photo";

export type PharmacistInfo = PharmacistPhotoInfo & {
  name: string;
  regNumber: string;
};

export type ComplianceCheck = {
  label: string;
  done: boolean;
  hint?: string;
};

const STOCK_FRESH_DAYS = 7;

export function daysSince(date: Date): number {
  return Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
}

export function stockIsFresh(stockUpdatedAt: Date | null): boolean {
  if (!stockUpdatedAt) return false;
  return daysSince(stockUpdatedAt) <= STOCK_FRESH_DAYS;
}

export function buildChecklist(
  store: Store,
  pharmacist: PharmacistInfo | null,
): ComplianceCheck[] {
  return [
    { label: "Store name", done: store.name.trim().length > 0 },
    {
      label: "Drug licence number(s)",
      done: store.licenceNumbers.trim().length > 0,
      hint: "e.g. Form 20B and Form 21B numbers",
    },
    { label: "Licence holder name", done: store.licenceHolder.trim().length > 0 },
    { label: "Premises address", done: store.address.trim().length > 0 },
    { label: "Pharmacist name", done: !!pharmacist && pharmacist.name.trim().length > 0 },
    {
      label: "Pharmacist registration number",
      done: !!pharmacist && pharmacist.regNumber.trim().length > 0,
    },
    {
      label: "Pharmacist photograph",
      done: hasPharmacistPhoto(pharmacist),
    },
    {
      label: "Stock added & updated this week",
      done: stockIsFresh(store.stockUpdatedAt),
      hint: `Add or confirm your stock at least every ${STOCK_FRESH_DAYS} days`,
    },
    {
      label: "Website published",
      done: store.published,
      hint: "Turn on in Store details once everything is filled",
    },
  ];
}

export const STOCK_FRESH_WINDOW_DAYS = STOCK_FRESH_DAYS;
