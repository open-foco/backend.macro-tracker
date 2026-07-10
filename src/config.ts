export const CONFIG = {
  port: Number(process.env.PORT ?? 3000),
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  openFoodFacts: {
    base: 'https://br.openfoodfacts.org',
    world: 'https://world.openfoodfacts.org',
  },
  cache: {
    searchTtlSeconds: 60 * 60, // 1h — search results change more often
    barcodeTtlSeconds: 60 * 60 * 24, // 24h — a product's data rarely changes
  },
  upstream: {
    minGapMs: 350,
    retryBackoffMs: 800,
  },
};
