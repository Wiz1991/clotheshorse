// What can be done without a connection: the things people do every day with clothes they own. Everything else needs the server.

import { changeId } from '../../../../shared/day/change-id.ts';
import { comeHome } from '../../../../shared/day/come-home.ts';
import { type Day, dayOf } from '../../../../shared/day/day.ts';
import { type DayStore, type DayThings } from '../../../../shared/day/day-store.ts';
import {
  emptyMachine,
  markClean,
  setBasket,
  setStain,
  startWash,
} from '../../../../shared/day/laundry.ts';
import { changeOutfit, saveOutfit } from '../../../../shared/day/outfits.ts';
import { withPatch } from '../../../../shared/day/patch.ts';
import { changeTrip } from '../../../../shared/day/trips.ts';
import { wearAtHome, wearOutfit } from '../../../../shared/day/wearing.ts';
import { Fail } from '../../../../shared/fail.ts';
import { wearingOf } from '../../../../shared/logic.ts';
import type { State } from '../../../../shared/types.ts';
import { type Outing, type Settings, type WearLog } from '../../../../shared/types.ts';

// The last known state, read and written with the same rules the server uses. So a change made without a connection looks at once the way it will look when the server has it.

type Kind = keyof DayThings;
const LISTS = {
  item: 'items',
  plan: 'plans',
  trip: 'trips',
  outfit: 'outfits',
} as const satisfies Record<Kind, keyof State>;

/** What the server keeps under a name, and what a screen gets when nothing is kept. */
const NOTHING_KEPT: Partial<State> = { day: [], again: [], emptied: [], skips: {}, homeAt: null };

class StateStore implements DayStore {
  /** The state it was made with stays as it is. */
  state: State;
  #key: string;
  #at: number;
  #idCount = 0;
  constructor(state: State, { key, at }: { key: string; at: number }) {
    this.state = { ...state };
    this.#key = key;
    this.#at = at;
  }

  now() {
    return this.#at;
  }
  newId(prefix: string) {
    return changeId(prefix, this.#key, this.#idCount++);
  }
  change(work: () => void) {
    work();
  }

  all<K extends Kind>(kind: K): DayThings[K][] {
    return this.state[LISTS[kind]] as unknown as DayThings[K][];
  }
  #setAll<K extends Kind>(kind: K, things: DayThings[K][]) {
    this.state = { ...this.state, [LISTS[kind]]: things };
  }
  get<K extends Kind>(kind: K, id: string): DayThings[K] | undefined {
    return this.all(kind).find(thing => thing.id === id);
  }
  need<K extends Kind>(kind: K, id: string): DayThings[K] {
    const thing = this.get(kind, id);
    if (!thing) {
      throw new Fail(404, 'not_found', 'That is not here any more.');
    }
    return thing;
  }
  put<K extends Kind>(kind: K, thing: DayThings[K]) {
    const things = this.all(kind);
    const isKnown = things.some(({ id }) => id === thing.id);
    this.#setAll(
      kind,
      isKnown
        ? things.map(other => (other.id === thing.id ? thing : other))
        : // the newest outfits come first, and for the rest the order means nothing
          [thing, ...things],
    );
    return thing;
  }
  del(kind: Kind, id: string) {
    this.#setAll(
      kind,
      this.all(kind).filter(thing => thing.id !== id),
    );
  }

  /** A copy, because the day is changed in place. */
  kv<T>(key: string): T | null {
    const value = this.state[key as keyof State];
    return value === undefined ? null : (structuredClone(value) as T);
  }
  setKv(key: string, value: unknown) {
    this.state = { ...this.state, [key]: value ?? NOTHING_KEPT[key as keyof State] };
    if (key === 'day') {
      this.state.wearing = wearingOf(this.state.day as Outing[]);
    }
  }

  settings() {
    return this.state.settings;
  }
  setSettings(changes: Partial<Settings>) {
    this.state = { ...this.state, settings: { ...this.state.settings, ...changes } };
  }

  log(since: number) {
    return this.state.log.filter(worn => worn.at >= since);
  }
  addLog(worn: WearLog) {
    const others = this.state.log.filter(({ id }) => id !== worn.id);
    this.state = { ...this.state, log: [worn, ...others].sort((a, b) => b.at - a.at) };
  }
}

export type Method = 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/** A change as it goes to the server. */
export interface SentChange {
  /** Sent twice, it still happens once. */
  key: string;
  at: number;
  method: Method;
  url: string;
  body?: unknown;
}

interface Tools {
  store: StateStore;
  day: Day;
  /** The last part of the address. */
  id: string;
}
// the bodies are the ones the screens send, and the routes on the server describe them
type Work = (tools: Tools, body: any) => unknown;

const EVERYDAY: Record<string, Work | undefined> = {
  'POST /api/wear': ({ day }, body) => wearOutfit(day, { occ: 'casual', ...body }),
  'POST /api/wear/cancel': ({ day }) => day.cancel(),
  'POST /api/piece': ({ day }, { id, to, outing }) => day.piece(id, to, outing),
  'POST /api/return': ({ store, day }, body) => comeHome(store, day, body ?? {}),
  'POST /api/home': ({ store, day }, body) => wearAtHome(store, day, body),
  'POST /api/laundry/basket': ({ store, day }, body) => setBasket(store, day, body),
  'POST /api/laundry/stain': ({ store, day }, body) => setStain(store, day, body),
  'POST /api/laundry/start': ({ store, day }, body) => startWash(store, day, body),
  'POST /api/laundry/empty': ({ store, day }, body) => emptyMachine(store, day, body),
  'POST /api/laundry/dry': ({ store, day }, body) => markClean(store, day, body),
  'PATCH /api/trips/:id': ({ store, day, id }, body) => changeTrip(store, day, id, body),
  'POST /api/plans': ({ store }, body) =>
    store.put('plan', withPatch({ ...body, id: store.newId('p'), source: 'you' }, {})),
  'PATCH /api/plans/:id': ({ store, id }, body) =>
    store.put('plan', withPatch(store.need('plan', id), body)),
  'POST /api/outfits': ({ store }, body) => saveOutfit(store, body),
  'PATCH /api/outfits/:id': ({ store, id }, body) => changeOutfit(store, id, body),
  'DELETE /api/outfits/:id': ({ store, id }) => store.del('outfit', id),
};

function findWork(method: Method, url: string): { work: Work; id: string } | undefined {
  const exact = EVERYDAY[`${method} ${url}`];
  if (exact) {
    return { work: exact, id: '' };
  }
  const [, folder, id] = /^(.+)\/([^/]+)$/.exec(url) ?? [];
  const work = EVERYDAY[`${method} ${folder}/:id`];
  return work && { work, id: decodeURIComponent(id) };
}

export const isEveryday = (method: Method, url: string) => !!findWork(method, url);

/** The state after a change, and what the server will answer to it. Throws a Fail when it can't be done. */
export function applyChange(state: State, change: SentChange): { state: State; data: unknown } {
  const { work, id } = findWork(change.method, change.url)!;
  const store = new StateStore(state, change);
  const data = work({ store, day: dayOf(store), id }, change.body);
  return { state: { ...store.state, now: Math.max(state.now, change.at) }, data };
}

/** The state after all of them. One that can't be done any more is left out; the server will say so. */
export function applyChanges(state: State, changes: SentChange[]): State {
  let after = state;
  // taking one back is left to the server
  for (const change of changes.filter(({ method, url }) => isEveryday(method, url))) {
    try {
      after = applyChange(after, change).state;
    } catch {
      // what it was about is gone
    }
  }
  return after;
}
