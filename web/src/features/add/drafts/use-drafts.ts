import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { api } from '../../../lib/api.ts';
import { useApp } from '../../../lib/store.tsx';
import { clearEmptyFields } from '../../garment/form/clear-empty-fields.ts';

// Answers typed on this screen: shown at once, sent after a pause, kept until the server has them.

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

const subscribeToEdits = (onChange: () => void) => {
  subscribers.add(onChange);
  return () => subscribers.delete(onChange);
};

const getEdits = () => edits;

const cancelSending = (id: string) => clearTimeout(timers.get(id));

function forgetEdits(id: string) {
  cancelSending(id);
  const { [id]: _forgotten, ...rest } = edits;
  setEdits(rest);
}

/** Answers for drafts that are gone are of no use to anyone. */
function keepEditsOf(draftIds: string[]) {
  const kept = Object.entries(edits).filter(([id]) => draftIds.includes(id));
  if (kept.length < Object.keys(edits).length) {
    setEdits(Object.fromEntries(kept));
  }
}

/** The later one wins, field by field, also inside the sources and the photos. */
const mergeItems = (older: Partial<Item>, newer: Partial<Item>): Partial<Item> => ({
  ...older,
  ...newer,
  ...((older.src || newer.src) && { src: { ...older.src, ...newer.src } }),
  ...((older.photos || newer.photos) && { photos: { ...older.photos, ...newer.photos } }),
});

const SEND_DELAY = 900;

function addEdit(id: string, change: Partial<Item>, send: (id: string) => void) {
  setEdits({ ...edits, [id]: mergeItems(edits[id] ?? {}, change) });
  cancelSending(id);
  timers.set(
    id,
    window.setTimeout(() => send(id), SEND_DELAY),
  );
}

interface AcceptOptions {
  /** The id of an owned piece that this one is added to. */
  into?: string;
  isQuiet?: boolean;
  extra?: Partial<Item>;
}

/** The one that is already there keeps its name and its type. */
function dropIdentity(item: Partial<Item>): Partial<Item> {
  const { name: _name, type: _type, src, ...rest } = item;
  if (!src) {
    return rest;
  }
  const { name: _nameSource, type: _typeSource, ...sources } = src;
  return { ...rest, src: sources };
}

function describeAccepted({ into, isQuiet }: AcceptOptions) {
  if (isQuiet) {
    return undefined;
  }
  return into ? 'Merged' : 'Saved';
}

/** Sends the answers for one draft. When that fails they stay in the browser and go along with "Save". */
function useSendEdits() {
  const { refresh } = useApp();
  const latestRefresh = useRef(refresh);
  latestRefresh.current = refresh;
  return useCallback(async (id: string) => {
    const sent = getEdits()[id];
    if (!sent) {
      return;
    }
    try {
      await api('PATCH', `/api/drafts/${id}`, { item: clearEmptyFields(sent) });
      await latestRefresh.current();
    } catch {
      return;
    }
    if (getEdits()[id] === sent) {
      forgetEdits(id);
    }
  }, []);
}

/** Taking a draft into the wardrobe, or throwing it away. */
function useDraftDecisions() {
  const { act, say } = useApp();
  const accept = async (draft: Draft, options: AcceptOptions = {}) => {
    const { into, extra } = options;
    const edited = mergeItems(getEdits()[draft.id] ?? {}, extra ?? {});
    const item = into ? dropIdentity(edited) : edited;
    cancelSending(draft.id);
    const answer = await act<Item>(
      'POST',
      `/api/drafts/${draft.id}/accept`,
      {
        ...(Object.keys(item).length && { item: clearEmptyFields(item) }),
        ...(into && { into }),
      },
      describeAccepted(options),
    );
    if (answer) {
      forgetEdits(draft.id);
    }
    return answer?.data ?? null;
  };
  const remove = async (draft: Draft, message = 'Deleted') => {
    const answer = await act('DELETE', `/api/drafts/${draft.id}`, undefined, message);
    if (answer) {
      forgetEdits(draft.id);
    }
    return !!answer;
  };
  /** One after the other; stops at the first that is refused, so nothing is skipped unseen. Gives back what is in the wardrobe now. */
  const acceptAll = async (drafts: Draft[], onProgress: (left: number) => void) => {
    const saved: Item[] = [];
    for (const draft of drafts) {
      onProgress(drafts.length - saved.length);
      const item = await accept(draft, { isQuiet: true });
      if (!item) {
        break;
      }
      saved.push(item);
    }
    onProgress(0);
    // otherwise the reason stays on screen
    if (saved.length === drafts.length) {
      say(`${saved.length} saved`);
    }
    return saved;
  };
  return { accept, acceptAll, remove };
}

export function useDrafts() {
  const { s: state, act, say } = useApp();
  const edits = useSyncExternalStore(subscribeToEdits, getEdits);
  const send = useSendEdits();
  useEffect(() => keepEditsOf(state.drafts.map(draft => draft.id)), [state.drafts]);
  /** What is known about it, with the answers that were just typed. */
  const getItem = (draft: Draft): Partial<Item> => {
    const edited = edits[draft.id];
    return edited ? mergeItems(draft.item, edited) : draft.item;
  };
  const edit = (id: string, change: Partial<Item>) => addEdit(id, change, send);
  return { state, act, say, getItem, edit, ...useDraftDecisions() };
}

/** The drafts, and all that can be done with them. */
export type Drafts = ReturnType<typeof useDrafts>;
