import express, { ErrorRequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { CONFIG } from './config.js';
import { searchRouter } from './routes/search.js';
import { barcodeRouter } from './routes/barcode.js';
import { authRouter } from './routes/auth.js';
import { syncRouter } from './routes/sync.js';

const app = express();
app.use(express.json());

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
app.use(authRouter);
app.use(syncRouter);

app.get('/health', (_req, res) => res.json({ ok: true }));

// Catches anything routes/middleware above didn't handle (DB errors, bad
// JSON, etc.) so clients always get a JSON response instead of Express's
// default HTML error page — which would also leak stack traces.
const jsonErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error('[unhandled]', err);
  res.status(500).json({ error: 'Internal server error' });
};
app.use(jsonErrorHandler);

app.listen(CONFIG.port, () => {
  console.log(`macro-tracker-backend listening on :${CONFIG.port}`);
});
