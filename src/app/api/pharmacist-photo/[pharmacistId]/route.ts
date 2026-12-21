import { prisma } from "@/lib/db";
import { canViewStoreImages } from "@/lib/photoAccess";
import { photoResponse } from "@/lib/photoResponse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ pharmacistId: string }> },
) {
  const { pharmacistId } = await params;

  const pharmacist = await prisma.pharmacist.findUnique({
    where: { id: pharmacistId },
    select: {
      storeId: true,
      photoData: true,
      photoMime: true,
      store: { select: { published: true } },
    },
  });

  // Published: public. Draft: only its signed-in owner or the admin (see photoAccess).
  if (
    !pharmacist?.store ||
    !pharmacist.photoData ||
    !pharmacist.photoMime ||
    !(await canViewStoreImages(pharmacist.storeId, pharmacist.store.published))
  ) {
    return new Response("Not found", { status: 404 });
  }

  return photoResponse(req, pharmacist.photoData, pharmacist.photoMime);
}
