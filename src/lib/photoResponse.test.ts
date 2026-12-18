import { test } from "node:test";
import assert from "node:assert/strict";
import { photoResponse } from "./photoResponse";

const img = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);

test("versioned photo URLs are cached by the browser for a year, never by a CDN", () => {
  const r = photoResponse(new Request("https://x/api/photo/s1?v=123"), img, "image/jpeg");
  assert.equal(r.headers.get("cache-control"), "private, max-age=31536000, immutable");
  assert.equal(r.headers.get("content-type"), "image/jpeg");
  assert.ok(r.headers.get("etag"));
});

test("unversioned URLs revalidate, and a matching ETag gets an empty 304", async () => {
  const first = photoResponse(new Request("https://x/api/photo/s1"), img, "image/jpeg");
  assert.equal(first.headers.get("cache-control"), "private, no-cache");
  const etag = first.headers.get("etag")!;
  const again = photoResponse(new Request("https://x/api/photo/s1", { headers: { "If-None-Match": etag } }), img, "image/jpeg");
  assert.equal(again.status, 304);
  assert.equal((await again.arrayBuffer()).byteLength, 0);
});

test("non-raster types are never served as themselves", () => {
  const r = photoResponse(new Request("https://x/api/photo/s1"), img, "image/svg+xml");
  assert.equal(r.headers.get("content-type"), "application/octet-stream");
  assert.match(r.headers.get("content-security-policy")!, /sandbox/);
});
