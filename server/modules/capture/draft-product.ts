// Looks a photographed garment up by its label, and adds what the shop says about it. The label is believed over the shop, and the shop over the photo.
import type { Draft, Fibre, Item, ItemPhotos } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { aloneElsewhere } from '../imports/other-shops.ts';
import { garmentPicture } from '../imports/product/garment-pictures.ts';
import type { Product } from '../imports/product/product-types.ts';
import { toItem } from '../imports/product/to-item.ts';
import { findByLabel, type LabelClues } from '../imports/product-finder/product-finder.agent.ts';
import { isSameColour, shade } from './shade.ts';

export type DraftChange = (draft: Draft) => Partial<Draft>;

/** Returns what to change in the draft, or null when nothing was found. The draft may have been edited in the meantime, so the change is worked out when it is made. */
export async function searchProduct(
  dresser: Dresser,
  draft: Draft,
  clues: LabelClues,
): Promise<DraftChange | null> {
  const found = await findByLabel(dresser, clues).catch(error => {
    if (!(error instanceof Fail)) {
      throw error;
    }
    dresser.log.info({ code: error.code }, 'product not looked up');
    return null;
  });
  const product = found?.exact;
  if (product) {
    const photos = await picturesOfIt(dresser, product, found.others, draft.item);
    return now => addProduct(now, product, photos, found.number);
  }
  return found?.maybe.length ? () => ({ candidates: found.maybe }) : null;
}

/** The shop's picture shows the garment better than a photo at home, as long as nobody is wearing it. */
async function picturesOfIt(
  dresser: Dresser,
  product: Product,
  others: Product[],
  item: Partial<Item>,
): Promise<Partial<ItemPhotos>> {
  const about = { name: product.name, type: item.type, colour: item.colour ?? product.colour };
  const isOtherColour = isSameColour(about.colour, product.colour) === false;
  const picture =
    isOtherColour && !product.colours?.length
      ? null
      : await garmentPicture(dresser, product, about).catch(() => null);
  if (picture?.photos.shop && !picture.photos.worn) {
    return { shop: picture.photos.shop, shown: 'shop' };
  }
  const elsewhere = await aloneElsewhere(dresser, others, about).catch(() => null);
  if (elsewhere) {
    return { shop: elsewhere, shown: 'shop' };
  }
  return picture?.photos ?? {};
}

/** `number`: the one on the label that the shop's page shows too. Labels print several, and only this one is sure to be the product's. */
export function addProduct(
  draft: Draft,
  product: Product,
  photos: Partial<ItemPhotos> = {},
  number?: string,
): Partial<Draft> {
  const { item, unsure } = toItem(product, draft.item);
  if (number && item.src?.code !== 'you') {
    item.code = number;
    item.src = { ...item.src, code: 'label' };
  }
  if (item.colour && item.hex) {
    item.hex = shade(item.colour, { hex: item.hex, name: '' }).hex;
  }
  const more = [...(draft.item.photos?.more ?? []), ...(photos.more ?? [])];
  item.photos = { ...draft.item.photos, ...photos, ...(more.length && { more }) };
  return {
    item,
    ...labelDoubts(draft, item, product, unsure),
    ...(product.sizes.length > 1 && sizesOf(product)),
  };
}

/** What was hard to read on the label stays in doubt while the label is where it comes from, unless the shop says the same. `unsure`: what the shop leaves open. */
export function labelDoubts(
  draft: Draft,
  item: Partial<Item>,
  product: Product,
  unsure: string[],
): Pick<Draft, 'unsure' | 'notes'> {
  const isFromLabel = (fact: string) => item.src?.[fact as 'comp'] === 'label';
  const doubts = new Set([...draft.unsure.filter(isFromLabel), ...unsure]);
  let { notes } = draft;
  if (doubts.has('comp') && isSame(product.comp, draft.item.comp)) {
    doubts.delete('comp');
    notes = notes?.filter(note => note !== 'Check the fibres');
  }
  return { unsure: [...doubts], notes };
}

const sizesOf = (product: Product) => ({
  sizes: [...new Set(product.sizes.map(({ size }) => size))],
});
/** The label and the shop say the same, so the reading was right. */
const isSame = (shop: Fibre[], label: Fibre[] = []) =>
  shop.length > 0 &&
  shop.length === label.length &&
  shop.every(a => label.some(b => a.fibre === b.fibre && Math.abs(a.pct - b.pct) < 0.6));
