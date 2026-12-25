// What the day needs to read and write. On the server that is the database, in the browser the last known state, so that a change made without a connection shows what the server will make of it.
import type { Item, Plan, SavedOutfit, Settings, Trip, WearLog } from '../types.ts';

export interface DayThings {
  item: Item;
  plan: Plan;
  trip: Trip;
  outfit: SavedOutfit;
}
type Kind = keyof DayThings;

export interface DayStore {
  /** When this was done. Earlier than the clock says for a change that waited for a connection. */
  now(): number;
  /** The same change gives the same ids, here and there. */
  newId(prefix: string): string;
  /** All of it, or nothing when it fails. */
  change(work: () => void): unknown;
  all<K extends Kind>(kind: K): DayThings[K][];
  get<K extends Kind>(kind: K, id: string): DayThings[K] | undefined;
  /** Throws a Fail when it is not there. */
  need<K extends Kind>(kind: K, id: string): DayThings[K];
  put<K extends Kind>(kind: K, thing: DayThings[K]): DayThings[K];
  del(kind: Kind, id: string): void;
  kv<T>(key: string): T | null;
  setKv(key: string, value: unknown): void;
  settings(): Settings;
  setSettings(changes: Partial<Settings>): void;
  log(since: number): WearLog[];
  addLog(worn: WearLog): void;
}
