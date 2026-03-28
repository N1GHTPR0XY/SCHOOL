const buckets = new Map<string, number[]>();

/**
 * Simple in-memory sliding-window limiter (per server instance).
 * Suitable for contact forms and similar low-volume endpoints.
 */
export function allowRateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const windowStart = now - windowMs;
  const prev = buckets.get(key) ?? [];
  const next = prev.filter((t) => t > windowStart);
  if (next.length >= max) {
    buckets.set(key, next);
    return false;
  }
  next.push(now);
  buckets.set(key, next);
  return true;
}
