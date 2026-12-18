import { cleanName, nameKey } from "@/lib/import";

/**
 * Product categories are free text, so "Joint Pain" and "joint pain " used to
 * become two tabs on the public Shop. Group them ignoring capitals and extra
 * spaces, showing the first spelling seen.
 */
export function unifyCategories<T extends { category: string }>(items: T[]): T[] {
  const spelling = new Map<string, string>();
  return items.map((item) => {
    const key = nameKey(item.category);
    if (!spelling.has(key)) spelling.set(key, cleanName(item.category));
    return { ...item, category: spelling.get(key)! };
  });
}

/** The spelling to save: an existing category's if it matches, else the tidied input. */
export function matchCategory(input: string, existing: string[]): string {
  const key = nameKey(input);
  return existing.find((c) => nameKey(c) === key) ?? cleanName(input);
}
