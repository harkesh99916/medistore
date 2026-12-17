import { prisma } from "@/lib/db";
import { isAllowedPhotoMime } from "@/lib/photo";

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

  // Only serve images for published stores — a draft store's shop photo must not
  // be reachable by guessing its storeId (matches the public page's published gate).
  if (!store?.published || !store.shopImageData || !store.shopImageMime) {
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
      "Cache-Control": "no-cache",
    },
  });
}
