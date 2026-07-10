import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { getDb } from '../db.js';
import { verifyGoogleIdToken } from '../auth/google.js';
import { signSessionToken } from '../auth/jwt.js';

export const authRouter = Router();

authRouter.post('/auth/google', async (req, res) => {
  const idToken = req.body?.idToken;
  if (typeof idToken !== 'string' || !idToken) {
    return res.status(400).json({ error: 'Missing idToken' });
  }

  let identity;
  try {
    identity = await verifyGoogleIdToken(idToken);
  } catch (err) {
    console.error('[auth] google token verification failed', err);
    return res.status(401).json({ error: 'Invalid Google token' });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM users WHERE google_sub = ?')
    .get(identity.sub) as { id: string } | undefined;

  const userId = existing?.id ?? randomUUID();
  if (!existing) {
    db.prepare('INSERT INTO users (id, google_sub, email, created_at) VALUES (?, ?, ?, ?)').run(
      userId,
      identity.sub,
      identity.email,
      new Date().toISOString()
    );
  }

  const token = signSessionToken({ userId });
  res.json({ token, userId, email: identity.email });
});
