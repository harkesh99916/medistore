import { redirect } from "next/navigation";
import { requireStoreOwner } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  importStockFileAction,
  updateStockQtyAction,
  removeStockItemAction,
  confirmStockAction,
} from "@/app/actions";
import { relativeDays, stockIsFresh, STOCK_FRESH_WINDOW_DAYS } from "@/lib/compliance";
import { MAX_IMPORT_ROWS } from "@/lib/import";
import QuickAdd from "./QuickAdd";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  nofile: "Please choose a file.",
  empty: "No valid rows found. Check the file matches the template.",
  toobig: "File is too large. Please upload a file under 5 MB.",
  xls: "This is an old Excel .xls file, which we can't read. Open it in Excel and use File → Save As → Excel Workbook (.xlsx) or CSV, then upload that.",
  corrupt: "We couldn't read this Excel file (it may be password-protected, corrupted, or saved in another format). Open it in Excel and use File → Save As → Excel Workbook (.xlsx) or CSV, then upload that.",
};

function errorMessage(error: string | undefined, rows: string | undefined): string | null {
  if (!error) return null;
  if (error === "toomany") {
    const n = Number(rows);
    return `This file has ${Number.isFinite(n) && n > 0 ? n.toLocaleString("en-IN") : "too many"} rows — the limit is ${MAX_IMPORT_ROWS.toLocaleString("en-IN")} per import. Nothing was imported. Split it into smaller files and import them one by one using "Merge".`;
  }
  return ERRORS[error] ?? null;
}

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ imported?: string; uploaded?: string; error?: string; confirmed?: string; rows?: string }>;
}) {
  const session = await requireStoreOwner();
  const { imported, uploaded, error, confirmed, rows } = await searchParams;
  const importedCount = imported ?? uploaded;
  const errorText = errorMessage(error, rows);

  const store = await prisma.store.findUnique({
    where: { id: session.storeId },
    include: { stockItems: { orderBy: { name: "asc" } } },
  });
  if (!store) redirect("/login");

  const fresh = stockIsFresh(store.stockUpdatedAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Stock</h1>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            fresh ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
          }`}
        >
          {store.stockUpdatedAt
            ? `Last updated ${relativeDays(store.stockUpdatedAt)}`
            : "Never updated"}
        </span>
      </div>

      {importedCount && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          Imported {importedCount} item(s).
        </p>
      )}
      {confirmed && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          Stock confirmed as current — your public page shows today&apos;s date.
        </p>
      )}
      {errorText && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{errorText}</p>
      )}

      {/* Primary flow: search-and-tap quick add */}
      <QuickAdd isHospital={store.isHospital} />

      {/* Current stock with inline quantity edit / remove */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Current stock ({store.stockItems.length})</h2>
          {!fresh && store.stockItems.length > 0 && (
            <form action={confirmStockAction}>
              <button className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800 hover:bg-amber-100">
                Confirm stock is current
              </button>
            </form>
          )}
        </div>

        <p className="mb-3 text-xs text-slate-400">
          Add or confirm your stock at least every {STOCK_FRESH_WINDOW_DAYS} days to stay
          compliant. Any add, edit or removal updates the date automatically.
        </p>

        {store.stockItems.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No stock yet — search and add medicines above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Medicine</th>
                  <th className="py-2 pr-4">Manufacturer</th>
                  <th className="py-2 pr-4">MRP</th>
                  {store.isHospital && <th className="py-2 pr-4">PTR</th>}
                  {store.isHospital && <th className="py-2 pr-4">PTC</th>}
                  <th className="py-2 pr-4">Quantity</th>
                  <th className="py-2 pr-4"></th>
                </tr>
              </thead>
              <tbody>
                {store.stockItems.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="py-2 pr-4 font-medium">
                      {item.name}
                      {item.brand ? <span className="text-slate-400"> · {item.brand}</span> : null}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">{item.manufacturer || "—"}</td>
                    <td className="py-2 pr-4">{item.mrp != null ? item.mrp.toFixed(2) : "—"}</td>
                    {store.isHospital && (
                      <td className="py-2 pr-4">
                        <input
                          form={`stock-row-${item.id}`}
                          type="number"
                          name="ptr"
                          step="0.01"
                          min={0}
                          defaultValue={item.ptr ?? ""}
                          placeholder="—"
                          aria-label={`PTR for ${item.name}`}
                          className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm outline-none focus:border-emerald-500"
                        />
                      </td>
                    )}
                    {store.isHospital && (
                      <td className="py-2 pr-4">
                        <input
                          form={`stock-row-${item.id}`}
                          type="number"
                          name="ptc"
                          step="0.01"
                          min={0}
                          defaultValue={item.ptc ?? ""}
                          placeholder="—"
                          aria-label={`PTC for ${item.name}`}
                          className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm outline-none focus:border-emerald-500"
                        />
                      </td>
                    )}
                    <td className="py-2 pr-4">
                      <form id={`stock-row-${item.id}`} action={updateStockQtyAction} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={item.id} />
                        <input
                          type="number"
                          name="quantity"
                          defaultValue={item.quantity ?? 0}
                          min={0}
                          className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm outline-none focus:border-emerald-500"
                        />
                        <span className="text-xs text-slate-400">{item.unit ?? ""}</span>
                        <button className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold hover:bg-slate-100">
                          Save
                        </button>
                      </form>
                    </td>
                    <td className="py-2 pr-4">
                      <form action={removeStockItemAction}>
                        <input type="hidden" name="id" value={item.id} />
                        <button
                          className="rounded px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                          title="Remove"
                        >
                          Remove
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Import accelerator: upload an export from billing software */}
      <details className="rounded-xl border border-slate-200 bg-white p-5">
        <summary className="cursor-pointer font-semibold">
          Import from billing software (Marg / Vyapar / Tally / Excel / CSV)
        </summary>
        <div className="mt-3">
          <p className="text-sm text-slate-500">
            Already using inventory software? Export your stock/item list to{" "}
            <strong>Excel (.xlsx) or CSV</strong> and upload it here — we auto-detect the format
            and let you confirm the column mapping before importing. No reformatting needed.
          </p>
          <a
            href="/stock-template.csv"
            download
            className="mt-2 inline-block text-sm font-semibold text-emerald-600 hover:underline"
          >
            Download a sample template
          </a>
          <form action={importStockFileAction} className="mt-4 flex flex-wrap items-center gap-3">
            <input
              type="file"
              name="file"
              accept=".csv,.xlsx,.xls,text/csv"
              required
              className="text-sm"
            />
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
              Upload &amp; map
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}
