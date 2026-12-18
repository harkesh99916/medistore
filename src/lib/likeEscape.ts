/**
 * Prisma passes `startsWith` / `contains` text straight into a SQL LIKE pattern
 * without escaping, so `%` and `_` typed by a user act as wildcards (a search
 * for "%" matched the whole catalogue). Escape them (and the escape char
 * itself) so the text is matched literally.
 */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}
