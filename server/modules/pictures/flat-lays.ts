// Flat lays: a clean picture of a garment, made from its photo or from the shop's pictures of somebody wearing it.
import sharp from 'sharp';
import { z } from 'zod';
import { hasShopPicture } from '../../../shared/logic.ts';
import type { FlatLay, Item } from '../../../shared/types.ts';
import { plainFlat } from '../../ai/abilities.ts';
import {
  afford,
  CANCELLED,
  choose,
  hasPictures,
  type Model,
  NO_KEY,
  waitingAt,
} from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { tile } from './lift/tile.ts';
import { lift } from './lift.ts';
import { finalWords, type PictureOrders } from './picture-orders.ts';
import { printReader } from './print-reader.ts';
import { drawProductPicture, GOOD } from './product-picture.ts';

type Payload = { itemId: string };
type ById = { Params: { id: string } };

const noPhoto = () =>
  new Fail(422, 'no_picture', 'There is no photo of this item to work from. Add one first.');

export function flatLays(r: Dresser, orders: PictureOrders) {
  const { store, jobs } = r;
  jobs.on(
    'flatlay',
    orders.guard<Payload>(
      ({ itemId }, tries) => recordFor(r, itemId, tries),
      key => makeFlatLay(r, orders, key),
    ),
    {
      tries: 20,
      lane: 'img',
      dead: ({ itemId }: Payload, error) => {
        const record = workingOn(r, itemId);
        if (record && error !== CANCELLED) {
          orders.finish(record.id, { state: 'failed', error: finalWords(error) });
        }
      },
    },
  );
  r.app.post<ById>('/api/items/:id/flatlay', async req => {
    const item = store.need('item', req.params.id);
    return { data: plainFlat(await orderFlatLay(r, item)) };
  });
  r.app.post<ById>('/api/flatlays/:id/choose', async req => {
    const { media } = z.object({ media: z.string().max(40).nullable() }).parse(req.body);
    return choosePicture(r, store.need('flatlay', req.params.id), media);
  });
  r.app.delete<ById>('/api/flatlays/:id', async req => {
    const flatLay = store.need('flatlay', req.params.id);
    return store.change(
      () => {
        store.del('flatlay', flatLay.id);
      },
      flatLay.state === 'working' ? undefined : 'Discarded',
    );
  });
}

/* ---------- the record ---------- */
const workingOn = ({ store }: Dresser, itemId: string) =>
  store.all('flatlay').find(flatLay => flatLay.itemId === itemId && flatLay.state === 'working');

/** A new one takes the place of any other of the same garment. */
const begin = ({ store }: Dresser, itemId: string) =>
  store.change(() => {
    for (const old of store.all('flatlay')) {
      if (old.itemId === itemId) {
        store.del('flatlay', old.id);
      }
    }
    return store.put('flatlay', {
      id: id('f'),
      itemId,
      state: 'working',
      step: 'Waiting to start',
      candidates: [],
      created: Date.now(),
    });
  }).data!;

/** The record a job works on. When another part of the app asked for it, it is made here. */
function recordFor(r: Dresser, itemId: string, tries: number): string | null {
  const record = workingOn(r, itemId);
  if (record) {
    return record.id;
  }
  if (!r.store.get('item', itemId)) {
    return null;
  }
  // after a restart a finished one means the work was already done and paid
  const isDone = tries > 1 && r.store.all('flatlay').some(flatLay => flatLay.itemId === itemId);
  return isDone ? null : begin(r, itemId).id;
}

/* ---------- making it ---------- */
async function makeFlatLay(r: Dresser, orders: PictureOrders, key: string) {
  const { store } = r;
  const flatLay = store.need('flatlay', key);
  const item = store.get('item', flatLay.itemId);
  // the shop's picture may have been found after this was asked for; what is already ordered is still collected
  if (!item || (hasShopPicture(item) && !flatLay.calls?.length)) {
    store.change(() => store.del('flatlay', key));
    return;
  }
  const { cut, front, shop } = item.photos;
  if (!cut && !front && shop) {
    return fromShopPictures(r, orders, key, item);
  }
  const photo = cut ?? front;
  if (!photo) {
    throw noPhoto();
  }
  const model = waitingAt(flatLay.calls) ?? choose('flat');
  if (!model) {
    throw new Fail(409, 'no_images', NO_KEY);
  }
  const picture = await r.media.read(photo);
  return fromOwnPhoto(r, orders, key, item, cut ? picture : await tile(picture), model);
}

/** The shop only shows it on somebody. */
async function fromShopPictures(r: Dresser, orders: PictureOrders, key: string, item: Item) {
  const { shop, more = [] } = item.photos;
  const shots: Buffer[] = [];
  for (const media of [shop!, ...more].slice(0, 4)) {
    if (r.media.row(media)) {
      shots.push(await r.media.read(media));
    }
  }
  const made = await lift(r, item, shots, {
    book: orders.book(key),
    key: 'lift',
    tell: text => orders.step(key, text),
  });
  orders.finish(
    key,
    made
      ? { state: 'ready', candidates: [made], error: undefined }
      : { state: 'failed', error: 'No picture came close enough to the shop photo.' },
  );
}

async function fromOwnPhoto(
  r: Dresser,
  orders: PictureOrders,
  key: string,
  item: Item,
  real: Buffer,
  model: Model,
) {
  const { candidates, problem } = await drawProductPicture(r, {
    item,
    real,
    closeup: await extraPicture(r, item.photos.texture),
    back: await extraPicture(r, item.photos.back),
    model,
    known: { type: item.type, pattern: item.pattern, read: await printReader() },
    book: orders.book(key),
    tell: text => orders.step(key, text),
  });
  const error = `No version came close enough to your photo. ${problem}`.trim();
  orders.finish(
    key,
    candidates.length
      ? { state: 'ready', candidates, error: undefined }
      : { state: 'failed', error },
  );
  const [best] = candidates;
  if (best && best.score >= GOOD) {
    showInstead(r, item, best.media);
  }
}

/** A faithful one becomes the main picture by itself. The photos stay, and one of them can be made the main picture again. */
function showInstead({ store }: Dresser, { id: itemId, photos: drawnFrom }: Item, media: string) {
  store.change(() => {
    const item = store.get('item', itemId);
    const isSettled = !item || !!item.photos.flat || hasShopPicture(item);
    if (isSettled || item.photos.front !== drawnFrom.front || item.photos.cut !== drawnFrom.cut) {
      return; // something better or newer came in the meantime, so it is only offered
    }
    const photos: Item['photos'] = { ...item.photos, flat: media, shown: 'flat' };
    store.put('item', { ...item, photos, updated: Date.now() });
  });
}

async function extraPicture({ media }: Dresser, photo: string | undefined) {
  if (!photo || !(await media.exists(photo))) {
    return null;
  }
  return sharp(await media.read(photo))
    .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#fff' })
    .jpeg({ quality: 92 })
    .toBuffer();
}

/* ---------- asked for by the person ---------- */
async function orderFlatLay(r: Dresser, item: Item): Promise<FlatLay> {
  if (!hasPictures()) {
    throw new Fail(409, 'no_images', NO_KEY);
  }
  const { cut, front, shop } = item.photos ?? {};
  if (!cut && !front && !shop) {
    throw noPhoto();
  }
  if (hasShopPicture(item)) {
    throw new Fail(409, 'shop_picture', 'There is a shop picture of this already.');
  }
  const underWay = workingOn(r, item.id);
  if (underWay) {
    return underWay;
  }
  const model = choose('flat');
  if (!model) {
    throw new Fail(409, 'no_images', NO_KEY);
  }
  const images = [Buffer.alloc(0)];
  await afford(r, model.price({ what: 'flatlay', prompt: '', images, n: 1, ratio: 5 / 6 }, 1));
  const flatLay = begin(r, item.id);
  r.jobs.add('flatlay', { itemId: item.id }, { key: 'flatlay:' + item.id });
  return flatLay;
}

/** `chosen` null keeps the real photo. */
function choosePicture({ store }: Dresser, flatLay: FlatLay, chosen: string | null) {
  if (chosen && !flatLay.candidates.some(({ media }) => media === chosen)) {
    throw new Fail(404, 'not_found', 'That picture is not one of these.');
  }
  return store.change(
    () => {
      const item = store.need('item', flatLay.itemId);
      const photos: Item['photos'] = chosen
        ? { ...item.photos, flat: chosen, shown: 'flat' }
        : withoutFlatLay(item.photos);
      store.del('flatlay', flatLay.id);
      return store.put('item', { ...item, photos, updated: Date.now() });
    },
    chosen ? 'Picture changed' : 'Real photo kept',
  );
}

function withoutFlatLay({ flat: _, ...photos }: Item['photos']): Item['photos'] {
  if (photos.cut) {
    return { ...photos, shown: 'cut' };
  }
  return { ...photos, shown: photos.front ? 'front' : 'shop' };
}
