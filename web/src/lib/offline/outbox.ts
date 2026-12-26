// Changes that wait for a connection. They are in the browser's own storage, so closing the app loses none. The name begins with "dresser", so they go when somebody else signs in.
import { create } from 'zustand';
import { ApiFail, api } from '../api.ts';
import { readStored, writeStored } from '../stored.ts';
import type { SentChange } from './everyday-changes.ts';

export interface WaitingChange extends SentChange {
  /** What the toast said about it. */
  text?: string;
  /** The server has it. It stays until a state arrives that shows it. */
  isSent?: boolean;
  /** It was tried, and no answer came: the server may have it or not. */
  isMaybeSent?: boolean;
  /** How often the server failed on it. */
  failures?: number;
  /** When it failed last. */
  failedAt?: number;
  /** It takes back another one that was maybe sent. */
  isUndo?: boolean;
}

const STORAGE_KEY = 'dresser.outbox';
const LOCK = 'dresser-outbox';
/** Out of reach, a VPN that is off for example, a request would hang for minutes. */
const LONGEST_WAIT = 12_000;
/** With somebody looking at the button. The change is kept and sent again after that. */
export const SHORT_WAIT = 4000;
const TRY_LATER = [408, 429];
/** Between two tries while there is a connection and something did not go through. */
const TRY_AGAIN_AFTER = 8000;
/** The server may be full or in trouble for a while, so each failure doubles the wait. */
const LONGEST_PAUSE = 10 * 60_000;
/** After about 40 minutes. One it always fails on must not hold up the rest for ever. */
const MOST_FAILURES = 10;

/** Everything that waits, in the order it was made. */
export const useOutbox = create<WaitingChange[]>(read);
export const listWaiting = useOutbox.getState;
/** The way back for changes that were sent after their toast had come up. */
const undoTokens = new Map<string, string>();

function read(): WaitingChange[] {
  try {
    return JSON.parse(readStored(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function update(changes: WaitingChange[]) {
  useOutbox.setState(changes, true);
  writeStored(STORAGE_KEY, changes.length ? JSON.stringify(changes) : null);
}

// another window of the app
addEventListener('storage', ({ key }) => {
  if (key === STORAGE_KEY || key === null) {
    useOutbox.setState(read(), true);
  }
});

export const hasUnsent = () => listWaiting().some(change => !change.isSent);

export const createKey = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12))))
    .replaceAll('+', '-')
    .replaceAll('/', '_');

const isNewOutfit = ({ url, body }: SentChange) =>
  url === '/api/wear' && !(body as { change?: boolean }).change;
const isAboutWearing = ({ url }: SentChange) => url === '/api/wear';

/** Taking off an outfit nobody has heard of yet leaves no trace of it. */
function withoutCancelled(waiting: WaitingChange[]) {
  const start = waiting.findLastIndex(isNewOutfit);
  const outfit = waiting.slice(start);
  const isAllHere =
    start >= 0 &&
    outfit.every(change => isAboutWearing(change) && !change.isSent && !change.isMaybeSent);
  return isAllHere ? waiting.slice(0, start) : null;
}

export function addToOutbox(change: WaitingChange) {
  const cancelled = change.url === '/api/wear/cancel' ? withoutCancelled(listWaiting()) : null;
  update(cancelled ?? [...listWaiting(), change]);
}

/** Call it when a state from the server is there that was asked for after these were sent. */
export function dropFromOutbox(keys: string[]) {
  if (keys.length) {
    update(listWaiting().filter(({ key }) => !keys.includes(key)));
  }
}
export const listSentKeys = () =>
  listWaiting()
    .filter(change => change.isSent)
    .map(({ key }) => key);

/** Nobody answered, or something that is not Dresser did. */
export const isUnreachable = (error: unknown) =>
  error instanceof ApiFail && (error.code === 'offline' || error.code === 'away');

const isForLater = (error: unknown) =>
  isUnreachable(error) || (error instanceof ApiFail && TRY_LATER.includes(error.status));
/** The page starts afresh by itself then, and what waits is kept for its person. */
const isSignedOut = (error: unknown) =>
  error instanceof ApiFail && ['signed_out', 'other_person'].includes(error.code);

export const sendChange = <T>(
  { method, url, body, key, at }: SentChange,
  longestWait = LONGEST_WAIT,
): Promise<T> =>
  api<T>(method, url, body, AbortSignal.timeout(longestWait), {
    'x-dresser-change': key,
    'x-dresser-ago': String(Math.max(0, Date.now() - at)),
  });

const edit = (key: string, edits: Partial<WaitingChange>) =>
  update(listWaiting().map(change => (change.key === key ? { ...change, ...edits } : change)));

/** Whether the server stumbled over it, which may be over the next time. */
function isWorthAnotherTry({ key, failures = 0 }: WaitingChange, error: unknown) {
  if (!(error instanceof ApiFail) || error.status < 500 || failures + 1 >= MOST_FAILURES) {
    return false;
  }
  edit(key, { failures: failures + 1, failedAt: Date.now() });
  return true;
}

/** Another tap must not use up the tries of one that failed a moment ago. */
function isPausing({ failures = 0, failedAt = 0 }: WaitingChange) {
  if (!failures) {
    return false;
  }
  const pause = Math.min(LONGEST_PAUSE, TRY_AGAIN_AFTER * 2 ** (failures - 1));
  // the clock of the device can be set back
  return Math.abs(Date.now() - failedAt) < pause;
}

/** True when it is dealt with: the server has it, or will never take it. */
async function sendOne(change: WaitingChange, onRefused: (change: WaitingChange) => void) {
  try {
    const { undo } = await sendChange<{ undo?: string }>(change);
    if (undo) {
      undoTokens.set(change.key, undo);
    }
    edit(change.key, { isSent: true });
    return true;
  } catch (error) {
    if (isUnreachable(error)) {
      edit(change.key, { isMaybeSent: true });
    }
    if (isForLater(error) || isSignedOut(error) || isWorthAnotherTry(change, error)) {
      return false;
    }
    dropFromOutbox([change.key]);
    onRefused(change);
    return true;
  }
}

async function sendInOrder(onRefused: (change: WaitingChange) => void) {
  for (;;) {
    const next = listWaiting().find(change => !change.isSent);
    if (!next || isPausing(next) || !(await sendOne(next, onRefused))) {
      return;
    }
  }
}

let sending: Promise<void> | null = null;
/** Sends what waits, in the order it was made. Two open windows take turns. */
export function sendOutbox(onRefused: (change: WaitingChange) => void) {
  const send = () => sendInOrder(onRefused);
  sending ??= Promise.resolve(navigator.locks ? navigator.locks.request(LOCK, send) : send())
    .catch(() => {})
    .finally(() => {
      sending = null;
    });
  return sending;
}

/** Sends what waits, and again after a while as long as something is left. Gives the way to stop. */
export function keepSending(
  onRefused: (change: WaitingChange) => void,
  afterwards: () => Promise<void>,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isStopped = false;
  const send = async () => {
    await sendOutbox(onRefused);
    await afterwards();
    if (!isStopped && hasUnsent()) {
      timer = setTimeout(send, TRY_AGAIN_AFTER);
    }
  };
  send();
  return () => {
    isStopped = true;
    clearTimeout(timer);
  };
}

/** In the place of a change that may have arrived: the server takes it back, or never makes it. */
const toUndo = ({ key }: WaitingChange): WaitingChange => ({
  key: createKey(),
  at: Date.now(),
  method: 'POST',
  url: `/api/undo/change/${key}`,
  isUndo: true,
});

/** Takes a change back. When it has been sent already, this gives what the server needs for that. */
export async function takeBack(key: string): Promise<string | undefined> {
  await sending;
  const change = listWaiting().find(waiting => waiting.key === key && !waiting.isSent);
  if (!change) {
    return undoTokens.get(key);
  }
  if (change.isMaybeSent) {
    update(listWaiting().map(waiting => (waiting === change ? toUndo(change) : waiting)));
  } else {
    dropFromOutbox([key]);
  }
  return undefined;
}
