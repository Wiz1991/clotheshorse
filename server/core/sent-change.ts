// A change the web app may have kept until there was a connection. It says how long ago it was made, and has a key of its own: sent twice, because the first answer got lost, it still happens once.
import { AsyncLocalStorage } from 'node:async_hooks';

export interface SentChange {
  key: string;
  /** Milliseconds between the tap and the request, by the clock of that device alone. */
  ago: number;
  /** How many ids were made from the key. */
  ids: number;
  /** Its key was looked at. One request can hold several changes to the store. */
  isKnown?: boolean;
}

const current = new AsyncLocalStorage<SentChange | undefined>();
const LONGEST_AGO = 60 * 864e5;

export function readSentChange(headers: Record<string, unknown>): SentChange | undefined {
  const key = String(headers['x-dresser-change'] ?? '');
  if (!/^[\w-]{12,40}$/.test(key)) {
    return undefined;
  }
  const ago = Number(headers['x-dresser-ago']);
  return { key, ago: ago > 0 ? Math.min(ago, LONGEST_AGO) : 0, ids: 0 };
}

/** Undefined: what runs now is not part of any change that was sent, as with a job. */
export const withSentChange = <T>(change: SentChange | undefined, work: () => T): T =>
  current.run(change, work);

export const sentChange = () => current.getStore();
