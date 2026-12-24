// Try-ons: ordering one, dressing the person, and checking that only the clothes changed.
import sharp from 'sharp';
import { z } from 'zod';
import { kindOf } from '../../../shared/logic.ts';
import type { BodyPhoto, Item, TryOn } from '../../../shared/types.ts';
import { plainTry } from '../../ai/abilities.ts';
import {
  afford,
  hasPictures,
  type Model,
  make,
  NO_KEY,
  waitingAt,
} from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { onGround } from './ground.ts';
import { finalWords, type PictureOrders } from './picture-orders.ts';
import { bestPhoto } from './try-on/body-photo.ts';
import { drift } from './try-on/drift.ts';
import { garmentPicture, refusal, wornItems } from './try-on/outfit.ts';
import { board } from './try-on/outfit-board.ts';
import { framePhoto } from './try-on/person-photo.ts';
import { tryPrompt } from './try-on/try-on.prompt.ts';
import { NOT_YET, needAdult } from './try-on.ts';
import { category, pickModel, priceOf } from './try-on-model.ts';
import { checkWornColours, inPlainSight } from './worn-colour.ts';

type ById = { Params: { id: string } };
interface Payload {
  id: string;
  /** asked for by the app itself, not by the person */
  auto?: boolean;
}
interface WornGarment {
  item: Item;
  buf: Buffer;
  /** nothing else is in the picture */
  plain: boolean;
}

const Order = z.object({
  ids: z
    .array(z.string().max(60))
    .min(1, 'Pick something to try on.')
    .max(8, 'Try at most eight items at once.'),
  photo: z.string().max(60).optional(),
});

export function tryOns(r: Dresser, orders: PictureOrders) {
  const { app, store, jobs } = r;
  jobs.on(
    'tryon',
    orders.guard<Payload>(
      ({ id: key }) => (store.get('tryon', key)?.state === 'working' ? key : null),
      key => dress(r, orders, key),
    ),
    {
      tries: 20,
      lane: 'img',
      dead: ({ id: key, auto }: Payload, error) => {
        const tryOn = store.get('tryon', key);
        if (tryOn && auto && !tryOn.calls?.length) {
          forget(r, tryOn);
        } else {
          orders.finish(key, { state: 'failed', error: finalWords(error) });
        }
      },
    },
  );
  app.post('/api/tryon', async req => ({
    data: plainTry(await orderTryOn(r, Order.parse(req.body))),
  }));
  app.patch<ById>('/api/tryon/:id', async req => {
    const { keep } = z.object({ keep: z.boolean() }).parse(req.body);
    return store.change(() =>
      plainTry(store.put('tryon', { ...store.need('tryon', req.params.id), keep })),
    );
  });
  app.delete<ById>('/api/tryon/:id', async req => {
    const tryOn = store.need('tryon', req.params.id);
    return store.change(
      () => {
        store.del('tryon', tryOn.id);
      },
      tryOn.state === 'working' ? undefined : 'Try-on deleted',
    );
  });
}

/** Take back a picture that was never ordered, or one that is no longer needed. */
export const forget = ({ store }: Dresser, tryOn: TryOn) =>
  store.change(() => {
    store.del('tryon', tryOn.id);
    const find = tryOn.deal ? store.get('deal', tryOn.deal) : undefined;
    if (find?.tryon === tryOn.id) {
      store.put('deal', { ...find, tryon: undefined });
    }
  });

/* ---------- asked for by the person ---------- */
async function orderTryOn(r: Dresser, order: z.infer<typeof Order>): Promise<TryOn> {
  const { store } = r;
  needAdult(r);
  const items = wornItems(r, { ids: [...new Set(order.ids)] });
  const no = refusal(items);
  if (no) {
    throw no;
  }
  if (!hasPictures()) {
    throw NOT_YET.key();
  }
  const photo = order.photo
    ? store.need('bodyphoto', order.photo)
    : bestPhoto(store.all('bodyphoto'));
  if (!photo || photo.kind === 'face') {
    throw NOT_YET.photo();
  }
  const model = pickModel(r, items, { photo: photo.id });
  if (!model) {
    throw NOT_YET.key();
  }
  const ids = items.map(item => item.id);
  const same = store
    .all('tryon')
    .find(
      ({ deal, state, photo: other, ids: worn }) =>
        !deal && state === 'working' && other === photo.id && worn.join() === ids.join(),
    );
  if (same) {
    return same;
  }
  await afford(r, priceOf(model, items));
  const tryOn = store.change(() =>
    store.put('tryon', {
      id: id('t'),
      ids,
      photo: photo.id,
      state: 'working',
      step: 'Waiting to start',
      model: model.id,
      created: Date.now(),
    }),
  ).data!;
  // at 1: somebody is looking at the screen, so it goes before the flat lays
  r.jobs.add('tryon', { id: tryOn.id }, { key: 'tryon:' + tryOn.id, at: 1 });
  return tryOn;
}

/* ---------- making it ---------- */
async function dress(r: Dresser, orders: PictureOrders, key: string) {
  const { store, media } = r;
  const tryOn = store.need('tryon', key);
  if (isFindDiscarded(r, tryOn)) {
    forget(r, tryOn);
    return;
  }
  const items = wornItems(r, tryOn);
  const no = refusal(items);
  if (no) {
    throw no;
  }
  needAdult(r);
  const photo = store.get('bodyphoto', tryOn.photo);
  if (!photo) {
    throw new Fail(409, 'no_photo', 'The photo of you is gone. Add one, then try again.');
  }
  const model = waitingAt(tryOn.calls) ?? pickModel(r, items, tryOn);
  if (!model) {
    throw new Fail(409, 'no_images', NO_KEY);
  }
  orders.step(key, items.length > 1 ? 'Dressing you in the whole outfit' : 'Putting it on');
  const { image: person, ratio } = await framePhoto(await media.read(tryOn.photo));
  const garments = await Promise.all(
    items.map(async (item): Promise<WornGarment> => {
      const { id: picture, plain } = garmentPicture(item)!;
      return { item, buf: await media.read(picture), plain };
    }),
  );
  const request = await requestFor(r, model, photo, person, garments);
  const [made] = await make(r, model, { ...request, ratio }, orders.book(key), 'try');
  orders.step(key, 'Checking that only the clothes changed');
  const checks = await checkResult(person, await media.read(made), garments, photo.kind);
  keepResult(r, orders, tryOn, { media: made, model: model.id, checks });
}

/** Discarded before its turn came. What is already ordered is still collected. */
function isFindDiscarded({ store }: Dresser, { deal, calls }: TryOn) {
  if (!deal || calls?.length) {
    return false;
  }
  const find = store.get('deal', deal);
  return !find || find.state === 'hidden';
}

/** The person first, then the clothes, then the face when the model takes that many pictures. */
async function requestFor(
  { store, media }: Dresser,
  model: Model,
  photo: BodyPhoto,
  person: Buffer,
  garments: WornGarment[],
) {
  const items = garments.map(garment => garment.item);
  const onOneBoard = items.length > 1 && model.refs < items.length + 1;
  const hasRoomForFace = !onOneBoard && model.refs > items.length + 1 && photo.kind !== 'back';
  const face = hasRoomForFace
    ? store.all('bodyphoto').find(({ kind }) => kind === 'face')
    : undefined;
  const clothes = onOneBoard
    ? [await board(garments)]
    : await Promise.all(garments.map(({ buf, item }) => onGround(buf, item.hex)));
  const closeups = face ? [await faceCloseup(await media.read(face.id))] : [];
  return {
    what: 'tryon' as const,
    prompt: tryPrompt(items, store.settings().body ?? {}, {
      board: onOneBoard,
      face: face ? items.length + 2 : undefined,
      short: model.from === 'fashn',
    }),
    images: [person, ...clothes, ...closeups],
    n: 1,
    category: category(items[0]),
    plain: garments[0].plain,
  };
}

const faceCloseup = (photo: Buffer) =>
  sharp(photo)
    .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 92 })
    .toBuffer();

/** A check that breaks says nothing: the picture is still worth showing. */
async function checkResult(
  person: Buffer,
  result: Buffer,
  garments: WornGarment[],
  kind: BodyPhoto['kind'],
) {
  const items = garments.map(garment => garment.item);
  const visible = inPlainSight(items);
  const measured = garments
    .filter(({ plain, item }) => plain && visible.includes(item))
    .map(({ item, buf }) => ({ name: kindOf(item), picture: buf }));
  const hat = items.some(item => item.type === 'cap' || item.type === 'beanie');
  const [colour, kept] = await Promise.all([
    checkWornColours(person, result, measured).catch(() => null),
    drift(person, result, { hat, kind }).catch(() => []),
  ]);
  return colour ? [colour, ...kept] : kept;
}

/** The newest picture of a find takes the place of the last one. */
function keepResult(
  { store }: Dresser,
  orders: PictureOrders,
  { id: key, deal }: TryOn,
  result: Pick<TryOn, 'media' | 'model' | 'checks'>,
) {
  store.change(() => {
    if (!store.get('tryon', key)) {
      return;
    }
    orders.finish(key, { state: 'ready', ...result });
    if (!deal) {
      return;
    }
    const find = store.get('deal', deal);
    if (find && find.tryon !== key) {
      store.put('deal', { ...find, tryon: key });
    }
    for (const other of store.all('tryon')) {
      if (other.deal === deal && other.id !== key) {
        store.del('tryon', other.id);
      }
    }
  });
}
