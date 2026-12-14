import { test } from "node:test";
import assert from "node:assert/strict";

// TEMPORARY: intentional failure to verify branch protection blocks a failing
// PR from merging. This branch/PR is deleted right after the check.
test("intentional CI failure (branch-protection verification)", () => {
  assert.equal(1, 2);
});
