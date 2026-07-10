import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { SCHEMA_SQL } from '../src/db.js';
import { fetchSyncState, mergeSyncChangeset } from '../src/sync-store.js';

let db: InstanceType<typeof Database>;

beforeEach(() => {
  db = new Database(':memory:');
  db.exec(SCHEMA_SQL);
  db.prepare('INSERT INTO users (id, google_sub, email, created_at) VALUES (?, ?, ?, ?)').run(
    'user-1',
    'sub-1',
    'a@b.com',
    '2026-01-01T00:00:00Z'
  );
});

describe('sync store', () => {
  it('starts empty', () => {
    expect(fetchSyncState(db, 'user-1')).toEqual({
      goals: null,
      settings: null,
      dayLogs: {},
      favorites: {},
      savedMeals: {},
    });
  });

  it('merges a singleton (goals) and persists it', () => {
    const state = mergeSyncChangeset(db, 'user-1', {
      goals: { data: { calories: 2000 }, updatedAt: '2026-01-01T00:00:00Z' },
    });
    expect(state.goals).toEqual({ data: { calories: 2000 }, updatedAt: '2026-01-01T00:00:00Z' });
    expect(fetchSyncState(db, 'user-1').goals).toEqual(state.goals);
  });

  it('rejects an older goals write on a later call', () => {
    mergeSyncChangeset(db, 'user-1', { goals: { data: { calories: 2000 }, updatedAt: '2026-01-02T00:00:00Z' } });
    const state = mergeSyncChangeset(db, 'user-1', {
      goals: { data: { calories: 9999 }, updatedAt: '2026-01-01T00:00:00Z' },
    });
    expect(state.goals?.data).toEqual({ calories: 2000 });
  });

  it('merges collection items independently by key', () => {
    mergeSyncChangeset(db, 'user-1', {
      dayLogs: {
        '2026-01-01': { data: { meals: [] }, updatedAt: '2026-01-01T00:00:00Z' },
        '2026-01-02': { data: { meals: ['lunch'] }, updatedAt: '2026-01-02T00:00:00Z' },
      },
    });

    // A stale update to just one day shouldn't touch the other.
    const state = mergeSyncChangeset(db, 'user-1', {
      dayLogs: {
        '2026-01-01': { data: { meals: ['stale'] }, updatedAt: '2025-12-31T00:00:00Z' },
      },
    });

    expect(state.dayLogs['2026-01-01'].data).toEqual({ meals: [] });
    expect(state.dayLogs['2026-01-02'].data).toEqual({ meals: ['lunch'] });
  });

  it('propagates a tombstone delete for a favorite', () => {
    mergeSyncChangeset(db, 'user-1', {
      favorites: { 'food-1': { data: { name: 'Arroz' }, updatedAt: '2026-01-01T00:00:00Z' } },
    });
    const state = mergeSyncChangeset(db, 'user-1', {
      favorites: { 'food-1': { data: null, updatedAt: '2026-01-02T00:00:00Z', deletedAt: '2026-01-02T00:00:00Z' } },
    });
    expect(state.favorites['food-1'].deletedAt).toBe('2026-01-02T00:00:00Z');
  });

  it('is isolated per user', () => {
    db.prepare('INSERT INTO users (id, google_sub, email, created_at) VALUES (?, ?, ?, ?)').run(
      'user-2',
      'sub-2',
      'c@d.com',
      '2026-01-01T00:00:00Z'
    );
    mergeSyncChangeset(db, 'user-1', { goals: { data: { calories: 2000 }, updatedAt: '2026-01-01T00:00:00Z' } });
    expect(fetchSyncState(db, 'user-2').goals).toBeNull();
  });
});
