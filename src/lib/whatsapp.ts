export type WhatsAppResult = {
  ok: boolean;
  dryRun: boolean;
  detail?: string;
};

export function digitsOnly(s: string): string {
  return s.replace(/[^0-9]/g, "");
}

/** Extract the first phone number when multiple numbers are listed ("98765... / 91234..."). */
export function firstPhoneSegment(s: string | null | undefined): string {
  const raw = (s ?? "").trim();
  if (!raw) return "";
  return raw.split(/[\/,;|\\\n]|\bor\b/i).find((part) => /\d/.test(part))?.trim() ?? "";
}

/** Build a clean `tel:` link from a free-text phone string (takes the first number if several are listed). */
export function telHrefFromPhone(phone: string): string {
  const first = firstPhoneSegment(phone) || phone;
  return `tel:${first.replace(/[^\d+]/g, "")}`;
}

/**
 * A phone number as WhatsApp needs it: digits with the country code, no "+".
 *
 * Owners usually type Indian mobiles without the country code ("98765 43210")
 * or with a trunk 0 ("09876543210"). wa.me and the Cloud API read those as a
 * different country, so the link opens the wrong chat or none at all. Numbers
 * that look Indian get "91"; anything already international is left alone.
 * Returns "" if the input isn't a plausible E.164 phone number (e.g. "N/A",
 * too short, or a 10-digit STD landline starting with 0).
 */
export function whatsappDigits(s: string | null | undefined): string {
  let d = digitsOnly(firstPhoneSegment(s));
  if (d.startsWith("00")) d = d.slice(2); // 0091... international prefix
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1); // trunk 0
  if (d.length === 10 && !d.startsWith("0")) d = `91${d}`;
  if (d.length < 8 || d.length > 15 || d.startsWith("0")) return "";
  return d;
}

export function whatsappConfigured(): boolean {
  return !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export type WhatsAppTemplate = {
  /** Approved template name in WhatsApp Manager. */
  name: string;
  /** Template language code, e.g. "en" or "hi". */
  language: string;
  /** Values for the body placeholders {{1}}, {{2}}… in order. */
  params: string[];
};

/**
 * The reminder template configured on the server, if any. Messages a business
 * starts (like the weekly reminder) must use a template Meta has approved;
 * plain text is only accepted within 24 hours of the customer writing to us.
 */
export function reminderTemplateName(): string | null {
  return process.env.WHATSAPP_TEMPLATE?.trim() || null;
}

/** Template parameters may not contain newlines, tabs or 4+ spaces in a row. */
function templateParam(s: string): string {
  return s.replace(/[\n\t]+/g, " ").replace(/ {4,}/g, "   ").trim() || "-";
}

/** Cloud API request body: a template when given, else plain text. */
export function buildWhatsAppPayload(number: string, body: string, template?: WhatsAppTemplate) {
  if (template) {
    return {
      messaging_product: "whatsapp",
      to: number,
      type: "template",
      template: {
        name: template.name,
        language: { code: template.language },
        components: [
          {
            type: "body",
            parameters: template.params.map((text) => ({ type: "text", text: templateParam(text) })),
          },
        ],
      },
    };
  }
  return { messaging_product: "whatsapp", to: number, type: "text", text: { body } };
}

/**
 * Send a WhatsApp message via the Meta Cloud API — an approved template when
 * one is passed, otherwise plain text. When credentials are not set (local dev
 * / before onboarding), it falls back to a dry run that logs the message
 * instead of sending, so the whole flow is testable offline.
 */
export async function sendWhatsApp(
  to: string,
  body: string,
  template?: WhatsAppTemplate,
): Promise<WhatsAppResult> {
  const number = whatsappDigits(to);
  if (!number) return { ok: false, dryRun: false, detail: "No phone number" };

  if (!whatsappConfigured()) {
    // eslint-disable-next-line no-console
    console.log(`[whatsapp:dry-run] -> ${number}${template ? ` (template ${template.name})` : ""}\n${body}\n`);
    return { ok: true, dryRun: true, detail: "Dry run (WhatsApp not configured)" };
  }

  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const token = process.env.WHATSAPP_TOKEN!;

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildWhatsAppPayload(number, body, template)),
    });

    if (!res.ok) {
      const text = await res.text();
      return { ok: false, dryRun: false, detail: `HTTP ${res.status}: ${text.slice(0, 200)}` };
    }
    return { ok: true, dryRun: false, detail: template ? `Sent (template ${template.name})` : "Sent" };
  } catch (e) {
    return {
      ok: false,
      dryRun: false,
      detail: e instanceof Error ? e.message : "Send failed",
    };
  }
}
