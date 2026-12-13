import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Website designs — MediStore Compliance",
  description:
    "Browse the public-page designs for your FSDA-compliant medical store website: Classic, Modern, Minimal, Bold and Clinical.",
};

// The seeded demo store used for every live preview.
const DEMO_SLUG = "sunrise-medical";

const TEMPLATES: { key: string; label: string; description: string }[] = [
  { key: "classic", label: "Classic", description: "Clean white cards with emerald accents — the safe, professional default." },
  { key: "modern", label: "Modern", description: "Gradient header and soft rounded cards for a friendly, current look." },
  { key: "minimal", label: "Minimal", description: "Lots of whitespace and thin dividers — understated and typographic." },
  { key: "bold", label: "Bold", description: "Dark, high-contrast header band and large type that stands out." },
  { key: "clinical", label: "Clinical", description: "A blue medical/form style with a dense, striped stock register." },
];

export default function TemplatesGalleryPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
              M
            </span>
            <span className="text-lg font-bold tracking-tight">
              MediStore
              <span className="ml-1 font-normal text-slate-400">Compliance</span>
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link href="/login" className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
              Log in
            </Link>
            <Link href="/signup" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
              Create website
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
            5 designs • pick one in 10 seconds
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight">Choose your website design</h1>
          <p className="mt-3 text-lg text-slate-600">
            Every design shows the same FSDA-required details — licence, pharmacist
            and weekly stock — just styled differently. The previews below are live,
            using a sample store. You can switch designs anytime from your dashboard.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          {TEMPLATES.map((tpl) => {
            const previewUrl = `/s/${DEMO_SLUG}?t=${tpl.key}`;
            return (
              <div
                key={tpl.key}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                {/* browser chrome */}
                <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 truncate text-xs text-slate-400">
                    medicare.voraus.in/s/your-store
                  </span>
                </div>

                {/* live preview (non-interactive); click-through overlay opens full page */}
                <div className="relative h-80 overflow-hidden bg-white">
                  <iframe
                    src={previewUrl}
                    title={`${tpl.label} design preview`}
                    loading="lazy"
                    tabIndex={-1}
                    className="pointer-events-none h-[1066px] w-[150%] origin-top-left scale-[0.666] border-0"
                  />
                  <Link
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open full ${tpl.label} preview`}
                    className="absolute inset-0"
                  />
                </div>

                {/* info */}
                <div className="flex items-start justify-between gap-4 p-5">
                  <div>
                    <h2 className="text-lg font-bold">{tpl.label}</h2>
                    <p className="mt-1 text-sm text-slate-500">{tpl.description}</p>
                  </div>
                  <Link
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Full preview ↗
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-14 rounded-2xl bg-emerald-600 px-8 py-10 text-center text-white">
          <h2 className="text-2xl font-bold">Ready to publish your store page?</h2>
          <p className="mx-auto mt-2 max-w-xl text-emerald-50">
            Create your website, enter your licence and pharmacist details, upload
            your stock, and pick any of these designs — all in about 10 minutes.
          </p>
          <Link
            href="/signup"
            className="mt-6 inline-block rounded-lg bg-white px-6 py-3 font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            Create my store website
          </Link>
        </div>

        <p className="mt-10 text-xs text-slate-400">
          This is an independent compliance tool and is not an official FSDA /
          Government of Uttar Pradesh portal. Verify exact requirements with your
          district Drug Inspector.
        </p>
      </main>
    </div>
  );
}
