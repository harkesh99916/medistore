import type { MetadataRoute } from "next";
import { publicBaseUrl } from "@/lib/baseUrl";

/**
 * Keep private and utility pages out of search; everything public (marketing,
 * store pages, standees, and the photo URLs used as link-preview images) stays
 * crawlable.
 */
export default function robots(): MetadataRoute.Robots {
  const base = publicBaseUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/dashboard", "/account", "/login", "/api/medicines", "/api/cron"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
