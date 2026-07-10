import type { Database } from 'better-sqlite3';
import { resolveWinner } from './sync-merge.js';
import { SyncChangeset, SyncState, VersionedRecord } from './sync-types.js';

type SingletonTable = 'goals' | 'settings';
type CollectionTable = 'day_logs' | 'favorites' | 'saved_meals';

const COLLECTION_KEY_COLUMN: Record<CollectionTable, string> = {
  day_logs: 'date',
  favorites: 'food_id',
  saved_meals: 'meal_id',
};

interface SingletonRow {
  data_json: string;
  updated_at: string;
}

function readSingleton(db: Database, table: SingletonTable, userId: string): VersionedRecord | null {
  const row = db.prepare(`SELECT data_json, updated_at FROM ${table} WHERE user_id = ?`).get(userId) as
    | SingletonRow
    | undefined;
  return row ? { data: JSON.parse(row.data_json), updatedAt: row.updated_at } : null;
}

function writeSingleton(db: Database, table: SingletonTable, userId: string, record: VersionedRecord): void {
  db.prepare(
    `INSERT INTO ${table} (user_id, data_json, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at`
  ).run(userId, JSON.stringify(record.data), record.updatedAt);
}

function mergeSingleton(
  db: Database,
  table: SingletonTable,
  userId: string,
  incoming?: VersionedRecord
): VersionedRecord | null {
  const existing = readSingleton(db, table, userId);
  const winner = resolveWinner(existing, incoming);
  if (winner && winner !== existing) writeSingleton(db, table, userId, winner);
  return winner;
}

interface CollectionRow {
  key: string;
  data_json: string;
  updated_at: string;
  deleted_at: string | null;
}

function readCollection(db: Database, table: CollectionTable, userId: string): Record<string, VersionedRecord> {
  const keyColumn = COLLECTION_KEY_COLUMN[table];
  const rows = db
    .prepare(`SELECT ${keyColumn} as key, data_json, updated_at, deleted_at FROM ${table} WHERE user_id = ?`)
    .all(userId) as CollectionRow[];

  const result: Record<string, VersionedRecord> = {};
  for (const row of rows) {
    result[row.key] = { data: JSON.parse(row.data_json), updatedAt: row.updated_at, deletedAt: row.deleted_at };
  }
  return result;
}

function mergeCollection(
  db: Database,
  table: CollectionTable,
  userId: string,
  incomingMap: Record<string, VersionedRecord> | undefined
): Record<string, VersionedRecord> {
  const keyColumn = COLLECTION_KEY_COLUMN[table];
  const existing = readCollection(db, table, userId);

  for (const [key, incoming] of Object.entries(incomingMap ?? {})) {
    const winner = resolveWinner(existing[key] ?? null, incoming);
    if (winner && winner !== existing[key]) {
      db.prepare(
        `INSERT INTO ${table} (user_id, ${keyColumn}, data_json, updated_at, deleted_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id, ${keyColumn}) DO UPDATE SET
           data_json = excluded.data_json, updated_at = excluded.updated_at, deleted_at = excluded.deleted_at`
      ).run(userId, key, JSON.stringify(winner.data), winner.updatedAt, winner.deletedAt ?? null);
      existing[key] = winner;
    }
  }

  return existing;
}

export function fetchSyncState(db: Database, userId: string): SyncState {
  return {
    goals: readSingleton(db, 'goals', userId),
    settings: readSingleton(db, 'settings', userId),
    dayLogs: readCollection(db, 'day_logs', userId),
    favorites: readCollection(db, 'favorites', userId),
    savedMeals: readCollection(db, 'saved_meals', userId),
  };
}

export function mergeSyncChangeset(db: Database, userId: string, changeset: SyncChangeset): SyncState {
  return {
    goals: mergeSingleton(db, 'goals', userId, changeset.goals),
    settings: mergeSingleton(db, 'settings', userId, changeset.settings),
    dayLogs: mergeCollection(db, 'day_logs', userId, changeset.dayLogs),
    favorites: mergeCollection(db, 'favorites', userId, changeset.favorites),
    savedMeals: mergeCollection(db, 'saved_meals', userId, changeset.savedMeals),
  };
}
