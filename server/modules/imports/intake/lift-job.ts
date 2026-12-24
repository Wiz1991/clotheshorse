// Job draft.lift: a picture of only the garment, from another shop, or else made from the shop's pictures of somebody wearing it.
import type { Item, ItemPhotos, PictureCall } from '../../../../shared/types.ts';
import { hasSearch } from '../../../ai/language.ts';
import { hasPictures } from '../../../ai/picture-models.ts';
import type { Dresser } from '../../../core/context.ts';
import { isAway } from '../../../storage/storage.ts';
import { shade } from '../../capture/shade.ts';
import { rgb } from '../../pictures/fidelity/colour.ts';
import { lift } from '../../pictures/lift.ts';
import { aloneElsewhere, findElsewhere } from '../other-shops.ts';
import type { GarmentPictures } from '../product/garment-pictures.ts';
import type { Product } from '../product/product-types.ts';
import { changeDraft, READY } from './drafts.ts';

export interface LiftJob {
  shop: string;
  views?: string[];
  tint?: [number, number, number];
  /** other shops were looked at already */
  searched?: boolean;
}
const NOT_ALONE = 'No good picture of the clothing alone could be made, so this is the shop photo.';
const MOST_VIEWS = 4;

/** What was ordered from the picture service, so that a restart does not pay twice. */
const ordersKey = (shop: string) => 'lift:' + shop;
/** What the search at other shops found, so that a picture that can't be stored yet does not pay for it again. */
const foundKey = (shop: string) => 'elsewhere:' + shop;

/** The shop only shows it on somebody. The draft is ready with that picture; the garment by itself follows when it is made, now ('busy') or once it is kept ('later'). */
export function showWorn(
  dresser: Dresser,
  draftId: string,
  pictures: GarmentPictures,
  worn: 'busy' | 'later' | 'done',
  searched = false,
) {
  const canMake = hasPictures();
  const { shop } = pictures.photos;
  const { views, tint } = pictures.lift!;
  const hex = tint && hexOf(tint);
  changeDraft(dresser, draftId, ({ item }) => ({
    ...READY,
    item: {
      ...item,
      photos: { ...item.photos, worn: canMake ? worn : 'done' },
      ...(hex && { hex: shade(item.colour, { hex, name: '' }).hex }),
    },
  }));
  if (canMake && worn === 'busy') {
    dresser.jobs.add('draft.lift', { shop, views, tint, searched }, { key: 'lift:' + shop });
  }
}
const hexOf = (tint: [number, number, number]) =>
  '#' +
  rgb(tint)
    .map(channel => channel.toString(16).padStart(2, '0'))
    .join('');

/** Whoever has this shop picture now: the draft, or the garment it has become. */
interface Holder {
  id: string;
  item: Partial<Item>;
  /** `notes` are for drafts; a garment has none */
  setPhotos: (photos: Partial<ItemPhotos>, notes?: string[]) => void;
}
function holderOf(dresser: Dresser, shop: string): Holder | null {
  const { store } = dresser;
  const draft = store.all('draft').find(one => one.item.photos?.shop === shop);
  if (draft) {
    return {
      id: draft.id,
      item: draft.item,
      setPhotos: (photos, notes) => {
        changeDraft(dresser, draft.id, current => ({
          item: { ...current.item, photos: { ...current.item.photos, ...photos } },
          ...(notes && { notes: [...(current.notes ?? []), ...notes] }),
        }));
      },
    };
  }
  const item = store.all('item').find(one => one.photos.shop === shop);
  if (!item) {
    return null;
  }
  return {
    id: item.id,
    item,
    setPhotos: photos => {
      store.change(() => {
        const current = store.get('item', item.id);
        if (current) {
          store.put('item', {
            ...current,
            photos: { ...current.photos, ...photos },
            updated: Date.now(),
          });
        }
      });
    },
  };
}

export async function runLift(
  dresser: Dresser,
  { shop, views, tint, searched }: LiftJob,
  stopping: () => boolean,
): Promise<void> {
  const { store } = dresser;
  const holder = holderOf(dresser, shop);
  if (!holder) {
    store.change(() => {
      store.setKv(ordersKey(shop), null);
      store.setKv(foundKey(shop), null);
    });
    return;
  }
  const { type } = holder.item;
  if (!type) {
    holder.setPhotos({ worn: 'done' });
    return;
  }
  const mayLookElsewhere = !searched && !store.kv(ordersKey(shop));
  if (mayLookElsewhere && (await useOtherShop(dresser, shop, holder.item))) {
    return;
  }
  const pictures = await readViews(dresser, [shop, ...(views ?? holder.item.photos?.more ?? [])]);
  const made = await lift(dresser, { ...holder.item, type }, pictures, {
    key: 'lift',
    tint,
    book: orderBook(dresser, shop, stopping),
  });
  const current = holderOf(dresser, shop);
  store.change(() => {
    store.setKv(ordersKey(shop), null);
    current?.setPhotos(
      { worn: 'done', ...(made && { flat: made.media }) },
      made ? undefined : [NOT_ALONE],
    );
  });
}

/** The first few pictures, without those that are gone. */
async function readViews({ media }: Dresser, ids: string[]) {
  const pictures: Buffer[] = [];
  for (const id of ids.slice(0, MOST_VIEWS)) {
    if (media.row(id)) {
      pictures.push(await media.read(id));
    }
  }
  return pictures;
}

/** Writes down what was ordered from the picture service. */
function orderBook(dresser: Dresser, shop: string, stopping: () => boolean) {
  const calls = () => dresser.store.kv<PictureCall[]>(ordersKey(shop)) ?? [];
  return {
    calls,
    save: (call: PictureCall) => {
      // a call replaces its earlier state; other tries that failed are kept
      const others = calls().filter(
        one => one.key !== call.key || (one.state === 'failed' && one.at !== call.at),
      );
      dresser.store.setKv(ordersKey(shop), [...others, call]);
    },
    alive: () => !!holderOf(dresser, shop),
    stopping,
  };
}

/** Puts the picture of another shop in the place of the one with somebody in it. */
async function useOtherShop(dresser: Dresser, shop: string, item: Partial<Item>): Promise<boolean> {
  if (!hasSearch()) {
    return false;
  }
  const alone = await pictureElsewhere(dresser, shop, item).catch(error => {
    if (isAway(error)) {
      throw error;
    }
    dresser.log.info({ code: error?.code }, 'other shops not looked at');
    return null;
  });
  dresser.store.setKv(foundKey(shop), null);
  const holder = alone && holderOf(dresser, shop);
  if (!holder) {
    return false;
  }
  const more = [...(holder.item.photos?.more ?? []), shop];
  holder.setPhotos({ shop: alone, more, worn: undefined });
  dresser.jobs.add('draft.cut', { draft: holder.id, shop: alone });
  return true;
}

async function pictureElsewhere(dresser: Dresser, shop: string, item: Partial<Item>) {
  let products = dresser.store.kv<Product[]>(foundKey(shop));
  if (!products) {
    products = await findElsewhere(dresser, item);
    dresser.store.setKv(foundKey(shop), products);
  }
  return aloneElsewhere(dresser, products, item);
}

/** The job was given up. */
export const liftDead = (dresser: Dresser, { shop }: LiftJob) => {
  dresser.store.setKv(ordersKey(shop), null);
  dresser.store.setKv(foundKey(shop), null);
  holderOf(dresser, shop)?.setPhotos({ worn: 'done' }, [NOT_ALONE]);
};
