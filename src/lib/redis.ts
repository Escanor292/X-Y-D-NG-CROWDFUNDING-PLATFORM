/**
 * Redis singleton client — follows the prisma.ts pattern
 *
 * - Singleton via globalForRedis so dev mode (HMR) does not open extra connections
 * - ioredis picks up TLS from a rediss:// URL — no extra config
 * - Retry strategy: up to 3 attempts, increasing delay, max 5000ms
 * - Graceful degradation: every helper try/catches, returns null on error, and does NOT throw
 */

import Redis from "ioredis";

// ────────────────────────────────────────────────────────────
// Singleton setup (same idea as globalForPrisma)
// ────────────────────────────────────────────────────────────

const globalForRedis = global as unknown as { redis: Redis | undefined };

function createRedisClient(): Redis {
  const url = process.env.REDIS_URL;

  if (!url) {
    console.warn("[Redis] REDIS_URL is not configured. Redis cache will be skipped.");
    // Return null — helpers catch every operation
    return null as unknown as Redis;
  }

  const client = new Redis(url, {
    // ioredis handles TLS when the URL is rediss://
    // Retry strategy: 3 attempts, delay increases up to 5 seconds
    retryStrategy(times: number) {
      if (times > 3) {
        console.warn("[Redis] Tried to connect " + times + " times, stop retry.");
        return null; // Stop retrying
      }
      const delay = Math.min(times * 500, 5000);
      return delay;
    },
    // Disable enableReadyCheck so the app is not blocked while Redis is not ready
    enableReadyCheck: false,
    // Connection timeout
    connectTimeout: 5000,
    // Retry limit per request
    maxRetriesPerRequest: 1,
    // Connect as soon as the instance is created
    lazyConnect: false,
  });

  client.on("connect", () => {
    console.log("[Redis] ✓ Connected to Redis Cloud");
  });

  client.on("error", (err: Error) => {
    // Log a warning but do NOT throw — the app keeps running without cache
    console.warn("[Redis] Connection error:", err.message);
  });

  client.on("close", () => {
    console.warn("[Redis] Connection closed");
  });

  return client;
}

export const redisClient: Redis =
  globalForRedis.redis ?? createRedisClient();

if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redisClient;
}

// ────────────────────────────────────────────────────────────
// Helper functions with graceful degradation
// ────────────────────────────────────────────────────────────

/**
 * Read a value from Redis.
 * @returns The string value, or null on a miss / error
 */
export async function redisGet(key: string): Promise<string | null> {
  try {
    if (!redisClient) return null;
    return await redisClient.get(key);
  } catch (err) {
    console.warn("[Redis] redisGet(\"" + key + "\") failed:", (err as Error).message);
    return null;
  }
}

/**
 * Store a value in Redis with a TTL (seconds).
 * @param ttlSeconds TTL in seconds (default 300s = 5 minutes)
 */
export async function redisSet(
  key: string,
  value: string,
  ttlSeconds: number = 300
): Promise<void> {
  try {
    if (!redisClient) return;
    await redisClient.set(key, value, "EX", ttlSeconds);
  } catch (err) {
    console.warn("[Redis] redisSet(\"" + key + "\") failed:", (err as Error).message);
  }
}

/**
 * Delete one key from Redis.
 */
export async function redisDel(key: string): Promise<void> {
  try {
    if (!redisClient) return;
    await redisClient.del(key);
  } catch (err) {
    console.warn("[Redis] redisDel(\"" + key + "\") failed:", (err as Error).message);
  }
}

/** SET NX EX. true if the lock is acquired. If Redis errors or is not configured, return true so the request can still proceed. */
export async function redisSetNx(key: string, value: string, ttlSeconds: number): Promise<boolean> {
  try {
    if (!redisClient) return true;
    const result = await redisClient.set(key, value, "EX", ttlSeconds, "NX");
    return result === "OK";
  } catch (err) {
    console.warn("[Redis] redisSetNx(\"" + key + "\") failed:", (err as Error).message);
    return true;
  }
}

/** ok = still within quota, limited = window exceeded, unavailable = Redis could not count. */
export async function redisRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<"ok" | "limited" | "unavailable"> {
  try {
    if (!redisClient) return "unavailable";
    const count = await redisClient.eval(
      "local c = redis.call('INCR', KEYS[1]) if c == 1 or redis.call('TTL', KEYS[1]) < 0 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end return c",
      1,
      key,
      String(windowSeconds)
    );
    return Number(count) <= limit ? "ok" : "limited";
  } catch (err) {
    console.warn("[Redis] redisRateLimit(\"" + key + "\") failed:", (err as Error).message);
    return "unavailable";
  }
}

/**
 * Delete every key with a prefix (SCAN so Redis is not blocked).
 * Use this to invalidate a cache group (for example after writing campaigns).
 */
export async function redisDelByPrefix(prefix: string): Promise<void> {
  try {
    if (!redisClient) return;

    // Use SCAN instead of KEYS so production Redis is not blocked
    let cursor = "0";
    do {
      const [nextCursor, keys] = await redisClient.scan(
        cursor,
        "MATCH",
        prefix + "*",
        "COUNT",
        100
      );
      cursor = nextCursor;

      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
    } while (cursor !== "0");
  } catch (err) {
    console.warn("[Redis] redisDelByPrefix(\"" + prefix + "\") failed:", (err as Error).message);
  }
}

/**
 * Flush the entire Redis DB — ONLY for development/testing.
 */
export async function redisFlushAll(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    console.warn("[Redis] redisFlushAll() is blocked in production.");
    return;
  }
  try {
    if (!redisClient) return;
    await redisClient.flushall();
    console.log("[Redis] Flushed the entire cache.");
  } catch (err) {
    console.warn("[Redis] redisFlushAll() failed:", (err as Error).message);
  }
}

export default redisClient;
