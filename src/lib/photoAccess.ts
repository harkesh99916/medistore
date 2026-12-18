import { getSession } from "@/lib/auth";

/**
 * Who may load a store's uploaded images (shop, pharmacist, product photos).
 *
 * Published stores: everyone. Draft stores: hidden from the public (so an image
 * can't be reached by guessing an id), but the store's own signed-in owner and
 * the admin must still see them while the store is being set up — otherwise the
 * dashboard, the admin panel and the owner's draft preview show broken images.
 */
export async function canViewStoreImages(storeId: string, published: boolean): Promise<boolean> {
  if (published) return true;
  const session = await getSession();
  return !!session && (session.isAdmin || session.storeId === storeId);
}

/** Draft images are per-user, so they must never sit in a shared cache. */
export function imageCacheControl(published: boolean): string {
  return published ? "no-cache" : "private, no-cache";
}
