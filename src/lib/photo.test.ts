import { test } from "node:test";
import assert from "node:assert/strict";
import { checkExternalImageUrl, hasPharmacistPhoto, pharmacistPhotoSrc, usableImageUrl } from "./photo";

test("only full https image links are accepted", () => {
  assert.deepEqual(checkExternalImageUrl(""), { ok: true, url: null });
  assert.deepEqual(checkExternalImageUrl(" https://cdn.example.com/me.jpg "), { ok: true, url: "https://cdn.example.com/me.jpg" });
  assert.equal(checkExternalImageUrl("www.example.com/me.jpg").ok, false);
  assert.equal(checkExternalImageUrl("http://example.com/me.jpg").ok, false);
  assert.equal(checkExternalImageUrl("hello").ok, false);
  assert.equal(checkExternalImageUrl("javascript:alert(1)").ok, false);
  assert.deepEqual(checkExternalImageUrl("https://drive.google.com/file/d/abc/view"), { ok: false, reason: "sharepage" });
});

test("a broken stored link doesn't count as a pharmacist photo", () => {
  assert.equal(hasPharmacistPhoto({ photoMime: null, photoUrl: "hello" }), false);
  assert.equal(pharmacistPhotoSrc("s", { photoMime: null, photoUrl: "www.x.com/a.jpg" }), null);
  assert.equal(hasPharmacistPhoto({ photoMime: null, photoUrl: "https://cdn.example.com/a.jpg" }), true);
  assert.equal(hasPharmacistPhoto({ photoMime: "image/jpeg", photoUrl: null }), true);
});

test("pharmacistPhotoSrc uses per-pharmacist endpoint when id is provided", () => {
  assert.equal(
    pharmacistPhotoSrc("s1", { id: "p1", photoMime: "image/jpeg", photoUrl: null }, 123),
    "/api/pharmacist-photo/p1?v=123",
  );
  assert.equal(
    pharmacistPhotoSrc("s1", { photoMime: "image/jpeg", photoUrl: null }, 123),
    "/api/photo/s1?v=123",
  );
});

test("usableImageUrl filters non-https and share-page URLs", () => {
  assert.equal(usableImageUrl("http://x.com/a.jpg"), null);
  assert.equal(usableImageUrl("https://drive.google.com/file/d/abc/view"), null);
  assert.equal(usableImageUrl("https://cdn.example.com/a.jpg"), "https://cdn.example.com/a.jpg");
});
