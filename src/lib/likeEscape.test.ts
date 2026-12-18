import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeLike } from "./likeEscape";

test("escapeLike escapes LIKE wildcards and backslash", () => {
  assert.equal(escapeLike("dolo"), "dolo");
  assert.equal(escapeLike("%"), "\\%");
  assert.equal(escapeLike("a_c"), "a\\_c");
  assert.equal(escapeLike("5% w\\v"), "5\\% w\\\\v");
});
