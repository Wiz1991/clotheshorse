// Clothes on the person's own photo. The picture shows style; whether it fits is calculated elsewhere.
import type { Deal, Item, TryOn } from '../../../shared/types.ts';
import { afford, hasPictures, type Model, NO_KEY } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { bestPhoto } from './try-on/body-photo.ts';
import { findItem, garmentPicture, layers, refusal } from './try-on/outfit.ts';
import { pickModel, priceOf } from './try-on-model.ts';

/** What the person has to do before the first try-on. */
export const NOT_YET = {
  adult: () =>
    new Fail(
      409,
      'confirm_adult',
      'First confirm that the photos show you, and that you are an adult.',
    ),
  photo: () => new Fail(409, 'no_photo', 'Add a photo of yourself, head to toe, first.'),
  key: () => new Fail(409, 'no_images', NO_KEY),
};

/** Nobody is dressed before saying that the photos show them, and that they are an adult. */
export function needAdult({ store }: Dresser) {
  if (store.settings().adultConfirmed !== true) {
    throw NOT_YET.adult();
  }
}

/** Order the picture of the person wearing a shop find, with their own pieces around it when all of those have a real picture and the model takes that many. One at a time for each find. */
export async function tryFind(r: Dresser, key: string): Promise<TryOn> {
  const { store } = r;
  const find = store.need('deal', key);
  const underWay = () => store.all('tryon').find(t => t.deal === key && t.state === 'working');
  const busy = underWay();
  if (busy) {
    return busy;
  }
  const photo = readyPhoto(r, find);
  const { items, own, model } = chooseOutfit(r, find, photo);
  await afford(r, priceOf(model, items));

  let isNew = false;
  const order = store.change(() => {
    // somebody may have asked for the same while the price was looked up
    const other = underWay();
    if (other) {
      return other;
    }
    isNew = true;
    for (const old of store.all('tryon')) {
      if (old.deal === key && old.state === 'failed') {
        store.del('tryon', old.id);
      }
    }
    const made: TryOn = {
      id: id('t'),
      ids: own.map(item => item.id),
      deal: key,
      photo,
      state: 'working',
      step: 'Waiting to start',
      model: model.id,
      created: Date.now(),
    };
    store.put('deal', { ...store.need('deal', key), tryon: made.id });
    return store.put('tryon', made);
  }).data!;
  if (isNew) {
    // at 1: somebody is looking at the screen, so it goes first
    r.jobs.add('tryon', { id: order.id }, { key: 'tryon:' + order.id, at: 1 });
  }
  return order;
}

/** The id of the photo to use. Throws what is still missing before a find can be tried on. */
function readyPhoto(r: Dresser, find: Deal): string {
  if (find.state === 'hidden') {
    throw new Fail(409, 'discarded', 'You discarded this one.');
  }
  needAdult(r);
  if (!hasPictures()) {
    throw NOT_YET.key();
  }
  const photo = bestPhoto(r.store.all('bodyphoto'));
  if (!photo) {
    throw NOT_YET.photo();
  }
  if (!find.image) {
    throw new Fail(422, 'no_picture', 'The shop gave no picture of this one.');
  }
  return photo.id;
}

interface Outfit {
  items: Item[];
  /** those of the items that the person owns */
  own: Item[];
  model: Model;
}
/** The find with the person's own pieces around it, or else the find alone. */
function chooseOutfit(r: Dresser, find: Deal, photo: string): Outfit {
  const found = findItem(find);
  const no = refusal([found]);
  if (no) {
    throw no;
  }
  const order = { deal: find.id, photo };
  const own = (find.with ?? []).map(itemId => r.store.get('item', itemId));
  if (own.length && own.every(item => item && garmentPicture(item))) {
    const items = layers([...(own as Item[]), found]);
    const model = refusal(items) ? null : pickModel(r, items, order);
    if (model && model.refs > items.length) {
      return { items, own: items.filter(item => item !== found), model };
    }
  }
  const model = pickModel(r, [found], order);
  if (!model) {
    throw NOT_YET.key();
  }
  return { items: [found], own: [], model };
}
