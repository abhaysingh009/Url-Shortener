import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { DEFAULT_RATE_LIMIT } from "@/lib/constants";

const redisClient =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN
      })
    : null;

const limiter = redisClient
  ? new Ratelimit({
      redis: redisClient,
      limiter: Ratelimit.slidingWindow(DEFAULT_RATE_LIMIT.maxRequests, `${DEFAULT_RATE_LIMIT.windowSeconds} s`),
      analytics: true,
      prefix: "url-shortener"
    })
  : null;

const inMemoryHits = new Map<string, { count: number; resetAt: number }>();

export async function checkRateLimit(identifier: string) {
  if (limiter) {
    const result = await limiter.limit(identifier);
    return {
      success: result.success,
      remaining: result.remaining,
      limit: result.limit,
      reset: result.reset
    };
  }

  const now = Date.now();
  const windowMs = DEFAULT_RATE_LIMIT.windowSeconds * 1000;
  const entry = inMemoryHits.get(identifier);

  if (!entry || now > entry.resetAt) {
    inMemoryHits.set(identifier, { count: 1, resetAt: now + windowMs });
    return {
      success: true,
      remaining: DEFAULT_RATE_LIMIT.maxRequests - 1,
      limit: DEFAULT_RATE_LIMIT.maxRequests,
      reset: now + windowMs
    };
  }

  entry.count += 1;
  inMemoryHits.set(identifier, entry);

  return {
    success: entry.count <= DEFAULT_RATE_LIMIT.maxRequests,
    remaining: Math.max(0, DEFAULT_RATE_LIMIT.maxRequests - entry.count),
    limit: DEFAULT_RATE_LIMIT.maxRequests,
    reset: entry.resetAt
  };
}

