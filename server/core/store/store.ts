import { and, eq, gt, inArray, lt, notLike, sql } from 'drizzle-orm';
import { changeId } from '../../../shared/day/change-id.ts';
import { Fail } from '../../../shared/fail.ts';
import type { Changed, Machine, Settings, State } from '../../../shared/types.ts';
import { type Programme } from '../../../shared/types.ts';
import { type Db } from '../db.ts';
import { type AnyTable, jobs, seen, TABLES, undo, values, wearLog } from '../schema.ts';
import { isChangeKey, sentChange, undoTokenOf } from '../sent-change.ts';
import { Each, me } from '../user.ts';
import { DEFAULT_SETTINGS } from './default-settings.ts';
import { id } from './id.ts';
import { type Before, Records } from './records.ts';
import { stateOf } from './state.ts';
import { WALL_PHOTOS } from './tablet-view.ts';

/** A minute longer than something can be undone. */
const UNDO_COUNTS_FOR = 11 * 60_000;

/** Everything of this person that can mention a picture, as one text: things, days worn, settings, work that waits (except these kinds of job), and what undo can still bring back. */
function mentionsIn(db: Db, exceptJobs: string[], now: number) {
  const user = me();
  const things = Object.values(TABLES).map(each => {
    const table = each as AnyTable;
    return db.select().from(table).where(eq(table.userId, user)).all();
  });
  const daysWorn = db.select().from(wearLog).where(eq(wearLog.userId, user)).all();
  const openJobs = db
    .select()
    .from(jobs)
    .where(and(eq(jobs.userId, user), inArray(jobs.state, ['queued', 'running'])))
    .all()
    .filter(job => !exceptJobs.includes(job.kind));
  const singleValues = db
    .select({ text: values.value })
    .from(values)
    .where(and(eq(values.userId, user), notLike(values.key, 'secret:%')))
    .all();
  const undoable = db
    .select({ text: undo.data })
    .from(undo)
    .where(and(eq(undo.userId, user), gt(undo.at, now - UNDO_COUNTS_FOR)))
    .all();
  return JSON.stringify([...things, daysWorn, openJobs]) + joined(singleValues) + joined(undoable);
}

const joined = (rows: { text: string }[]) => rows.map(row => row.text).join();

/** A washer-dryer dries less than it washes. This is a careful share of it. */
const WASHER_DRYER_SHARE = 0.6;
/** Anything gentler than a normal programme takes about half. */
const GENTLE_SHARE = 0.5;

/** The drying programmes of the dryer and the washer-dryer. Where the manual gives no load, a careful share of what the machine takes. */
const dryingProgrammes = (machines: {
  dryer: Machine | null;
  washer: Machine | null;
}): Programme[] => [
  // the prefix is the name under which the machine is stored
  ...programmesOf(machines.dryer, 'dryer', 1),
  ...programmesOf(machines.washer, 'machine', WASHER_DRYER_SHARE),
];

function programmesOf(machine: Machine | null, prefix: string, driesShare: number): Programme[] {
  const most = machine?.dryKg ?? (machine?.kg && machine.kg * driesShare);
  const drying = (machine?.programmes ?? []).filter(programme => programme.use === 'dry');
  return drying.map(programme => {
    const share = programme.action === 'normal' ? 1 : GENTLE_SHARE;
    const load = programme.kg ?? (most && most * share);
    return {
      ...programme,
      id: `${prefix}:${programme.id}`,
      ...(load && { kg: toTenths(Math.min(load, machine?.dryKg ?? load)) }),
    };
  });
}

const toTenths = (kg: number) => Math.round(kg * 10) / 10;

const UNDO_FOR = 10 * 60_000;

/** There was one wash day before there could be several. */
type StoredSettings = Partial<Settings> & { washDay?: number };

const hasAnything = (before: Before) =>
  before.docs.length > 0 || before.kv.length > 0 || before.log.length > 0;
const isHandled = (key: string) => and(eq(seen.userId, me()), eq(seen.key, key));

/** All reads and writes go through here, and all of them only see the rows of me(). Tells screens about a change with 'change' ({ user, rev }), inside the context of that user. */
export class Store extends Records {
  #wall = new Each(() => ({ rev: -1, pictures: new Set<string>() }));

  /* ---- settings ---- */
  settings(): Settings {
    const { washDay, dries: _stored, ...stored } = this.kv<StoredSettings>('settings') ?? {};
    const programmes = dryingProgrammes({
      dryer: this.kv<Machine>('dryer'),
      washer: this.kv<Machine>('machine'),
    });
    // a washer-dryer counts as a dryer until somebody says no
    const dryer = stored.dryer ?? programmes.length > 0;
    const oneWashDay = washDay === undefined || washDay === null ? [] : [washDay];
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      washDays: stored.washDays ?? oneWashDay,
      dryer,
      ...(dryer && programmes.length > 0 && { dries: programmes }),
    };
  }
  setSettings(changes: Partial<Settings>) {
    // the drying programmes are worked out from the machines each time
    const { dries: _workedOut, ...settings } = {
      ...this.kv<StoredSettings>('settings'),
      ...changes,
    };
    if (changes.washDays) {
      delete settings.washDay;
    }
    this.setKv('settings', settings);
  }

  /* ---- what was handled once ---- */
  /** Remember that something was handled (an email, a notice key). True the first time only. */
  firstTime(key: string) {
    const added = this.db
      .insert(seen)
      .values({ userId: me(), key, at: Date.now() })
      .onConflictDoNothing()
      .run();
    return added.changes > 0;
  }
  /** Whether firstTime() was asked about it before. */
  known(key: string) {
    return !!this.db.select({ at: seen.at }).from(seen).where(isHandled(key)).get();
  }
  forget(key: string) {
    this.db.delete(seen).where(isHandled(key)).run();
  }

  /* ---- changes ---- */
  rev() {
    return this.kv<number>('rev') ?? 0;
  }
  #raiseRev() {
    this.db
      .insert(values)
      .values({ userId: me(), key: 'rev', value: '1' })
      .onConflictDoUpdate({
        target: [values.userId, values.key],
        set: { value: sql`cast(cast(${values.value} as integer) + 1 as text)` },
      })
      .run();
  }
  /** When what is being done now was done: earlier than the clock says for a change that waited for a connection. */
  now() {
    return Date.now() - (sentChange()?.ago ?? 0);
  }
  /** A new id, the same one again when the web app sends the same change again. */
  newId(prefix: string) {
    const change = sentChange();
    return change ? changeId(prefix, change.key, change.ids++) : id(prefix);
  }
  /** Whether the web app has sent this very change before, and it was made. */
  #isRepeated() {
    const change = sentChange();
    if (!change || change.isKnown) {
      return false;
    }
    change.isKnown = true;
    return !this.firstTime(`change:${change.key}`);
  }
  /** Run a change in one transaction. Pass a label to make it undoable. */
  change<T>(work: () => T, label?: string): Changed<T> {
    const client = this.db.$client;
    if (client.inTransaction) {
      return { ok: true, rev: this.rev(), data: work() };
    }
    let undoToken: string | undefined;
    this.before = label ? { docs: [], kv: [], log: [] } : null;
    this.touched = false;
    try {
      const data = client.transaction(() => {
        if (this.#isRepeated()) {
          undoToken = this.#findUndoOf(sentChange()!.key);
          return undefined;
        }
        const result = work();
        const before = this.before;
        this.before = null;
        if (label && before && hasAnything(before)) {
          undoToken = this.#keepForUndo(before, label);
        }
        if (this.touched) {
          this.#raiseRev();
        }
        return result;
      })();
      if (this.touched) {
        this.emit('change', { user: me(), rev: this.rev() });
      }
      return { ok: true, rev: this.rev(), undo: undoToken, data };
    } finally {
      this.before = null;
    }
  }
  #keepForUndo(before: Before, label: string) {
    const sent = sentChange();
    const token = sent && !sent.hasUndo ? undoTokenOf(sent.key) : id('u');
    if (sent) {
      sent.hasUndo = true;
    }
    this.db
      .delete(undo)
      .where(lt(undo.at, Date.now() - UNDO_FOR))
      .run();
    this.db
      .insert(undo)
      .values({ token, userId: me(), at: Date.now(), label, data: JSON.stringify(before) })
      .run();
    return token;
  }
  /** Tell every screen of this person to look again, although nothing of theirs has changed. */
  nudge() {
    this.change(() => {
      this.touched = true;
    });
  }
  #findUndoOf(key: string) {
    const token = undoTokenOf(key);
    const isThisOne = and(eq(undo.token, token), eq(undo.userId, me()));
    return this.db.select({ token: undo.token }).from(undo).where(isThisOne).get()?.token;
  }
  /** Takes back a change of which the web app does not know whether it got here. If it did not, it never will. */
  undoSent(key: string) {
    if (!isChangeKey(key)) {
      throw new Fail(404, 'missing', 'There is no such change.');
    }
    return this.change(() => {
      if (!this.firstTime(`change:${key}`)) {
        this.undo(undoTokenOf(key));
      }
    });
  }
  undo(token: string) {
    const isThisOne = and(eq(undo.token, token), eq(undo.userId, me()));
    const kept = this.db
      .select({ data: undo.data })
      .from(undo)
      .where(and(isThisOne, gt(undo.at, Date.now() - UNDO_FOR)))
      .get();
    if (!kept) {
      throw new Fail(410, 'too_late', 'That can no longer be undone.');
    }
    const before: Before = JSON.parse(kept.data);
    return this.change(() => {
      this.#bringBack(before);
      this.db.delete(undo).where(isThisOne).run();
    });
  }
  #bringBack(before: Before) {
    for (const [kind, id, was] of before.docs) {
      if (was === null) {
        this.del(kind, id);
      } else {
        this.put(kind, JSON.parse(was));
      }
    }
    for (const [key, was] of before.kv) {
      this.setKv(key, was === null ? null : JSON.parse(was));
    }
    for (const [id, was] of before.log) {
      if (was === null) {
        this.deleteLog(id);
      } else {
        this.addLog(JSON.parse(was));
      }
    }
  }

  /* ---- everything at once ---- */
  state(role: State['role'] = 'owner'): State {
    return stateOf(this, role);
  }
  /** Everything of this person that can mention a picture, as one text. `except`: kinds of jobs to leave out. */
  mentions(except: string[] = [], now = Date.now()) {
    return mentionsIn(this.db, except, now);
  }
  /** A tablet may load the pictures that its own screen shows and nothing else: no labels, receipts, body photos or try-ons. */
  onWall(picture: string) {
    const rev = this.rev();
    if (this.#wall.v.rev !== rev) {
      this.#wall.v = { rev, pictures: this.#wallPictures() };
    }
    return this.#wall.v.pictures.has(picture);
  }
  #wallPictures() {
    const pictures = this.all('item').flatMap(item => {
      const photos = (item.photos ?? {}) as Record<string, unknown>;
      return WALL_PHOTOS.map(name => photos[name]);
    });
    return new Set(pictures.filter(picture => typeof picture === 'string'));
  }
}
