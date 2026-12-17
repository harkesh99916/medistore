import Link from "next/link";
import { adminCreateStoreAction } from "@/app/actions";

const ERRORS: Record<string, string> = {
  missing: "Please fill in all fields.",
  weak: "Password must be at least 6 characters.",
  exists: "That email is already registered.",
};

export default async function NewStorePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-lg">
      <Link href="/admin" className="text-sm text-slate-500 hover:underline">
        ← Back to stores
      </Link>
      <h1 className="mt-3 text-2xl font-bold">Create a store</h1>
      <p className="mt-1 text-sm text-slate-500">
        Sets up the store and the owner&apos;s login. The owner signs in to fill
        licence, pharmacist and stock details.
      </p>

      {error && ERRORS[error] && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{ERRORS[error]}</p>
      )}

      <form action={adminCreateStoreAction} className="mt-6 space-y-4">
        <Field label="Store name" name="storeName" type="text" required />
        <Field label="Owner email (their login)" name="email" type="email" required />
        <Field label="Temporary password" name="password" type="text" required hint="At least 6 characters. Share it with the owner; they can change it later." />
        <Field label="Monthly fee (₹)" name="monthlyFee" type="number" defaultValue="500" />
        <button className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700">
          Create store
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  name,
  type,
  required,
  hint,
  defaultValue,
}: {
  label: string;
  name: string;
  type: string;
  required?: boolean;
  hint?: string;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
      />
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}
