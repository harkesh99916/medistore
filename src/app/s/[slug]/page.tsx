import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { daysSince, stockIsFresh } from "@/lib/compliance";
import { pharmacistPhotoSrc } from "@/lib/photo";

export const dynamic = "force-dynamic";

export default async function StorePublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const store = await prisma.store.findUnique({
    where: { slug },
    include: {
      pharmacist: {
        select: { name: true, regNumber: true, photoUrl: true, photoMime: true },
      },
      stockItems: { orderBy: { name: "asc" } },
    },
  });

  if (!store || !store.published) notFound();

  const fresh = stockIsFresh(store.stockUpdatedAt);
  const photoSrc = pharmacistPhotoSrc(store.id, store.pharmacist, store.updatedAt.getTime());

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
              {store.isHospital ? "Hospital Pharmacy" : "Retail Pharmacy"} • UP FSDA Disclosure
            </p>
            <h1 className="mt-1 text-3xl font-bold">{store.name}</h1>
            <p className="mt-2 max-w-xl text-slate-600">{store.address}</p>
            {store.phone && (
              <p className="mt-1 text-sm text-slate-500">Phone: {store.phone}</p>
            )}
          </div>
          {photoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoSrc}
              alt={`Pharmacist ${store.pharmacist?.name ?? ""}`}
              className="h-28 w-28 rounded-lg object-cover ring-1 ring-slate-200"
            />
          ) : null}
        </div>
      </header>

      <section className="mt-6 grid gap-6 sm:grid-cols-2">
        <Info title="Drug Licence">
          <dl className="space-y-1 text-sm">
            <Row k="Licence number(s)" v={store.licenceNumbers || "—"} />
            <Row k="Licence holder" v={store.licenceHolder || "—"} />
          </dl>
        </Info>
        <Info title="Registered Pharmacist">
          <dl className="space-y-1 text-sm">
            <Row k="Name" v={store.pharmacist?.name || "—"} />
            <Row k="Registration no." v={store.pharmacist?.regNumber || "—"} />
          </dl>
        </Info>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Medicine Stock</h2>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              fresh ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
            }`}
          >
            {store.stockUpdatedAt
              ? `Last updated ${daysSince(store.stockUpdatedAt)} day(s) ago — ${store.stockUpdatedAt.toLocaleDateString("en-IN")}`
              : "Stock not yet added"}
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Medicine</th>
                <th className="py-2 pr-4">Manufacturer</th>
                <th className="py-2 pr-4">Generic</th>
                <th className="py-2 pr-4">MRP (₹)</th>
                {store.isHospital && <th className="py-2 pr-4">PTR (₹)</th>}
                {store.isHospital && <th className="py-2 pr-4">PTC (₹)</th>}
                <th className="py-2 pr-4">In stock</th>
              </tr>
            </thead>
            <tbody>
              {store.stockItems.length === 0 ? (
                <tr>
                  <td colSpan={store.isHospital ? 7 : 5} className="py-6 text-center text-slate-400">
                    No stock uploaded yet.
                  </td>
                </tr>
              ) : (
                store.stockItems.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="py-2 pr-4 font-medium">
                      {item.name}
                      {item.brand ? (
                        <span className="text-slate-400"> · {item.brand}</span>
                      ) : null}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">{item.manufacturer || "—"}</td>
                    <td className="py-2 pr-4 text-slate-600">{item.generic || "—"}</td>
                    <td className="py-2 pr-4">{item.mrp != null ? item.mrp.toFixed(2) : "—"}</td>
                    {store.isHospital && (
                      <td className="py-2 pr-4">{item.ptr != null ? item.ptr.toFixed(2) : "—"}</td>
                    )}
                    {store.isHospital && (
                      <td className="py-2 pr-4">{item.ptc != null ? item.ptc.toFixed(2) : "—"}</td>
                    )}
                    <td className="py-2 pr-4">{item.quantity != null ? item.quantity : "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="mt-6 flex items-center justify-between text-xs text-slate-400">
        <span>
          Published for UP FSDA transparency (Order FSDA/OC/2026-27/3208). Data
          maintained by the store.
        </span>
        <Link href={`/s/${store.slug}/standee`} className="font-semibold text-emerald-600 hover:underline">
          Counter QR standee →
        </Link>
      </footer>
    </main>
  );
}

function Info({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}
