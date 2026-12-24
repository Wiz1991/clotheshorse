// The kinds of columns that the tables are made of.
import { integer, text } from 'drizzle-orm/sqlite-core';

export const json = <T>(name: string) => text(name, { mode: 'json' }).$type<T>();
export const flag = (name: string) => integer(name, { mode: 'boolean' });
/** A moment, in milliseconds. */
export const time = (name: string) => integer(name);
/** The same as a Date, which is what Better Auth works with. */
export const stamp = (name: string) => integer(name, { mode: 'timestamp_ms' });
/** One of the words of a type, such as a status. */
export const word = <T extends string>(name: string) => text(name).$type<T>();
