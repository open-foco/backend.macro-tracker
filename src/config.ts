export const CONFIG = {
  port: Number(process.env.PORT ?? 3000),
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  sqlitePath: process.env.SQLITE_PATH ?? './data/app.db',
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
  auth: {
    googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
    jwtSecret: process.env.JWT_SECRET ?? '',
    jwtExpiresInSeconds: 60 * 60 * 24 * 30, // 30 days
  },
};
