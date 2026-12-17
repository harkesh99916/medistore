/**
 * The public site origin (e.g. https://medicare.voraus.in) used in QR codes,
 * WhatsApp reminders and dashboard links.
 *
 * The env value is validated, not trusted: a malformed setting (for example two
 * .env lines run together, which once produced
 * "https://medicare.voraus.inADMIN_EMAIL=…@gmail.com") must never end up in a
 * printed QR code or expose anything. Only a bare http(s) origin is accepted;
 * anything else falls back to a safe default.
 */
export function normalizeBaseUrl(raw: string | undefined | null, fallback: string): string {
  const value = (raw ?? "").trim().replace(/^['"]|['"]$/g, "").replace(/\/+$/, "");
  if (!value) return fallback;
  try {
    const u = new URL(value);
    const isHttp = u.protocol === "https:" || u.protocol === "http:";
    const bareOrigin = !u.username && !u.password && u.pathname === "/" && !u.search && !u.hash;
    // Hostnames are letters, digits, dots, hyphens (and a port) only.
    const cleanHost = /^[a-z0-9.-]+(:\d+)?$/i.test(u.host);
    if (isHttp && bareOrigin && cleanHost) return u.origin;
  } catch {
    /* fall through */
  }
  return fallback;
}

export function publicBaseUrl(): string {
  const fallback =
    process.env.NODE_ENV === "production" ? "https://medicare.voraus.in" : "http://localhost:3000";
  return normalizeBaseUrl(process.env.NEXT_PUBLIC_BASE_URL, fallback);
}
