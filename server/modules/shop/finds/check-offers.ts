// Turns what a search claims into finds that can be shown: the address leads to one product, the shop's page says what it costs, and the rules say it suits this person.
import { gaps, similar, slot } from '../../../../shared/logic.ts';
import { judge, type Person, toneOf, whyNotes } from '../../../../shared/stylist.ts';
import type { Deal, Item, Settings } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail, id } from '../../../core/store.ts';
import { cutShop, picturesOf } from '../../imports/product/garment-pictures.ts';
import { codeIn, tidyUrl } from '../../imports/product/product-address.ts';
import { shopOf } from '../../imports/product/shops.ts';
import { describe } from '../../wardrobe/garment-words.ts';
import {
  copyPicture,
  dropPicture,
  leadsToOneProduct,
  type ProductPage,
  readProductPage,
} from '../product-page.ts';
import type { Offer } from './finds.schema.ts';
import { asItem, closestColour, factsOf } from './found-item.ts';
import { goesAgainst, type Lesson, productKey } from './lessons.ts';
import type { Want } from './what-to-look-for.ts';

const MOST_OFFERS = 14;
const AT_ONCE = 4;
const NEW_OUTFITS = 3;
/** Without a budget, a find may cost this much more than what is usually paid for such a piece. */
const OVER_USUAL = 1.5;
const CLOSED_PAGE = ['blocked', 'other'];

export interface Checking {
  dresser: Dresser;
  settings: Settings;
  items: Item[];
  who: Person;
  wants: Want[];
  lessons: Lesson[];
  /** Products the person has turned down, see productKey. */
  refused: Set<string>;
  /** Every address the search really returned. */
  listed: Set<string>;
  /** Addresses that were shown before, are watched or are owned. Grows while checking. */
  known: Set<string>;
}
export interface Candidate {
  deal: Deal;
  /** The person has turned down such things more than once. */
  isUnwanted: boolean;
  /** Everywhere it may turn up again. */
  addresses: string[];
}

const isKnown = ({ dresser, known }: Checking, url: string) =>
  known.has(url) || dresser.store.known(`deal:${url}`);

/** The clean address, or null when it leads nowhere or was seen before. */
function newAddress(checking: Checking, address: string): string | null {
  try {
    const url = tidyUrl(address);
    const isFrontPage = new URL(url).pathname.length < 2;
    return isFrontPage || isKnown(checking, url) ? null : url;
  } catch {
    return null;
  }
}

/** The most a piece of this kind may cost, when anything says so. */
export function highestPrice(settings: Settings, items: Item[], type: Item['type']) {
  if (settings.budget) {
    return settings.budget;
  }
  const paid = items
    .filter(item => item.type === type && item.price && item.currency === settings.currency)
    .map(item => item.price!)
    .sort((a, b) => a - b);
  return paid.length ? paid[Math.floor(paid.length / 2)] * OVER_USUAL : Number.POSITIVE_INFINITY;
}

/** Why it suits this person, or null when it does not. The product itself is judged, not the idea it was found for: the reasons of the idea count only while it is the same kind of thing in the same colour. */
function reasonsFor(checking: Checking, want: Want, thing: Item): string[] | null {
  const { items, settings, who } = checking;
  if (slot(thing) !== slot(want.item)) {
    return null; // the search named one thing, the page sells another
  }
  if (items.some(item => item.id !== want.replaces && similar(item, thing))) {
    return null; // already owned
  }
  const judged = judge(thing, who, { owned: !!want.replaces });
  if (judged.no) {
    return null;
  }
  const candidate = { ...thing, id: 'advice-find' }; // as it is, not fitted to the person first
  const outfits = gaps({ items, settings }, [candidate]).ideas[0]?.total ?? 0;
  if (!want.replaces && outfits < NEW_OUTFITS) {
    return null;
  }
  const isSameThing = thing.type === want.item.type && toneOf(thing.hex) === toneOf(want.item.hex);
  return [...new Set([...(isSameThing ? want.reasons : []), ...whyNotes(judged, 2)])].slice(0, 3);
}

interface Facts {
  url: string;
  want: Want;
  thing: Item;
  title: string;
  price: number;
}
/** The rules every find has to pass, whether its page was read or not. */
function judgeFind(checking: Checking, { url, want, thing, title, price }: Facts) {
  const { settings, items, refused, lessons } = checking;
  const shop = shopOf(new URL(url).hostname).name;
  if (
    price > highestPrice(settings, items, thing.type) ||
    refused.has(productKey(shop, title, thing.colour))
  ) {
    return null;
  }
  const reasons = reasonsFor(checking, want, thing);
  if (!reasons) {
    return null;
  }
  const now = Date.now();
  const deal = {
    id: id('d'),
    url,
    shop,
    title,
    price,
    currency: settings.currency,
    size: want.size,
    why: want.why,
    forGap: want.gap,
    with: want.with,
    state: 'new' as const,
    found: now,
    checked: now,
    item: factsOf(thing),
    reasons,
  };
  return { deal, isUnwanted: lessons.some(lesson => goesAgainst(lesson, thing, price)) };
}

/** Many shops do not let a server read their pages. Then what the search said is all there is, and it is marked as such. An address that no search result named is no find. */
function fromSearchAlone(checking: Checking, want: Want, url: string, offer: Offer) {
  const { settings, listed } = checking;
  const title = offer.title.replace(/\s+/g, ' ').trim().slice(0, 120);
  const isInCurrency = offer.currency?.toUpperCase() === settings.currency;
  if (
    !leadsToOneProduct(url) ||
    (listed.size && !listed.has(url)) ||
    !title ||
    !isInCurrency ||
    !offer.price ||
    offer.price <= 0
  ) {
    return null;
  }
  const thing = asItem(want.item, { name: title }, want.size);
  const judged = judgeFind(checking, { url, want, thing, title, price: offer.price });
  return (
    judged && {
      deal: { ...judged.deal, verified: false, priceConfirmed: false },
      isUnwanted: judged.isUnwanted,
      addresses: [url],
    }
  );
}

const canBeTakenFromSearch = (error: unknown, url: string) =>
  error instanceof Fail &&
  CLOSED_PAGE.includes(error.code) &&
  (error.code !== 'other' || !!codeIn(url));

/** The price on the page, or else the one from the search, in the person's currency. */
function priceOf(page: ProductPage, offer: Offer, currency: string): number | undefined {
  if (page.price !== undefined) {
    return page.currency === currency ? page.price : undefined;
  }
  return offer.currency?.toUpperCase() === currency ? (offer.price ?? undefined) : undefined;
}

/** The product with its picture and colour. A colour called "Moon" is measured in the picture. */
async function lookAtProduct(dresser: Dresser, page: ProductPage, want: Want) {
  const colour = page.colour ?? closestColour(page.product, want.item.hex);
  const ofColour = colour !== page.colour ? picturesOf(page.product, colour) : [];
  const image = await copyPicture(dresser, ofColour.length ? ofColour : page.images);
  let hex: string | undefined;
  if (image && !describe(page.title, colour).hex) {
    const cutout = await cutShop(dresser, image);
    hex = cutout.colour?.hex;
    dropPicture(dresser, { image: cutout.cut });
  }
  const known = { ...page.product, name: page.title, colour };
  return { image, thing: asItem(want.item, known, want.size, hex) };
}

async function fromPage(
  checking: Checking,
  want: Want,
  url: string,
  offer: Offer,
  page: ProductPage,
): Promise<Candidate | null> {
  const { dresser, settings, known } = checking;
  const realUrl = page.product.url;
  if (realUrl !== url) {
    if (isKnown(checking, realUrl)) {
      return null; // the same thing under another address
    }
    known.add(realUrl);
  }
  const price = priceOf(page, offer, settings.currency);
  if (!price || page.inStock === false) {
    return null;
  }
  const { image, thing } = await lookAtProduct(dresser, page, want);
  const title = page.title.slice(0, 120);
  const judged = judgeFind(checking, { url, want, thing, title, price });
  if (!judged) {
    dropPicture(dresser, { image });
    return null;
  }
  const priceConfirmed = page.price !== undefined;
  const deal: Deal = {
    ...judged.deal,
    inStock: page.inStock,
    priceConfirmed,
    verified: priceConfirmed && page.inStock === true,
    ...(priceConfirmed && page.was && page.was > price && { was: page.was }),
    ...(image && { image }),
  };
  return { deal, isUnwanted: judged.isUnwanted, addresses: [url, realUrl] };
}

async function checkOffer(checking: Checking, offer: Offer): Promise<Candidate | null> {
  const want = checking.wants[offer.want];
  const url = want && newAddress(checking, offer.url);
  if (!url) {
    return null;
  }
  checking.known.add(url);
  let page: ProductPage;
  try {
    page = await readProductPage(checking.dresser, url, want.size);
  } catch (error) {
    return canBeTakenFromSearch(error, url) ? fromSearchAlone(checking, want, url, offer) : null;
  }
  return fromPage(checking, want, url, offer, page);
}

export async function checkOffers(checking: Checking, offers: Offer[]): Promise<Candidate[]> {
  const checked: (Candidate | null)[] = [];
  const queue = offers.slice(0, MOST_OFFERS);
  for (let start = 0; start < queue.length; start += AT_ONCE) {
    const together = queue.slice(start, start + AT_ONCE);
    checked.push(...(await Promise.all(together.map(offer => checkOffer(checking, offer)))));
  }
  return checked.filter(candidate => candidate !== null);
}
