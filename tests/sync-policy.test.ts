import { describe, it, expect } from 'vitest';
import { shouldAcceptIncoming } from '../src/sync-policy.js';

describe('shouldAcceptIncoming (last-write-wins)', () => {
  it('accepts when there is nothing stored yet', () => {
    expect(shouldAcceptIncoming(null, '2026-01-01T00:00:00Z')).toBe(true);
  });

  it('accepts a strictly newer write', () => {
    expect(shouldAcceptIncoming('2026-01-01T00:00:00Z', '2026-01-02T00:00:00Z')).toBe(true);
  });

  it('rejects an older write', () => {
    expect(shouldAcceptIncoming('2026-01-02T00:00:00Z', '2026-01-01T00:00:00Z')).toBe(false);
  });

  it('rejects an equal timestamp (no-op write)', () => {
    expect(shouldAcceptIncoming('2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')).toBe(false);
  });
});
