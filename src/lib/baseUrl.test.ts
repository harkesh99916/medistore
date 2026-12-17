import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeBaseUrl } from "./baseUrl";

const FB = "https://fallback.example";

test("accepts a bare origin and strips a trailing slash", () => {
  assert.equal(normalizeBaseUrl("https://medicare.voraus.in", FB), "https://medicare.voraus.in");
  assert.equal(normalizeBaseUrl("https://medicare.voraus.in/", FB), "https://medicare.voraus.in");
  assert.equal(normalizeBaseUrl("'https://medicare.voraus.in'", FB), "https://medicare.voraus.in");
  assert.equal(normalizeBaseUrl("http://localhost:3000", FB), "http://localhost:3000");
});

test("rejects two .env lines run together (the leaked-email bug)", () => {
  assert.equal(
    normalizeBaseUrl("https://medicare.voraus.inADMIN_EMAIL=someone@gmail.com", FB),
    FB,
  );
});

test("rejects paths, credentials, non-http schemes and empty values", () => {
  assert.equal(normalizeBaseUrl("https://medicare.voraus.in/s/x", FB), FB);
  assert.equal(normalizeBaseUrl("https://user:pw@medicare.voraus.in", FB), FB);
  assert.equal(normalizeBaseUrl("javascript:alert(1)", FB), FB);
  assert.equal(normalizeBaseUrl("", FB), FB);
  assert.equal(normalizeBaseUrl(undefined, FB), FB);
});
