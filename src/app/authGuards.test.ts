import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Next.js can skip a shared layout on in-app navigation requests, so an auth
// check that lives only in a layout can be bypassed. Every protected page must
// check auth itself.
function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return pages(p);
    return name === "page.tsx" ? [p] : [];
  });
}

const root = join(process.cwd(), "src", "app");

test("every admin page calls requireAdmin() itself", () => {
  for (const p of pages(join(root, "admin"))) {
    assert.match(readFileSync(p, "utf8"), /await requireAdmin\(\)/, p);
  }
});

test("every dashboard page calls requireStoreOwner() itself", () => {
  for (const p of pages(join(root, "dashboard"))) {
    assert.match(readFileSync(p, "utf8"), /await requireStoreOwner\(\)/, p);
  }
});

test("every account page checks the session itself", () => {
  for (const p of pages(join(root, "account"))) {
    assert.match(readFileSync(p, "utf8"), /await getSession\(\)|await requireAdmin\(\)|await requireStoreOwner\(\)/, p);
  }
});
