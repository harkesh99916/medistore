import Link from "next/link";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

function periodMonth(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const NOTICES: Record<string, string> = {
  deleted: "Store deleted.",
};

export default async function AdminStoresPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const sp = await searchParams;
  const notice = sp.deleted ? NOTICES.deleted : null;
  const thisMonth = periodMonth(new Date());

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
        <div className="overflow-x-auto rounded-xl border border-slate-200">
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
                const paid = s.payments.some((p) => p.paidAt);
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
                      {s.createdAt.toLocaleDateString("en-IN")}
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
      )}
    </div>
  );
}
