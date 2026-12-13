import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
        UP FSDA Compliance • Order FSDA/OC/2026-27/3208
      </span>
      <h1 className="mt-6 text-4xl font-bold tracking-tight">
        FSDA-compliant websites for medical stores
      </h1>
      <p className="mt-4 text-lg text-slate-600">
        Every retail and hospital pharmacy in Uttar Pradesh must publish a public
        website with its licence, pharmacist and weekly stock details, plus a QR
        code at the billing counter. We make that a 10-minute, done-for-you task.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/signup"
          className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700"
        >
          Create my store website
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold hover:bg-slate-100"
        >
          Log in
        </Link>
        <Link
          href="/s/sunrise-medical"
          className="rounded-lg px-5 py-3 font-semibold text-emerald-700 hover:underline"
        >
          See a live example →
        </Link>
      </div>

      <div className="mt-14 grid gap-6 sm:grid-cols-3">
        {[
          ["Publish in minutes", "Enter licence + pharmacist details, upload stock, publish."],
          ["Weekly stock proof", "Upload a CSV; the public page stamps the last-updated date inspectors look for."],
          ["Counter QR standee", "Download a print-ready QR poster for your billing counter."],
        ].map(([title, body]) => (
          <div key={title} className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-2 text-sm text-slate-600">{body}</p>
          </div>
        ))}
      </div>

      <p className="mt-12 text-xs text-slate-400">
        This is an independent compliance tool and is not an official FSDA / Government
        of Uttar Pradesh portal. Stores are responsible for the accuracy of their
        published data. Verify exact requirements with your district Drug Inspector.
      </p>
    </main>
  );
}
