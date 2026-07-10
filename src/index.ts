import express from 'express';
import rateLimit from 'express-rate-limit';
import { CONFIG } from './config.js';
import { searchRouter } from './routes/search.js';
import { barcodeRouter } from './routes/barcode.js';

const app = express();

// Protects the proxy itself from a single abusive client, independent of the
// upstream OFF throttle (which protects OFF from every client combined).
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

app.use(searchRouter);
app.use(barcodeRouter);

app.get('/health', (_req, res) => res.json({ ok: true }));

app.listen(CONFIG.port, () => {
  console.log(`macro-tracker-backend listening on :${CONFIG.port}`);
});
