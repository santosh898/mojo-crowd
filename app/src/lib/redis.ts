// Redis client for caching
// This is a placeholder implementation that can be replaced with actual Redis
// when REDIS_URL is configured in production

type CacheValue = string | number | object | null;

class InMemoryCache {
  private cache: Map<string, { value: CacheValue; expiry: number | null }> =
    new Map();

  async get(key: string): Promise<CacheValue> {
    const item = this.cache.get(key);
    if (!item) return null;

    if (item.expiry && Date.now() > item.expiry) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  async set(
    key: string,
    value: CacheValue,
    ttlSeconds?: number,
  ): Promise<void> {
    const expiry = ttlSeconds ? Date.now() + ttlSeconds * 1000 : null;
    this.cache.set(key, { value, expiry });
  }

  async del(key: string): Promise<void> {
    this.cache.delete(key);
  }

  async delPattern(pattern: string): Promise<void> {
    const regex = new RegExp(pattern.replace("*", ".*"));
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }
}

// Use in-memory cache for development, can be replaced with actual Redis client
export const redis = new InMemoryCache();

// Helper functions for common cache operations
export async function getCachedData<T>(key: string): Promise<T | null> {
  const data = await redis.get(key);
  return data as T | null;
}

export async function setCachedData<T extends CacheValue>(
  key: string,
  data: T,
  ttlSeconds: number = 300,
): Promise<void> {
  await redis.set(key, data, ttlSeconds);
}

export async function invalidateCache(pattern: string): Promise<void> {
  await redis.delPattern(pattern);
}
