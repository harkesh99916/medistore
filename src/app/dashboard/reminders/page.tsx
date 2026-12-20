import { redirect } from "next/navigation";
import { requireStoreOwner } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateReminderSettingsAction, sendTestReminderAction } from "@/app/actions";
import { whatsappConfigured, whatsappDigits } from "@/lib/whatsapp";
import { stockIsFresh, daysSince, formatDateTimeIST } from "@/lib/compliance";

export const dynamic = "force-dynamic";

const TEST_MSG: Record<string, { cls: string; text: string }> = {
  sent: { cls: "bg-emerald-50 text-emerald-700", text: "Test reminder sent via WhatsApp." },
  dryrun: {
    cls: "bg-sky-50 text-sky-700",
    text: "Dry run: WhatsApp isn't configured yet, so the message was logged instead of sent. Check the server console.",
  },
  nonumber: {
    cls: "bg-amber-50 text-amber-800",
    text: "Add a WhatsApp number above and save your settings first, then send a test reminder.",
  },
  failed: { cls: "bg-red-50 text-red-700", text: "Test reminder failed — please check the recent reminders below and try again." },
  limited: {
    cls: "bg-amber-50 text-amber-800",
    text: "You've sent 3 reminders in the last hour. Please wait a while before sending another test.",
  },
};

export default async function RemindersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; tested?: string; error?: string }>;
}) {
  const session = await requireStoreOwner();
  const { saved, tested, error } = await searchParams;

  const store = await prisma.store.findUnique({
    where: { id: session.storeId },
    include: {
      reminderLogs: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!store) redirect("/login");

  const fresh = stockIsFresh(store.stockUpdatedAt);
  const configured = whatsappConfigured();

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">WhatsApp reminders</h1>
      <p className="text-sm text-slate-500">
        We message your store when its stock hasn&apos;t been refreshed within the weekly
        window, so your public page stays compliant.
      </p>

      {saved && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">Settings saved.</p>
      )}
      {error === "badnumber" && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          Please enter a valid WhatsApp mobile number (e.g. +91 98765 43210), or leave the field empty to clear it.
        </p>
      )}
      {tested && TEST_MSG[tested] && (
        <p className={`rounded-lg px-4 py-2 text-sm ${TEST_MSG[tested].cls}`}>{TEST_MSG[tested].text}</p>
      )}

      {!configured && (
        <p className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
          WhatsApp sending is in <strong>dry-run mode</strong>. Set <code>WHATSAPP_TOKEN</code> and{" "}
          <code>WHATSAPP_PHONE_NUMBER_ID</code> to send real messages. Reminders are still
          logged so you can test the flow.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Stock status" value={fresh ? "Fresh" : "Stale"} ok={fresh} />
        <Stat
          label="WhatsApp number"
          value={whatsappDigits(store.whatsappNumber) ? "Set" : "Missing"}
          ok={!!whatsappDigits(store.whatsappNumber)}
        />
        <Stat
          label="Last reminder"
          value={store.lastReminderAt ? `${daysSince(store.lastReminderAt)}d ago` : "Never"}
          ok={!!store.lastReminderAt}
        />
      </div>

      <form action={updateReminderSettingsAction} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <label className="block">
          <span className="text-sm font-medium">WhatsApp number (with country code)</span>
          <input
            name="whatsappNumber"
            defaultValue={store.whatsappNumber ?? ""}
            placeholder="+91 98765 43210"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="whatsappOptIn"
            defaultChecked={store.whatsappOptIn}
            className="h-4 w-4 rounded border-slate-300"
          />
          Send me weekly stock-update reminders
        </label>
        <button className="rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700">
          Save settings
        </button>
      </form>

      <form action={sendTestReminderAction} className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Send a test reminder now</h2>
        <p className="mt-1 text-sm text-slate-500">
          Sends a reminder to your number immediately (logged as a dry run until WhatsApp is
          configured).
        </p>
        <button className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100">
          Send test reminder
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Recent reminders</h2>
        {store.reminderLogs.length === 0 ? (
          <p className="text-sm text-slate-400">No reminders yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">When</th>
                <th className="py-2 pr-4">To</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Detail</th>
              </tr>
            </thead>
            <tbody>
              {store.reminderLogs.map((log) => (
                <tr key={log.id} className="border-b border-slate-100">
                  <td className="py-2 pr-4 text-slate-600">
                    {formatDateTimeIST(log.createdAt)}
                  </td>
                  <td className="py-2 pr-4">{log.to}</td>
                  <td className="py-2 pr-4">
                    <StatusBadge status={log.status} />
                  </td>
                  <td className="py-2 pr-4 text-xs text-slate-400">{log.detail || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-xs text-slate-400">
        Automatic sending: schedule a daily call to{" "}
        <code>GET /api/cron/reminders</code> with header{" "}
        <code>Authorization: Bearer &lt;CRON_SECRET&gt;</code> (e.g. Vercel Cron or any scheduler).
        Stores whose stock is 5 or more days old (due within 2 days, or already stale) and that haven&apos;t been reminded in the last 2 days are messaged.
      </p>
    </div>
  );
}

function Stat({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 font-semibold ${ok ? "text-emerald-600" : "text-amber-600"}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    sent: "bg-emerald-100 text-emerald-700",
    dryrun: "bg-sky-100 text-sky-700",
    failed: "bg-red-100 text-red-700",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${map[status] ?? "bg-slate-100 text-slate-600"}`}>
      {status}
    </span>
  );
}
