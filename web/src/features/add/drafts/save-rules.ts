// Saving a draft without opening it: whether it can be done, and whether it should.
import type { Draft, Item } from '../../../../../shared/types.ts';
import { listDoubts } from './draft-doubts.ts';
import { findTwin } from './find-twin.ts';

/** Everything it cannot do without is known. */
export const isSaveable = (draft: Draft, item: Partial<Item>) =>
  draft.state === 'ready' && !draft.candidates?.length && !!item.type;

/** Doubt about a missing size or brand is worth a question, but it does not stop anything from being added. */
export const isComplete = (draft: Draft, item: Partial<Item>) =>
  isSaveable(draft, item) && !!item.name && !listDoubts(draft, item).length;

/** Why it should not go into the wardrobe without a look. */
export function findReasonNotToSave(
  draft: Draft,
  item: Partial<Item>,
  owned: Item[],
): string | null {
  const notes = (draft.notes ?? []).join(' ');
  if (/\b(return|returned|refund|refunded|sent back|cancelled)\b/i.test(notes)) {
    return /cancel/i.test(notes) ? 'Cancelled' : 'Returned';
  }
  if (draft.state === 'failed') {
    return 'Failed';
  }
  if (/not (be )?(clothing|clothes|something to wear)/i.test(notes)) {
    return 'Not clothing';
  }
  if (!item.type) {
    return 'No type';
  }
  return findTwin(item, owned)?.sure ? 'Duplicate' : null;
}

/** From an order or a receipt. They bring things nobody asked for, such as a parcel that went back. */
export const isBought = (draft: Draft) => draft.from === 'mail' || draft.from === 'receipt';

/** Goes along with "Save all". An order says little about colour or cloth, so doubt about those only stops what comes from a photo or a shop page. */
export const isReadyToSave = (draft: Draft, item: Partial<Item>, owned: Item[]) =>
  isSaveable(draft, item) &&
  !findReasonNotToSave(draft, item, owned) &&
  (isBought(draft) ? !!item.name : isComplete(draft, item));
