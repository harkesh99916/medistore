import { prisma } from "@/lib/db";
import { isAllowedPhotoMime } from "@/lib/photo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  const { productId } = await params;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { imageData: true, imageMime: true, store: { select: { published: true } } },
  });

  // Only serve images for published stores — a draft store's product image must
  // not be reachable by guessing its id (matches the public page's published gate).
  if (!product?.store?.published || !product.imageData || !product.imageMime) {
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
      "Cache-Control": "no-cache",
    },
  });
}
