import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "unauthorized" }, { status: 401 });

  const q = (new URL(req.url).searchParams.get("q") || "").trim();

  const medicines = await prisma.medicine.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q } },
            { brand: { contains: q } },
            { generic: { contains: q } },
            { manufacturer: { contains: q } },
          ],
        }
      : {},
    orderBy: { name: "asc" },
    take: 20,
  });

  return Response.json({ medicines });
}
