import Link from "next/link";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions";

/**
 * Slim bar shown above a store's public page only when someone is signed in
 * (the owner or the admin), with a way back to their panel and a Log out button.
 * Public visitors never see it — they see the store's own branded navigation.
 */
export async function OwnerBar() {
  const session = await getSession();
  if (!session) return null;

  return (
    <div className="bg-slate-900 text-xs text-slate-200">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <span className="truncate">
          Signed in{session.isAdmin ? " as admin" : ""} · viewing the public page
        </span>
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href={session.isAdmin ? "/admin" : "/dashboard"}
            className="font-semibold hover:underline"
          >
            {session.isAdmin ? "Admin" : "Dashboard"}
          </Link>
          <form action={logoutAction}>
            <button className="rounded bg-white/10 px-2.5 py-1 font-semibold hover:bg-white/20">
              Log out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
