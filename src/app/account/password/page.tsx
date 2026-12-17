import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { changePasswordAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  missing: "Please fill in all fields.",
  weak: "New password must be at least 6 characters.",
  mismatch: "The new passwords don't match.",
  wrong: "Your current password is incorrect.",
  same: "The new password must be different from the current one.",
};

export default async function ChangePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { error, ok } = await searchParams;
  const backHref = session.isAdmin ? "/admin" : "/dashboard";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <Link href={backHref} className="text-sm text-slate-500 hover:underline">
        ← Back
      </Link>
      <h1 className="mt-3 text-2xl font-bold">Change password</h1>
      <p className="mt-1 text-sm text-slate-500">
        Enter your current password and choose a new one.
      </p>

      {ok && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          Password updated.
        </p>
      )}
      {error && ERRORS[error] && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {ERRORS[error]}
        </p>
      )}

      <form action={changePasswordAction} className="mt-6 space-y-4">
        <Field label="Current password" name="current" />
        <Field label="New password" name="new" hint="At least 6 characters." />
        <Field label="Confirm new password" name="confirm" />
        <button className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700">
          Update password
        </button>
      </form>
    </main>
  );
}

function Field({ label, name, hint }: { label: string; name: string; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        name={name}
        type="password"
        required
        autoComplete="off"
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
      />
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}
