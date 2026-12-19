import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionStillValid } from "./auth";

test("sessions issued before a password change are rejected", () => {
  const changed = new Date("2026-12-18T12:00:00.700Z");
  const sec = (iso: string) => Math.floor(Date.parse(iso) / 1000);
  assert.equal(sessionStillValid(sec("2026-12-11T09:00:00Z"), changed), false); // old device
  assert.equal(sessionStillValid(sec("2026-12-18T11:59:59Z"), changed), false);
  assert.equal(sessionStillValid(sec("2026-12-18T12:00:00.900Z"), changed), true); // re-issued right after
  assert.equal(sessionStillValid(sec("2026-12-18T12:05:00Z"), changed), true); // new login
});

test("users who never changed their password keep their sessions", () => {
  assert.equal(sessionStillValid(0, null), true);
});

import { authSecretProblem } from "./auth";

test("weak or placeholder AUTH_SECRET values are refused", () => {
  assert.notEqual(authSecretProblem(undefined), null);
  assert.notEqual(authSecretProblem("change-me"), null);
  assert.notEqual(authSecretProblem("short-secret"), null);
  assert.equal(authSecretProblem("x".repeat(64)), null);
});
