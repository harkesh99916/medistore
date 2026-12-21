"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { addStockItemAction } from "@/app/actions";

type Medicine = {
  id: string;
  name: string;
  manufacturer: string | null;
  brand: string | null;
  generic: string | null;
  mrp: number | null;
  packForm: string | null;
  unit: string | null;
};

function AddButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
    >
      {pending ? "Adding…" : "Add"}
    </button>
  );
}

export default function QuickAdd({ isHospital = false }: { isHospital?: boolean }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      setError(null);
      setLoading(false); // clear a spinner left over from a longer query
      return;
    }
    setLoading(true);
    setError(null);
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/medicines?q=${encodeURIComponent(q.trim())}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) {
          setResults([]);
          setError(
            res.status === 401
              ? "Your session expired — please log in again."
              : res.status === 429
                ? "Too many searches — please wait a few seconds."
                : "Could not search the catalogue right now.",
          );
          return;
        }
        const data = await res.json();
        setResults(data.medicines ?? []);
      } catch (e) {
        // Ignore aborts (a newer keystroke superseded this fetch).
        if ((e as Error)?.name !== "AbortError") {
          setResults([]);
          setError("Could not search the catalogue right now.");
        }
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [q]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="font-semibold">Add medicines</h2>
      <p className="mt-1 text-sm text-slate-500">
        Search our medicine catalogue and tap Add — no typing full details or CSVs.
      </p>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search medicine, brand or salt (e.g. Dolo, Paracetamol)…"
        className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
      />

      <div className="mt-3 divide-y divide-slate-100">
        {loading && <p className="py-3 text-sm text-slate-400">Searching…</p>}

        {!loading && error && <p className="py-3 text-sm text-red-600">{error}</p>}

        {!loading && !error && q.trim().length >= 2 && results.length === 0 && (
          <p className="py-3 text-sm text-slate-400">
            No match. You can still add it via the CSV import below.
          </p>
        )}

        {results.map((m) => (
          <form
            key={m.id}
            action={addStockItemAction}
            className="flex flex-wrap items-center gap-3 py-2"
          >
            <input type="hidden" name="name" value={m.name} />
            <input type="hidden" name="manufacturer" value={m.manufacturer ?? ""} />
            <input type="hidden" name="brand" value={m.brand ?? ""} />
            <input type="hidden" name="generic" value={m.generic ?? ""} />
            <input type="hidden" name="mrp" value={m.mrp ?? ""} />
            <input type="hidden" name="unit" value={m.unit ?? ""} />

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {m.name}
                {m.brand ? <span className="text-slate-400"> · {m.brand}</span> : null}
              </p>
              <p className="truncate text-xs text-slate-400">
                {[m.manufacturer, m.packForm, m.mrp != null ? `MRP ₹${m.mrp}` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            {isHospital && (
              <>
                <input
                  type="number"
                  name="ptr"
                  step="0.01"
                  min={0}
                  placeholder="PTR ₹"
                  aria-label="PTR"
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm outline-none focus:border-emerald-500"
                />
                <input
                  type="number"
                  name="ptc"
                  step="0.01"
                  min={0}
                  placeholder="PTC ₹"
                  aria-label="PTC"
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm outline-none focus:border-emerald-500"
                />
              </>
            )}

            <input
              type="number"
              name="quantity"
              defaultValue={1}
              min={0}
              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm outline-none focus:border-emerald-500"
            />
            <span className="w-14 text-xs text-slate-400">{m.unit ?? "units"}</span>
            <AddButton />
          </form>
        ))}
      </div>
    </div>
  );
}
