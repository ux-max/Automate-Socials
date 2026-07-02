import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Simple in-memory fallback for local dev when Redis is not configured
class InMemoryRateLimiter {
  private cache = new Map<string, { count: number; reset: number }>();

  async limit(key: string, limitCount: number, windowMs: number) {
    const now = Date.now();
    const current = this.cache.get(key);

    if (!current || now > current.reset) {
      this.cache.set(key, { count: 1, reset: now + windowMs });
      return { success: true, limit: limitCount, remaining: limitCount - 1, reset: now + windowMs };
    }

    if (current.count >= limitCount) {
      return { success: false, limit: limitCount, remaining: 0, reset: current.reset };
    }

    current.count += 1;
    return { success: true, limit: limitCount, remaining: limitCount - current.count, reset: current.reset };
  }
}

let ratelimiter: any;

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

if (redisUrl && redisToken) {
  const redis = new Redis({
    url: redisUrl,
    token: redisToken,
  });

  // Create two limiters: one for write routes, one for read/other routes
  ratelimiter = {
    write: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 writes per minute
      analytics: true,
      prefix: 'ratelimit:write',
    }),
    read: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(60, '1 m'), // 60 reads per minute
      analytics: true,
      prefix: 'ratelimit:read',
    }),
  };
} else {
  // Only warn once to avoid logging clutter
  if (typeof global !== 'undefined' && !(global as any).__warnedAboutRedis) {
    console.warn('[Rate Limit] UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN not configured. Falling back to in-memory rate limiting.');
    (global as any).__warnedAboutRedis = true;
  }
  
  const localWriteLimiter = new InMemoryRateLimiter();
  const localReadLimiter = new InMemoryRateLimiter();

  ratelimiter = {
    write: {
      limit: async (key: string) => {
        const res = await localWriteLimiter.limit(key, 10, 60 * 1000);
        return { success: res.success, remaining: res.remaining, reset: res.reset };
      }
    },
    read: {
      limit: async (key: string) => {
        const res = await localReadLimiter.limit(key, 60, 60 * 1000);
        return { success: res.success, remaining: res.remaining, reset: res.reset };
      }
    }
  };
}

export async function isRateLimited(key: string, type: 'read' | 'write' = 'read') {
  const limiter = type === 'write' ? ratelimiter.write : ratelimiter.read;
  const result = await limiter.limit(key);
  return result;
}
