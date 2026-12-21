import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateIST } from "@/lib/compliance";
import { periodMonthIST } from "@/lib/billing";

export const dynamic = "force-dynamic";

const NOTICES: Record<string, string> = {
  deleted: "Store deleted.",
};

export default async function AdminStoresPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  // Auth must be checked in the page itself, not only in admin/layout.tsx:
  // Next.js can skip re-rendering a shared layout on in-app navigation
  // requests, so a layout-only check can be bypassed with a crafted request.
  await requireAdmin();

  const sp = await searchParams;
  const notice = sp.deleted ? NOTICES.deleted : null;
  const thisMonth = periodMonthIST();

  const stores = await prisma.store.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { email: true } },
      payments: {
        where: { periodMonth: thisMonth },
        select: { paidAt: true },
      },
    },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Stores</h1>
          <p className="mt-1 text-sm text-slate-500">
            {stores.length} store{stores.length === 1 ? "" : "s"} · payment status for {thisMonth}
          </p>
        </div>
        <Link
          href="/admin/stores/new"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          + New store
        </Link>
      </div>

      {notice && (
        <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{notice}</p>
      )}

      {stores.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-slate-500">
          No stores yet. Create the first one.
        </p>
      ) : (
        <>
          {/* Mobile: stacked cards so status, payment & Manage link are all visible without horizontal scroll */}
          <ul className="space-y-3 sm:hidden">
            {stores.map((s) => {
              const paid = s.payments.some((p) => p.paidAt) && !s.payments.some((p) => !p.paidAt);
              return (
                <li key={s.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-800">{s.name}</div>
                      <div className="truncate text-xs text-slate-400">/s/{s.slug}</div>
                      <div className="mt-1 truncate text-xs text-slate-600">{s.user?.email ?? "—"}</div>
                    </div>
                    <Link
                      href={`/admin/stores/${s.id}`}
                      className="shrink-0 whitespace-nowrap font-semibold text-emerald-700 hover:underline"
                    >
                      Manage →
                    </Link>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-1 font-semibold ${
                        s.published ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {s.published ? "Published" : "Draft"}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 font-semibold ${
                        paid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {paid ? "Paid" : "Due"}
                    </span>
                    <span className="ml-auto text-slate-400">{formatDateIST(s.createdAt)}</span>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Tablet & desktop: full table */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 sm:block">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Store</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">This month</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {stores.map((s) => {
                  const paid = s.payments.some((p) => p.paidAt) && !s.payments.some((p) => !p.paidAt);
                  return (
                    <tr key={s.id} className="border-t border-slate-100">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{s.name}</div>
                        <div className="text-xs text-slate-400">/s/{s.slug}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{s.user?.email ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            s.published ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {s.published ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            paid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {paid ? "Paid" : "Due"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatDateIST(s.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/stores/${s.id}`}
                          className="font-semibold text-emerald-700 hover:underline"
                        >
                          Manage →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
