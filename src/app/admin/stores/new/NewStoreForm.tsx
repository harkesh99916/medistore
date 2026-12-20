"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { adminCreateStoreAction, type NewStoreState } from "@/app/actions";
import { whatsappDigits } from "@/lib/whatsapp";
import { slugify, normalizeCustomSlug } from "@/lib/slug";

const ERRORS: Record<string, string> = {
  missing: "Please fill in all fields.",
  weak: "Password must be at least 6 characters.",
  exists: "That email is already registered.",
  badphone: "Enter a valid WhatsApp mobile number (e.g. +91 98765 43210), or leave it blank.",
  badslug: "Web address must have at least 3 letters or numbers and cannot be a reserved word (www, admin, api, app, mail, cpanel, webmail).",
  slugtaken: "That web address is already used by another store — pick another.",
};

export function NewStoreForm() {
  const [formKey, setFormKey] = useState(0);
  return <NewStoreFormInner key={formKey} onReset={() => setFormKey((k) => k + 1)} />;
}

function NewStoreFormInner({ onReset }: { onReset: () => void }) {
  const [state, action, pending] = useActionState<NewStoreState, FormData>(
    adminCreateStoreAction,
    null,
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ownerWhatsapp, setOwnerWhatsapp] = useState("");
  const [storeName, setStoreName] = useState("");
  const [webAddress, setWebAddress] = useState("");

  // Once created, offer a WhatsApp welcome with the login details just entered.
  if (state?.ok && state.slug) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const loginUrl = `${origin}/login`;
    const pageUrl = `${origin}/s/${state.slug}`;
    const message =
      `Welcome to MediStore Compliance! 🎉\n\n` +
      `Your FSDA-compliant pharmacy website is ready.\n\n` +
      `🔑 Login: ${loginUrl}\n` +
      `Email: ${email}\n` +
      `Password: ${password}\n\n` +
      `🌐 Your public page: ${pageUrl}\n\n` +
      `Please log in and change your password, then add your licence, pharmacist and stock details. ` +
      `Reach out if you need any help!`;
    const waDigits = whatsappDigits(ownerWhatsapp);
    const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;

    return (
      <div className="space-y-5">
        <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Store created. Send the owner their welcome message with login details.
        </div>

        <div className="rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800">Welcome message</h2>
          <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
{message}
          </pre>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {waDigits ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Send welcome on WhatsApp
              </a>
            ) : (
              <span className="text-sm text-amber-700">
                No owner WhatsApp number was entered — copy the message above to send it.
              </span>
            )}
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(message)}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Copy message
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            The password is shown here only now — it isn&apos;t stored in readable form.
          </p>
        </div>

        <div className="flex flex-wrap gap-4 text-sm">
          <Link href={`/admin/stores/${state.storeId}`} className="font-semibold text-emerald-700 hover:underline">
            Manage this store →
          </Link>
          <button type="button" onClick={onReset} className="text-slate-500 hover:underline">
            Create another
          </button>
        </div>
      </div>
    );
  }

  const err = state?.error ? ERRORS[state.error] : null;

  return (
    <>
      {err && <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{err}</p>}

      <form action={action} className="mt-6 space-y-4">
        <Field
          label="Store name"
          name="storeName"
          type="text"
          required
          hint="English or Hindi."
          value={storeName}
          onChange={setStoreName}
        />
        <Field
          label="Web address (optional)"
          name="webAddress"
          type="text"
          hint={`Page will be /s/${
            (webAddress.trim() ? normalizeCustomSlug(webAddress) : storeName.trim() ? slugify(storeName) : null) ?? "…"
          } — leave blank to make it from the store name.`}
          value={webAddress}
          onChange={setWebAddress}
        />
        <Field
          label="Owner email (their login)"
          name="email"
          type="email"
          required
          value={email}
          onChange={setEmail}
        />
        <Field
          label="Temporary password"
          name="password"
          type="text"
          required
          hint="At least 6 characters. Sent in the welcome message; they can change it later."
          value={password}
          onChange={setPassword}
        />
        <Field
          label="Owner WhatsApp number"
          name="ownerWhatsapp"
          type="tel"
          hint="With country code, e.g. +91 98765 43210. Used for the welcome message and weekly reminders."
          value={ownerWhatsapp}
          onChange={setOwnerWhatsapp}
        />
        <Field label="Monthly fee (₹)" name="monthlyFee" type="number" min="0" defaultValue="500" />
        <button
          disabled={pending}
          className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? "Creating…" : "Create store"}
        </button>
      </form>
    </>
  );
}

function Field({
  label,
  name,
  type,
  required,
  hint,
  defaultValue,
  min,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type: string;
  required?: boolean;
  hint?: string;
  defaultValue?: string;
  min?: string;
  value?: string;
  onChange?: (v: string) => void;
}) {
  const controlled = onChange !== undefined;
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        min={min}
        defaultValue={controlled ? undefined : defaultValue}
        value={controlled ? value : undefined}
        onChange={controlled ? (e) => onChange!(e.target.value) : undefined}
        autoComplete="off"
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
      />
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}
