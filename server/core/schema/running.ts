// What the app itself needs to run.
import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { Integration, Notice } from '../../../shared/types.ts';
import { json, time, word } from './columns.ts';
import { ownedColumns, ownedKey, ownerColumn } from './owned.ts';

/** Single values: settings, today's outfits, the washing machine, the forecast, encrypted keys (secret:…). */
export const values = sqliteTable(
  'user_values',
  {
    userId: ownerColumn(),
    key: text('key').notNull(),
    value: text('value').notNull(),
  },
  table => [primaryKey({ columns: [table.userId, table.key] })],
);

export const notices = sqliteTable(
  'notices',
  {
    ...ownedColumns(),
    key: text('key').notNull(),
    kind: word<Notice['kind']>('kind').notNull(),
    title: text('title').notNull(),
    body: text('body'),
    link: text('link'),
    at: time('at').notNull(),
    due: time('due'),
  },
  ownedKey,
);

export const tablets = sqliteTable(
  'tablets',
  {
    ...ownedColumns(),
    name: text('name').notNull(),
    created: time('created').notNull(),
    seen: time('seen'),
  },
  ownedKey,
);

export const integrations = sqliteTable(
  'integrations',
  {
    ...ownedColumns(),
    state: word<Integration['state']>('state').notNull(),
    detail: text('detail'),
    checked: time('checked'),
  },
  ownedKey,
);

export const jobs = sqliteTable(
  'jobs',
  {
    ...ownedColumns(),
    kind: text('kind').notNull(),
    payload: json<unknown>('payload').notNull(),
    state: word<'queued' | 'running' | 'done' | 'failed'>('state').notNull().default('queued'),
    tries: integer('tries').notNull().default(0),
    runAt: time('run_at').notNull(),
    error: text('error'),
    created: time('created').notNull(),
    done: time('done'),
  },
  table => [...ownedKey(table), index('jobs_next').on(table.state, table.runAt)],
);

/** What was there before a change, for ten minutes. */
export const undo = sqliteTable(
  'undo',
  {
    token: text('token').primaryKey(),
    userId: ownerColumn(),
    at: time('at').notNull(),
    label: text('label').notNull(),
    data: text('data').notNull(),
  },
  table => [index('undo_at').on(table.at)],
);

/** Things that were handled once: an email, an alert, a find. */
export const seen = sqliteTable(
  'seen',
  {
    userId: ownerColumn(),
    key: text('key').notNull(),
    at: time('at').notNull(),
  },
  table => [primaryKey({ columns: [table.userId, table.key] })],
);

/** Money, for the one monthly limit. Stays when a user goes. */
export const spend = sqliteTable(
  'spend',
  {
    n: integer('n').primaryKey({ autoIncrement: true }),
    userId: text('user_id').notNull(),
    at: time('at').notNull(),
    what: text('what').notNull(),
    usd: real('usd').notNull(),
  },
  table => [index('spend_at').on(table.at)],
);
