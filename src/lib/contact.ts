import { whatsappDigits, telHrefFromPhone } from "@/lib/whatsapp";

/**
 * Public contact channels for the marketing page, read from server-side env
 * vars at request time (the page is force-dynamic) so no personal details are
 * hardcoded in the repo and values can be set in the host's runtime .env without
 * a rebuild. Any unset channel is simply omitted from the page.
 */
export type ContactChannels = {
  whatsapp: string | null; // wa.me href
  phone: string | null; // tel: href
  email: string | null; // mailto: href
  phoneLabel: string | null; // human-readable number
  emailLabel: string | null; // human-readable email
};

export function contactChannels(): ContactChannels {
  const wa = process.env.CONTACT_WHATSAPP?.trim() || "";
  const phone = process.env.CONTACT_PHONE?.trim() || "";
  const email = process.env.CONTACT_EMAIL?.trim() || "";

  const waDigits = whatsappDigits(wa);

  return {
    whatsapp: waDigits ? `https://wa.me/${waDigits}` : null,
    phone: phone ? telHrefFromPhone(phone) : null,
    email: email ? `mailto:${email}` : null,
    phoneLabel: phone || null,
    emailLabel: email || null,
  };
}

export function hasAnyContact(c: ContactChannels): boolean {
  return !!(c.whatsapp || c.phone || c.email);
}
