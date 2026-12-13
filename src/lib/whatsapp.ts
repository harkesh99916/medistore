export type WhatsAppResult = {
  ok: boolean;
  dryRun: boolean;
  detail?: string;
};

export function digitsOnly(s: string): string {
  return s.replace(/[^0-9]/g, "");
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
  const number = digitsOnly(to);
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
