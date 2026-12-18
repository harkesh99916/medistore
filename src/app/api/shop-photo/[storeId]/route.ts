import { prisma } from "@/lib/db";
import { isAllowedPhotoMime } from "@/lib/photo";
import { canViewStoreImages, imageCacheControl } from "@/lib/photoAccess";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ storeId: string }> },
) {
  const { storeId } = await params;

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { shopImageData: true, shopImageMime: true, published: true },
  });

  // Published: public. Draft: only its signed-in owner or the admin (see photoAccess).
  if (!store || !store.shopImageData || !store.shopImageMime || !(await canViewStoreImages(storeId, store.published))) {
    return new Response("Not found", { status: 404 });
  }

  const contentType = isAllowedPhotoMime(store.shopImageMime)
    ? store.shopImageMime
    : "application/octet-stream";

  const body = new Uint8Array(store.shopImageData);
  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": imageCacheControl(store.published),
    },
  });
}
