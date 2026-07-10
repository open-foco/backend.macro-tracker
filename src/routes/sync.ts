import { Router } from 'express';
import { getDb } from '../db.js';
import { requireAuth } from '../auth/middleware.js';
import { fetchSyncState, mergeSyncChangeset } from '../sync-store.js';
import { SyncChangeset } from '../sync-types.js';

export const syncRouter = Router();

syncRouter.get('/sync', requireAuth, (req, res) => {
  res.json(fetchSyncState(getDb(), req.userId!));
});

syncRouter.post('/sync', requireAuth, (req, res) => {
  const changeset = req.body as SyncChangeset;
  if (typeof changeset !== 'object' || changeset === null) {
    return res.status(400).json({ error: 'Body must be a changeset object' });
  }
  res.json(mergeSyncChangeset(getDb(), req.userId!, changeset));
});
