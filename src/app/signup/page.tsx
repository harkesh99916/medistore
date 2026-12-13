import Link from "next/link";
import { signupAction } from "@/app/actions";

const ERRORS: Record<string, string> = {
  missing: "Please fill in all fields.",
  weak: "Password must be at least 6 characters.",
  exists: "That email is already registered.",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="text-2xl font-bold">Create your store website</h1>
      <p className="mt-1 text-sm text-slate-500">
        Takes a minute. You can fill licence details right after.
      </p>

      {error && ERRORS[error] && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {ERRORS[error]}
        </p>
      )}

      <form action={signupAction} className="mt-6 space-y-4">
        <Field label="Store name" name="storeName" type="text" required />
        <Field label="Email" name="email" type="email" required />
        <Field label="Password" name="password" type="password" required />
        <button className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700">
          Create account
        </button>
      </form>

      <p className="mt-6 text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-emerald-600 hover:underline">
          Log in
        </Link>
      </p>
    </main>
  );
}

function Field({
  label,
  name,
  type,
  required,
}: {
  label: string;
  name: string;
  type: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
      />
    </label>
  );
}
