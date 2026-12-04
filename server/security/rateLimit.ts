import crypto from 'node:crypto';

/**
 * Single-instance in-memory sliding window rate limiter.
 * Note: In serverless multi-instance production deployments, attach Redis / Upstash KV
 * for distributed rate limiting across edge isolates.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function createRequestId(): string {
  return crypto.randomUUID();
}

export function checkSingleInstanceRateLimit(
  key: string,
  maxRequests = Number(process.env.API_RATE_LIMIT_MAX || 60),
  windowMs = 60_000
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || now > existing.resetAt) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, maxRequests - 1), resetAt };
  }
  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }
  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAt: existing.resetAt,
  };
}
