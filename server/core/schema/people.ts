// Who may come in. With users.ts, all but the walls are the tables of Better Auth.
import { index, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { stamp, time } from './columns.ts';
import { ownerColumn } from './owned.ts';

export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: ownerColumn(),
    token: text('token').notNull().unique(),
    expiresAt: stamp('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: stamp('created_at').notNull(),
    updatedAt: stamp('updated_at').notNull(),
  },
  table => [index('sessions_user').on(table.userId)],
);

/** Signing in with Google, and with the same row the permission to read order emails. The tokens are encrypted. */
export const accounts = sqliteTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    userId: ownerColumn(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: stamp('access_token_expires_at'),
    refreshTokenExpiresAt: stamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: stamp('created_at').notNull(),
    updatedAt: stamp('updated_at').notNull(),
  },
  table => [index('accounts_user').on(table.userId)],
);

export const verifications = sqliteTable(
  'verifications',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: stamp('expires_at').notNull(),
    createdAt: stamp('created_at').notNull(),
    updatedAt: stamp('updated_at').notNull(),
  },
  table => [index('verifications_identifier').on(table.identifier)],
);

/** A tablet on a wall. It has no account: a code from somebody's settings lets it in, and it can hang there for several people. `userId`: whose wall it shows now. */
export const walls = sqliteTable('walls', {
  hash: text('hash').primaryKey(),
  userId: ownerColumn(),
  created: time('created').notNull(),
  seen: time('seen').notNull(),
  expires: time('expires').notNull(),
});

export const wallUsers = sqliteTable(
  'wall_users',
  {
    hash: text('hash')
      .notNull()
      .references(() => walls.hash, { onDelete: 'cascade' }),
    userId: ownerColumn(),
    tablet: text('tablet').notNull(),
  },
  table => [primaryKey({ columns: [table.hash, table.userId] })],
);

/** The key in the address that the Shortcut on somebody's iPhone sends to. One for each person; it only adds. */
export const shareKeys = sqliteTable('share_keys', {
  userId: ownerColumn().primaryKey(),
  hash: text('hash').notNull().unique(),
  created: time('created').notNull(),
  used: time('used'),
});
