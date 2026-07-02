type CacheEntry<T> = {
  data: T;
  expiry: number;
};

// Use global to persist across hot reloads in Next.js dev server
const globalForCache = globalThis as unknown as {
  apiCache?: Map<string, CacheEntry<any>>;
};

const cache = globalForCache.apiCache ?? new Map<string, CacheEntry<any>>();
if (process.env.NODE_ENV !== 'production') {
  globalForCache.apiCache = cache;
}

export const apiCache = {
  get<T>(key: string): T | null {
    const entry = cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      cache.delete(key);
      return null;
    }
    return entry.data as T;
  },

  set<T>(key: string, data: T, ttlMs: number): void {
    cache.set(key, {
      data,
      expiry: Date.now() + ttlMs,
    });
  },

  delete(key: string): void {
    cache.delete(key);
  },

  deletePrefix(prefix: string): void {
    cache.forEach((_, key) => {
      if (key.startsWith(prefix)) {
        cache.delete(key);
      }
    });
  },

  clear(): void {
    cache.clear();
  },
};
