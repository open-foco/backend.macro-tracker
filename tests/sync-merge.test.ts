import { describe, it, expect } from 'vitest';
import { resolveWinner } from '../src/sync-merge.js';

const rec = (data: unknown, updatedAt: string, deletedAt: string | null = null) => ({ data, updatedAt, deletedAt });

describe('resolveWinner', () => {
  it('keeps existing when there is no incoming record', () => {
    const existing = rec({ a: 1 }, '2026-01-01T00:00:00Z');
    expect(resolveWinner(existing, undefined)).toBe(existing);
  });

  it('accepts incoming when there is nothing stored yet', () => {
    const incoming = rec({ a: 1 }, '2026-01-01T00:00:00Z');
    expect(resolveWinner(null, incoming)).toBe(incoming);
  });

  it('keeps the newer of the two', () => {
    const existing = rec({ a: 1 }, '2026-01-01T00:00:00Z');
    const incoming = rec({ a: 2 }, '2026-01-02T00:00:00Z');
    expect(resolveWinner(existing, incoming)).toBe(incoming);
  });

  it('rejects an older incoming write', () => {
    const existing = rec({ a: 1 }, '2026-01-02T00:00:00Z');
    const incoming = rec({ a: 2 }, '2026-01-01T00:00:00Z');
    expect(resolveWinner(existing, incoming)).toBe(existing);
  });

  it('a tombstone (deletedAt set) wins if it is newer, propagating the delete', () => {
    const existing = rec({ a: 1 }, '2026-01-01T00:00:00Z');
    const incoming = rec(null, '2026-01-02T00:00:00Z', '2026-01-02T00:00:00Z');
    expect(resolveWinner(existing, incoming)).toBe(incoming);
  });
});
