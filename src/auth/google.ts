import { OAuth2Client } from 'google-auth-library';
import { CONFIG } from '../config.js';

const client = new OAuth2Client(CONFIG.auth.googleClientId);

export interface GoogleIdentity {
  sub: string;
  email: string;
}

/** Throws if the token is invalid, expired, or issued for a different client. */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity> {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: CONFIG.auth.googleClientId,
  });

  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email) {
    throw new Error('Google token payload missing sub/email');
  }

  return { sub: payload.sub, email: payload.email };
}
