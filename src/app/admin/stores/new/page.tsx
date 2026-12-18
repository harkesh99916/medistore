import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { NewStoreForm } from "./NewStoreForm";

export const dynamic = "force-dynamic";

export default async function NewStorePage() {
  // Auth must be checked in the page itself, not only in admin/layout.tsx:
  // Next.js can skip re-rendering a shared layout on in-app navigation
  // requests, so a layout-only check can be bypassed with a crafted request.
  await requireAdmin();

  return (
    <div className="mx-auto max-w-lg">
      <Link href="/admin" className="text-sm text-slate-500 hover:underline">
        ← Back to stores
      </Link>
      <h1 className="mt-3 text-2xl font-bold">Create a store</h1>
      <p className="mt-1 text-sm text-slate-500">
        Sets up the store and the owner&apos;s login. After creating, you can send
        the owner a WhatsApp welcome with their login details.
      </p>

      <NewStoreForm />
    </div>
  );
}
