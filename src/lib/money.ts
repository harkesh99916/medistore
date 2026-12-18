/**
 * Rupee amount for display: whole rupees without decimals ("₹1,250"), anything
 * with paise to exactly two places ("₹12.50"). Never rounds a price to a
 * different rupee value.
 */
export function formatRupees(n: number): string {
  const paise = Math.round(n * 100);
  const whole = paise % 100 === 0;
  return `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  })}`;
}

/** Whole-percent discount, or null when there is no real saving to show. */
export function discountPercent(price: number, mrp: number | null): number | null {
  if (mrp == null || !(mrp > price)) return null;
  const pct = Math.floor((1 - price / mrp) * 100);
  return pct >= 1 ? pct : null;
}
