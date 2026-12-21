import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicBaseUrl } from "@/lib/baseUrl";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { qrDataUrl } from "@/lib/qr";
import { complianceGaps } from "@/lib/compliance";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";

/** Tab title (and the default file name when the standee is saved as a PDF). */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await prisma.store.findUnique({
    where: { slug },
    select: { id: true, name: true, published: true },
  });
  const robots = { index: false, follow: false };
  if (!store) return { title: "Store not found", robots };
  if (!store.published) {
    const session = await getSession();
    if (!session || !(session.isAdmin || session.storeId === store.id)) {
      return { title: "Store not found", robots };
    }
  }
  return { title: `${store.name} — Counter standee`, robots };
}

export default async function StandeePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const store = await prisma.store.findUnique({
    where: { slug },
    include: {
      pharmacists: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { name: true, regNumber: true, photoUrl: true, photoMime: true },
      },
    },
  });
  if (!store) notFound();

  // Drafts are hidden from the public; the signed-in owner and the admin may preview.
  if (!store.published) {
    const session = await getSession();
    if (!session || !(session.isAdmin || session.storeId === store.id)) notFound();
  }

  // Only claim compliance when licence, pharmacist and fresh stock are in place.
  const compliant = complianceGaps(store, store.pharmacists).length === 0;
  const base = publicBaseUrl();
  const publicUrl = `${base}/s/${store.slug}`;
  const qr = await qrDataUrl(publicUrl);

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <div className="no-print mb-6 flex items-center justify-between">
        <a
          href={`/s/${store.slug}`}
          className="text-sm font-semibold text-emerald-600 hover:underline"
        >
          ← Back to store page
        </a>
        <PrintButton />
      </div>

      {/* The printable standee */}
      <div className="mx-auto w-full rounded-3xl border-2 border-slate-900 bg-white p-8 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-emerald-700">
          {compliant ? "UP FSDA Compliant" : "UP FSDA Public Disclosure"}
        </p>
        <h1 className="mt-2 text-2xl font-bold">{store.name}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Scan to view our licence, pharmacist &amp; live medicine stock
        </p>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR code to ${publicUrl}`} className="mx-auto mt-6 h-64 w-64" />

        <p className="mt-6 break-words rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium">
          {publicUrl}
        </p>
        <p className="mt-4 text-xs text-slate-400">
          Displayed at the billing counter as required under Order
          FSDA/OC/2026-27/3208.
        </p>
      </div>

      <p className="no-print mt-6 text-center text-xs text-slate-400">
        Tip: use your browser&apos;s Print dialog and &ldquo;Save as PDF&rdquo; to print
        this standee for your counter.
      </p>
    </main>
  );
}
