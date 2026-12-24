// Making and changing drafts: garments on their way into the wardrobe.
import type { Draft, Item } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail, id } from '../../../core/store.ts';

/** What to change in a draft that is done. */
export const READY = { state: 'ready' as const, step: undefined, error: undefined };
/** What only the person can tell about a garment that was found by searching. */
export const UNSURE_WHEN_SEARCHED = ['name', 'type', 'colour', 'size'];

export const newDraft = (
  dresser: Dresser,
  details: Omit<Partial<Draft>, 'id' | 'created'> & Pick<Draft, 'from'>,
): Draft => {
  const draft: Draft = {
    state: 'working',
    item: {},
    unsure: [],
    ...details,
    id: id('d'),
    created: Date.now(),
  };
  dresser.store.change(() => dresser.store.put('draft', draft));
  return draft;
};

/** Changes a draft, or does nothing when the person has already thrown it away. */
export function changeDraft(
  dresser: Dresser,
  draftId: string,
  change: Partial<Draft> | ((draft: Draft) => Partial<Draft>),
): Draft | null {
  const draft = dresser.store.get('draft', draftId);
  if (!draft) {
    return null;
  }
  const changed = { ...draft, ...(typeof change === 'function' ? change(draft) : change) };
  dresser.store.change(() => dresser.store.put('draft', changed));
  return changed;
}

export function failDraft(dresser: Dresser, draftId: string, error: string) {
  changeDraft(dresser, draftId, { state: 'failed', step: undefined, error });
}

/** What an error of identify() means: null when the picture shows something that Dresser does not keep, no change when it could not be looked at. */
export const orNullWhenNotKept = (error: unknown): Partial<Draft> | null =>
  error instanceof Fail && error.code === 'not_kept' ? null : {};

/** Facts that may have been guessed from a web address. */
export const GUESSED_FACTS = ['name', 'type', 'colour'] as const;

/** Marks which of these facts are only guesses. */
export const guessesIn = (item: Partial<Item>) =>
  Object.fromEntries(
    GUESSED_FACTS.filter(fact => item[fact]).map(fact => [fact, 'guess' as const]),
  );
