import { prisma } from "@/lib/db";
import { canViewStoreImages } from "@/lib/photoAccess";
import { photoResponse } from "@/lib/photoResponse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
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

  return photoResponse(req, store.shopImageData, store.shopImageMime);
}
