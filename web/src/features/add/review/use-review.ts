import { useRef, useState } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { linkToReview, listWaiting } from '../drafts/draft-words.ts';
import type { Drafts } from '../drafts/use-drafts.ts';

/** Saving gives the new item, deleting says true. Nothing or false: it failed. */
type Decision = () => Promise<Item | boolean | null>;
/** Saves or throws away, then goes on with the next one. */
export type GoOnAfter = (decide: Decision) => Promise<void>;

/** Replaces the page, so that Back does not lead to something that is gone. */
const openReview = (draft?: Draft) => location.replace(draft ? linkToReview(draft.id) : '#add');

/** Which one is open, and what comes after it. */
export function useReview(id: string, { state }: Drafts) {
  const found = state.drafts.find(draft => draft.id === id);
  const lastFound = useRef(found);
  const [isLeaving, setIsLeaving] = useState(false);
  if (found) {
    lastFound.current = found;
  }
  // stays on the screen until the next one is known
  const kept = isLeaving && lastFound.current?.id === id ? lastFound.current : undefined;
  const waiting = listWaiting(state.drafts);
  const index = waiting.findIndex(draft => draft.id === id);
  const step = (by: number) => openReview(waiting[(index + by + waiting.length) % waiting.length]);

  /** After the last one the new item opens. Where to go has to be known before this one is gone. */
  const goOnAfter: GoOnAfter = async decide => {
    const next = waiting[index + 1] ?? waiting[index - 1];
    setIsLeaving(true);
    const result = await decide();
    setIsLeaving(false);
    if (!result) {
      return;
    }
    if (next || result === true) {
      openReview(next);
    } else {
      location.replace(`#item-${encodeURIComponent(result.id)}`);
    }
  };
  return { draft: found ?? kept, index, count: waiting.length, step, goOnAfter };
}
