import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify, normalizeCustomSlug, transliterateDevanagari, MAX_SLUG_LENGTH } from "./slug";

test("Hindi store names get readable web addresses", () => {
  assert.equal(slugify("शिव मेडिकल स्टोर"), "shiv-medikal-stor");
  assert.equal(slugify("श्री राम मेडिकल"), "shri-ram-medikal");
  assert.equal(slugify("शर्मा फ़ार्मेसी"), "sharma-farmesi");
  assert.equal(slugify("गुप्ता मेडिकल हॉल"), "gupta-medikal-hol");
});

test("English and mixed names", () => {
  assert.equal(slugify("Sunrise Medical"), "sunrise-medical");
  assert.equal(slugify("Shiv मेडिकल"), "shiv-medikal");
  assert.equal(slugify("Café Pharmacy"), "cafe-pharmacy");
  assert.equal(slugify("!!!"), "store");
});

test("Devanagari digits and signs", () => {
  assert.equal(transliterateDevanagari("२४"), "24");
  assert.equal(transliterateDevanagari("हिंद"), "hind");
});

test("long names are capped without a trailing dash", () => {
  const s = slugify("a ".repeat(100));
  assert.ok(s.length <= MAX_SLUG_LENGTH);
  assert.ok(!s.endsWith("-"));
});

test("custom web address", () => {
  assert.equal(normalizeCustomSlug("Shiv Medical"), "shiv-medical");
  assert.equal(normalizeCustomSlug("https://medicare.voraus.in/s/shiv-medical/"), "shiv-medical");
  assert.equal(normalizeCustomSlug("ab"), null);
  assert.equal(normalizeCustomSlug("   "), null);
});

test("reserved subdomain labels are rejected or suffixed", () => {
  for (const r of ["admin", "www", "api", "app", "mail", "cpanel", "webmail"]) {
    assert.equal(normalizeCustomSlug(r), null);
  }
  assert.equal(slugify("App"), "app-store");
  assert.equal(slugify("Admin"), "admin-store");
});
