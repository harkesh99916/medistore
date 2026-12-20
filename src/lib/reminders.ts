import { prisma } from "@/lib/db";
import { publicBaseUrl } from "@/lib/baseUrl";
import { relativeDays, STOCK_FRESH_WINDOW_DAYS } from "@/lib/compliance";
import { sendWhatsApp, reminderTemplateName, whatsappConfigured } from "@/lib/whatsapp";

// Don't re-send a reminder to the same store within this many days.
export const REMINDER_COOLDOWN_DAYS = 2;
const DAY_MS = 24 * 60 * 60 * 1000;
// Allow 2 hours of daily cron-schedule jitter so a job running a few seconds or
// minutes earlier 2 days later doesn't skip that day and wait 3 days.
const COOLDOWN_JITTER_GRACE_MS = 2 * 60 * 60 * 1000;

/** True if a scheduled reminder was sent within the cooldown window. */
export function isReminderOnCooldown(lastReminderAt: Date | null, now: number = Date.now()): boolean {
  if (!lastReminderAt) return false;
  return now - lastReminderAt.getTime() < REMINDER_COOLDOWN_DAYS * DAY_MS - COOLDOWN_JITTER_GRACE_MS;
}

// Start reminding this many days after the last stock update — before the
// 7-day freshness window runs out, so the shop can update in time instead of
// hearing about it once its public page has already gone stale.
export const REMIND_AFTER_DAYS = STOCK_FRESH_WINDOW_DAYS - 2;

/** True once stock is REMIND_AFTER_DAYS old (or was never uploaded). */
export function stockNeedsReminder(stockUpdatedAt: Date | null, now: number = Date.now()): boolean {
  if (!stockUpdatedAt) return true;
  return now - stockUpdatedAt.getTime() >= REMIND_AFTER_DAYS * 24 * 60 * 60 * 1000;
}

/** Placeholder {{2}} of the approved template: when stock was last updated. */
export function lastUpdatedPhrase(lastUpload: Date | null): string {
  return lastUpload ? relativeDays(lastUpload) : "never";
}

function baseUrl(): string {
  return publicBaseUrl();
}

export function buildReminderMessage(
  storeName: string,
  lastUpload: Date | null,
  link: string,
): string {
  const staleInfo = lastUpload
    ? `Your medicine stock was last updated ${relativeDays(lastUpload)}.`
    : `You have not uploaded your medicine stock yet.`;

  return (
    `Reminder from your FSDA compliance portal for ${storeName}.\n\n` +
    `${staleInfo} UP FSDA requires stock to be refreshed at least every ` +
    `${STOCK_FRESH_WINDOW_DAYS} days.\n\n` +
    `Please update now: ${link}`
  );
}

export type ReminderOutcome = {
  storeId: string;
  name: string;
  status: "sent" | "dryrun" | "failed";
  detail?: string;
};

type Summary = {
  checked: number;
  sent: number;
  dryRun: number;
  failed: number;
  skipped: number;
  outcomes: ReminderOutcome[];
};

async function dispatch(
  store: { id: string; name: string; whatsappNumber: string | null },
  lastUpload: Date | null,
  opts?: { isTest?: boolean },
): Promise<ReminderOutcome> {
  if (!store.whatsappNumber) {
    return { storeId: store.id, name: store.name, status: "failed", detail: "No WhatsApp number" };
  }

  const link = `${baseUrl()}/dashboard/stock`;
  const message = buildReminderMessage(store.name, lastUpload, link);

  // A reminder is a message WE start, so WhatsApp only accepts an approved
  // template (free text is rejected outside the 24-hour reply window).
  const templateName = reminderTemplateName();
  if (whatsappConfigured() && !templateName) {
    const outcome: ReminderOutcome = {
      storeId: store.id,
      name: store.name,
      status: "failed",
      detail: "WHATSAPP_TEMPLATE not set — WhatsApp rejects reminder text without an approved template",
    };
    await prisma.reminderLog.create({
      data: { storeId: store.id, channel: "whatsapp", to: store.whatsappNumber, status: "failed", detail: outcome.detail },
    });
    return outcome;
  }
  const result = await sendWhatsApp(
    store.whatsappNumber,
    message,
    templateName
      ? {
          name: templateName,
          language: process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en",
          params: [store.name, lastUpdatedPhrase(lastUpload), link],
        }
      : undefined,
  );
  const status: ReminderOutcome["status"] = result.ok
    ? result.dryRun
      ? "dryrun"
      : "sent"
    : "failed";

  await prisma.reminderLog.create({
    data: {
      storeId: store.id,
      channel: "whatsapp",
      to: store.whatsappNumber,
      status,
      detail: result.detail ?? null,
    },
  });

  // Manual test sends must NOT touch lastReminderAt, otherwise testing settings
  // puts the store on cooldown and silences real scheduled reminders for 2 days.
  if (result.ok && !opts?.isTest) {
    await prisma.store.update({
      where: { id: store.id },
      data: { lastReminderAt: new Date() },
    });
  }

  return { storeId: store.id, name: store.name, status, detail: result.detail };
}

/**
 * Scan all opted-in, published stores and remind those whose stock is due
 * (REMIND_AFTER_DAYS old) or stale and
 * who haven't been reminded recently. `force` ignores the staleness/cooldown
 * checks (used by scheduled catch-up runs or manual triggers).
 */
export async function runStockReminders(opts?: { force?: boolean }): Promise<Summary> {
  const stores = await prisma.store.findMany({
    where: { published: true, whatsappOptIn: true, whatsappNumber: { not: null } },
  });

  const summary: Summary = { checked: stores.length, sent: 0, dryRun: 0, failed: 0, skipped: 0, outcomes: [] };

  for (const store of stores) {
    const lastUpload = store.stockUpdatedAt;
    const needs = stockNeedsReminder(store.stockUpdatedAt);
    const recentlyReminded = isReminderOnCooldown(store.lastReminderAt);

    if (!opts?.force && (!needs || recentlyReminded)) {
      summary.skipped++;
      continue;
    }

    const outcome = await dispatch(store, lastUpload);
    summary.outcomes.push(outcome);
    if (outcome.status === "sent") summary.sent++;
    else if (outcome.status === "dryrun") summary.dryRun++;
    else summary.failed++;
  }

  return summary;
}

/** Send a single reminder to one store now, regardless of staleness. */
export async function sendReminderForStore(
  storeId: string,
  opts?: { isTest?: boolean },
): Promise<ReminderOutcome> {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) return { storeId, name: "", status: "failed", detail: "Store not found" };

  return dispatch(store, store.stockUpdatedAt, opts);
}
