/**
 * Billing month ("YYYY-MM") in India Standard Time.
 *
 * The server runs in UTC, so plain getFullYear()/getMonth() would still report
 * the previous month from 00:00 to 05:30 IST on the 1st — marking payments
 * against the wrong month and showing last month's status in the admin panel.
 */
export function periodMonthIST(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")!.value;
  const month = parts.find((p) => p.type === "month")!.value;
  return `${year}-${month}`;
}
