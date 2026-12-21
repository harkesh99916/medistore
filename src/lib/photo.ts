export type PharmacistPhotoInfo = {
  id?: string;
  photoMime: string | null;
  photoUrl: string | null;
};

export const MAX_PHOTO_BYTES = 2_000_000; // 2 MB

// Raster image types only. SVG is deliberately excluded: it can carry <script>
// and would execute as same-origin content when served from /api/photo.
export const ALLOWED_PHOTO_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export function isAllowedPhotoMime(mime: string | null | undefined): boolean {
  return !!mime && ALLOWED_PHOTO_MIMES.includes(mime.toLowerCase());
}

// Share pages from these hosts are web pages, not images — they never display
// in an <img>, so a pasted "view" link would leave a broken photo.
const SHARE_PAGE_HOSTS = [
  "drive.google.com",
  "docs.google.com",
  "photos.google.com",
  "photos.app.goo.gl",
  "1drv.ms",
  "onedrive.live.com",
  "www.dropbox.com",
  "dropbox.com",
];

/**
 * Check a pasted external image link. Only full https:// addresses work on the
 * (https) site: "www.x.com/a.jpg" would be read as a page on our own site, and
 * http:// images can be blocked as mixed content.
 */
export function checkExternalImageUrl(
  input: string | null | undefined,
): { ok: true; url: string | null } | { ok: false; reason: "invalid" | "sharepage" } {
  const raw = (input ?? "").trim();
  if (!raw) return { ok: true, url: null };
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (u.protocol !== "https:" || !u.hostname.includes(".")) return { ok: false, reason: "invalid" };
  if (SHARE_PAGE_HOSTS.includes(u.hostname.toLowerCase())) return { ok: false, reason: "sharepage" };
  return { ok: true, url: u.toString() };
}

/** A stored external link only if it can actually display (older rows may not). */
export function usableImageUrl(url: string | null | undefined): string | null {
  const r = checkExternalImageUrl(url);
  return r.ok ? r.url : null;
}

export function hasPharmacistPhoto(p: PharmacistPhotoInfo | null | undefined): boolean {
  if (!p) return false;
  return !!p.photoMime || !!usableImageUrl(p.photoUrl);
}

/**
 * Resolve the <img src> for a pharmacist photo. An uploaded image (served from
 * the DB via the API route) takes precedence over a pasted external URL.
 * `version` busts the browser cache after an update.
 */
export function pharmacistPhotoSrc(
  storeId: string,
  p: PharmacistPhotoInfo | null | undefined,
  version?: number,
): string | null {
  if (!p) return null;
  if (p.photoMime) {
    const base = p.id ? `/api/pharmacist-photo/${p.id}` : `/api/photo/${storeId}`;
    return `${base}${version ? `?v=${version}` : ""}`;
  }
  return usableImageUrl(p.photoUrl);
}

export type ShopImageInfo = {
  shopImageMime: string | null;
  shopImageUrl: string | null;
};

/**
 * Resolve the <img src> for a store's storefront/shop cover photo. An uploaded
 * image (served via /api/shop-photo) takes precedence over a pasted external URL.
 */
export function shopImageSrc(
  storeId: string,
  s: ShopImageInfo | null | undefined,
  version?: number,
): string | null {
  if (!s) return null;
  if (s.shopImageMime) {
    return `/api/shop-photo/${storeId}${version ? `?v=${version}` : ""}`;
  }
  return usableImageUrl(s.shopImageUrl);
}

export type ProductImageInfo = {
  imageMime: string | null;
  imageUrl: string | null;
};

/**
 * Resolve the <img src> for a product image. An uploaded image (served from the
 * DB via /api/product-photo) takes precedence over a pasted external URL.
 * `version` busts the browser cache after an update.
 */
export function productPhotoSrc(
  productId: string,
  p: ProductImageInfo | null | undefined,
  version?: number,
): string | null {
  if (!p) return null;
  if (p.imageMime) {
    return `/api/product-photo/${productId}${version ? `?v=${version}` : ""}`;
  }
  return usableImageUrl(p.imageUrl);
}
