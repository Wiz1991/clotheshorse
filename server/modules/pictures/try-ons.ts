// Try-ons: ordering one, dressing the person, and checking that only the clothes changed.

import sharp from 'sharp';
import { z } from 'zod';
import { kindOf } from '../../../shared/logic.ts';
import { isStudioPhoto, type StudioPose } from '../../../shared/studio.ts';
import type { BodyPhoto, TryOn } from '../../../shared/types.ts';
import { type Item } from '../../../shared/types.ts';
import { plainTry } from '../../ai/abilities.ts';
import { hasPictures, type Model, make } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { type Media } from '../../core/media.ts';
import { Fail, id } from '../../core/store.ts';
import { ground, onGround } from './ground.ts';
import { finalWords, type PictureOrders } from './picture-orders.ts';
import { referencePhoto } from './reference-photo.ts';
import { makeStudioPhoto } from './studio-photo.ts';
import { bestPhoto } from './try-on/body-photo.ts';
import { hasRelief } from './try-on/cloth-words.ts';
import { drift } from './try-on/drift.ts';
import { garmentPicture, refusal, wornItems } from './try-on/outfit.ts';
import { framePhoto } from './try-on/person-photo.ts';
import { tryPrompt } from './try-on/try-on.prompt.ts';
import { NOT_YET, needAdult } from './try-on.ts';
import { pickModel } from './try-on-model.ts';
import { checkWornColours, inPlainSight } from './worn-colour.ts';

// What is sent to the picture model for a try-on: the person, the clothes, and close-ups of cloth and face.

// The cloth from close up, so that ribs and weave are still there when the garment is small in the picture.

/** Below this the piece cut out of the picture shows no more than the picture itself. */
const LEAST_WIDTH = 500;

/** The person's own close-up, else a piece of the garment's picture when its cloth has relief. `plain`: only the garment is in that picture. */
export async function clothCloseup(
  media: Media,
  item: Item,
  garment: { buf: Buffer; plain: boolean },
): Promise<Buffer | null> {
  const { texture } = item.photos;
  if (texture && (await media.exists(texture))) {
    return referencePhoto(await media.read(texture));
  }
  return garment.plain && hasRelief(item) ? pieceOf(garment.buf, item.hex) : null;
}

/** From the middle of the body, below the collar. */
async function pieceOf(picture: Buffer, hex: string): Promise<Buffer | null> {
  const { data, info } = await sharp(picture).trim().png().toBuffer({ resolveWithObject: true });
  if (info.width < LEAST_WIDTH) {
    return null;
  }
  const side = Math.round(Math.min(info.width, info.height) * 0.4);
  const top = Math.min(info.height - side, Math.round(info.height * 0.35));
  return sharp(data)
    .extract({ left: Math.round((info.width - side) / 2), top, width: side, height: side })
    .flatten({ background: ground(hex) })
    .jpeg({ quality: 93 })
    .toBuffer();
}

interface WornGarment {
  item: Item;
  buf: Buffer;
  /** nothing else is in the picture */
  plain: boolean;
}
interface Dressing {
  model: Model;
  photo: BodyPhoto;
  person: Buffer;
  garments: WornGarment[];
  /** a shop find: a quick look, so nothing extra is sent and paid for */
  isQuick: boolean;
}

/** The person first, then the clothes, then as many close-ups as the model takes: the face before the cloth. */
async function tryRequest(r: Dresser, dressing: Dressing) {
  const { model, photo, person, garments, isQuick } = dressing;
  const items = garments.map(garment => garment.item);
  const room = model.refs - items.length - 1;
  const face = room > 0 && photo.kind !== 'back' ? await faceCloseup(r) : null;
  const cloths = isQuick ? [] : (await clothCloseups(r, garments)).slice(0, room - (face ? 1 : 0));
  const clothes = await Promise.all(garments.map(({ buf, item }) => onGround(buf, item.hex)));
  const settings = r.store.settings();
  const firstCloth = items.length + 2;
  return {
    what: 'tryon' as const,
    prompt: tryPrompt(items, settings.body ?? {}, {
      sizes: settings.sizes,
      cloths: cloths.map(({ item }, index) => ({ item, picture: firstCloth + index })),
      face: face ? firstCloth + cloths.length : undefined,
    }),
    images: [person, ...clothes, ...cloths.map(cloth => cloth.picture), ...(face ? [face] : [])],
  };
}

async function faceCloseup({ store, media }: Dresser) {
  const face = store.all('bodyphoto').find(({ kind }) => kind === 'face');
  return face ? referencePhoto(await media.read(face.id)) : null;
}

/** Only of what is not hidden under something else. */
async function clothCloseups({ media }: Dresser, garments: WornGarment[]) {
  const visible = inPlainSight(garments.map(garment => garment.item));
  const closeups = await Promise.all(
    garments
      .filter(({ item }) => visible.includes(item))
      .map(async garment => ({
        item: garment.item,
        picture: await clothCloseup(media, garment.item, garment),
      })),
  );
  return closeups.flatMap(({ item, picture }) => (picture ? [{ item, picture }] : []));
}

type ById = { Params: { id: string } };
interface Payload {
  id: string;
  /** asked for by the app itself, not by the person */
  auto?: boolean;
  /** of a studio photo */
  pose?: StudioPose;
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
      (key, { pose }) => dress(r, orders, key, pose),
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
  // a photo that was replaced since is not worth an error: the best one now takes its place
  const photo =
    (order.photo && store.get('bodyphoto', order.photo)) || bestPhoto(store.all('bodyphoto'));
  if (!photo || photo.kind === 'face') {
    throw NOT_YET.photo();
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
  const tryOn = store.change(() =>
    store.put('tryon', {
      id: id('t'),
      ids,
      photo: photo.id,
      state: 'working',
      step: 'Waiting to start',
      model: pickModel(r, items, { photo: photo.id }).id,
      created: Date.now(),
    }),
  ).data!;
  // at 1: somebody is looking at the screen, so it goes before the flat lays
  r.jobs.add('tryon', { id: tryOn.id }, { key: 'tryon:' + tryOn.id, at: 1 });
  return tryOn;
}

/* ---------- making it ---------- */
async function dress(r: Dresser, orders: PictureOrders, key: string, pose?: StudioPose) {
  const { store, media } = r;
  const tryOn = store.need('tryon', key);
  if (isFindDiscarded(r, tryOn)) {
    forget(r, tryOn);
    return;
  }
  if (isStudioPhoto(tryOn)) {
    await makeStudioPhoto(r, orders, tryOn, pose);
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
  const model = pickModel(r, items, tryOn);
  orders.step(key, items.length > 1 ? 'Dressing you in the whole outfit' : 'Putting it on');
  const { image: person, ratio } = await framePhoto(await media.read(tryOn.photo));
  const garments = await Promise.all(
    items.map(async (item): Promise<WornGarment> => {
      const { id: picture, plain } = garmentPicture(item)!;
      return { item, buf: await media.read(picture), plain };
    }),
  );
  const request = await tryRequest(r, {
    model,
    photo,
    person,
    garments,
    isQuick: !!tryOn.deal,
  });
  const made = await make(r, model, { ...request, ratio }, orders.book(key), 'try');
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
