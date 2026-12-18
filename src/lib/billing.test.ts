import { test } from "node:test";
import assert from "node:assert/strict";
import { periodMonthIST } from "./billing";

test("billing month follows India time, not the server's UTC clock", () => {
  // 1 Jan 2027 01:00 IST is still 31 Dec 2026 in UTC.
  assert.equal(periodMonthIST(new Date("2026-12-31T19:30:00Z")), "2027-01");
  // 5:29 IST on the 1st (23:59 UTC the day before) is already the new month.
  assert.equal(periodMonthIST(new Date("2027-02-28T23:59:00Z")), "2027-03");
  // Mid-month is unaffected.
  assert.equal(periodMonthIST(new Date("2026-12-18T10:00:00Z")), "2026-12");
});
