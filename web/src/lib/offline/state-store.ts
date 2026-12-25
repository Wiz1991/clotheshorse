// The last known state, read and written with the same rules the server uses. So a change made without a connection looks at once the way it will look when the server has it.
import { changeId } from '../../../../shared/day/change-id.ts';
import type { DayStore, DayThings } from '../../../../shared/day/day-store.ts';
import { Fail } from '../../../../shared/fail.ts';
import { wearingOf } from '../../../../shared/logic.ts';
import type { Outing, Settings, State, WearLog } from '../../../../shared/types.ts';

type Kind = keyof DayThings;
const LISTS = {
  item: 'items',
  plan: 'plans',
  trip: 'trips',
  outfit: 'outfits',
} as const satisfies Record<Kind, keyof State>;

/** What the server keeps under a name, and what a screen gets when nothing is kept. */
const NOTHING_KEPT: Partial<State> = { day: [], again: [], emptied: [], skips: {}, homeAt: null };

export class StateStore implements DayStore {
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
