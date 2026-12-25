// Changing a draft while jobs work on it and the person may be typing.
import { cap, shortName } from '../../../shared/logic.ts';
import type { Draft, Item } from '../../../shared/types.ts';
import { hasAI } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';

/** Changes a draft, or does nothing when it has been thrown away or added in the meantime. */
export const changeDraft = (
  { store }: Dresser,
  id: string,
  change: (draft: Draft) => Partial<Draft>,
): Draft | undefined =>
  store.change(() => {
    const draft = store.get('draft', id);
    return draft && store.put('draft', { ...draft, ...change(draft) });
  }).data;

/** Says what is happening now, or nothing any more. */
export const sayStep = (r: Dresser, id: string, step: string | undefined) =>
  changeDraft(r, id, () => ({ step }));

/** Without any other name it is called what it is: "Navy shirt". */
const named = (item: Partial<Item>): Partial<Item> =>
  item.name || !item.type
    ? item
    : { ...item, name: cap(shortName(item as Item)), src: { ...item.src, name: 'guess' } };

export const finishDraft = (r: Dresser, id: string, note?: string) =>
  changeDraft(r, id, draft => {
    const missing = (['type', 'name'] as const).filter(fact => !draft.item[fact]);
    return {
      item: named(draft.item),
      state: 'ready',
      step: undefined,
      error: undefined,
      unsure: [...new Set([...draft.unsure, ...missing])],
      ...(note && { notes: [...(draft.notes ?? []), note] }),
    };
  });

export const failDraft = (r: Dresser, id: string) =>
  changeDraft(r, id, draft =>
    draft.state === 'working'
      ? { state: 'failed', step: undefined, error: 'Photos could not be read' }
      : { step: undefined },
  );

/** A label alone has no picture to look at. */
export function identifyOrFinish(r: Dresser, id: string) {
  const { front, back, shop } = r.store.get('draft', id)?.item.photos ?? {};
  if ((front || back || shop) && hasAI()) {
    sayStep(r, id, 'Working out what it is');
    r.jobs.add('draft.identify', { id }, { key: 'identify:' + id });
  } else {
    finishDraft(r, id);
  }
}
