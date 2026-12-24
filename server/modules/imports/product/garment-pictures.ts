// The pictures of a product turned into those of a garment: the garment by itself when the shop has such a picture, else somebody wearing it.
import type { ItemPhotos } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { each, isAway } from '../../../storage/storage.ts';
import { type GarmentColour, garmentColour } from '../../capture/colour.ts';
import { cutout } from '../../capture/cutout.ts';
import { hexOf } from '../../wardrobe/garment-words.ts';
import { type About, type Choice, clothAt, cropTo, pick } from '../gallery.ts';
import type { Product } from './product-types.ts';
import { downloadPicture, looksLikePicture } from './shop-pictures.ts';

const MOST_DOWNLOADS = 14;

export interface GarmentPictures {
  photos: Pick<ItemPhotos, 'shop' | 'more' | 'worn'>;
  /** what the extraction needs, when the shop only has pictures of somebody wearing it */
  lift?: { views: string[]; tint?: [number, number, number] };
}

/** The pictures of one colour of a product. Empty when the page has several colours and none of them is this one. */
export function picturesOf(product: Product, colour?: string): string[] {
  if (!colour || !product.colours?.length) {
    return product.images;
  }
  const flatten = (name: string) => name.toLowerCase().replace(/[^\p{L}]/gu, '');
  const same = product.colours.find(({ name }) => flatten(name) === flatten(colour));
  const near = product.colours.filter(({ name }) => hexOf(name) && hexOf(name) === hexOf(colour));
  const match = same ?? (near.length === 1 ? near[0] : undefined);
  return match?.image ? [match.image] : [];
}

/** The pictures of a product, downloaded. The first `sure` ones are given for this colour by the shop. */
export async function picturesFor(
  product: Product,
  colour?: string,
): Promise<{ all: Buffer[]; sure: number }> {
  const ofColour = picturesOf(product, colour);
  if (!ofColour.length) {
    return { all: [], sure: 0 };
  }
  const others = product.images.filter(
    address => !product.colours?.length || ofColour.includes(address),
  );
  const addresses = [...new Set([...ofColour, ...others, ...(product.more ?? [])])]
    .filter(looksLikePicture)
    .slice(0, MOST_DOWNLOADS);
  const pictures: (Buffer | null)[] = addresses.map(() => null);
  await each(addresses.keys(), 4, async i => {
    pictures[i] = await downloadPicture(addresses[i], ofColour.includes(addresses[i]) ? 120 : 280);
  });
  return {
    all: pictures.filter(picture => !!picture),
    sure: pictures.slice(0, ofColour.length).filter(picture => !!picture).length,
  };
}

/** The garment by itself, from all the pictures of the product. When there is none: the best one of somebody wearing it, cut to the garment, with the other views. `free`: no question to a model that costs money. */
export async function garmentPicture(
  dresser: Dresser,
  product: Product,
  about: About,
  options: { free?: boolean } = {},
): Promise<GarmentPictures | null> {
  const { all, sure } = await picturesFor(product, about.colour);
  if (!sure) {
    return null;
  }
  const choice = await pick(dresser, all, about, sure, options.free);
  try {
    return choice.worn
      ? await saveWorn(dresser, all, choice)
      : { photos: { shop: await save(dresser, all[choice.main]) } };
  } catch (error) {
    if (isAway(error)) {
      throw error;
    }
    return null;
  }
}

const save = async (dresser: Dresser, picture: Buffer, max = 2000) =>
  (await dresser.media.save(picture, 'shop', { max })).id;

async function saveWorn(dresser: Dresser, all: Buffer[], choice: Choice): Promise<GarmentPictures> {
  const picture = all[choice.main];
  const views: string[] = [];
  for (const i of choice.others) {
    views.push(await save(dresser, all[i], 1400));
  }
  const cropped = choice.part && (await cropTo(picture, choice.part));
  const shop = await save(dresser, cropped ?? picture);
  const whole = cropped ? [await save(dresser, picture)] : [];
  const tint = await clothAt(picture, choice.cloth);
  const more = [...whole, ...views];
  return {
    photos: { shop, worn: 'done', ...(more.length && { more }) },
    lift: { views, ...(tint && { tint }) },
  };
}

/** Cuts the garment out of its shop picture. Returns what to add to the item; nothing when the result is not good enough. */
export async function cutShop(
  dresser: Dresser,
  shop: string,
): Promise<{ cut?: string; colour?: GarmentColour }> {
  try {
    const { image, confident } = await cutout(await dresser.media.read(shop));
    if (!confident) {
      return {};
    }
    const cut = (await dresser.media.save(image, 'cut')).id;
    const colour = await garmentColour(image).catch(() => undefined);
    return { cut, ...(colour?.metrics && { colour }) };
  } catch (error) {
    if (isAway(error)) {
      throw error;
    }
    dresser.log.info(
      { err: String((error as Error)?.message ?? error).slice(0, 120) },
      'no cut-out for a shop picture',
    );
    return {};
  }
}
