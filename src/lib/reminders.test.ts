import { test } from "node:test";
import assert from "node:assert/strict";
import { stockNeedsReminder, isReminderOnCooldown, REMIND_AFTER_DAYS } from "./reminders";
import { buildWhatsAppPayload } from "./whatsapp";

const DAY = 24 * 60 * 60 * 1000;

test("reminders start 2 days before stock goes stale", () => {
  const now = Date.UTC(2026, 11, 19, 6);
  assert.equal(REMIND_AFTER_DAYS, 5);
  assert.equal(stockNeedsReminder(null, now), true);
  assert.equal(stockNeedsReminder(new Date(now - 4.9 * DAY), now), false);
  assert.equal(stockNeedsReminder(new Date(now - 5 * DAY), now), true);
  assert.equal(stockNeedsReminder(new Date(now - 9 * DAY), now), true);
});

test("WhatsApp payload uses the approved template when given", () => {
  const p = buildWhatsAppPayload("919876543210", "hi", {
    name: "stock_reminder",
    language: "en",
    params: ["Shiv Medical", "5 days ago", "https://x/dashboard/stock"],
  }) as any;
  assert.equal(p.type, "template");
  assert.equal(p.template.name, "stock_reminder");
  assert.deepEqual(p.template.language, { code: "en" });
  assert.deepEqual(
    p.template.components[0].parameters.map((x: any) => x.text),
    ["Shiv Medical", "5 days ago", "https://x/dashboard/stock"],
  );
});

test("template params drop newlines; plain text payload unchanged", () => {
  const p = buildWhatsAppPayload("91", "x", { name: "t", language: "en", params: ["a\nb", ""] }) as any;
  assert.deepEqual(p.template.components[0].parameters.map((x: any) => x.text), ["a b", "-"]);
  assert.deepEqual(buildWhatsAppPayload("91", "hello"), {
    messaging_product: "whatsapp", to: "91", type: "text", text: { body: "hello" },
  });
});

test("isReminderOnCooldown allows 2-hour cron-schedule jitter", () => {
  const now = Date.UTC(2026, 11, 19, 6);
  assert.equal(isReminderOnCooldown(null, now), false);
  assert.equal(isReminderOnCooldown(new Date(now - 24 * 60 * 60 * 1000), now), true);
  // 47h 59m ago (daily cron running 1 min earlier 2 days later) must not skip a day.
  assert.equal(isReminderOnCooldown(new Date(now - (48 * 60 - 1) * 60 * 1000), now), false);
  assert.equal(isReminderOnCooldown(new Date(now - 46 * 60 * 60 * 1000), now), false);
});
