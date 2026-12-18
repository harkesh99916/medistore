import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { escapeLike } from "@/lib/likeEscape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TAKE = 20;
const select = {
  id: true, name: true, manufacturer: true, brand: true, generic: true, mrp: true, packForm: true, unit: true,
} satisfies Prisma.MedicineSelect;

/**
 * Catalogue search for "Add medicines" (~240k rows).
 *
 * A "contains" search can't use an index, so every keystroke used to scan the
 * whole table (~0.75 s for uncommon terms) on the shared database. Now:
 *  1. names, brands and salts that START WITH the text — index lookups;
 *  2. only if that finds too few, a "contains" search on the name, and only
 *     for 4+ characters.
 * Queries are 2–60 characters and rate-limited per user.
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "unauthorized" }, { status: 401 });

  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 60);
  if (q.length < 2) return Response.json({ medicines: [] });
  if (!rateLimit(`medsearch:${session.userId}`, 120, 60_000)) {
    return Response.json({ error: "slow down", medicines: [] }, { status: 429 });
  }

  const like = escapeLike(q); // "%" / "_" must match literally, not as wildcards
  const [byName, byBrand, byGeneric] = await Promise.all([
    prisma.medicine.findMany({ where: { name: { startsWith: like } }, orderBy: { name: "asc" }, take: TAKE, select }),
    prisma.medicine.findMany({ where: { brand: { startsWith: like } }, orderBy: { name: "asc" }, take: TAKE, select }),
    prisma.medicine.findMany({ where: { generic: { startsWith: like } }, orderBy: { name: "asc" }, take: TAKE, select }),
  ]);

  const seen = new Set<string>();
  const medicines = [...byName, ...byBrand, ...byGeneric].filter((m) => !seen.has(m.id) && seen.add(m.id));

  if (medicines.length < 5 && q.length >= 4) {
    const more = await prisma.medicine.findMany({
      where: { name: { contains: like }, id: { notIn: [...seen] } },
      orderBy: { name: "asc" },
      take: TAKE - medicines.length,
      select,
    });
    medicines.push(...more);
  }

  return Response.json({ medicines: medicines.slice(0, TAKE) });
}
