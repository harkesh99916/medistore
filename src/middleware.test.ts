import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { middleware } from "./middleware";

function run(host: string, path: string): string | null {
  const req = new NextRequest(`https://${host}${path}`, { headers: { host } });
  const res = middleware(req);
  // NextResponse.rewrite sets this header; next() does not.
  const to = res.headers.get("x-middleware-rewrite");
  return to ? new URL(to).pathname : null;
}

test("store subdomain root and standee rewrite to the store", () => {
  assert.equal(run("sunrise-medical.medicare.voraus.in", "/"), "/s/sunrise-medical");
  assert.equal(run("sunrise-medical.medicare.voraus.in", "/standee"), "/s/sunrise-medical/standee");
});

test("other paths on a store subdomain pass through", () => {
  for (const p of ["/login", "/admin", "/dashboard", "/templates", "/robots.txt", "/api/shop-photo/x", "/s/sunrise-medical/standee"]) {
    assert.equal(run("sunrise-medical.medicare.voraus.in", p), null, p);
  }
});

test("apex, www, reserved, nested and foreign hosts are untouched", () => {
  for (const h of ["medicare.voraus.in", "www.medicare.voraus.in", "admin.medicare.voraus.in", "a.b.medicare.voraus.in", "localhost:3000", "evilmedicare.voraus.in"]) {
    assert.equal(run(h, "/"), null, h);
  }
});
