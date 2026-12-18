import { createHash } from "node:crypto";
import { isAllowedPhotoMime } from "@/lib/photo";

/**
 * Response for an uploaded image (shop, pharmacist or product photo).
 *
 * Pages link to these with `?v=<updatedAt>`, and the version changes whenever
 * the image may have changed, so a versioned URL can be cached by the browser
 * for a year. Caching is `private` (browser only, never the CDN), so an image
 * of a store that is later unpublished can't linger in a shared cache. Every
 * response carries an ETag, so even unversioned requests revalidate with a
 * tiny 304 instead of re-downloading the whole image.
 */
export function photoResponse(req: Request, data: Uint8Array, mime: string | null): Response {
  const etag = `"${createHash("sha1").update(data).digest("base64url")}"`;
  const versioned = new URL(req.url).searchParams.has("v");
  const headers: Record<string, string> = {
    "Content-Type": isAllowedPhotoMime(mime) ? mime! : "application/octet-stream",
    // Defence in depth: stop any active content from running or being sniffed.
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": versioned ? "private, max-age=31536000, immutable" : "private, no-cache",
    ETag: etag,
  };

  const inm = req.headers.get("if-none-match");
  if (inm && inm.split(",").some((t) => t.trim().replace(/^W\//, "") === etag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(new Uint8Array(data), { headers });
}
