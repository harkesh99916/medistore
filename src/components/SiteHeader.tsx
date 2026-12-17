import Link from "next/link";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions";

/** Shared top navigation used across the public site (home, gallery, store pages).
 * Session-aware: a signed-in user sees a link to their dashboard/admin and a
 * Log out button instead of the Log in / Get started calls-to-action. */
export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
            M
          </span>
          <span className="text-lg font-bold tracking-tight">
            MediStore
            <span className="ml-1 hidden font-normal text-slate-400 sm:inline">Compliance</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/templates"
            className="hidden whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:inline-block"
          >
            Designs
          </Link>
          {session ? (
            <>
              <Link
                href={session.isAdmin ? "/admin" : "/dashboard"}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:px-4"
              >
                {session.isAdmin ? "Admin" : "Dashboard"}
              </Link>
              <form action={logoutAction}>
                <button className="whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 sm:px-4">
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:px-4"
              >
                Log in
              </Link>
              <Link
                href="/#contact"
                className="whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 sm:px-4"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
