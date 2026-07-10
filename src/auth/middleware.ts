import { RequestHandler } from 'express';
import { verifySessionToken } from './jwt.js';
import { getDb } from '../db.js';

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
  }
}

export const requireAuth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;

  if (!token) {
    res.status(401).json({ error: 'Missing bearer token' });
    return;
  }

  let userId: string;
  try {
    ({ userId } = verifySessionToken(token));
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  // A valid JWT can outlive its user (e.g. DB reset in dev) — check the user
  // still exists instead of letting a stale id hit a FK constraint downstream.
  const user = getDb().prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!user) {
    res.status(401).json({ error: 'User no longer exists, please sign in again' });
    return;
  }

  req.userId = userId;
  next();
};
