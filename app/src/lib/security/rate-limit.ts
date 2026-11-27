import { ApiError } from "@/lib/api-errors";
import { getRedisClient } from "@/lib/redis";

interface MemoryWindow {
  timestamps: number[];
}

const memoryStore = new Map<string, MemoryWindow>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Sliding-window rate limiter backed by Upstash Redis when configured,
 * falling back to an in-process sliding window.
 */
export async function checkSlidingRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = now - windowMs;
  const redis = getRedisClient();

  if (redis) {
    try {
      const redisKey = `ea:rl:${key}`;
      await redis.zremrangebyscore(redisKey, 0, windowStart);
      const count = await redis.zcard(redisKey);
      if (count >= limit) {
        const oldest = await redis.zrange<string[]>(redisKey, 0, 0, { withScores: false });
        const oldestScore = oldest.length ? Number(oldest[0].split(":")[0]) : now;
        const retryMs = Math.max(1000, windowMs - (now - oldestScore));
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil(retryMs / 1000),
        };
      }
      const member = `${now}:${Math.random().toString(36).slice(2, 8)}`;
      await redis.zadd(redisKey, { score: now, member });
      await redis.pexpire(redisKey, windowMs);
      return {
        allowed: true,
        remaining: Math.max(0, limit - count - 1),
        retryAfterSeconds: 0,
      };
    } catch {
      // Fall through to memory store if Redis is unreachable
    }
  }

  const entry = memoryStore.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0] ?? now;
    const retryMs = Math.max(1000, windowMs - (now - oldest));
    memoryStore.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryMs / 1000),
    };
  }

  entry.timestamps.push(now);
  memoryStore.set(key, entry);
  return {
    allowed: true,
    remaining: Math.max(0, limit - entry.timestamps.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Throws a 429 ApiError (with Retry-After metadata) when the sliding-window budget is exceeded.
 */
export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const rl = await checkSlidingRateLimit(key, limit, windowMs);
  if (!rl.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      `Too many requests. Please wait ${rl.retryAfterSeconds}s and retry.`,
      { retryAfterSeconds: rl.retryAfterSeconds }
    );
  }
  return rl;
}
