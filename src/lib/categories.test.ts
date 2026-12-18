import { test } from "node:test";
import assert from "node:assert/strict";
import { unifyCategories, matchCategory } from "./categories";

test("categories differing only by case/spaces are one group", () => {
  const out = unifyCategories([
    { id: 1, category: "Joint Pain" },
    { id: 2, category: "joint  pain" },
    { id: 3, category: "Skin Care" },
  ]);
  assert.deepEqual(out.map((p) => p.category), ["Joint Pain", "Joint Pain", "Skin Care"]);
});

test("new products reuse the existing spelling", () => {
  assert.equal(matchCategory("joint pain ", ["Joint Pain", "Skin Care"]), "Joint Pain");
  assert.equal(matchCategory("  Baby  Care", ["Joint Pain"]), "Baby Care");
});
