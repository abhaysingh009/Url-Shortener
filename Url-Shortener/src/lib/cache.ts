import { Redis } from "@upstash/redis";

export type CachedLink = {
  id: string;
  code: string;
  normalizedUrl: string;
  isActive: boolean;
  expiresAt: string | null;
};

const redisClient =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN
      })
    : null;

const memoryCache = new Map<string, CachedLink>();
const CACHE_TTL_SECONDS = 60 * 10;

function cacheKey(code: string) {
  return `link:${code}`;
}

export async function getCachedLink(code: string) {
  const key = cacheKey(code);

  if (!redisClient) {
    return memoryCache.get(key) ?? null;
  }

  return (await redisClient.get<CachedLink>(key)) ?? null;
}

export async function setCachedLink(payload: CachedLink) {
  const key = cacheKey(payload.code);

  if (!redisClient) {
    memoryCache.set(key, payload);
    return;
  }

  await redisClient.set(key, payload, { ex: CACHE_TTL_SECONDS });
}

export async function deleteCachedLink(code: string) {
  const key = cacheKey(code);

  if (!redisClient) {
    memoryCache.delete(key);
    return;
  }

  await redisClient.del(key);
}

