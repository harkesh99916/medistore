import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Page not found — MediStore Compliance",
  robots: { index: false, follow: false },
};

/** Branded 404 — wrong store links, unpublished stores and mistyped URLs. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-emerald-600">404</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Page not found</h1>
        <p className="mt-4 text-slate-600">
          This link doesn&apos;t lead to a page. If you were looking for a medical store, it may
          have a different web address or isn&apos;t published yet. Please check the link or ask
          the store for its QR code.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Go to home page
          </Link>
          <Link
            href="/templates"
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            See website designs
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
