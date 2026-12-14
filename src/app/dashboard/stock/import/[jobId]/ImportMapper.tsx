"use client";

import { useState } from "react";
import { confirmImportAction, cancelImportAction } from "@/app/actions";

type Field = { key: string; label: string; required: boolean };

export default function ImportMapper({
  jobId,
  fields,
  headers,
  sampleRows,
  totalRows,
  initialMapping,
}: {
  jobId: string;
  fields: Field[];
  headers: string[];
  sampleRows: string[][];
  totalRows: number;
  initialMapping: Record<string, number>;
}) {
  const [mapping, setMapping] = useState<Record<string, number>>(initialMapping);

  const setField = (key: string, idx: number) =>
    setMapping((m) => ({ ...m, [key]: idx }));

  const nameMapped = (mapping.name ?? -1) >= 0;
  const mappedFields = fields.filter((f) => (mapping[f.key] ?? -1) >= 0);

  const cell = (row: string[], key: string): string => {
    const i = mapping[key];
    return i != null && i >= 0 && i < row.length ? row[i] ?? "" : "";
  };

  return (
    <div className="space-y-6">
      {/* Column mapping */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Column mapping</h2>
        <p className="mt-1 text-sm text-slate-500">
          Match each of our fields to a column from your file.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {fields.map((f) => (
            <label key={f.key} className="block">
              <span className="text-sm font-medium">
                {f.label}
                {f.required && <span className="text-red-500"> *</span>}
              </span>
              <select
                value={mapping[f.key] ?? -1}
                onChange={(e) => setField(f.key, Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                <option value={-1}>— Not imported —</option>
                {headers.map((h, i) => (
                  <option key={i} value={i}>
                    {h || `Column ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {!nameMapped && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Map the <strong>Medicine name</strong> column to continue.
          </p>
        )}
      </div>

      {/* Live preview */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Preview (first {sampleRows.length} of {totalRows})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500">
              <tr>
                {mappedFields.map((f) => (
                  <th key={f.key} className="py-2 pr-4">{f.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sampleRows.map((row, ri) => (
                <tr key={ri} className="border-b border-slate-100">
                  {mappedFields.map((f) => (
                    <td key={f.key} className="py-2 pr-4">{cell(row, f.key) || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <form action={confirmImportAction} className="space-y-4">
          <input type="hidden" name="jobId" value={jobId} />
          <input type="hidden" name="mapping" value={JSON.stringify(mapping)} />

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">How should we apply this?</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="mode" value="merge" defaultChecked />
              Merge — add new items and top up quantities of existing ones
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="mode" value="replace" />
              Replace my entire stock list with this file
              <span className="font-medium text-red-600">(deletes current stock)</span>
            </label>
          </fieldset>

          <div className="flex gap-3">
            <button
              disabled={!nameMapped}
              className="rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Import {totalRows} rows
            </button>
          </div>
        </form>

        <form action={cancelImportAction} className="mt-3">
          <input type="hidden" name="jobId" value={jobId} />
          <button className="text-sm font-medium text-slate-500 hover:text-slate-900">
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}
