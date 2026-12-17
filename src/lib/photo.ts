export type PharmacistPhotoInfo = {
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

export function hasPharmacistPhoto(p: PharmacistPhotoInfo | null | undefined): boolean {
  if (!p) return false;
  return !!p.photoMime || !!(p.photoUrl && p.photoUrl.trim());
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
    return `/api/photo/${storeId}${version ? `?v=${version}` : ""}`;
  }
  if (p.photoUrl && p.photoUrl.trim()) return p.photoUrl.trim();
  return null;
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
  if (s.shopImageUrl && s.shopImageUrl.trim()) return s.shopImageUrl.trim();
  return null;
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
  if (p.imageUrl && p.imageUrl.trim()) return p.imageUrl.trim();
  return null;
}
