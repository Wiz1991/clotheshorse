// Reading and writing single things, values and days worn. What a write replaces is remembered here, so that store.ts can undo it.
import { EventEmitter } from 'node:events';
import { and, desc, eq, getTableColumns, gte, inArray } from 'drizzle-orm';
import { Fail } from '../../../shared/fail.ts';
import { isKept, UNKEPT } from '../../../shared/logic.ts';
import type { WearLog } from '../../../shared/types.ts';
import type { Db } from '../db.ts';
import { type AnyTable, type Kind, type Kinds, TABLES, values, wearLog } from '../schema.ts';
import { me } from '../user.ts';

// Between the rows of the database and the things the rest of the app works with.

/** A row without the user and without what is not set, which is how a thing looks everywhere else. */
const thingFrom = (row: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(row).filter(([column, value]) => column !== 'userId' && value !== null),
  );

/** Every column, also those that are not set any more. */
const rowFrom = (table: AnyTable, thing: object) => {
  const fields = thing as Record<string, unknown>;
  return Object.fromEntries(
    Object.keys(getTableColumns(table)).map(column => [
      column,
      column === 'userId' ? me() : (fields[column] ?? null),
    ]),
  );
};

/** Socks and underwear from before they were left out: their rows stay, but nothing sees them. */
function isVisible(kind: Kind, thing: any) {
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

/** How things were before a change, as JSON. Null: it was not there. This is kept in the undo table. */
export interface Before {
  docs: [kind: Kind, id: string, was: string | null][];
  kv: [key: string, was: string | null][];
  log: [id: string, was: string | null][];
}

const asJson = (thing: object | undefined) => (thing ? JSON.stringify(thing) : null);
const mine = (table: AnyTable, id: string) => and(eq(table.userId, me()), eq(table.id, id));

export class Records extends EventEmitter {
  db: Db;
  /** Set while a change runs that can be undone. */
  protected before: Before | null = null;
  /** Whether the change that runs has written anything. */
  protected touched = false;
  constructor(db: Db) {
    super();
    this.db = db;
    this.setMaxListeners(200);
  }

  /* ---- things ---- */
  all<K extends Kind>(kind: K): Kinds[K][] {
    const table = TABLES[kind] as AnyTable;
    return this.db
      .select()
      .from(table)
      .where(eq(table.userId, me()))
      .orderBy(table.id)
      .all()
      .map(row => thingFrom(row) as unknown as Kinds[K])
      .filter(thing => isVisible(kind, thing));
  }
  get<K extends Kind>(kind: K, id: string): Kinds[K] | undefined {
    const thing = this.#stored(kind, id);
    return thing && isVisible(kind, thing) ? thing : undefined;
  }
  need<K extends Kind>(kind: K, id: string): Kinds[K] {
    const thing = this.get(kind, id);
    if (!thing) {
      throw new Fail(404, 'not_found', 'That is not here any more.');
    }
    return thing;
  }
  /** Also what nothing else sees any more. */
  #stored<K extends Kind>(kind: K, id: string): Kinds[K] | undefined {
    const table = TABLES[kind] as AnyTable;
    const row = this.db.select().from(table).where(mine(table, id)).get();
    return row && (thingFrom(row) as unknown as Kinds[K]);
  }
  /** Ids of the garments that nothing sees any more. */
  unkept(): { id: string; sample: boolean }[] {
    const { item: items } = TABLES;
    return this.db
      .select({ id: items.id, sample: items.sample })
      .from(items)
      .where(and(eq(items.userId, me()), inArray(items.type as any, UNKEPT)))
      .all()
      .map(item => ({ id: item.id, sample: !!item.sample }));
  }
  put<K extends Kind>(kind: K, thing: Kinds[K]) {
    const table = TABLES[kind] as AnyTable;
    const row = rowFrom(table, thing);
    this.#rememberThing(kind, thing.id);
    this.db
      .insert(table)
      .values(row)
      .onConflictDoUpdate({ target: [table.userId, table.id], set: row })
      .run();
    this.touched = true;
    return thing;
  }
  del(kind: Kind, id: string) {
    const table = TABLES[kind] as AnyTable;
    this.#rememberThing(kind, id);
    this.db.delete(table).where(mine(table, id)).run();
    this.touched = true;
  }
  #rememberThing(kind: Kind, id: string) {
    const isRemembered = this.before?.docs.some(
      ([otherKind, otherId]) => otherKind === kind && otherId === id,
    );
    if (this.before && !isRemembered) {
      this.before.docs.push([kind, id, asJson(this.#stored(kind, id))]);
    }
  }

  /* ---- single values: settings, day, homeAt, forecast, machine, secrets (encrypted by core/secrets.ts), anything a module needs ---- */
  kv<T>(key: string): T | null {
    const json = this.#storedValue(key);
    return json === null ? null : JSON.parse(json);
  }
  setKv(key: string, value: unknown) {
    if (this.before && !this.before.kv.some(([other]) => other === key)) {
      this.before.kv.push([key, this.#storedValue(key)]);
    }
    const userId = me();
    this.touched = true;
    if (value === null || value === undefined) {
      this.db
        .delete(values)
        .where(and(eq(values.userId, userId), eq(values.key, key)))
        .run();
      return;
    }
    const json = JSON.stringify(value);
    this.db
      .insert(values)
      .values({ userId, key, value: json })
      .onConflictDoUpdate({ target: [values.userId, values.key], set: { value: json } })
      .run();
  }
  #storedValue(key: string): string | null {
    const row = this.db
      .select({ value: values.value })
      .from(values)
      .where(and(eq(values.userId, me()), eq(values.key, key)))
      .get();
    return row?.value ?? null;
  }

  /* ---- days worn ---- */
  log(since: number): WearLog[] {
    return this.db
      .select()
      .from(wearLog)
      .where(and(eq(wearLog.userId, me()), gte(wearLog.at, since)))
      .orderBy(desc(wearLog.at))
      .all()
      .map(row => thingFrom(row) as unknown as WearLog);
  }
  addLog(worn: WearLog) {
    if (this.before && !this.before.log.some(([other]) => other === worn.id)) {
      this.before.log.push([worn.id, asJson(this.#storedLog(worn.id))]);
    }
    const row = rowFrom(wearLog, worn) as typeof wearLog.$inferInsert;
    this.db
      .insert(wearLog)
      .values(row)
      .onConflictDoUpdate({ target: [wearLog.userId, wearLog.id], set: row })
      .run();
    this.touched = true;
  }
  /** Only for undo. It isn't remembered, and alone it doesn't count as a change. */
  protected deleteLog(id: string) {
    this.db.delete(wearLog).where(mine(wearLog, id)).run();
  }
  #storedLog(id: string) {
    const row = this.db.select().from(wearLog).where(mine(wearLog, id)).get();
    return row && thingFrom(row);
  }
}
