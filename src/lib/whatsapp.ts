export type WhatsAppResult = {
  ok: boolean;
  dryRun: boolean;
  detail?: string;
};

export function digitsOnly(s: string): string {
  return s.replace(/[^0-9]/g, "");
}

/**
 * A phone number as WhatsApp needs it: digits with the country code, no "+".
 *
 * Owners usually type Indian mobiles without the country code ("98765 43210")
 * or with a trunk 0 ("09876543210"). wa.me and the Cloud API read those as a
 * different country, so the link opens the wrong chat or none at all. Numbers
 * that look Indian get "91"; anything already international is left alone.
 */
export function whatsappDigits(s: string | null | undefined): string {
  let d = digitsOnly(s ?? "");
  if (d.startsWith("00")) d = d.slice(2); // 0091... international prefix
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1); // trunk 0
  if (d.length === 10) d = `91${d}`;
  return d;
}

export function whatsappConfigured(): boolean {
  return !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

/**
 * Send a WhatsApp text via the Meta Cloud API. When credentials are not set
 * (local dev / before onboarding a BSP), it falls back to a dry run that logs
 * the message instead of sending, so the whole flow is testable offline.
 */
export async function sendWhatsApp(to: string, body: string): Promise<WhatsAppResult> {
  const number = whatsappDigits(to);
  if (!number) return { ok: false, dryRun: false, detail: "No phone number" };

  if (!whatsappConfigured()) {
    // eslint-disable-next-line no-console
    console.log(`[whatsapp:dry-run] -> ${number}\n${body}\n`);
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
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: number,
        type: "text",
        text: { body },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return { ok: false, dryRun: false, detail: `HTTP ${res.status}: ${text.slice(0, 200)}` };
    }
    return { ok: true, dryRun: false, detail: "Sent" };
  } catch (e) {
    return {
      ok: false,
      dryRun: false,
      detail: e instanceof Error ? e.message : "Send failed",
    };
  }
}
