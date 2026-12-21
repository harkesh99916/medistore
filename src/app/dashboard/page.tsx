import Link from "next/link";
import { publicBaseUrl } from "@/lib/baseUrl";
import { redirect } from "next/navigation";
import { requireStoreOwner } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildChecklist } from "@/lib/compliance";

export const dynamic = "force-dynamic";

export default async function DashboardOverview() {
  const session = await requireStoreOwner();

  const store = await prisma.store.findUnique({
    where: { id: session.storeId },
    include: {
      pharmacists: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { name: true, regNumber: true, photoUrl: true, photoMime: true },
      },
    },
  });
  if (!store) redirect("/login");

  const checklist = buildChecklist(store, store.pharmacists);
  const doneCount = checklist.filter((c) => c.done).length;
  const allDone = doneCount === checklist.length;
  const base = publicBaseUrl();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Compliance overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          {doneCount} of {checklist.length} requirements complete.
        </p>
      </div>

      <div
        className={`rounded-xl border p-4 text-sm ${
          allDone
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : "border-amber-200 bg-amber-50 text-amber-800"
        }`}
      >
        {allDone
          ? "✅ Your store page meets all FSDA fields tracked here and is published."
          : "⚠️ Some requirements are incomplete. Finish them so your public page is compliant."}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold">Requirements checklist</h2>
          <ul className="space-y-2 text-sm">
            {checklist.map((c) => (
              <li key={c.label} className="flex items-start gap-2">
                <span>{c.done ? "✅" : "⬜"}</span>
                <span>
                  <span className={c.done ? "" : "font-medium"}>{c.label}</span>
                  {!c.done && c.hint ? (
                    <span className="block text-xs text-slate-400">{c.hint}</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold">Your public page</h2>
          <p className="text-sm text-slate-600">
            Shareable link {store.published ? "(live)" : "(not published yet)"}:
          </p>
          <code className="mt-2 block overflow-x-auto whitespace-nowrap rounded bg-slate-100 px-3 py-2 text-xs">
            {base}/s/{store.slug}
          </code>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link
              href={`/s/${store.slug}`}
              className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700"
            >
              View page
            </Link>
            <Link
              href={`/s/${store.slug}/standee`}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold hover:bg-slate-100"
            >
              Counter QR standee
            </Link>
          </div>
          <div className="mt-6 flex gap-3 text-sm">
            <Link href="/dashboard/store" className="font-semibold text-emerald-600 hover:underline">
              Edit store details →
            </Link>
            <Link href="/dashboard/stock" className="font-semibold text-emerald-600 hover:underline">
              Update stock →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
