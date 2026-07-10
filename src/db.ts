import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import { CONFIG } from './config.js';

export const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    google_sub TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  -- Singletons: one row per user, last-write-wins on the whole record.
  CREATE TABLE IF NOT EXISTS goals (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    data_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    data_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  -- Collections: last-write-wins per item (keyed by date/food id/meal id).
  -- deleted_at is a tombstone — kept (not row-deleted) so other devices
  -- learn about the deletion instead of resurrecting a stale local copy.
  CREATE TABLE IF NOT EXISTS day_logs (
    user_id TEXT NOT NULL REFERENCES users(id),
    date TEXT NOT NULL,
    data_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT,
    PRIMARY KEY (user_id, date)
  );

  CREATE TABLE IF NOT EXISTS favorites (
    user_id TEXT NOT NULL REFERENCES users(id),
    food_id TEXT NOT NULL,
    data_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT,
    PRIMARY KEY (user_id, food_id)
  );

  CREATE TABLE IF NOT EXISTS saved_meals (
    user_id TEXT NOT NULL REFERENCES users(id),
    meal_id TEXT NOT NULL,
    data_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT,
    PRIMARY KEY (user_id, meal_id)
  );
`;

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;

  mkdirSync(dirname(CONFIG.sqlitePath), { recursive: true });
  db = new Database(CONFIG.sqlitePath);
  db.pragma('journal_mode = WAL');
  db.exec(SCHEMA_SQL);

  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}
