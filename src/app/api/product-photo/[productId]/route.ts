import { prisma } from "@/lib/db";
import { isAllowedPhotoMime } from "@/lib/photo";
import { canViewStoreImages, imageCacheControl } from "@/lib/photoAccess";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  const { productId } = await params;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { imageData: true, imageMime: true, storeId: true, store: { select: { published: true } } },
  });

  // Published: public. Draft: only its signed-in owner or the admin (see photoAccess).
  if (
    !product?.store ||
    !product.imageData ||
    !product.imageMime ||
    !(await canViewStoreImages(product.storeId, product.store.published))
  ) {
    return new Response("Not found", { status: 404 });
  }

  // Never serve a non-raster type as itself (defends against legacy/SVG rows).
  const contentType = isAllowedPhotoMime(product.imageMime)
    ? product.imageMime
    : "application/octet-stream";

  const body = new Uint8Array(product.imageData);
  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      // Defence in depth: stop any active content from running or being sniffed.
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      // The public page cache-busts with ?v=<updatedAt>, so the bare URL must not
      // serve a stale/removed image — always revalidate.
      "Cache-Control": imageCacheControl(product.store.published),
    },
  });
}
