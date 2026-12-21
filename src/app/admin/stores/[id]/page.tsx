import Link from "next/link";
import { ImageInput } from "@/components/ImageInput";
import { requireAdmin } from "@/lib/auth";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDateIST, complianceGaps } from "@/lib/compliance";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { ResetOwnerPassword } from "./ResetOwnerPassword";
import { periodMonthIST } from "@/lib/billing";
import {
  adminUpdateStoreAction,
  adminDeleteStoreAction,
  addPaymentAction,
  togglePaymentPaidAction,
  removePaymentAction,
} from "@/app/actions";
import { shopImageSrc, usableImageUrl } from "@/lib/photo";

export const dynamic = "force-dynamic";

const NOTICES: Record<string, string> = {
  created: "Store created. Share the login with the owner.",
  saved: "Changes saved.",
  paid: "Payment recorded.",
  premoved: "Payment removed.",
};
const ERRORS: Record<string, string> = {
  delconfirm: "The name you typed didn't match. Store not deleted.",
  phototype: "That image type isn't allowed. Use a JPG, PNG, WebP or GIF.",
  photosize: "That image is too large. Use a file under 2 MB.",
  photourl: "That image link won't display. Paste a full link starting with https:// that opens the picture itself.",
  photoshare: "Google Drive / Photos, OneDrive and Dropbox share links open a web page, not a picture. Please upload the photo instead.",
  incomplete: "Nothing saved — this store is missing required details (listed under Settings). Tick “Publish anyway” to publish it regardless.",
};

export default async function ManageStorePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string; paid?: string; premoved?: string; error?: string }>;
}) {
  // Auth must be checked in the page itself, not only in admin/layout.tsx:
  // Next.js can skip re-rendering a shared layout on in-app navigation
  // requests, so a layout-only check can be bypassed with a crafted request.
  await requireAdmin();

  const { id } = await params;
  const sp = await searchParams;
  const notice = Object.keys(NOTICES).find((k) => sp[k as keyof typeof sp]);
  const error = sp.error && ERRORS[sp.error] ? ERRORS[sp.error] : null;

  const store = await prisma.store.findUnique({
    where: { id },
    include: {
      user: { select: { email: true } },
      pharmacists: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { name: true, regNumber: true, photoUrl: true, photoMime: true },
      },
      payments: { orderBy: [{ periodMonth: "desc" }, { createdAt: "desc" }] },
    },
  });
  if (!store) notFound();

  const thisMonth = periodMonthIST();
  const gaps = complianceGaps(store, store.pharmacists);
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  const shopSrc = shopImageSrc(store.id, store, store.updatedAt.getTime());

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin" className="text-sm text-slate-500 hover:underline">
          ← Back to stores
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{store!.name}</h1>
            <p className="mt-1 text-sm text-slate-500">
              <a href={`/s/${store!.slug}`} target="_blank" className="text-emerald-700 hover:underline">
                /s/{store!.slug} ↗
              </a>
              {store!.user?.email ? ` · owner ${store!.user.email}` : " · no owner login"}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              store!.published ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
            }`}
          >
            {store!.published ? "Published" : "Draft"}
          </span>
        </div>
      </div>

      {notice && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          {NOTICES[notice]}
        </p>
      )}
      {error && <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      {/* Settings: publish + fee + storefront background photo */}
      <section className="rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-800">Settings</h2>
        <form
          action={adminUpdateStoreAction}
          className="mt-4 space-y-6"
        >
          <input type="hidden" name="storeId" value={store!.id} />

          {gaps.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-semibold">
                Not FSDA-complete yet — the public page won&apos;t claim compliance until these are done:
              </p>
              <ul className="mt-1 list-disc pl-5">
                {gaps.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="published"
                defaultChecked={store!.published}
                className="h-4 w-4 rounded border-slate-300"
              />
              Published (publicly visible)
            </label>
            {gaps.length > 0 && !store!.published && (
              <label className="flex items-center gap-2 text-sm text-amber-800">
                <input type="checkbox" name="publishAnyway" className="h-4 w-4 rounded border-amber-400" />
                Publish anyway
              </label>
            )}
            <label className="block">
              <span className="block text-sm font-medium">Monthly fee (₹)</span>
              <input
                name="monthlyFee"
                type="number"
                min={0}
                defaultValue={store!.monthlyFee}
                className="mt-1 block w-32 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
              />
            </label>
          </div>

          {/* Storefront background photo */}
          <div className="border-t border-slate-100 pt-5">
            <p className="text-sm font-medium text-slate-700">Storefront background photo</p>
            <p className="mt-1 text-sm text-slate-500">
              A photo of the shop, shown as the background of the store&apos;s hero in
              place of the plain colour (the arched feature photo in the Warm design).
              Leave empty to keep the current photo.
            </p>
            <div className="mt-3 flex items-start gap-4">
              {shopSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={shopSrc}
                  alt="Current storefront photo"
                  className="h-20 w-32 rounded-lg object-cover ring-1 ring-slate-200"
                />
              ) : (
                <div className="flex h-20 w-32 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                  No photo
                </div>
              )}
              <div className="flex-1 space-y-2">
                <ImageInput name="shopImageFile" className="block w-full text-sm" />
                <p className="text-xs text-slate-400">Upload a JPG/PNG/WebP under 2 MB.</p>
                {shopSrc && (
                  <label className="flex items-center gap-2 text-xs text-slate-500">
                    <input type="checkbox" name="removeShopImage" className="h-3.5 w-3.5 rounded border-slate-300" />
                    Remove current photo
                  </label>
                )}
              </div>
            </div>
            <details className="mt-3 text-xs text-slate-400">
              <summary className="cursor-pointer">Or use an external image URL</summary>
              <input
                name="shopImageUrl"
                defaultValue={usableImageUrl(store!.shopImageUrl) ?? ""}
                placeholder="https://..."
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </details>
          </div>

          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
            Save
          </button>
        </form>
      </section>

      {/* Owner login */}
      {store!.user?.email && (
        <section className="rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-800">Owner login</h2>
          <p className="mt-1 text-sm text-slate-500">
            {store!.user.email} · If the owner forgot their password, set a new one and send it to them.
          </p>
          <div className="mt-4">
            <ResetOwnerPassword storeId={store!.id} ownerEmail={store!.user.email} />
          </div>
        </section>
      )}

      {/* Payment ledger */}
      <section className="rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-800">Payments</h2>

        <form action={addPaymentAction} className="mt-4 flex flex-wrap items-end gap-4 border-b border-slate-100 pb-6">
          <input type="hidden" name="storeId" value={store!.id} />
          <label className="block">
            <span className="block text-xs font-medium text-slate-500">Period (month)</span>
            <input
              name="periodMonth"
              type="month"
              defaultValue={thisMonth}
              className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-500">Amount (₹)</span>
            <input
              name="amount"
              type="number"
              min={0}
              defaultValue={store!.monthlyFee}
              className="mt-1 block w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-500">Note</span>
            <input
              name="note"
              type="text"
              placeholder="Optional note (e.g. UTR)"
              className="mt-1 block w-44 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-500">Method</span>
            <select
              name="method"
              className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            >
              <option value="">—</option>
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank transfer</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" name="markPaid" defaultChecked className="h-4 w-4 rounded border-slate-300" />
            Mark paid now
          </label>
          <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            Record payment
          </button>
        </form>

        {store!.payments.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">No payments recorded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {store!.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      p.paidAt ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {p.paidAt ? "Paid" : "Due"}
                  </span>
                  <span className="font-semibold text-slate-800">{p.periodMonth}</span>
                  <span className="text-slate-600">{inr(p.amount)}</span>
                  {p.method && <span className="text-slate-400">· {p.method}</span>}
                  {p.note && <span className="text-slate-400">· {p.note}</span>}
                  {p.paidAt && (
                    <span className="text-slate-400">· {formatDateIST(p.paidAt)}</span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <form action={togglePaymentPaidAction}>
                    <input type="hidden" name="paymentId" value={p.id} />
                    <input type="hidden" name="storeId" value={store!.id} />
                    <button className="font-medium text-slate-600 hover:underline">
                      {p.paidAt ? "Mark due" : "Mark paid"}
                    </button>
                  </form>
                  <form action={removePaymentAction}>
                    <input type="hidden" name="paymentId" value={p.id} />
                    <input type="hidden" name="storeId" value={store!.id} />
                    <ConfirmSubmit
                      message={`Remove the ${p.periodMonth} payment of ${inr(p.amount)}? This cannot be undone.`}
                      className="font-medium text-red-600 hover:underline"
                    >
                      Remove
                    </ConfirmSubmit>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Danger zone */}
      <section className="rounded-xl border border-red-200 bg-red-50/40 p-6">
        <h2 className="font-semibold text-red-700">Delete store</h2>
        <p className="mt-1 text-sm text-slate-600">
          Permanently removes the store, its owner login and all data (stock,
          products, payments). This cannot be undone. Type the store name to confirm.
        </p>
        <form action={adminDeleteStoreAction} className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="storeId" value={store!.id} />
          <input
            name="confirm"
            placeholder={store!.name}
            className="rounded-lg border border-red-300 px-3 py-2 text-sm outline-none focus:border-red-500"
          />
          <button className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">
            Delete store
          </button>
        </form>
      </section>
    </div>
  );
}
