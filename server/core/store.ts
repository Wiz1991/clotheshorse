// All reads and writes of app data. Every change goes through change(), which bumps the revision, tells other screens, and can be undone.

import { randomBytes } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { and, desc, eq, getTableColumns, gt, gte, inArray, lt, notLike, sql } from 'drizzle-orm';
import { DAY, isKept, UNKEPT, wearingOf } from '../../shared/logic.ts';
import { dressAge, person } from '../../shared/stylist.ts';
import type {
  Advice,
  Changed,
  Forecast,
  Item,
  Look,
  Machine,
  Outing,
  Programme,
  Rates,
  Settings,
  State,
  WearLog,
} from '../../shared/types.ts';
import type { Db } from './db.ts';
import {
  type AnyTable,
  jobs,
  type Kind,
  type Kinds,
  seen,
  spend,
  TABLES,
  undo,
  values,
  wearLog,
} from './schema.ts';
import { Each, me } from './user.ts';

export type { Kind, Kinds } from './schema.ts';
export const id = (p = '') => p + randomBytes(9).toString('base64url');
export class Fail extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const DEFAULTS: Settings = {
  country: process.env.DRESSER_COUNTRY ?? 'GB',
  currency: process.env.DRESSER_CURRENCY ?? 'GBP',
  dept: 'any',
  dryer: false,
  washDays: [],
  warm: 0,
  homeSet: [],
  body: {},
  look: {},
  likes: {},
  sizes: {},
  shops: [],
  dealsEvery: 'weekly',
  mailEvery: 'daily',
  mailShops: [
    'zara.com',
    'uniqlo.com',
    'uniqlo.eu',
    'hm.com',
    'arket.com',
    'cos.com',
    'cosstores.com',
    'asos.com',
    'zalando',
    'nike.com',
    'adidas',
    'mango.com',
    'massimodutti.com',
    'stories.com',
    'weekday.com',
    'levi.com',
    'ralphlauren',
    'endclothing.com',
    'mrporter.com',
    'ssense.com',
    'vinted',
    'grailed.com',
  ],
  notifyAt: 18,
  morning: false,
  calendars: [],
  onboarded: false,
  adultConfirmed: false,
  flatAuto: false, // every one is paid for, and the cut-out is free
  fitAuto: true,
};
type Before = {
  docs: [Kind, string, string | null][];
  kv: [string, string | null][];
  log: [string, string | null][];
};

/** Ages between which the stylist judges the same way. A tablet gets the band, never the age. */
const BANDS = [16, 21, 27, 31, 33];
/** The conclusions of the stylist without what they were drawn from. */
const lookForTablet = (items: Item[], s: Settings): Look => {
  const { note, born, src, seems, build, liked, ...rest } = s.look;
  const p = person(items, s);
  const age = dressAge(p);
  return {
    ...rest,
    derived: { shape: p.shape, ...(age && { age: BANDS.findLast(a => a <= age) ?? BANDS[0] }) },
  };
};
/** What a tablet on the wall needs of a garment: how it looks, wears and washes. Not what it cost, where it came from or what was noted. */
const forTablet = ({
  price: _p,
  currency: _c,
  store: _s,
  url: _u,
  code: _o,
  bought: _b,
  notes: _n,
  calls: _a,
  ...i
}: Item): Item => ({
  ...i,
  src: {},
  photos: Object.fromEntries(
    Object.entries(i.photos ?? {}).filter(([k]) => ON_WALL.includes(k) || k === 'shown'),
  ),
});
/** Socks and underwear from before they were left out: their rows stay, but nothing sees them. */
const seenAs = (kind: Kind, d: any) =>
  kind === 'item' ? isKept(d) : kind === 'draft' || kind === 'deal' ? isKept(d.item) : true;
const ON_WALL = ['front', 'cut', 'flat', 'shop'];
/** A row without the user and without what is not set, which is how a thing looks everywhere else. */
const thing = (row: Record<string, unknown>) => {
  const o: Record<string, unknown> = {};
  for (const k in row) {
    if (k !== 'userId' && row[k] !== null) {
      o[k] = row[k];
    }
  }
  return o;
};
/** Every column, also those that are not set any more. */
const rowOf = (t: AnyTable, d: object) =>
  Object.fromEntries(
    Object.keys(getTableColumns(t)).map(k => [
      k,
      k === 'userId' ? me() : ((d as Record<string, unknown>)[k] ?? null),
    ]),
  );
/** All reads and writes go through here, and all of them only see the rows of me(). Tells screens about a change with 'change' ({ user, rev }), inside the context of that user. */
export class Store extends EventEmitter {
  db: Db;
  #rec: Before | null = null;
  #touched = false;
  constructor(db: Db) {
    super();
    this.db = db;
    this.setMaxListeners(200);
  }
  /* things */
  all<K extends Kind>(kind: K): Kinds[K][] {
    const t = TABLES[kind] as AnyTable;
    return this.db
      .select()
      .from(t)
      .where(eq(t.userId, me()))
      .orderBy(t.id)
      .all()
      .map(r => thing(r) as unknown as Kinds[K])
      .filter(d => seenAs(kind, d));
  }
  get<K extends Kind>(kind: K, id: string): Kinds[K] | undefined {
    const d = this.#row(kind, id);
    return d && seenAs(kind, d) ? d : undefined;
  }
  #row<K extends Kind>(kind: K, id: string): Kinds[K] | undefined {
    const t = TABLES[kind] as AnyTable;
    const r = this.db
      .select()
      .from(t)
      .where(and(eq(t.userId, me()), eq(t.id, id)))
      .get();
    return r && (thing(r) as unknown as Kinds[K]);
  }
  /** Ids of the garments that nothing sees any more. */
  unkept(): { id: string; sample: boolean }[] {
    const t = TABLES.item;
    return this.db
      .select({ id: t.id, sample: t.sample })
      .from(t)
      .where(and(eq(t.userId, me()), inArray(t.type as any, UNKEPT)))
      .all()
      .map(i => ({ id: i.id, sample: !!i.sample }));
  }
  need<K extends Kind>(kind: K, id: string): Kinds[K] {
    const d = this.get(kind, id);
    if (!d) {
      throw new Fail(404, 'not_found', 'That is not here any more.');
    }
    return d;
  }
  put<K extends Kind>(kind: K, d: Kinds[K]) {
    const t = TABLES[kind] as AnyTable;
    const row = rowOf(t, d);
    this.#keep(kind, d.id);
    this.db
      .insert(t)
      .values(row)
      .onConflictDoUpdate({ target: [t.userId, t.id], set: row })
      .run();
    this.#touched = true;
    return d;
  }
  del(kind: Kind, id: string) {
    const t = TABLES[kind] as AnyTable;
    this.#keep(kind, id);
    this.db
      .delete(t)
      .where(and(eq(t.userId, me()), eq(t.id, id)))
      .run();
    this.#touched = true;
  }
  #keep(kind: Kind, id: string) {
    if (this.#rec && !this.#rec.docs.some(d => d[0] === kind && d[1] === id)) {
      const was = this.#row(kind, id);
      this.#rec.docs.push([kind, id, was ? JSON.stringify(was) : null]);
    }
  }
  /* single values: settings, day, homeAt, forecast, machine, secrets (encrypted by core/secrets.ts), anything a module needs */
  #raw(k: string): string | null {
    return (
      this.db
        .select({ v: values.value })
        .from(values)
        .where(and(eq(values.userId, me()), eq(values.key, k)))
        .get()?.v ?? null
    );
  }
  kv<T>(k: string): T | null {
    const v = this.#raw(k);
    return v === null ? null : JSON.parse(v);
  }
  setKv(k: string, v: unknown) {
    if (this.#rec && !this.#rec.kv.some(x => x[0] === k)) {
      this.#rec.kv.push([k, this.#raw(k)]);
    }
    const userId = me();
    this.#touched = true;
    if (v === null || v === undefined) {
      this.db
        .delete(values)
        .where(and(eq(values.userId, userId), eq(values.key, k)))
        .run();
    } else {
      const value = JSON.stringify(v);
      this.db
        .insert(values)
        .values({ userId, key: k, value })
        .onConflictDoUpdate({ target: [values.userId, values.key], set: { value } })
        .run();
    }
  }
  settings(): Settings {
    // there was one wash day before there could be several. A washer-dryer counts as a dryer until somebody says no
    const {
      washDay,
      dries: _d,
      ...s
    } = this.kv<Partial<Settings> & { washDay?: number }>('settings') ?? {};
    const dries = this.#dries();
    const dryer = s.dryer ?? dries.length > 0;
    return {
      ...DEFAULTS,
      ...s,
      washDays: s.washDays ?? (washDay === undefined || washDay === null ? [] : [washDay]),
      dryer,
      ...(dryer && dries.length && { dries }),
    };
  }
  setSettings(p: Partial<Settings>) {
    const { dries: _d, ...was } = {
      ...this.kv<Partial<Settings> & { washDay?: number }>('settings'),
      ...p,
    };
    if (p.washDays) {
      delete was.washDay;
    }
    this.setKv('settings', was);
  }
  /** The drying programmes of the dryer and the washer-dryer. Where the manual gives no load, a careful share of what the machine takes. */
  #dries(): Programme[] {
    return (['dryer', 'machine'] as const).flatMap(k => {
      const m = this.kv<Machine>(k);
      const most = m?.dryKg ?? (m?.kg && m.kg * (k === 'machine' ? 0.6 : 1));
      return (m?.programmes ?? [])
        .filter(p => p.use === 'dry')
        .map(p => {
          const kg = p.kg ?? (most && most * (p.action === 'normal' ? 1 : 0.5));
          return {
            ...p,
            id: `${k}:${p.id}`,
            ...(kg && { kg: Math.round(Math.min(kg, m!.dryKg ?? kg) * 10) / 10 }),
          };
        });
    });
  }
  #worn(id: string) {
    const r = this.db
      .select()
      .from(wearLog)
      .where(and(eq(wearLog.userId, me()), eq(wearLog.id, id)))
      .get();
    return r && (thing(r) as unknown as WearLog);
  }
  addLog(l: WearLog) {
    if (this.#rec && !this.#rec.log.some(x => x[0] === l.id)) {
      const was = this.#worn(l.id);
      this.#rec.log.push([l.id, was ? JSON.stringify(was) : null]);
    }
    const row = rowOf(wearLog, l) as typeof wearLog.$inferInsert;
    this.db
      .insert(wearLog)
      .values(row)
      .onConflictDoUpdate({ target: [wearLog.userId, wearLog.id], set: row })
      .run();
    this.#touched = true;
  }
  log(since: number): WearLog[] {
    return this.db
      .select()
      .from(wearLog)
      .where(and(eq(wearLog.userId, me()), gte(wearLog.at, since)))
      .orderBy(desc(wearLog.at))
      .all()
      .map(r => thing(r) as unknown as WearLog);
  }
  /** Remember that something was handled (an email, a notice key). True the first time only. */
  firstTime(k: string) {
    return (
      this.db
        .insert(seen)
        .values({ userId: me(), key: k, at: Date.now() })
        .onConflictDoNothing()
        .run().changes > 0
    );
  }
  /** Whether firstTime() was asked about it before. */
  known(k: string) {
    return !!this.db
      .select({ at: seen.at })
      .from(seen)
      .where(and(eq(seen.userId, me()), eq(seen.key, k)))
      .get();
  }
  forget(k: string) {
    this.db
      .delete(seen)
      .where(and(eq(seen.userId, me()), eq(seen.key, k)))
      .run();
  }
  spend(what: string, usd: number) {
    if (usd > 0) {
      this.db.insert(spend).values({ userId: me(), at: Date.now(), what, usd }).run();
    }
  }
  spent(since: number) {
    return this.db
      .select({ s: sql<number>`coalesce(sum(${spend.usd}),0)` })
      .from(spend)
      .where(and(eq(spend.userId, me()), gte(spend.at, since)))
      .get()!.s;
  }

  /** Everything of this person that can mention a picture, as one text: things, days worn, settings, work that waits (except `but`), and what undo can still bring back. */
  mentions(but: string[] = [], now = Date.now()) {
    const u = me();
    const out: unknown[] = Object.values(TABLES).map(t =>
      this.db
        .select()
        .from(t as AnyTable)
        .where(eq((t as AnyTable).userId, u))
        .all(),
    );
    out.push(
      this.db.select().from(wearLog).where(eq(wearLog.userId, u)).all(),
      this.db
        .select()
        .from(jobs)
        .where(and(eq(jobs.userId, u), inArray(jobs.state, ['queued', 'running'])))
        .all()
        .filter(j => !but.includes(j.kind)),
    );
    return (
      JSON.stringify(out) +
      this.db
        .select({ v: values.value })
        .from(values)
        .where(and(eq(values.userId, u), notLike(values.key, 'secret:%')))
        .all()
        .map(x => x.v)
        .join() +
      this.db
        .select({ d: undo.data })
        .from(undo)
        .where(and(eq(undo.userId, u), gt(undo.at, now - 11 * 6e4)))
        .all()
        .map(x => x.d)
        .join()
    );
  }
  rev() {
    return this.kv<number>('rev') ?? 0;
  }
  #up() {
    this.db
      .insert(values)
      .values({ userId: me(), key: 'rev', value: '1' })
      .onConflictDoUpdate({
        target: [values.userId, values.key],
        set: { value: sql`cast(cast(${values.value} as integer) + 1 as text)` },
      })
      .run();
  }
  /** Run a change in one transaction. Pass a label to make it undoable. */
  change<T>(fn: () => T, label?: string): Changed<T> {
    const c = this.db.$client;
    if (c.inTransaction) {
      return { ok: true, rev: this.rev(), data: fn() };
    }
    let token: string | undefined;
    this.#rec = label ? { docs: [], kv: [], log: [] } : null;
    this.#touched = false;
    try {
      const data = c.transaction(() => {
        const r = fn();
        const rec = this.#rec;
        this.#rec = null;
        if (label && rec && (rec.docs.length || rec.kv.length || rec.log.length)) {
          token = id('u');
          this.db
            .delete(undo)
            .where(lt(undo.at, Date.now() - 6e5))
            .run();
          this.db
            .insert(undo)
            .values({ token, userId: me(), at: Date.now(), label, data: JSON.stringify(rec) })
            .run();
        }
        if (this.#touched) {
          this.#up();
        }
        return r;
      })();
      if (this.#touched) {
        this.emit('change', { user: me(), rev: this.rev() });
      }
      return { ok: true, rev: this.rev(), undo: token, data };
    } finally {
      this.#rec = null;
    }
  }
  /** Tell every screen of this person to look again, although nothing of theirs has changed. */
  nudge() {
    this.change(() => {
      this.#touched = true;
    });
  }
  undo(token: string) {
    const mine = and(eq(undo.token, token), eq(undo.userId, me()));
    const r = this.db
      .select({ data: undo.data })
      .from(undo)
      .where(and(mine, gt(undo.at, Date.now() - 6e5)))
      .get();
    if (!r) {
      throw new Fail(410, 'too_late', 'That can no longer be undone.');
    }
    const b: Before = JSON.parse(r.data);
    return this.change(() => {
      for (const [k, i, d] of b.docs) {
        d === null ? this.del(k, i) : this.put(k, JSON.parse(d));
      }
      for (const [k, v] of b.kv) {
        this.setKv(k, v === null ? null : JSON.parse(v));
      }
      for (const [i, was] of b.log) {
        if (was === null) {
          this.db
            .delete(wearLog)
            .where(and(eq(wearLog.userId, me()), eq(wearLog.id, i)))
            .run();
        } else {
          this.addLog(JSON.parse(was));
        }
      }
      this.db.delete(undo).where(mine).run();
    });
  }
  #wall = new Each(() => ({ rev: -1, ids: new Set<string>() }));
  /** A tablet may load the pictures that its own screen shows and nothing else: no labels, receipts, body photos or try-ons. */
  onWall(media: string) {
    const rev = this.rev();
    if (this.#wall.v.rev !== rev) {
      this.#wall.v = {
        rev,
        ids: new Set(
          this.all('item').flatMap(i =>
            ON_WALL.map(k => (i.photos as Record<string, unknown> | undefined)?.[k]).filter(
              x => typeof x === 'string',
            ),
          ),
        ),
      };
    }
    return this.#wall.v.ids.has(media);
  }
  state(role: State['role'] = 'owner'): State {
    const off = new Set(this.unkept().map(i => i.id));
    const on = (ids: string[]) => (off.size ? ids.filter(x => !off.has(x)) : ids);
    const day = (this.kv<Outing[]>('day') ?? []).map(o =>
      off.size ? { ...o, ids: on(o.ids) } : o,
    );
    const now = Date.now();
    const owner = role === 'owner';
    const set = this.settings();
    const s = { ...set, homeSet: on(set.homeSet) };
    const items = this.all('item');
    const notices = this.all('notice').sort((a, b) => b.at - a.at);
    return {
      rev: this.rev(),
      now,
      role,
      items: owner ? items : items.map(forTablet),
      plans: this.all('plan').filter(p => p.at > now - 2 * DAY),
      trips: this.all('trip'),
      outfits: owner
        ? this.all('outfit')
            .map(o => ({ ...o, ids: on(o.ids) }))
            .sort((a, b) => b.created - a.created)
        : [],
      skips: this.kv<Record<string, number[]>>('skips') ?? {},
      day,
      again: on(this.kv<string[]>('again') ?? []),
      emptied: this.kv<string[]>('emptied') ?? [],
      wearing: wearingOf(day),
      homeAt: this.kv<number>('homeAt'),
      ...(owner && this.kv<Rates>('rates') && { rates: this.kv<Rates>('rates')! }),
      log: this.log(now - 60 * DAY),
      settings: owner
        ? s
        : {
            ...s,
            calendars: [],
            body: {},
            look: lookForTablet(items, s),
            ntfy: undefined,
            mailShops: [],
            shops: [],
            sizes: {},
            budget: undefined,
          },
      forecast: this.kv<Forecast>('forecast'),
      drafts: owner ? this.all('draft').sort((a, b) => b.created - a.created) : [],
      notices: owner ? notices : notices.filter(n => ['wash', 'plan', 'trip'].includes(n.kind)),
      deals: owner
        ? this.all('deal')
            .filter(d => d.state !== 'hidden')
            .sort((a, b) => b.checked - a.checked)
        : [],
      watches: owner ? this.all('watch') : [],
      ...(owner && this.kv<Advice>('advice') && { advice: this.kv<Advice>('advice')! }),
      ...(this.kv<Machine>('machine') && { machine: this.kv<Machine>('machine')! }),
      ...(this.kv<Machine>('dryer') && { dryer: this.kv<Machine>('dryer')! }),
      flatlays: owner ? this.all('flatlay').filter(f => !off.has(f.itemId)) : [],
      tryons: owner ? this.all('tryon').sort((a, b) => b.created - a.created) : [],
      bodyPhotos: owner ? this.all('bodyphoto') : [],
      integrations: owner ? this.all('integration') : [],
      tablets: owner ? this.all('tablet') : [],
    };
  }
}
