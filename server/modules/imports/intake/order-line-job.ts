// Job draft.shop: picture and facts for an order line. Never pays: only pages the shop lets a server read.
import { DAY } from '../../../../shared/time.ts';
import type { Draft, Item } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { webUrl } from '../../../core/safe-fetch.ts';
import { identify } from '../../capture/identify.ts';
import { hexOf, typeOf } from '../../wardrobe/garment-words.ts';
import { type GarmentPictures, garmentPicture } from '../product/garment-pictures.ts';
import { codeIn } from '../product/product-address.ts';
import type { FoundPage, Product } from '../product/product-types.ts';
import { readProduct } from '../product/read-product.ts';
import { shopPicture } from '../product/shop-pictures.ts';
import { shopNamed, shopOf } from '../product/shops.ts';
import { toItem } from '../product/to-item.ts';
import { codeOf } from '../product-code.ts';
import { fitOnPage } from './apply-product.ts';
import { changeDraft, orNullWhenNotKept, READY } from './drafts.ts';
import { showWorn } from './lift-job.ts';

export async function runShop(
  dresser: Dresser,
  { id: draftId, image, url }: { id: string; image?: string; url?: string },
) {
  let draft: Draft | null = dresser.store.get('draft', draftId) ?? null;
  if (draft && !draft.item.photos?.shop && image) {
    draft = await addPictureOfMessage(dresser, draft, image);
  }
  if (!draft) {
    return;
  }
  let pictures: GarmentPictures | null = null;
  const address = pageOf(dresser, draft.item, url);
  const page = address ? await openUnlessShut(dresser, address) : null;
  if (page && isSameGarment(draft.item, page.product.name)) {
    ({ draft, pictures } = await addPage(dresser, draft, page));
    if (!draft) {
      return;
    }
  }
  const shop = draft.item.photos?.shop;
  if (shop && !draft.item.type) {
    const seen = await identify(dresser, draft).catch(orNullWhenNotKept);
    if (!seen) {
      // socks in an order are left out without a word
      dresser.store.change(() => dresser.store.del('draft', draftId));
      return;
    }
    changeDraft(dresser, draftId, seen);
  }
  if (pictures?.lift) {
    showWorn(dresser, draftId, pictures, 'later');
    return;
  }
  changeDraft(dresser, draftId, READY);
  if (shop) {
    dresser.jobs.add('draft.cut', { draft: draftId, shop });
  }
}

/** Null when the draft was thrown away in the meantime. */
async function addPictureOfMessage(dresser: Dresser, draft: Draft, image: string) {
  const shop = await shopPicture(dresser, [image], { min: 60 });
  return shop
    ? changeDraft(dresser, draft.id, ({ item }) => ({
        item: { ...item, photos: { ...item.photos, shop } },
      }))
    : draft;
}

/** The page of this product at its own shop: the link of the message when it leads there, or the one that belongs to its code. */
function pageOf(dresser: Dresser, item: Partial<Item>, link?: string): string | undefined {
  const code = item.code ? codeOf(item.code, dresser.store.settings().country) : null;
  const shop = shopNamed(item.store ?? '')?.name;
  const isLinkToShop =
    link && /^https?:/i.test(link) && codeIn(link) && shopOf(webUrl(link).hostname).name === shop;
  if (isLinkToShop) {
    return link;
  }
  return code && code.shop === shop ? code.urls[0] : undefined;
}

/** When a shop last turned this server away, by host. It is left alone for a day. */
const shutAt = new Map<string, number>();

async function openUnlessShut(dresser: Dresser, url: string): Promise<FoundPage | null> {
  const host = new URL(url).hostname;
  if (Date.now() - (shutAt.get(host) ?? 0) < DAY) {
    return null;
  }
  const page = await readProduct(dresser, url, { web: false }).catch(() => null);
  if (page?.state === 'blocked') {
    shutAt.set(host, Date.now());
  }
  return page?.state === 'ok' ? page : null;
}

/** False when a page is clearly about something else, because a shop has given the code to another product or the email named the wrong one. */
export function isSameGarment(item: Pick<Partial<Item>, 'name' | 'type'>, title: string): boolean {
  const type = typeOf(title);
  const wordsOf = (text = ''): string[] => text.toLowerCase().match(/\p{L}{4,}/gu) ?? [];
  const known = wordsOf(item.name);
  return (
    !type || !item.type || type === item.type || wordsOf(title).some(word => known.includes(word))
  );
}

/** What the order said stays; the page adds the fabric, the care, its address, the picture and the fit. */
async function addPage(dresser: Dresser, draft: Draft, { product, html }: FoundPage) {
  const { name, type, colour } = draft.item;
  const { item } = toItem({ ...product, colour: colour ? undefined : product.colour }, draft.item);
  const pictures =
    item.photos?.shop || !mayBeSameColour(product, colour)
      ? null
      : await garmentPicture(dresser, product, { name, type, colour }, { free: true });
  const fit = await fitOnPage(html, item);
  const changed = changeDraft(dresser, draft.id, current => ({
    item: {
      ...item,
      ...current.item,
      comp: item.comp,
      care: item.care,
      url: item.url,
      ...(pictures && { photos: { ...current.item.photos, ...pictures.photos } }),
      ...(fit && { fit }),
      src: { ...item.src, ...current.item.src, ...(fit && { fit: 'shop' as const }) },
    },
  }));
  return { draft: changed, pictures };
}

const mayBeSameColour = (product: Product, colour?: string) =>
  !product.colour || !colour || hexOf(product.colour) === hexOf(colour);
