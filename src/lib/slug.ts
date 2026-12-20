/**
 * Store web addresses (`/s/<slug>`, and later `<slug>.medicare.voraus.in`).
 *
 * Many UP shops have Hindi names. The old slugify kept only a–z/0–9, so
 * "शिव मेडिकल स्टोर" became just "store". Devanagari is now transliterated to
 * Latin letters first ("shiv-medikal-stor"), and the admin can type their own.
 */

export const MAX_SLUG_LENGTH = 60;

/** Subdomain labels reserved by infrastructure / middleware — never valid store slugs. */
export const RESERVED_SLUGS = new Set([
  "www",
  "admin",
  "api",
  "app",
  "mail",
  "cpanel",
  "webmail",
]);

const VOWELS: Record<string, string> = {
  "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ऋ": "ri",
  "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o", "ॲ": "e",
};
const MATRAS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॅ": "e", "ॉ": "o",
};
const CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n",
  "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "व": "v",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h",
  // precomposed nukta letters
  "क़": "q", "ख़": "kh", "ग़": "g", "ज़": "z", "ड़": "r", "ढ़": "rh", "फ़": "f", "य़": "y",
};
// base letter + combining nukta (U+093C)
const NUKTA: Record<string, string> = { "क": "q", "ज": "z", "ड": "r", "ढ": "rh", "फ": "f" };
const SIGNS: Record<string, string> = { "ं": "n", "ँ": "n", "ः": "h" };
const VIRAMA = "्";
const NUKTA_SIGN = "़";

/** Transliterate Devanagari to plain Latin letters; other text passes through. */
export function transliterateDevanagari(input: string): string {
  const chars = [...input.normalize("NFC")];
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (CONSONANTS[c] !== undefined) {
      let base = CONSONANTS[c];
      let j = i + 1;
      if (chars[j] === NUKTA_SIGN) {
        base = NUKTA[c] ?? base;
        j++;
      }
      out += base;
      const next = chars[j];
      if (next === VIRAMA) {
        j++; // no inherent vowel
      } else if (next !== undefined && MATRAS[next] !== undefined) {
        out += MATRAS[next];
        j++;
      } else {
        // Inherent "a" — dropped at the end of a word (राम → ram, not rama).
        const atWordEnd = next === undefined || !/[\u0900-\u097F]/.test(next) || next === "।";
        if (!atWordEnd) out += "a";
      }
      i = j - 1;
    } else if (VOWELS[c] !== undefined) {
      out += VOWELS[c];
    } else if (MATRAS[c] !== undefined) {
      out += MATRAS[c];
    } else if (SIGNS[c] !== undefined) {
      out += SIGNS[c];
    } else if (c >= "०" && c <= "९") {
      out += String(c.charCodeAt(0) - 0x0966);
    } else if (c === VIRAMA || c === NUKTA_SIGN) {
      // stray sign — skip
    } else if (/[\u0900-\u097F]/.test(c)) {
      out += " "; // danda and other punctuation
    } else {
      out += c;
    }
  }
  return out;
}

function clean(s: string): string {
  return transliterateDevanagari(s)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // é → e
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/^-+|-+$/g, "");
}

/** Web address from a store name (Hindi or English). Never empty or reserved. */
export function slugify(name: string): string {
  const s = clean(name) || "store";
  return RESERVED_SLUGS.has(s) ? `${s}-store` : s;
}

/**
 * Normalise an address the admin typed ("Shiv Medical" or a pasted
 * "/s/shiv-medical"). Returns null if nothing usable remains or if reserved.
 */
export function normalizeCustomSlug(input: string): string | null {
  const last = input.trim().replace(/\/+$/, "").split("/").pop() ?? "";
  const s = clean(last);
  if (s.length < 3 || RESERVED_SLUGS.has(s)) return null;
  return s;
}
