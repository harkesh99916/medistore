import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isTemplateKey, renderTemplate } from "@/app/s/[slug]/templates";
import { DEMO_TEMPLATE_DATA } from "@/lib/demoSample";

export const metadata: Metadata = {
  title: "Design preview — MediStore Compliance",
  robots: { index: false, follow: false },
};

/**
 * Static sample preview for each website design, used when no published live
 * example store (like `sunrise-medical`) exists in the database.
 */
export default async function TemplateSamplePreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ template: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { template } = await params;
  const { preview } = await searchParams;
  if (!isTemplateKey(template)) notFound();

  return (
    <div className="min-h-screen overflow-x-clip bg-white">
      {renderTemplate(template, { ...DEMO_TEMPLATE_DATA, preview: preview === "1" })}
    </div>
  );
}
