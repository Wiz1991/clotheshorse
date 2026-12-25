// Recreated flat lays, body photos and try-on. Pictures are proposals: the real photo is never replaced or removed by any of this.

import { type MultipartFile } from '@fastify/multipart';
import { z } from 'zod';
import { type BodyPhoto, type TryOn } from '../../../shared/types.ts';
import type { Module } from '../../core/context.ts';
import { type Dresser, type Req } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { flatLays } from './flat-lays.ts';
import { pictureOrders } from './picture-orders.ts';
import { studioPhotos } from './studio-photo.ts';
import { photoFaults, photoProblems } from './try-on/body-photo.ts';
import { needAdult } from './try-on.ts';
import { forget, tryOns } from './try-ons.ts';

// Upkeep: deleted pictures really go once they can no longer be brought back by undo, and work that lost its job is not left spinning.

const MINUTE = 6e4;
/** Undo lasts ten minutes. */
const UNDO = 10 * MINUTE;
/** A job that is really under way is in the queue long before this. */
const LOST_AFTER = 2 * MINUTE;

export async function tidyPictures(r: Dresser, now = Date.now()) {
  const queued = new Set(
    r.jobs
      .open('flatlay', 'tryon')
      .map(({ kind, payload }) => `${kind}:${payload.itemId ?? payload.id}`),
  );
  tidyFlatLays(r, queued, now);
  tidyTryOns(r, queued, now);
  await removeUnused(r, now);
}

function tidyFlatLays({ store, jobs }: Dresser, queued: Set<string>, now: number) {
  const unkept = new Set(store.unkept().map(item => item.id));
  for (const { id, itemId, state, created } of store.all('flatlay')) {
    const isOrphan = !unkept.has(itemId) && !store.get('item', itemId);
    const key = 'flatlay:' + itemId;
    if (isOrphan && created < now - UNDO) {
      store.change(() => store.del('flatlay', id));
    } else if (state === 'working' && created < now - LOST_AFTER && !queued.has(key)) {
      jobs.add('flatlay', { itemId }, { key });
    }
  }
}

function tidyTryOns(r: Dresser, queued: Set<string>, now: number) {
  for (const { id, state, created } of r.store.all('tryon')) {
    const key = 'tryon:' + id;
    if (state === 'working' && created < now - LOST_AFTER && !queued.has(key)) {
      r.jobs.add('tryon', { id }, { key });
    }
  }
  for (const tryOn of r.store.all('tryon')) {
    if (tryOn.state !== 'working' && isFindGone(r, tryOn, now)) {
      forget(r, tryOn);
    }
  }
}

/** The picture of a discarded find goes once undo has run out; the find itself and its shop picture stay. */
function isFindGone({ store }: Dresser, { deal, created }: TryOn, now: number) {
  if (!deal) {
    return false;
  }
  const outOfUndo = now - UNDO - MINUTE;
  const find = store.get('deal', deal);
  if (!find) {
    return created < outOfUndo;
  }
  return find.state === 'hidden' && (find.discarded ?? 0) < outOfUndo;
}

async function removeUnused({ store, media }: Dresser, now: number) {
  const old = media.old(now - UNDO, ['flat', 'tryon', 'body', 'raw']);
  if (!old.length) {
    return;
  }
  const used = store.mentions([], now);
  for (const picture of old) {
    if (!used.includes(picture)) {
      await media.remove(picture);
    }
  }
}

// Photos of the person, for try-ons.

const Kind = z.enum(['front', 'threequarter', 'side', 'back', 'face']);

const unreadable = () =>
  new Fail(
    415,
    'bad_image',
    'That file is not a picture this app can read. JPEG, PNG and WebP work.',
  );

function bodyPhotos(r: Dresser) {
  const { app, store, media } = r;
  /** What the camera screen asks after each picture, while nothing is kept yet. Looks and forgets. */
  app.post('/api/body/check', async req => {
    const { picture, kind } = await receivePhoto(req);
    return {
      data: await photoFaults(picture, kind).catch(() => {
        throw unreadable();
      }),
    };
  });
  app.post('/api/body/photos', async req => {
    needAdult(r);
    const { picture, field, kind } = await receivePhoto(req);
    const problems = await photoProblems(picture, kind).catch(() => {
      throw unreadable();
    });
    if (problems.length && field('anyway') !== '1') {
      throw new Fail(422, 'photo_check', problems.join(' '));
    }
    const { id } = await media.save(picture, 'body', { max: 3000 });
    const saved = store.change(() => {
      for (const old of store.all('bodyphoto')) {
        if (old.kind === kind) {
          store.del('bodyphoto', old.id);
        }
      }
      return store.put('bodyphoto', { id, kind, at: Date.now() } satisfies BodyPhoto);
    }, 'Photo added');
    return { ...saved, notes: problems };
  });
  app.delete<{ Params: { id: string } }>('/api/body/photos/:id', async req => {
    const { id } = store.need('bodyphoto', req.params.id);
    return store.change(() => {
      store.del('bodyphoto', id);
    }, 'Photo deleted');
  });
}

async function receivePhoto(req: Req) {
  const file: MultipartFile | undefined = await req.file();
  if (!file) {
    throw new Fail(400, 'no_file', 'Choose a photo first.');
  }
  const picture = await file.toBuffer();
  const field = (name: string) => (file.fields[name] as { value?: unknown } | undefined)?.value;
  return { picture, field, kind: Kind.parse(field('kind') ?? 'front') };
}

const TIDY_EVERY = 5 * 60_000;
const FIRST_TIDY = 20_000;

export const images: Module = r => {
  flatLays(r, pictureOrders(r, 'flatlay'));
  bodyPhotos(r);
  studioPhotos(r);
  tryOns(r, pictureOrders(r, 'tryon'));
  r.jobs.every(TIDY_EVERY, () => tidyPictures(r), FIRST_TIDY);
};
