// Opens the database and brings it up to date. The tables are in schema.ts, the migrations are written by drizzle-kit.

import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import Database from 'better-sqlite3';
import { type BetterSQLite3Database, drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema.ts';

export const DATA = process.env.DATA_DIR ?? join(import.meta.dirname, '..', 'data');
export type Db = BetterSQLite3Database<typeof schema> & { $client: Database.Database };
const settle = (d: Database.Database) => {
  d.pragma('journal_mode = WAL');
  d.pragma('foreign_keys = ON');
  d.pragma('busy_timeout = 4000');
  return d;
};
export function openDb(file = join(DATA, 'dresser.db')): Db {
  if (file !== ':memory:') {
    mkdirSync(dirname(file), { recursive: true });
  }
  const db = drizzle(settle(new Database(file)), { schema }) as Db;
  // tables that others point at can only be rebuilt while nobody checks
  db.$client.pragma('foreign_keys = OFF');
  migrate(db, { migrationsFolder: join(import.meta.dirname, 'migrations') });
  db.$client.pragma('foreign_keys = ON');
  return db;
}
