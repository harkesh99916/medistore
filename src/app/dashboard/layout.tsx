import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.isAdmin) redirect("/admin");

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-6">
          <span className="font-bold">MediStore</span>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="hover:text-emerald-600">
              Overview
            </Link>
            <Link href="/dashboard/store" className="hover:text-emerald-600">
              Store details
            </Link>
            <Link href="/dashboard/stock" className="hover:text-emerald-600">
              Stock
            </Link>
            <Link href="/dashboard/products" className="hover:text-emerald-600">
              Products
            </Link>
            <Link href="/dashboard/reminders" className="hover:text-emerald-600">
              Reminders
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
