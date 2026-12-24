// Answers typed on this screen: shown at once, sent after a pause, kept until the server has them.
import type { Item } from '../../../../../shared/types.ts';

type Edits = Record<string, Partial<Item>>;

const STORAGE_KEY = 'dresser.draft-edits';

let edits = loadEdits();
const subscribers = new Set<() => void>();
const timers = new Map<string, number>();

/** JSON has no undefined, so a field that was cleared is stored as null. */
const restoreCleared = (item: Partial<Item>) =>
  Object.fromEntries(Object.entries(item).map(([field, value]) => [field, value ?? undefined]));

function loadEdits(): Edits {
  try {
    const stored: Edits = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return Object.fromEntries(
      Object.entries(stored).map(([id, item]) => [id, restoreCleared(item)]),
    );
  } catch {
    return {};
  }
}

function saveEdits() {
  try {
    if (Object.keys(edits).length) {
      const text = JSON.stringify(edits, (_, value) => (value === undefined ? null : value));
      localStorage.setItem(STORAGE_KEY, text);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // private mode: memory is enough
  }
}

function setEdits(next: Edits) {
  edits = next;
  saveEdits();
  subscribers.forEach(onChange => onChange());
}

export const subscribeToEdits = (onChange: () => void) => {
  subscribers.add(onChange);
  return () => subscribers.delete(onChange);
};

export const getEdits = () => edits;

export const cancelSending = (id: string) => clearTimeout(timers.get(id));

export function forgetEdits(id: string) {
  cancelSending(id);
  const { [id]: _forgotten, ...rest } = edits;
  setEdits(rest);
}

/** Answers for drafts that are gone are of no use to anyone. */
export function keepEditsOf(draftIds: string[]) {
  const kept = Object.entries(edits).filter(([id]) => draftIds.includes(id));
  if (kept.length < Object.keys(edits).length) {
    setEdits(Object.fromEntries(kept));
  }
}

/** The later one wins, field by field, also inside the sources and the photos. */
export const mergeItems = (older: Partial<Item>, newer: Partial<Item>): Partial<Item> => ({
  ...older,
  ...newer,
  ...((older.src || newer.src) && { src: { ...older.src, ...newer.src } }),
  ...((older.photos || newer.photos) && { photos: { ...older.photos, ...newer.photos } }),
});

const SEND_DELAY = 900;

export function addEdit(id: string, change: Partial<Item>, send: (id: string) => void) {
  setEdits({ ...edits, [id]: mergeItems(edits[id] ?? {}, change) });
  cancelSending(id);
  timers.set(
    id,
    window.setTimeout(() => send(id), SEND_DELAY),
  );
}
