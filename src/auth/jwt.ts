import jwt from 'jsonwebtoken';
import { CONFIG } from '../config.js';

export interface SessionPayload {
  userId: string;
}

export function signSessionToken(payload: SessionPayload): string {
  return jwt.sign(payload, CONFIG.auth.jwtSecret, { expiresIn: CONFIG.auth.jwtExpiresInSeconds });
}

export function verifySessionToken(token: string): SessionPayload {
  return jwt.verify(token, CONFIG.auth.jwtSecret) as SessionPayload;
}
