import Link from "next/link";
import { loginAction } from "@/app/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; deleted?: string }>;
}) {
  const { error, deleted } = await searchParams;
  const errorMsg =
    error === "ratelimited"
      ? "Too many attempts. Please wait a few minutes and try again."
      : error
        ? "Invalid email or password."
        : null;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="text-2xl font-bold">Log in</h1>
      <p className="mt-1 text-sm text-slate-500">
        Demo: <code>demo@medistore.in</code> / <code>demo1234</code>
      </p>

      {deleted && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          Your store and account have been permanently deleted.
        </p>
      )}

      {errorMsg && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {errorMsg}
        </p>
      )}

      <form action={loginAction} className="mt-6 space-y-4">
        <Field label="Email" name="email" type="email" required />
        <Field label="Password" name="password" type="password" required />
        <button className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700">
          Log in
        </button>
      </form>

      <p className="mt-6 text-sm text-slate-500">
        No account?{" "}
        <Link href="/#contact" className="font-semibold text-emerald-600 hover:underline">
          Get in touch to get set up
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
