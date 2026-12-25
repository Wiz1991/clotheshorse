import { useEffect, useMemo, useRef, useState } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { hasValue, listDoubts } from '../drafts/draft-doubts.ts';
import { linkToReview, suggestName } from '../drafts/draft-words.ts';
import { findTwin } from '../drafts/find-twin.ts';
import type { Drafts } from '../drafts/use-drafts.ts';
import type { GoOnAfter } from './use-review.ts';

const PHOTO_KINDS = ['front', 'back', 'texture', 'label'] as const;

interface Options {
  draft: Draft;
  drafts: Drafts;
  goOnAfter: GoOnAfter;
}

/** A name nobody typed follows the type and the colour. */
function addSuggestedName(item: Partial<Item>, change: Partial<Item>): Partial<Item> {
  const isSuggested = !item.name || item.name === suggestName(item);
  if (!(change.type || change.colour) || 'name' in change || !isSuggested) {
    return change;
  }
  const name = suggestName({ ...item, ...change });
  return name ? { ...change, name } : change;
}

/** Guesses that were on screen with a "Check" next to them have now been checked. What it is made of stays a guess until someone reads it. */
const listCheckedGuesses = (item: Partial<Item>, doubts: string[]) =>
  doubts.filter(
    field =>
      field !== 'comp' &&
      hasValue(item, field) &&
      (item.src?.[field as keyof Item['src']] ?? 'guess') === 'guess',
  );

export function useReviewForm({ draft, drafts, goOnAfter }: Options) {
  const item = drafts.getItem(draft);
  const doubts = listDoubts(draft, item);
  const name = item.name || suggestName(item);
  const { items: owned } = drafts.state;
  const twin = useMemo(() => findTwin(item, owned), [item, owned]);
  /** Fields that Save cannot do without. */
  const [missing, setMissing] = useState<string[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (missing.length) {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
    }
  }, [missing]);

  const change = (typed: Partial<Item>) => {
    const changes = addSuggestedName(item, typed);
    setMissing(fields => fields.filter(field => !(field in changes)));
    drafts.edit(draft.id, changes);
  };
  const save = async () => {
    const empty = [...(name ? [] : ['name']), ...(item.type ? [] : ['type'])];
    if (empty.length) {
      setMissing(empty);
      return;
    }
    setIsBusy(true);
    const checked = listCheckedGuesses(item, doubts);
    const extra: Partial<Item> = {
      ...(!item.name && name && { name }),
      ...(checked.length && { src: Object.fromEntries(checked.map(field => [field, 'you'])) }),
    };
    await goOnAfter(() => drafts.accept(draft, { extra }));
    setIsBusy(false);
  };
  const mergeInto = async (into: string) => {
    setIsBusy(true);
    await goOnAfter(() => drafts.accept(draft, { into }));
    setIsBusy(false);
  };
  const readAgain = async () => {
    setIsBusy(true);
    await startOver(draft, item, drafts);
    setIsBusy(false);
  };
  return { item, name, doubts, twin, missing, isBusy, formRef, change, save, mergeInto, readAgain };
}

/** With photos a new draft is made of them, which takes the place of this one. Without, the product is looked up again. */
async function startOver(draft: Draft, item: Partial<Item>, { act, remove }: Drafts) {
  const photos = item.photos ?? {};
  const kinds = PHOTO_KINDS.filter(kind => photos[kind]);
  if (!kinds.length) {
    await act('POST', '/api/lookup', { text: item.url || item.code || item.name, draft: draft.id });
    return;
  }
  const answer = await act<Draft>('POST', '/api/drafts', {
    photos: {
      ...Object.fromEntries(kinds.map(kind => [kind, photos[kind]])),
      ...(photos.labelMore && { labelMore: photos.labelMore }),
      // with these the shop's pictures are among them
      ...(photos.more && !photos.worn && { more: photos.more }),
    },
  });
  if (answer?.data) {
    await remove(draft, '');
    location.replace(linkToReview(answer.data.id));
  }
}
