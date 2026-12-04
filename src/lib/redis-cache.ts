/**
 * Redis-backed cache helper for Crowdfunding-VN
 *
 * API compatible with the old CampaignCache (get/set with a TTL),
 * but it runs server-side through ioredis instead of an in-memory Map.
 *
 * Key namespace:
 *   cfvn:campaigns:<queryString>  — campaign lists by filter
 *   cfvn:stats:v2                 — platform statistics
 */

import { redisGet, redisSet, redisDel, redisDelByPrefix, redisSetNx } from "@/lib/redis";

/** Default TTL: 5 minutes */
const DEFAULT_TTL_SECONDS = 300;

// ────────────────────────────────────────────────────────────
// Generic cache helpers
// ────────────────────────────────────────────────────────────

/**
 * Read cached data and parse JSON.
 * Returns null on a miss or a parse error.
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await redisGet(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn("[RedisCache] cacheGet parse error:", (err as Error).message);
    return null;
  }
}

/**
 * Serialize and store data in Redis with a TTL.
 */
export async function cacheSet<T>(
  key: string,
  data: T,
  ttlSeconds: number = DEFAULT_TTL_SECONDS
): Promise<void> {
  try {
    const serialized = JSON.stringify(data);
    await redisSet(key, serialized, ttlSeconds);
  } catch (err) {
    console.warn("[RedisCache] cacheSet serialize error:", (err as Error).message);
  }
}

/**
 * Delete one cache key.
 */
export async function cacheDel(key: string): Promise<void> {
  await redisDel(key);
}

/**
 * Invalidate every key under a prefix.
 * Use after data changes (create/update/delete).
 */
export async function cacheInvalidatePrefix(prefix: string): Promise<void> {
  await redisDelByPrefix(prefix);
}

// ────────────────────────────────────────────────────────────
// Key builders (centralized so they stay easy to maintain)
// ────────────────────────────────────────────────────────────

/** Prefix for every campaign cache key */
export const CAMPAIGNS_CACHE_PREFIX = "cfvn:campaigns:";

/** Key for the stats cache */
export const STATS_CACHE_KEY = "cfvn:stats:v2";

/**
 * Build a campaign cache key from a query string.
 * The raw URL query string is the suffix.
 */
export function buildCampaignsCacheKey(queryString: string): string {
  return CAMPAIGNS_CACHE_PREFIX + (queryString || "default");
}

/** Add a little random time so many keys do not expire on the same beat. */
export function withTtlJitter(baseSeconds: number, spreadSeconds = 60): number {
  const spread = Math.max(0, Math.floor(spreadSeconds));
  return baseSeconds + Math.floor(Math.random() * (spread + 1));
}

/**
 * One request holds a Redis lock and fills the cache. Others wait for that fill,
 * so a stampede of cache misses does not hit the database at once.
 */
export async function cacheReadThrough<T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>
): Promise<T> {
  const cached = await cacheGet<T>(key);
  if (cached !== null) return cached;

  const lockKey = key + ":lock";
  const gotLock = await redisSetNx(lockKey, "1", 15);
  if (!gotLock) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 120));
      const again = await cacheGet<T>(key);
      if (again !== null) return again;
    }
  }

  try {
    const fresh = await load();
    await cacheSet(key, fresh, withTtlJitter(ttlSeconds));
    return fresh;
  } finally {
    if (gotLock) await redisDel(lockKey);
  }
}
