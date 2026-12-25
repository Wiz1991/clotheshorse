// Reading the photos of a draft, step by step: cut out, label, product, what it is.

import { cap, shortName } from '../../../shared/logic.ts';
import type { Draft, Item } from '../../../shared/types.ts';
import { hasAI } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Retry } from '../../core/jobs.ts';
import { Fail } from '../../core/store.ts';
import { isAway } from '../../storage/storage.ts';
import { canSearchBy, type LabelClues } from '../imports/product-finder/product-finder.agent.ts';
import { wordDraft } from '../wardrobe/wording.ts';
import { isEmpty, type LabelRead } from './care-label/check-label.ts';
import { cutGarment } from './cut-garment.ts';
import { addLabel, hasPages, labelPages, readLabelPhotos } from './draft-label.ts';
import { NOT_FOUND, searchProduct } from './draft-product.ts';
import { join } from './join-facts.ts';
import type { SayMissing } from './missing-parts.ts';
import { dropLater } from './unused-pictures.ts';

// Changing a draft while jobs work on it and the person may be typing.

/** Changes a draft, or does nothing when it has been thrown away or added in the meantime. */
const changeDraft = (
  { store }: Dresser,
  id: string,
  change: (draft: Draft) => Partial<Draft>,
): Draft | undefined =>
  store.change(() => {
    const draft = store.get('draft', id);
    return draft && store.put('draft', { ...draft, ...change(draft) });
  }).data;

/** Says what is happening now, or nothing any more. */
const sayStep = (r: Dresser, id: string, step: string | undefined) =>
  changeDraft(r, id, () => ({ step }));

/** Without any other name it is called what it is: "Navy shirt". */
const named = (item: Partial<Item>): Partial<Item> =>
  item.name || !item.type
    ? item
    : { ...item, name: cap(shortName(item as Item)), src: { ...item.src, name: 'guess' } };

const finishDraft = (r: Dresser, id: string, note?: string) =>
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

const failDraft = (r: Dresser, id: string) =>
  changeDraft(r, id, draft =>
    draft.state === 'working'
      ? { state: 'failed', step: undefined, error: 'Photos could not be read' }
      : { step: undefined },
  );

/** A label alone has no picture to look at. */
function identifyOrFinish(r: Dresser, id: string) {
  const { front, back, shop } = r.store.get('draft', id)?.item.photos ?? {};
  if ((front || back || shop) && hasAI()) {
    sayStep(r, id, 'Working out what it is');
    r.jobs.add('draft.identify', { id }, { key: 'identify:' + id });
  } else {
    finishDraft(r, id);
  }
}

export const RETAKE_LABEL = 'Retake the label, flat and close';
export const NO_LABEL_READER = 'Labels are not read on this server. Enter fibres and care by hand.';

interface ById {
  id: string;
}

export function draftJobs(r: Dresser, sayMissing: SayMissing) {
  const { jobs } = r;
  const failed = ({ id }: ById) => {
    failDraft(r, id);
  };
  jobs.on('draft.photos', ({ id }: ById) => readPhotos(r, id, sayMissing), {
    lane: 'cpu',
    tries: 2,
    dead: failed,
  });
  jobs.on('draft.product', ({ id, clues }: ProductJob) => findProduct(r, id, clues), {
    lane: 'ai',
    // every try is paid for, and the garment can be added without it
    tries: 1,
    dead: ({ id }) => afterSearch(r, id),
  });
  jobs.on('draft.identify', ({ id }: ById, { tries }) => identifyDraft(r, id, tries), {
    lane: 'ai',
    tries: 3,
    dead: ({ id }) => {
      finishDraft(r, id);
    },
  });
  jobs.on('draft.label', (job: LabelJob) => readNewLabel(r, job), {
    lane: 'label',
    tries: 2,
    dead: failed,
  });
}

/* ---------- photos ---------- */
/** Every part is stored as soon as it is known, so a restart goes on where it stopped. */
async function readPhotos(r: Dresser, id: string, sayMissing: SayMissing) {
  let draft = r.store.get('draft', id);
  if (draft?.state !== 'working') {
    return;
  }
  const { front, back, cut } = draft.item.photos ?? {};
  const photo = front ?? back;
  if (photo && !cut) {
    draft = await cutOut(r, id, photo, sayMissing);
    if (!draft) {
      return;
    }
  }
  const pages = labelPages(draft.item.photos);
  if (pages.length) {
    sayStep(r, id, 'Reading the label');
    const { label, clues } = await readLabelPhotos(r, pages);
    if (!changeDraft(r, id, now => withLabel(now, label))) {
      return;
    }
    if (canSearchBy(clues)) {
      lookForProduct(r, id, clues);
      return;
    }
  }
  identifyOrFinish(r, id);
}

/** Undefined when the draft is gone by the time it is cut out. */
async function cutOut(r: Dresser, id: string, photo: string, sayMissing: SayMissing) {
  sayStep(r, id, 'Reading the colour');
  const { item: found, why } = await cutGarment(r, photo, sayMissing);
  const draft = changeDraft(r, id, now => {
    const item = join(now.item, found);
    return {
      item,
      unsure: [...now.unsure, ...(item.src?.colour === 'guess' ? ['colour'] : [])],
      ...(why && { notes: [...(now.notes ?? []), why] }),
    };
  });
  if (!draft) {
    dropLater(r, found.photos);
  }
  return draft;
}

/* ---------- the label ---------- */
interface LabelJob extends ById {
  media: string;
  /** The number that was looked for already. The same one is not paid for twice. */
  searched?: string;
}
/** A label that was added after the photos were read. */
async function readNewLabel(r: Dresser, { id, media, searched }: LabelJob) {
  const photos = r.store.get('draft', id)?.item.photos;
  if (photos?.label !== media) {
    return;
  }
  const pages = labelPages(photos);
  const { label, clues } = await readLabelPhotos(r, pages);
  const isCurrent = ({ item }: Draft) =>
    item.photos?.label === media && hasPages(item.photos, pages);
  const draft = changeDraft(r, id, now => (isCurrent(now) ? withLabel(now, label) : {}));
  if (draft && !isCurrent(draft)) {
    return; // another reading is on its way
  }
  const isNewNumber = !searched || clues.style !== searched;
  if (draft && !draft.item.url && isNewNumber && canSearchBy(clues)) {
    lookForProduct(r, id, clues);
  } else {
    sayStep(r, id, undefined);
  }
}

function withLabel(draft: Draft, label: LabelRead) {
  return addLabel(draft, label, {
    unread: !isEmpty(label) ? undefined : hasAI() ? RETAKE_LABEL : NO_LABEL_READER,
    settled: [RETAKE_LABEL, NO_LABEL_READER, NOT_FOUND],
  });
}

/* ---------- the product ---------- */
interface ProductJob extends ById {
  clues: LabelClues;
}
function lookForProduct(r: Dresser, id: string, clues: LabelClues) {
  sayStep(r, id, 'Looking for the product');
  r.jobs.add('draft.product', { id, clues }, { key: 'product:' + id });
}

async function findProduct(r: Dresser, id: string, clues: LabelClues) {
  const draft = r.store.get('draft', id);
  if (!draft) {
    return;
  }
  changeDraft(r, id, await searchProduct(r, draft, clues));
  await wordDraft(r, id);
  afterSearch(r, id);
}

/** Goes on with what comes after the search, whether it found something or not. */
function afterSearch(r: Dresser, id: string) {
  if (r.store.get('draft', id)?.state === 'working') {
    identifyOrFinish(r, id);
  } else {
    sayStep(r, id, undefined);
  }
}

/* ---------- what it is ---------- */
const MOST_IDENTIFY_TRIES = 3;

async function identifyDraft(r: Dresser, id: string, tries: number) {
  const draft = r.store.get('draft', id);
  if (draft?.state !== 'working') {
    return;
  }
  let found: Partial<Draft> = {};
  let note: string | undefined;
  try {
    const { identify } = await import('./identify.ts');
    found = await identify(r, draft);
  } catch (e) {
    if (isAway(e)) {
      throw e;
    }
    if (e instanceof Fail && e.code === 'not_kept') {
      changeDraft(r, id, () => ({ state: 'failed', step: undefined, error: e.message }));
      return;
    }
    if (e instanceof Fail && e.code === 'ai_down' && tries < MOST_IDENTIFY_TRIES) {
      throw new Retry(e.message, 5000 * tries);
    }
    if (!(e instanceof Fail)) {
      r.log.error({ err: String((e as Error)?.message ?? e) }, 'identify failed');
    }
    note = e instanceof Fail ? e.message : 'Add type and name';
  }
  changeDraft(r, id, now => ({
    ...(found.item && { item: withTyped(found.item, draft.item, now.item) }),
    ...(found.unsure && {
      unsure: found.unsure.filter(fact => now.item.src?.[fact as 'name'] !== 'you'),
    }),
    ...(found.notes && { notes: found.notes }),
  }));
  finishDraft(r, id, note);
}

/** The person may have typed something while the model was looking: that stays. */
function withTyped(found: Partial<Item>, before: Partial<Item>, now: Partial<Item>): Partial<Item> {
  const typed = (Object.keys(now) as (keyof Item)[]).filter(
    fact => JSON.stringify(now[fact]) !== JSON.stringify(before[fact]),
  );
  const typedSources = Object.entries(now.src ?? {}).filter(
    ([fact, source]) => source !== before.src?.[fact as 'name'],
  );
  return {
    ...found,
    ...Object.fromEntries(typed.map(fact => [fact, now[fact]])),
    src: { ...found.src, ...Object.fromEntries(typedSources) },
  };
}
