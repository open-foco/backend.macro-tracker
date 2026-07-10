import { Router } from 'express';
import { CONFIG } from '../config.js';
import { cacheGet, cacheSet } from '../cache.js';
import { fetchSearchResults } from '../off-client.js';
import { Food } from '../types.js';

export const searchRouter = Router();

searchRouter.get('/search', async (req, res) => {
  const query = String(req.query.q ?? '').trim();
  const page = Number(req.query.page ?? 1);

  if (query.length < 3) {
    return res.json({ results: [] });
  }

  const cacheKey = `search:${query.toLowerCase()}:${page}`;
  const cached = await cacheGet<Food[]>(cacheKey);
  if (cached.hit) {
    return res.json({ results: cached.value, cached: true });
  }

  try {
    const results = await fetchSearchResults(query, page);
    await cacheSet(cacheKey, results, CONFIG.cache.searchTtlSeconds);
    res.json({ results, cached: false });
  } catch (err) {
    console.error('[search] upstream error', err);
    res.status(502).json({ error: 'Falha ao buscar na Open Food Facts.' });
  }
});
