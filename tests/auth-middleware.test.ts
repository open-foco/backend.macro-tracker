import { describe, it, expect, vi, beforeAll } from 'vitest';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret';
});

vi.mock('../src/db.js', () => ({
  getDb: () => ({
    prepare: () => ({
      get: (id: string) => (id === 'known-user' ? { id: 'known-user' } : undefined),
    }),
  }),
}));

function fakeReqRes(authHeader?: string) {
  const req: any = { headers: { authorization: authHeader } };
  const res: any = {
    statusCode: 200,
    body: undefined,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  };
  return { req, res };
}

describe('requireAuth', () => {
  it('rejects when there is no bearer token', async () => {
    const { requireAuth } = await import('../src/auth/middleware.js');
    const { req, res } = fakeReqRes(undefined);
    const next = vi.fn();
    requireAuth(req, res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects an invalid token', async () => {
    const { requireAuth } = await import('../src/auth/middleware.js');
    const { req, res } = fakeReqRes('Bearer not-a-real-token');
    const next = vi.fn();
    requireAuth(req, res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects a valid token for a user that no longer exists', async () => {
    const { requireAuth } = await import('../src/auth/middleware.js');
    const { signSessionToken } = await import('../src/auth/jwt.js');
    const token = signSessionToken({ userId: 'ghost-user' });
    const { req, res } = fakeReqRes(`Bearer ${token}`);
    const next = vi.fn();
    requireAuth(req, res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('accepts a valid token for an existing user and sets req.userId', async () => {
    const { requireAuth } = await import('../src/auth/middleware.js');
    const { signSessionToken } = await import('../src/auth/jwt.js');
    const token = signSessionToken({ userId: 'known-user' });
    const { req, res } = fakeReqRes(`Bearer ${token}`);
    const next = vi.fn();
    requireAuth(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.userId).toBe('known-user');
  });
});
