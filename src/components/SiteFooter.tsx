import Link from "next/link";

/**
 * Shared site footer. On a store's public page pass `standeeSlug` to surface the
 * counter QR standee link.
 */
export function SiteFooter({ standeeSlug }: { standeeSlug?: string }) {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white">
              M
            </span>
            <span className="text-sm font-semibold">
              MediStore <span className="font-normal text-slate-400">Compliance</span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-5 text-sm">
            {standeeSlug && (
              <Link
                href={`/s/${standeeSlug}/standee`}
                className="font-semibold text-emerald-600 hover:underline"
              >
                Counter QR standee →
              </Link>
            )}
            <Link href="/templates" className="text-slate-500 hover:text-slate-800">
              Designs
            </Link>
            <Link href="/signup" className="font-semibold text-emerald-600 hover:underline">
              Create your own →
            </Link>
          </div>
        </div>
        <p className="mt-6 text-xs text-slate-400">
          Published for UP FSDA transparency (Order FSDA/OC/2026-27/3208). This is an
          independent compliance tool and is not an official FSDA / Government of Uttar
          Pradesh portal. Data is maintained by the store; verify exact requirements
          with your district Drug Inspector.
        </p>
      </div>
    </footer>
  );
}
