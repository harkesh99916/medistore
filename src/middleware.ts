import { NextResponse, type NextRequest } from "next/server";

/**
 * Host-based routing for per-store subdomains.
 *
 * Stores are served from the shared app at `/s/<slug>`. When a store is also
 * given its own subdomain in hPanel (e.g. `sunrise.medicare.voraus.in`, pointed
 * at this same app), this middleware rewrites that host to the matching store
 * path. The subdomain label must equal the store's slug.
 *
 * This is a pure string rewrite — no DB lookup here (middleware runs on the Edge
 * runtime and cannot use Prisma). Unknown labels fall through to `/s/<label>`,
 * which 404s if no such store exists.
 *
 * The apex host (and `www.`) keeps serving the marketing site untouched, and any
 * other host (localhost, preview builds, custom domains) is left alone.
 */

// The production apex this app is deployed under. Override per environment if needed.
const APEX = (process.env.NEXT_PUBLIC_APEX_HOST ?? "medicare.voraus.in").toLowerCase();

// Subdomain labels that must never be treated as a store slug.
const RESERVED = new Set(["www", "admin", "api", "app", "mail", "cpanel", "webmail"]);

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();

  // Only the production apex and its direct subdomains are in scope.
  if (!host.endsWith(`.${APEX}`)) return NextResponse.next();

  const label = host.slice(0, host.length - APEX.length - 1);

  // Skip the apex itself (empty label), multi-level hosts, and reserved names.
  if (!label || label.includes(".") || RESERVED.has(label)) {
    return NextResponse.next();
  }

  const url = req.nextUrl;

  // Leave framework assets, API routes, and already-store paths untouched so
  // images (/api/shop-photo/...) and sub-pages resolve normally on the subdomain.
  if (
    url.pathname.startsWith("/_next") ||
    url.pathname.startsWith("/api") ||
    url.pathname.startsWith("/s/") ||
    url.pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const rewritten = url.clone();
  const rest = url.pathname === "/" ? "" : url.pathname;
  rewritten.pathname = `/s/${label}${rest}`;
  return NextResponse.rewrite(rewritten);
}

export const config = {
  // Run on everything except static files; the body re-checks host and path.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
