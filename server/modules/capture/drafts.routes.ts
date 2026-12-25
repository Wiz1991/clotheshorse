// Drafts: garments that are being read, corrected by the person, and then added or joined to one that is there.
import { z } from 'zod';
import type { Draft, Item, ItemPhotos } from '../../../shared/types.ts';
import { hasPictures } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { blank } from '../wardrobe/garment-fields.ts';
import { draftWithoutPage, labelPages, withPages } from './draft-label.ts';
import { edit, has, join, SHOTS } from './join-facts.ts';
import { mediaId, needPicture } from './known-picture.ts';
import { dropLater } from './unused-pictures.ts';
import { needsDrawing } from './which-picture.ts';

type ById = { Params: { id: string } };
type ByPage = { Params: { id: string; media: string } };

const NewDraft = z.object({
  photos: z
    .object({
      front: mediaId,
      back: mediaId,
      texture: mediaId,
      label: mediaId,
      /** the other parts of the label */
      labelMore: z.array(mediaId).max(5),
      /** other photos of the front, the back and the fabric */
      more: z.array(mediaId).max(12),
    })
    .partial()
    .refine(photos => SHOTS.some(shot => photos[shot]), 'Take a photo first'),
});
const Correction = z.object({
  item: z.unknown().optional(),
  candidates: z.null().optional(),
});
const Acceptance = z.object({
  item: z.unknown().optional(),
  into: z.string().max(60).optional(),
});

export function draftRoutes(r: Dresser) {
  const { app, store } = r;
  app.post('/api/drafts', async req => startDraft(r, NewDraft.parse(req.body).photos));
  app.patch<ById>('/api/drafts/:id', async req =>
    correctDraft(r, req.params.id, Correction.parse(req.body)),
  );
  app.delete<ById>('/api/drafts/:id', async req => {
    const draft = store.need('draft', req.params.id);
    const removed = store.change(() => {
      store.del('draft', draft.id);
    }, 'Removed');
    dropLater(r, draft.item.photos);
    return removed;
  });
  app.delete<ByPage>('/api/drafts/:id/label/:media', async req =>
    deletePage(r, req.params.id, req.params.media),
  );
  app.post<ById>('/api/drafts/:id/accept', async req =>
    acceptDraft(r, req.params.id, Acceptance.parse(req.body ?? {})),
  );
}

export function startDraft(r: Dresser, photos: ItemPhotos) {
  const { labelMore = [], more = [] } = photos;
  for (const photo of [...SHOTS.map(shot => photos[shot]), ...labelMore, ...more]) {
    if (photo) {
      needPicture(r, photo);
    }
  }
  const draft: Draft = {
    id: id('d'),
    from: 'photos',
    state: 'working',
    step: 'Waiting to start',
    item: { photos },
    unsure: [],
    created: Date.now(),
  };
  const stored = r.store.change(() => r.store.put('draft', draft));
  r.jobs.add('draft.photos', { id: draft.id }, { key: 'photos:' + draft.id });
  return stored;
}

function correctDraft(
  r: Dresser,
  draftId: string,
  { item, candidates }: z.infer<typeof Correction>,
) {
  const { store } = r;
  const before = store.need('draft', draftId);
  const photosBefore = before.item.photos;
  const { photos } = edit(before.item, item);
  for (const kind of [...SHOTS, 'cut', 'shop'] as const) {
    const photo = photos?.[kind];
    if (photo && photo !== photosBefore?.[kind]) {
      needPicture(r, photo);
    }
  }
  const newLabel = photos?.label !== photosBefore?.label ? photos?.label : undefined;
  const pagesBefore = labelPages(photosBefore);
  const newPages = newLabel
    ? labelPages(photos).filter(page => page === newLabel || !pagesBefore.includes(page))
    : [];
  newPages.forEach(page => needPicture(r, page));
  // while it is being read anyway, the label is read along with the other photos
  const readsLabel = !!newLabel && before.state !== 'working';
  const stored = store.change(() => {
    const draft = store.need('draft', draftId);
    const corrected = edit(draft.item, item);
    if (newLabel) {
      const { label, labelMore } = draft.item.photos ?? {};
      const withOldLabel = { ...corrected.photos, label, labelMore };
      corrected.photos = withPages({ photos: withOldLabel }, newPages);
    }
    const isSettled = (fact: string) =>
      corrected.src?.[fact as 'name'] === 'you' && has(corrected[fact as 'name']);
    return store.put('draft', {
      ...draft,
      item: corrected,
      ...(candidates === null && { candidates: undefined }),
      unsure: draft.unsure.filter(fact => !isSettled(fact)),
      ...(readsLabel && { step: 'Reading the label' }),
    });
  });
  if (readsLabel) {
    const key = `label:${before.id}:${newLabel}`;
    r.jobs.add('draft.label', { id: before.id, media: newLabel }, { key });
  }
  return stored;
}

/** What is left of the label is read again. */
function deletePage(r: Dresser, draftId: string, page: string) {
  const { store } = r;
  const before = store.need('draft', draftId);
  if (before.state === 'working') {
    throw new Fail(409, 'still_working', 'Still being read, wait a moment');
  }
  if (!labelPages(before.item.photos).includes(page)) {
    throw new Fail(404, 'not_found', 'That is not here any more.');
  }
  const stored = store.change(() => {
    const draft = draftWithoutPage(store.need('draft', draftId), page);
    const step = draft.item.photos?.label ? 'Reading the label' : undefined;
    return store.put('draft', { ...draft, step });
  }, 'Photo deleted');
  const { label: media } = stored.data!.item.photos ?? {};
  if (media) {
    const job = { id: draftId, media, searched: before.item.code };
    r.jobs.add('draft.label', job, { key: `label:${draftId}:without:${page}` });
  }
  dropLater(r, { label: page });
  return stored;
}

function acceptDraft(r: Dresser, draftId: string, { item, into }: z.infer<typeof Acceptance>) {
  const { store } = r;
  const draft = store.need('draft', draftId);
  if (draft.state === 'working') {
    throw new Fail(409, 'still_working', 'Still being read, wait a moment');
  }
  const garment = edit(draft.item, item);
  if (draft.orderedAt && !garment.bought) {
    garment.bought = draft.orderedAt;
  }
  if (into) {
    store.need('item', into);
  } else if (!garment.type || !garment.name) {
    throw new Fail(400, 'invalid', 'Give it a name and type');
  }
  const stored = store.change(
    () => {
      const now = Date.now();
      const kept = into ? join(store.need('item', into), garment) : newItem(garment, now);
      store.del('draft', draft.id);
      return store.put('item', { ...kept, updated: now });
    },
    into ? 'Joined' : 'Added',
  );
  const kept = stored.data!;
  // joined to a garment that has a front photo of its own: its pictures are settled
  const hasOwnPhoto = !!into && draft.item.photos?.front !== kept.photos.front;
  if (!hasOwnPhoto) {
    drawIfNeeded(r, kept);
  }
  liftFromShopPicture(r, kept);
  return stored;
}

function newItem(garment: Partial<Item>, now: number): Item {
  const known = Object.entries(garment).filter(([, value]) => value !== undefined);
  return { ...blank(now), ...Object.fromEntries(known) } as Item;
}

function drawIfNeeded({ store, jobs }: Dresser, item: Item) {
  if (needsDrawing(item.photos) && store.settings().flatAuto && hasPictures()) {
    jobs.add('flatlay', { itemId: item.id }, { key: 'flatlay:' + item.id });
  }
}

/** The shop only shows it on somebody: now that it is kept, the garment by itself is made. */
function liftFromShopPicture({ store, jobs }: Dresser, { id: itemId, photos }: Item) {
  const { worn, shop, front, flat } = photos;
  if (worn !== 'later' || !shop) {
    return;
  }
  const isMade = hasPictures() && !front && !flat;
  store.change(() =>
    store.put('item', {
      ...store.need('item', itemId),
      photos: { ...photos, worn: isMade ? 'busy' : 'done' },
    }),
  );
  if (isMade) {
    jobs.add('draft.lift', { shop }, { key: 'lift:' + shop });
  }
}
