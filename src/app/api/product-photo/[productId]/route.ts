import { prisma } from "@/lib/db";
import { canViewStoreImages } from "@/lib/photoAccess";
import { photoResponse } from "@/lib/photoResponse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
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

  return photoResponse(req, product.imageData, product.imageMime);
}
