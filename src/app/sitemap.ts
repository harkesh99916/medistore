import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { publicBaseUrl } from "@/lib/baseUrl";

export const dynamic = "force-dynamic";

/** Marketing pages plus every published store, so search engines find them. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = publicBaseUrl();
  const stores = await prisma.store.findMany({
    where: { published: true },
    select: { slug: true, updatedAt: true },
    orderBy: { createdAt: "asc" },
  });
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/templates`, changeFrequency: "monthly", priority: 0.5 },
    ...stores.map((s) => ({
      url: `${base}/s/${s.slug}`,
      lastModified: s.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
