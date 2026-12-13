// Simple in-memory fixed-window rate limiter.
// NOTE: process-local — fine for a single instance / MVP. For multi-instance or
// serverless deployments, back this with Redis or a durable store.

type Entry = { count: number; resetAt: number };

const buckets = new Map<string, Entry>();

/**
 * Returns true if the action is allowed, false if the limit is exceeded.
 * @param key     unique bucket key (e.g. `login:${ip}:${email}`)
 * @param limit   max attempts per window
 * @param windowMs window length in milliseconds
 */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;

  entry.count += 1;
  return true;
}
