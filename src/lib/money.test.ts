import { test } from "node:test";
import assert from "node:assert/strict";
import { formatRupees, discountPercent } from "./money";

test("prices keep their paise instead of rounding to a different rupee", () => {
  assert.equal(formatRupees(12.5), "₹12.50");
  assert.equal(formatRupees(99.5), "₹99.50");
  assert.equal(formatRupees(849), "₹849");
  assert.equal(formatRupees(1250), "₹1,250");
  assert.equal(formatRupees(0.1 + 0.2), "₹0.30");
});

test("discount is never overstated and hidden when below 1%", () => {
  assert.equal(discountPercent(849, 999), 15); // 15.0% -> 15
  assert.equal(discountPercent(99.5, 100), null); // 0.5% -> no badge
  assert.equal(discountPercent(320, 399), 19); // 19.8% -> 19, not 20
  assert.equal(discountPercent(100, 100), null);
  assert.equal(discountPercent(100, null), null);
});
