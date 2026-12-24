import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { api } from '../../../lib/api.ts';
import { useApp } from '../../../lib/store.tsx';
import { clearEmptyFields } from '../../garment/form/clear-empty-fields.ts';
import {
  addEdit,
  cancelSending,
  forgetEdits,
  getEdits,
  keepEditsOf,
  mergeItems,
  subscribeToEdits,
} from './draft-edits.ts';

export interface AcceptOptions {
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
