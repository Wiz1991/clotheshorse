// The label and the cut-out of something that is in the wardrobe already.
import { z } from 'zod';
import type { Item, ItemPhotos } from '../../../shared/types.ts';
import { hasAI } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { hasOcr, ocrWhole } from './care-label/label-ocr.ts';
import type { LabelRead } from './care-label/merge-readings.ts';
import { cutGarment } from './cut-garment.ts';
import { hasModel } from './cutout/model.ts';
import { RETAKE_LABEL } from './draft-jobs.ts';
import { joinLabel, labelFacts, labelPages, readLabelPhotos, withPage } from './draft-label.ts';
import { HeldRequests, type ItemAnswer } from './held-requests.ts';
import { join } from './join-facts.ts';
import { mediaId, needPicture } from './known-picture.ts';
import type { SayMissing } from './missing-parts.ts';
import { dropLater } from './unused-pictures.ts';
import { drawIfNeeded } from './which-picture.ts';

type ById = { Params: { id: string } };
interface LabelJob {
  id: string;
  media: string;
}
/** A newer photo can arrive while one is being cut out. */
const MOST_PHOTOS = 3;

const labelKey = ({ id, media }: LabelJob) => `label:${id}:${media}`;
const cutoutKey = (id: string) => 'cutout:' + id;
const gone = () => new Fail(404, 'not_found', 'That is not here any more.');

export function itemPhotoRoutes(r: Dresser, sayMissing: SayMissing) {
  const { app, store, jobs } = r;
  const held = new HeldRequests();

  app.post<ById>('/api/items/:id/label', async req => {
    const { media } = z.object({ media: mediaId.optional() }).parse(req.body ?? {});
    const job = startLabel(r, req.params.id, media);
    if (!hasOcr() && !hasAI()) {
      throw new Fail(409, 'no_reader', sayMissing('label'));
    }
    const key = labelKey(job);
    return held.hold(key, new Fail(503, 'still_reading', 'Still reading the label'), () =>
      jobs.add('item.label', job, { key }),
    );
  });
  const unread = () =>
    ocrWhole()
      ? new Fail(422, 'unreadable', RETAKE_LABEL)
      : new Fail(409, 'no_reader', sayMissing('label'));
  jobs.on(
    'item.label',
    async (job: LabelJob) => {
      const answer = held.find(labelKey(job));
      const outcome = await readItemLabel(r, job);
      answer?.(outcome ?? unread());
    },
    { lane: 'label', tries: 2, dead: (job: LabelJob) => held.find(labelKey(job))?.(unread()) },
  );

  app.post<ById>('/api/items/:id/cutout', async req => {
    const item = store.need('item', req.params.id);
    const photo = photoToCut(item);
    if (!photo) {
      throw new Fail(400, 'no_picture', 'Add a front photo first');
    }
    needPicture(r, photo);
    const key = cutoutKey(item.id);
    return held.hold(key, { ok: true, rev: store.rev(), data: item }, () =>
      jobs.add('item.cutout', { id: item.id }, { key }),
    );
  });
  jobs.on(
    'item.cutout',
    async ({ id }: { id: string }) => {
      for (let round = 0; round < MOST_PHOTOS; round++) {
        const answer = held.find(cutoutKey(id));
        const outcome = await cutItem(r, id, sayMissing);
        if (outcome) {
          answer?.(outcome);
          const item = store.get('item', id);
          if (item) {
            drawIfNeeded(r, item);
          }
          return;
        }
      }
    },
    {
      lane: 'cpu',
      tries: 2,
      dead: ({ id }) =>
        held.find(cutoutKey(id))?.(new Fail(422, 'unreadable', 'Add a sharper photo')),
    },
  );
}

/* ---------- the label ---------- */
/** Puts the photo with the garment. Without a new one, the label it has is read again. */
function startLabel(r: Dresser, id: string, media: string | undefined): LabelJob {
  const { store } = r;
  const item = store.need('item', id);
  const photo = media ?? item.photos.label;
  if (!photo) {
    throw new Fail(400, 'no_picture', 'Take a label photo first');
  }
  needPicture(r, photo);
  if (item.photos.label !== photo) {
    store.change(() => {
      const now = store.need('item', id);
      store.put('item', { ...now, photos: withPage(now, photo), updated: Date.now() });
    });
  }
  return { id, media: photo };
}

/** Undefined when nothing can be read on it. */
async function readItemLabel(
  r: Dresser,
  { id, media }: LabelJob,
): Promise<ItemAnswer | Fail | undefined> {
  const { store } = r;
  const item = store.get('item', id);
  if (!item) {
    return gone();
  }
  const { label } = await readLabelPhotos(r, labelPages({ ...item.photos, label: media }));
  if (label.by === 'none' && !Object.keys(label.item).length) {
    return;
  }
  const facts = factsWithDoubts(label);
  return store.change(() => {
    const now = store.get('item', id);
    if (!now) {
      return;
    }
    // it is in the wardrobe under a name the person has seen
    const underItsName: Item = { ...now, src: { ...now.src, name: 'you' } };
    const joined = joinLabel(underItsName, facts);
    return store.put('item', {
      ...joined,
      src: { ...joined.src, name: now.src?.name },
      updated: Date.now(),
    });
  }, 'Label read') as ItemAnswer;
}

/** There is no list of doubts on a finished item, so a doubtful fact is stored as a guess, which is always shown as one. */
function factsWithDoubts(label: LabelRead): Partial<Item> {
  const facts = labelFacts(label);
  const doubts = Object.fromEntries(label.unsure.map(fact => [fact, 'guess' as const]));
  return { ...facts, src: { ...facts.src, ...doubts } };
}

/* ---------- the cut-out ---------- */
const photoToCut = ({ photos }: Item) => photos.front ?? photos.shop;
/** Undefined when the photo was changed in the meantime. */
async function cutItem(
  r: Dresser,
  id: string,
  sayMissing: SayMissing,
): Promise<ItemAnswer | Fail | undefined> {
  const { store } = r;
  const item = store.get('item', id);
  const photo = item && photoToCut(item);
  if (!photo) {
    return gone();
  }
  const { item: found, ok } = await cutGarment(r, photo, sayMissing);
  if (!ok && !hasModel()) {
    dropLater(r, found.photos);
    return new Fail(409, 'no_cutter', sayMissing('cut'));
  }
  if (!found.photos?.cut) {
    return new Fail(422, 'no_garment', 'Use a plain background');
  }
  if (storeCutout(r, id, photo, found)) {
    return { ok: true, rev: store.rev(), data: store.get('item', id) };
  }
  dropLater(r, found.photos);
}

/** False when the photo it was made from is no longer the garment's. */
function storeCutout({ store }: Dresser, id: string, photo: string, found: Partial<Item>) {
  return store.change(() => {
    const item = store.get('item', id);
    if (!item || photoToCut(item) !== photo) {
      return false;
    }
    const isMeasured = item.src.colour === 'photo' || item.src.colour === 'guess';
    const base: Item = isMeasured
      ? { ...item, src: { ...item.src, colour: undefined }, colour: '' }
      : item;
    store.put('item', {
      ...join(base, found),
      photos: withCutout(item.photos, found.photos!),
      updated: Date.now(),
    });
    return true;
  }).data;
}

/** A doubtful cut-out leaves the photo in front, a good one comes before it. */
function withCutout(photos: ItemPhotos, { cut, shown }: ItemPhotos): ItemPhotos {
  if (shown) {
    return { ...photos, cut, shown: 'front' };
  }
  return { ...photos, cut, ...(photos.shown === 'front' && { shown: undefined }) };
}
