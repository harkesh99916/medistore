import Link from "next/link";

/** Shared top navigation used across the public site (home, gallery, store pages). */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50/80 backdrop-blur">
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
  );
}
