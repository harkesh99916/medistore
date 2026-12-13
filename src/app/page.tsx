import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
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
            <Link
              href="/templates"
              className="hidden rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:inline-block"
            >
              Designs
            </Link>
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Create website
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto max-w-6xl px-6 py-12 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {/* Left: copy */}
          <div>
            <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
              UP FSDA Compliance • Order FSDA/OC/2026-27/3208
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">
              FSDA-compliant websites for medical stores
            </h1>
            <p className="mt-5 text-lg text-slate-600">
              Every retail and hospital pharmacy in Uttar Pradesh must publish a
              public website with its licence, pharmacist and weekly stock
              details, plus a QR code at the billing counter. We make that a
              10-minute, done-for-you task.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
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
                className="px-2 py-3 font-semibold text-emerald-700 hover:underline"
              >
                See a live example →
              </Link>
            </div>
          </div>

          {/* Right: public-page preview mockup */}
          <div className="relative">
            <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-emerald-200/30 blur-2xl" />
            <div className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
                    Public compliance page
                  </div>
                  <div className="mt-1 text-lg font-bold">Sunrise Medical Store</div>
                  <div className="text-sm text-slate-500">Lucknow, Uttar Pradesh</div>
                </div>
                {/* QR placeholder */}
                <div className="grid grid-cols-4 grid-rows-4 gap-0.5 rounded-md border border-slate-200 p-1.5">
                  {[...Array(16)].map((_, i) => (
                    <span
                      key={i}
                      className={`h-2.5 w-2.5 rounded-[2px] ${
                        [0, 1, 2, 4, 6, 8, 11, 12, 13, 15].includes(i)
                          ? "bg-slate-900"
                          : "bg-slate-100"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                {[
                  ["Drug licence no.", "UP/LKO/20B-21B/2024/1183"],
                  ["Pharmacist", "Reg. UP-PH-48217"],
                  ["Stock updated", "Today"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                  >
                    <span className="text-slate-500">{label}</span>
                    <span className="font-semibold text-slate-800">{value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">
                  ✓
                </span>
                All compliance requirements met
              </div>
            </div>
          </div>
        </div>

        {/* Feature cards */}
        <div className="mt-20 grid gap-6 sm:grid-cols-3">
          {[
            [
              "Publish in minutes",
              "Enter licence + pharmacist details, upload stock, publish.",
            ],
            [
              "Weekly stock proof",
              "Upload a CSV; the public page stamps the last-updated date inspectors look for.",
            ],
            [
              "Counter QR standee",
              "Download a print-ready QR poster for your billing counter.",
            ],
          ].map(([title, body]) => (
            <div
              key={title}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{body}</p>
            </div>
          ))}
        </div>

        <p className="mt-12 text-xs text-slate-400">
          This is an independent compliance tool and is not an official FSDA /
          Government of Uttar Pradesh portal. Stores are responsible for the
          accuracy of their published data. Verify exact requirements with your
          district Drug Inspector.
        </p>
      </main>
    </div>
  );
}
