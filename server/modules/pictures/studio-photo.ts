// The studio photo: one good picture of the person that every try-on starts from. Made only when they ask, as often as they like, and used once they choose it.
import { z } from 'zod';
import { isStudioPhoto, STUDIO_POSES, type StudioPose } from '../../../shared/studio.ts';
import type { BodyPhoto, BodySide, TryOn } from '../../../shared/types.ts';
import { plainTry } from '../../ai/abilities.ts';
import {
  afford,
  choose,
  hasPictures,
  type Model,
  make,
  NO_KEY,
  type Shot,
  waitingAt,
} from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import type { PictureOrders } from './picture-orders.ts';
import { referencePhoto } from './reference-photo.ts';
import { framePhoto } from './try-on/person-photo.ts';
import { studioPrompt } from './try-on/studio.prompt.ts';
import { NOT_YET, needAdult } from './try-on.ts';

const RATIO = 2 / 3;
const NO_FACE = () =>
  new Fail(409, 'no_face', 'Add a close photo of your face first, so that it stays yours.');

const Order = z.object({ pose: z.enum(STUDIO_POSES).default('relaxed') });

type ById = { Params: { id: string } };

export function studioPhotos(r: Dresser) {
  const { app, store } = r;
  app.post('/api/body/studio', async req => {
    const { pose } = Order.parse(req.body ?? {});
    return { data: plainTry(await orderStudioPhoto(r, pose)) };
  });
  app.post<ById>('/api/body/studio/:id/choose', async req => {
    const made = store.need('tryon', req.params.id);
    if (!isStudioPhoto(made) || made.state !== 'ready' || !made.media) {
      throw new Fail(409, 'not_ready', 'That picture is not ready.');
    }
    return chooseStudioPhoto(r, made.media);
  });
}

function chooseStudioPhoto({ store }: Dresser, picture: string) {
  return store.change(() => {
    for (const old of store.all('bodyphoto')) {
      if (old.kind === 'studio') {
        store.del('bodyphoto', old.id);
      }
    }
    return store.put('bodyphoto', {
      id: picture,
      kind: 'studio',
      at: Date.now(),
    } satisfies BodyPhoto);
  }, 'Studio photo changed');
}

/* ---------- asked for by the person ---------- */
/** It has to follow written instructions, and to take the face along. */
const studioModel = () => choose('one', model => model.text && model.refs > 1);

const priceOf = (model: Model) => {
  const images = Array.from({ length: 3 }, () => Buffer.alloc(0));
  return model.price({ what: 'tryon', prompt: '', images, n: 1, ratio: RATIO }, 1);
};

const photoOf = ({ store }: Dresser, side: BodySide) =>
  store
    .all('bodyphoto')
    .filter(photo => photo.kind === side)
    .sort((one, other) => other.at - one.at)[0];

async function orderStudioPhoto(r: Dresser, pose: StudioPose): Promise<TryOn> {
  const { store, jobs } = r;
  needAdult(r);
  if (!hasPictures()) {
    throw NOT_YET.key();
  }
  const front = photoOf(r, 'front');
  if (!front) {
    throw NOT_YET.photo();
  }
  if (!photoOf(r, 'face')) {
    throw NO_FACE();
  }
  const model = studioModel();
  if (!model) {
    throw NOT_YET.key();
  }
  const underWay = () => store.all('tryon').find(t => isStudioPhoto(t) && t.state === 'working');
  if (!underWay()) {
    await afford(r, priceOf(model));
  }
  // somebody may have pressed twice while the price was looked up
  const busy = underWay();
  if (busy) {
    return busy;
  }
  const order = store.change(() =>
    store.put('tryon', {
      id: id('t'),
      ids: [],
      photo: front.id,
      state: 'working',
      step: 'Waiting to start',
      model: model.id,
      created: Date.now(),
    }),
  ).data!;
  jobs.add('tryon', { id: order.id, pose }, { key: 'tryon:' + order.id, at: 1 });
  return order;
}

/* ---------- making it ---------- */
/** Nothing is checked by the app: pose and light are meant to differ, and whether it is them only the person can say. */
export async function makeStudioPhoto(
  r: Dresser,
  orders: PictureOrders,
  order: TryOn,
  pose?: StudioPose,
) {
  needAdult(r);
  const front = r.store.get('bodyphoto', order.photo);
  const face = photoOf(r, 'face');
  if (!front) {
    throw new Fail(409, 'no_photo', 'The photo of you is gone. Add one, then try again.');
  }
  if (!face) {
    throw NO_FACE();
  }
  const model = waitingAt(order.calls) ?? studioModel();
  if (!model) {
    throw new Fail(409, 'no_images', NO_KEY);
  }
  orders.step(order.id, 'Making your studio photo');
  const turned = model.refs > 2 ? (photoOf(r, 'side') ?? photoOf(r, 'threequarter')) : undefined;
  const { image: person } = await framePhoto(await r.media.read(front.id));
  const closeups = await Promise.all(
    [face, ...(turned ? [turned] : [])].map(async photo =>
      referencePhoto(await r.media.read(photo.id)),
    ),
  );
  const shot: Shot = {
    what: 'tryon',
    prompt: studioPrompt(r.store.settings().body ?? {}, {
      side: turned && 3,
      pose,
    }),
    images: [person, ...closeups],
    n: 1,
    ratio: RATIO,
  };
  const [made] = await make(r, model, shot, orders.book(order.id), 'try');
  orders.finish(order.id, { state: 'ready', media: made, model: model.id });
}
