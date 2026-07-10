import { Router } from 'express';
import { CONFIG } from '../config.js';
import { cacheGet, cacheSet } from '../cache.js';
import { fetchByBarcode } from '../off-client.js';
import { Food } from '../types.js';

export const barcodeRouter = Router();

barcodeRouter.get('/barcode/:code', async (req, res) => {
  const barcode = req.params.code;

  const cacheKey = `barcode:${barcode}`;
  const cached = await cacheGet<Food | null>(cacheKey);
  if (cached.hit) {
    return res.json({ result: cached.value, cached: true });
  }

  try {
    const result = await fetchByBarcode(barcode);
    // Cache misses too (null), just with a shorter TTL, so a bad scan doesn't
    // keep hammering upstream on repeated attempts.
    await cacheSet(cacheKey, result, result ? CONFIG.cache.barcodeTtlSeconds : 60);
    res.json({ result, cached: false });
  } catch (err) {
    console.error('[barcode] upstream error', err);
    res.status(502).json({ error: 'Falha ao buscar na Open Food Facts.' });
  }
});
