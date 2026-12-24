// Whatever belongs to a person starts with these columns.
import { type AnySQLiteColumn, primaryKey, text } from 'drizzle-orm/sqlite-core';
import { users } from './users.ts';

/** Whose it is. It goes when the user goes. */
export const ownerColumn = () =>
  text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });
/** What every thing of a person starts with. Two people can have a thing with the same id. */
export const ownedColumns = () => ({ userId: ownerColumn(), id: text('id').notNull() });
export const ownedKey = (table: { userId: AnySQLiteColumn; id: AnySQLiteColumn }) => [
  primaryKey({ columns: [table.userId, table.id] }),
];
