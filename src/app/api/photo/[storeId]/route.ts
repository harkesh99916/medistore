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

  const pharmacist = await prisma.pharmacist.findUnique({
    where: { storeId },
    select: { photoData: true, photoMime: true, store: { select: { published: true } } },
  });

  // Published: public. Draft: only its signed-in owner or the admin (see photoAccess).
  if (
    !pharmacist?.store ||
    !pharmacist.photoData ||
    !pharmacist.photoMime ||
    !(await canViewStoreImages(storeId, pharmacist.store.published))
  ) {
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
      "Cache-Control": imageCacheControl(pharmacist.store.published),
    },
  });
}
