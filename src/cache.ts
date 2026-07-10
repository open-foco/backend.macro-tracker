import { createClient, RedisClientType } from 'redis';
import { CONFIG } from './config.js';

let client: RedisClientType | null = null;

export async function getRedisClient(): Promise<RedisClientType> {
  if (client) return client;
  client = createClient({ url: CONFIG.redisUrl });
  client.on('error', (err) => console.error('[redis] connection error', err));
  await client.connect();
  return client;
}

export interface CacheResult<T> {
  hit: boolean;
  value: T | null;
}

export async function cacheGet<T>(key: string): Promise<CacheResult<T>> {
  const redis = await getRedisClient();
  const raw = await redis.get(key);
  if (raw === null) return { hit: false, value: null };
  return { hit: true, value: JSON.parse(raw) as T };
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  const redis = await getRedisClient();
  await redis.set(key, JSON.stringify(value), { EX: ttlSeconds });
}

export async function closeRedisClient(): Promise<void> {
  if (client) {
    await client.quit();
    client = null;
  }
}
