// Between the rows of the database and the things the rest of the app works with.
import { getTableColumns } from 'drizzle-orm';
import { isKept } from '../../../shared/logic.ts';
import type { AnyTable, Kind } from '../schema.ts';
import { me } from '../user.ts';

/** A row without the user and without what is not set, which is how a thing looks everywhere else. */
export const thingFrom = (row: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(row).filter(([column, value]) => column !== 'userId' && value !== null),
  );

/** Every column, also those that are not set any more. */
export const rowFrom = (table: AnyTable, thing: object) => {
  const fields = thing as Record<string, unknown>;
  return Object.fromEntries(
    Object.keys(getTableColumns(table)).map(column => [
      column,
      column === 'userId' ? me() : (fields[column] ?? null),
    ]),
  );
};

/** Socks and underwear from before they were left out: their rows stay, but nothing sees them. */
export function isVisible(kind: Kind, thing: any) {
  switch (kind) {
    case 'item':
      return isKept(thing);
    case 'draft':
    case 'deal':
      return isKept(thing.item);
    default:
      return true;
  }
}
