import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logoutAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-6">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
              A
            </span>
            <span className="font-bold">
              MediStore <span className="font-normal text-slate-400">Admin</span>
            </span>
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link href="/admin" className="hover:text-emerald-600">
              Stores
            </Link>
            <Link href="/admin/stores/new" className="hover:text-emerald-600">
              New store
            </Link>
            <Link href="/account/password" className="hover:text-emerald-600">
              Password
            </Link>
          </nav>
        </div>
        <form action={logoutAction}>
          <button className="text-sm font-medium text-slate-500 hover:text-slate-900">
            Log out
          </button>
        </form>
      </header>
      {children}
    </div>
  );
}
