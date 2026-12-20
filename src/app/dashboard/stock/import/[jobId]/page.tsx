import { redirect } from "next/navigation";
import { requireStoreOwner } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TARGET_FIELDS, type Mapping } from "@/lib/import";
import ImportMapper from "./ImportMapper";

export const dynamic = "force-dynamic";

export default async function ImportPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ jobId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireStoreOwner();
  const { jobId } = await params;
  const { error } = await searchParams;

  const job = await prisma.importJob.findFirst({
    where: { id: jobId, storeId: session.storeId },
  });
  if (!job) redirect("/dashboard/stock?error=empty");

  const headers: string[] = JSON.parse(job.headers);
  const allRows: string[][] = JSON.parse(job.rows);
  const mapping: Mapping = JSON.parse(job.mapping);

  const fields = TARGET_FIELDS.map((f) => ({
    key: f.key,
    label: f.label,
    required: !!f.required,
  }));

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Import stock</h1>
        <p className="mt-1 text-sm text-slate-500">
          Detected a <strong>{job.source}</strong> file with {headers.length} columns and{" "}
          {allRows.length} rows. Check the column mapping below — we&apos;ve guessed it for you —
          then import.
        </p>
      </div>

      {error === "nomap" && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          Nothing to import — make sure the <strong>Medicine name</strong> column is mapped to a column containing medicine names.
        </p>
      )}

      <ImportMapper
        jobId={job.id}
        fields={fields}
        headers={headers}
        sampleRows={allRows.slice(0, 8)}
        totalRows={allRows.length}
        initialMapping={mapping}
      />
    </div>
  );
}
