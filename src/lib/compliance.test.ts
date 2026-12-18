import { test, describe, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { daysSince, relativeDays, formatDateIST, stockIsFresh } from "./compliance";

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
