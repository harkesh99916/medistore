import { test } from "node:test";
import assert from "node:assert/strict";
import { whatsappDigits, telHrefFromPhone } from "./whatsapp";

test("Indian numbers typed without a country code get 91", () => {
  assert.equal(whatsappDigits("98765 43210"), "919876543210");
  assert.equal(whatsappDigits("09876543210"), "919876543210");
  assert.equal(whatsappDigits("098765-43210"), "919876543210");
});

test("numbers that already have a country code are unchanged", () => {
  assert.equal(whatsappDigits("+91 98765 43210"), "919876543210");
  assert.equal(whatsappDigits("919876543210"), "919876543210");
  assert.equal(whatsappDigits("0091 98765 43210"), "919876543210");
  assert.equal(whatsappDigits("+44 7911 123456"), "447911123456");
});

test("empty input stays empty", () => {
  assert.equal(whatsappDigits(""), "");
  assert.equal(whatsappDigits(null), "");
});

test("multi-number strings pick the first valid number; landlines/garbage return empty", () => {
  assert.equal(whatsappDigits("98765 43210 / 91234 56789"), "919876543210");
  assert.equal(whatsappDigits("0562-234567"), "");
  assert.equal(whatsappDigits("N/A"), "");
  assert.equal(whatsappDigits("123"), "");
  assert.equal(telHrefFromPhone("+91 98765 43210 / +91 91234 56789"), "tel:+919876543210");
});
