import { describe, it, expect, beforeAll } from 'vitest';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret';
});

describe('session tokens', () => {
  it('round-trips a userId', async () => {
    const { signSessionToken, verifySessionToken } = await import('../src/auth/jwt.js');
    const token = signSessionToken({ userId: 'abc-123' });
    expect(verifySessionToken(token)).toMatchObject({ userId: 'abc-123' });
  });

  it('rejects a tampered token', async () => {
    const { signSessionToken, verifySessionToken } = await import('../src/auth/jwt.js');
    const token = signSessionToken({ userId: 'abc-123' });
    expect(() => verifySessionToken(token.slice(0, -1) + 'x')).toThrow();
  });
});
