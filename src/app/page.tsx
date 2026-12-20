import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TEMPLATES } from "@/app/s/[slug]/templates";
import { contactChannels, hasAnyContact } from "@/lib/contact";
import { findExampleStoreSlug } from "@/lib/demoSample";

export const dynamic = "force-dynamic";

const FEATURES: [string, string][] = [
  ["Public compliance page", "Your licence, licence holder and registered pharmacist, published exactly as the UP FSDA requires."],
  ["Weekly stock proof", "Upload your stock; the page stamps the last-updated date inspectors look for."],
  ["Counter QR standee", "A print-ready QR poster for your billing counter that opens your page."],
  ["Product showcase", "List your retail products by category with selling prices — not just the medicine register."],
  [`${TEMPLATES.length} website designs`, "Pick a design that looks like a real pharmacy website, switchable any time."],
  ["We set it up for you", "You don't build anything — we create and publish your site; you just keep stock current."],
];

const STEPS: [string, string][] = [
  ["1. Contact us", "Message us on WhatsApp with your pharmacy name and licence details."],
  ["2. We build & publish", "We create your website, add your details and hand you a login."],
  ["3. Keep stock updated", "Log in weekly to refresh stock — the page shows your compliance is current."],
];

export default async function HomePage() {
  const contact = contactChannels();
  const hasContact = hasAnyContact(contact);
  const exampleSlug = await findExampleStoreSlug();
  const exampleHref = exampleSlug ? `/s/${exampleSlug}` : "/templates/preview/classic";

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      {/* HERO — dark, distinct from the clean store templates */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6 py-20 lg:py-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-emerald-300 backdrop-blur">
            UP FSDA Compliance · Order FSDA/OC/2026-27/3208
          </span>
          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            A compliant website for your medical store —{" "}
            <span className="text-emerald-400">done for you.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-slate-300">
            Every retail and hospital pharmacy in Uttar Pradesh must publish its
            licence, pharmacist and weekly stock online, with a QR code at the
            counter. We build, host and manage that for you — so you stay
            inspection-ready without touching code.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#pricing"
              className="rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Get your website — ₹500/mo
            </a>
            <Link
              href={exampleHref}
              className="rounded-lg border border-white/20 px-6 py-3 font-semibold text-white hover:bg-white/10"
            >
              See a live example →
            </Link>
            <Link href="/templates" className="px-2 py-3 font-semibold text-emerald-300 hover:underline">
              View designs
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
        <h2 className="text-center text-3xl font-bold text-slate-900">Everything you need to stay compliant</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
          One monthly price covers the whole thing — the public page, the QR
          standee, and the dashboard your staff use to keep stock fresh.
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl text-emerald-600">
                ✓
              </div>
              <h3 className="mt-4 font-semibold text-slate-800">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="scroll-mt-20 border-y border-slate-100 bg-slate-50">
        <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <h2 className="text-center text-3xl font-bold text-slate-900">Simple pricing</h2>
          <div className="mx-auto mt-10 max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
              Full service
            </div>
            <div className="mt-3 flex items-end gap-1">
              <span className="text-5xl font-extrabold text-slate-900">₹500</span>
              <span className="mb-1 text-slate-500">/ month</span>
            </div>
            <p className="mt-2 text-sm text-slate-500">Everything included. No setup fee. Cancel anytime.</p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                "FSDA-compliant public website + hosting",
                "QR standee for your billing counter",
                "Staff dashboard for weekly stock updates",
                "Product catalog with selling prices",
                "We build and publish it for you",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <a
              href="#contact"
              className="mt-8 block rounded-lg bg-emerald-600 px-5 py-3 text-center font-semibold text-white hover:bg-emerald-700"
            >
              Get started
            </a>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
        <h2 className="text-center text-3xl font-bold text-slate-900">How it works</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {STEPS.map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-slate-200 p-6">
              <h3 className="font-bold text-emerald-700">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="scroll-mt-20 bg-slate-950 text-white">
        <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold">Ready to get started?</h2>
            <p className="mt-3 text-slate-300">
              Reach out and we&apos;ll set up your pharmacy&apos;s compliant website.
            </p>
            {hasContact ? (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                {contact.whatsapp && (
                  <a
                    href={contact.whatsapp}
                    target="_blank"
                    className="rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    Chat on WhatsApp
                  </a>
                )}
                {contact.phone && (
                  <a
                    href={contact.phone}
                    className="rounded-lg border border-white/20 px-6 py-3 font-semibold text-white hover:bg-white/10"
                  >
                    Call {contact.phoneLabel}
                  </a>
                )}
                {contact.email && (
                  <a
                    href={contact.email}
                    className="rounded-lg border border-white/20 px-6 py-3 font-semibold text-white hover:bg-white/10"
                  >
                    {contact.emailLabel}
                  </a>
                )}
              </div>
            ) : (
              <p className="mt-8 text-sm text-slate-400">
                Contact options are being set up — please check back shortly.
              </p>
            )}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
