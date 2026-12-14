import { prisma } from "@/lib/db";
import { isAllowedPhotoMime } from "@/lib/photo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ storeId: string }> },
) {
  const { storeId } = await params;

  const pharmacist = await prisma.pharmacist.findUnique({
    where: { storeId },
    select: { photoData: true, photoMime: true, store: { select: { published: true } } },
  });

  // Only serve photos for published stores — a draft store's photo must not be
  // reachable by guessing its storeId (matches the public page's published gate).
  if (!pharmacist?.store?.published || !pharmacist.photoData || !pharmacist.photoMime) {
    return new Response("Not found", { status: 404 });
  }

  // Never serve a non-raster type as itself (defends against legacy/SVG rows).
  const contentType = isAllowedPhotoMime(pharmacist.photoMime)
    ? pharmacist.photoMime
    : "application/octet-stream";

  const body = new Uint8Array(pharmacist.photoData);
  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      // Defence in depth: stop any active content from running or being sniffed.
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      // The public page cache-busts with ?v=<updatedAt>, so the bare URL must not
      // serve a stale/removed photo — always revalidate.
      "Cache-Control": "no-cache",
    },
  });
}
