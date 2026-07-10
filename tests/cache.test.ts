import { describe, it, expect, vi, beforeEach } from 'vitest';

const store = new Map<string, string>();

vi.mock('redis', () => ({
  createClient: () => ({
    on: () => {},
    connect: async () => {},
    get: async (key: string) => store.get(key) ?? null,
    set: async (key: string, value: string) => {
      store.set(key, value);
    },
    quit: async () => {},
  }),
}));

const { cacheGet, cacheSet } = await import('../src/cache.js');

describe('cache', () => {
  beforeEach(() => {
    store.clear();
  });

  it('reports a miss when the key was never set', async () => {
    const result = await cacheGet('missing');
    expect(result).toEqual({ hit: false, value: null });
  });

  it('reports a hit with the stored value, including a cached null', async () => {
    await cacheSet('barcode:123', null, 60);
    const result = await cacheGet('barcode:123');
    expect(result).toEqual({ hit: true, value: null });
  });

  it('round-trips a non-null value', async () => {
    await cacheSet('search:arroz:1', [{ id: 'off-1', name: 'Arroz' }], 60);
    const result = await cacheGet('search:arroz:1');
    expect(result.hit).toBe(true);
    expect(result.value).toEqual([{ id: 'off-1', name: 'Arroz' }]);
  });
});
