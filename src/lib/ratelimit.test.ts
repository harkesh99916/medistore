import { test } from "node:test";
import assert from "node:assert/strict";
import { clientIpFrom, rateLimit, isRateLimited, recordHit, resetRateLimit } from "./ratelimit";

test("client IP is the proxy-added (rightmost) X-Forwarded-For entry", () => {
  assert.equal(clientIpFrom("203.0.113.9"), "203.0.113.9");
  // A client-forged value on the left must not be used.
  assert.equal(clientIpFrom("1.2.3.4, 203.0.113.9"), "203.0.113.9");
  assert.equal(clientIpFrom("9.9.9.9 , 1.2.3.4,203.0.113.9 "), "203.0.113.9");
  assert.equal(clientIpFrom(""), "unknown");
  assert.equal(clientIpFrom(null), "unknown");
});

test("rateLimit allows up to the limit, then blocks", () => {
  const key = `t:${Math.random()}`;
  for (let i = 0; i < 3; i++) assert.equal(rateLimit(key, 3, 60_000), true);
  assert.equal(rateLimit(key, 3, 60_000), false);
});

test("isRateLimited, recordHit, resetRateLimit and fallback IP work", () => {
  const key = `hit:${Math.random()}`;
  assert.equal(isRateLimited(key, 2), false);
  recordHit(key, 60_000);
  assert.equal(isRateLimited(key, 2), false);
  recordHit(key, 60_000);
  assert.equal(isRateLimited(key, 2), true);
  resetRateLimit(key);
  assert.equal(isRateLimited(key, 2), false);
  assert.equal(clientIpFrom(null, "198.51.100.7"), "198.51.100.7");
});
