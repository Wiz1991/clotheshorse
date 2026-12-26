// An update that changes the database copies it first.

import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { openDb } from '../../../server/core/db.ts';
import { MIGRATIONS_DIR } from '../../../server/core/paths.ts';
import journal from '../../../server/migrations/meta/_journal.json' with { type: 'json' };

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'update-'));
});
afterEach(() => rmSync(folder, { recursive: true }));

const file = () => join(folder, 'dresser.db');
const copies = () =>
  existsSync(join(folder, 'backups')) ? readdirSync(join(folder, 'backups')).sort() : [];
const countMigrations = (path: string) => {
  const database = new Database(path);
  const count = database.prepare('select count(*) from __drizzle_migrations').pluck().get();
  database.close();
  return count;
};

/** A database of the version before the last migration. */
function makeOldDatabase() {
  const older = join(folder, 'migrations');
  cpSync(MIGRATIONS_DIR, older, { recursive: true });
  const entries = journal.entries.slice(0, -1);
  writeFileSync(join(older, 'meta', '_journal.json'), JSON.stringify({ ...journal, entries }));
  const database = new Database(file());
  database.pragma('foreign_keys = OFF');
  migrate(drizzle(database), { migrationsFolder: older });
  database.close();
}

it('copies the database as it was before the update, once', () => {
  makeOldDatabase();
  openDb(file()).$client.close();
  openDb(file()).$client.close();
  expect(copies()).toEqual([expect.stringMatching(/^before-update-.+\.db$/)]);
  expect(countMigrations(join(folder, 'backups', copies()[0]!))).toBe(journal.entries.length - 1);
  expect(countMigrations(file())).toBe(journal.entries.length);
});

it('copies nothing when the database is new', () => {
  openDb(file()).$client.close();
  expect(copies()).toEqual([]);
});

it('keeps three copies and leaves the nightly ones alone', () => {
  makeOldDatabase();
  mkdirSync(join(folder, 'backups'));
  const older = ['2025-01-01', '2025-01-02', '2025-01-03'].map(day => `before-update-${day}.db`);
  for (const name of [...older, 'dresser-2025-01-01.db']) {
    writeFileSync(join(folder, 'backups', name), 'copy');
  }
  openDb(file()).$client.close();
  expect(copies()).toHaveLength(4);
  expect(copies()).not.toContain(older[0]);
  expect(copies()).toContain('dresser-2025-01-01.db');
});
