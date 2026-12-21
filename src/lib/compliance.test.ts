import { test, describe, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { daysSince, relativeDays, formatDateIST, stockIsFresh, complianceGaps } from "./compliance";

const DAY = 24 * 60 * 60 * 1000;
// A fixed "now" so the Date.now()-based helpers are deterministic.
const NOW = Date.UTC(2026, 5, 15, 12, 0, 0); // 15 Jun 2026, 12:00 UTC

/** Extract [day, month, year] as numbers, tolerant of separator/zero-padding. */
const parts = (s: string): number[] => s.split(/\D+/).filter(Boolean).map(Number);

describe("daysSince / relativeDays / stockIsFresh (time frozen)", () => {
  beforeEach(() => mock.timers.enable({ apis: ["Date"], now: NOW }));
  afterEach(() => mock.timers.reset());

  test("daysSince counts whole elapsed days", () => {
    assert.equal(daysSince(new Date(NOW)), 0);
    assert.equal(daysSince(new Date(NOW - 12 * 60 * 60 * 1000)), 0); // half a day
    assert.equal(daysSince(new Date(NOW - DAY)), 1);
    assert.equal(daysSince(new Date(NOW - 3 * DAY)), 3);
    assert.equal(daysSince(new Date(NOW - 10 * DAY)), 10);
  });

  test("daysSince of a future date is negative", () => {
    assert.equal(daysSince(new Date(NOW + 2 * DAY)), -2);
  });

  describe("relativeDays", () => {
    test("today for the same day (and sub-day ages)", () => {
      assert.equal(relativeDays(new Date(NOW)), "today");
      assert.equal(relativeDays(new Date(NOW - 6 * 60 * 60 * 1000)), "today");
    });
    test("a future date still reads today, never negative", () => {
      assert.equal(relativeDays(new Date(NOW + DAY)), "today");
    });
    test("yesterday for exactly one day", () => {
      assert.equal(relativeDays(new Date(NOW - DAY)), "yesterday");
      assert.equal(relativeDays(new Date(NOW - 1.5 * DAY)), "yesterday");
    });
    test("counts India calendar days, matching the IST date shown beside it", () => {
      // NOW is 17:30 IST on 15 Jun. 23:00 IST on 14 Jun is only 18.5 h earlier
      // but it was yesterday in India.
      assert.equal(relativeDays(new Date(Date.UTC(2026, 5, 14, 17, 30))), "yesterday");
      // 00:30 IST on 15 Jun (19:00 UTC on 14 Jun) is still today in India.
      assert.equal(relativeDays(new Date(Date.UTC(2026, 5, 14, 19, 0))), "today");
      // 08:00 IST on 13 Jun is two India days ago even though < 3 x 24 h.
      assert.equal(relativeDays(new Date(Date.UTC(2026, 5, 13, 2, 30))), "2 days ago");
    });
    test("N days ago for two or more", () => {
      assert.equal(relativeDays(new Date(NOW - 2 * DAY)), "2 days ago");
      assert.equal(relativeDays(new Date(NOW - 9 * DAY)), "9 days ago");
    });
  });

  describe("stockIsFresh (7-day window)", () => {
    test("null is never fresh", () => {
      assert.equal(stockIsFresh(null), false);
    });
    test("fresh up to and including 7 days", () => {
      assert.equal(stockIsFresh(new Date(NOW)), true);
      assert.equal(stockIsFresh(new Date(NOW - 7 * DAY)), true);
    });
    test("stale as soon as 7 days have passed (not at 8)", () => {
      assert.equal(stockIsFresh(new Date(NOW - 7 * DAY - 60 * 1000)), false);
      assert.equal(stockIsFresh(new Date(NOW - 7.5 * DAY)), false);
      assert.equal(stockIsFresh(new Date(NOW - 8 * DAY)), false);
    });
  });
});

describe("formatDateIST (independent of server timezone)", () => {
  test("formats an instant in India Standard Time (UTC+5:30)", () => {
    // Noon UTC on 5 Jan 2026 is 17:30 IST, same calendar day.
    assert.deepEqual(parts(formatDateIST(new Date("2026-01-05T12:00:00Z"))), [5, 1, 2026]);
  });

  test("late-UTC instant rolls forward to the next IST day", () => {
    // 13 Dec 2026 20:00 UTC is 14 Dec 2026 01:30 IST — the bug this helper fixes
    // (a naive server-UTC format would show 13/12).
    assert.deepEqual(parts(formatDateIST(new Date("2026-12-13T20:00:00Z"))), [14, 12, 2026]);
  });

  test("uses day/month/year order", () => {
    assert.deepEqual(parts(formatDateIST(new Date("2026-12-14T06:00:00Z"))), [14, 12, 2026]);
  });
});

describe("complianceGaps", () => {
  const base = {
    id: "s1", slug: "x", name: "Shop", licenceNumbers: "20B-1", licenceHolder: "A", address: "Lucknow",
    phone: null, isHospital: false, published: false, template: "classic", monthlyFee: 500,
    stockUpdatedAt: new Date(), shopImageUrl: null, shopImageData: null, shopImageMime: null,
    whatsappNumber: null, whatsappOptIn: true, lastReminderAt: null, createdAt: new Date(), updatedAt: new Date(),
  } as unknown as import("@prisma/client").Store;
  const ph = { name: "P", regNumber: "R1", photoUrl: "https://cdn.example.com/p.jpg", photoMime: null };

  test("complete store has no gaps (publishing is not itself a requirement)", () => {
    assert.deepEqual(complianceGaps(base, ph), []);
  });
  test("missing licence, pharmacist or stale stock are listed", () => {
    const gaps = complianceGaps({ ...base, licenceNumbers: "", stockUpdatedAt: null }, null);
    assert.ok(gaps.includes("Drug licence number(s)"));
    assert.ok(gaps.includes("Pharmacist name"));
    assert.ok(gaps.includes("Stock added & updated this week"));
    assert.ok(!gaps.includes("Website published"));
  });
  test("accepts an array of multiple pharmacists", () => {
    assert.deepEqual(complianceGaps(base, [ph, { name: "P2", regNumber: "R2", photoUrl: null, photoMime: null }]), []);
    const emptyGaps = complianceGaps(base, []);
    assert.ok(emptyGaps.includes("Pharmacist name"));
    assert.ok(emptyGaps.includes("Pharmacist registration number"));
    assert.ok(emptyGaps.includes("Pharmacist photograph"));
  });
});
