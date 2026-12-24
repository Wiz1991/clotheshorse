import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { flag, stamp } from './columns.ts';

/** One of the tables of Better Auth, see people.ts. */
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: flag('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: stamp('created_at').notNull(),
  updatedAt: stamp('updated_at').notNull(),
});
