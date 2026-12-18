"use client";

import { useActionState } from "react";
import { adminResetOwnerPasswordAction, type ResetPasswordState } from "@/app/actions";

/** Admin: reset a store owner's password and show the new one once. */
export function ResetOwnerPassword({ storeId, ownerEmail }: { storeId: string; ownerEmail: string }) {
  const [state, action, pending] = useActionState<ResetPasswordState, FormData>(
    adminResetOwnerPasswordAction,
    null,
  );

  if (state?.password) {
    const text = `Your new MediStore login\nEmail: ${state.email}\nPassword: ${state.password}\n\nPlease log in and change it under Password.`;
    return (
      <div className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
        <p className="font-semibold">New password for {state.email}:</p>
        <p className="mt-2 font-mono text-base tracking-wider">{state.password}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(text)}
            className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-100"
          >
            Copy login message
          </button>
          <span className="text-xs text-emerald-700">
            Shown only now — it isn&apos;t stored readable. Send it to the owner.
          </span>
        </div>
      </div>
    );
  }

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(`Reset the password for ${ownerEmail}? Their old password will stop working.`)) {
          e.preventDefault();
        }
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="storeId" value={storeId} />
      <button
        disabled={pending}
        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
      >
        {pending ? "Resetting…" : "Reset owner password"}
      </button>
      {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
    </form>
  );
}
