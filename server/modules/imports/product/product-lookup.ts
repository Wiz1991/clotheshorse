// Asking Channel3, a product search service, about a page that the shop does not let this server read. It gets the address of the product and nothing else. Only with a key on the server.
import { z } from 'zod';
import type { Dresser } from '../../../core/context.ts';
import { month } from '../../../core/time.ts';
import { colourIn, hexOf, tidySize } from '../../wardrobe/garment-words.ts';
import { tidyColour, tidyName } from './names.ts';
import { fibresInText } from './page-text.ts';
import { codeIn } from './product-address.ts';
import type { Product, Size } from './product-types.ts';
import { shopOf } from './shops.ts';

/** It may have to open the page of the shop first. */
const TIMEOUT = 45_000;
/** What Channel3 gives away in a month (December 2026). */
const FREE_LOOKUPS = 1000;
const COUNT = 'lookups';
const PLAIN_VIEWS = ['hero', 'flat_lay'];

const Stock = z.enum(['InStock', 'OutOfStock']).nullish().catch(null);
const Found = z.object({
  title: z.string().min(1).max(400),
  brands: z.array(z.object({ name: z.string() })).catch([]),
  images: z.array(z.object({ url: z.string(), shot_type: z.string().nullish() })).catch([]),
  materials: z.array(z.string()).nullish().catch(null),
  offers: z
    .array(
      z.object({
        domain: z.string(),
        price: z
          .object({
            price: z.number().positive(),
            compare_at_price: z.number().nullish(),
            currency: z.string().length(3),
          })
          .nullish(),
        availability: Stock,
      }),
    )
    .catch([]),
  variants: z
    .object({
      options: z.array(
        z.object({
          name: z.string(),
          values: z.array(
            z.object({ label: z.string(), exists: z.boolean().nullish(), available: Stock }),
          ),
        }),
      ),
      selected: z.array(z.object({ name: z.string(), label: z.string() })).catch([]),
    })
    .nullish()
    .catch(null),
});
type Found = z.infer<typeof Found>;

const keyOnServer = () => process.env.CHANNEL3_API_KEY?.trim() || undefined;

/* ---------- the monthly limit ---------- */
export interface Lookups {
  /** When the month began that is being counted. */
  month: number;
  count: number;
}
const mostLookups = () => {
  const wanted = Number(process.env.CHANNEL3_MONTHLY_LOOKUPS || FREE_LOOKUPS);
  return Number.isFinite(wanted) && wanted >= 0 ? wanted : FREE_LOOKUPS;
};
/** Counts one more, for everybody on this server together. False when this month has had its share. */
function mayLookUp({ people, store, log }: Dresser): boolean {
  const now = month();
  const everybodys = people.stored<Lookups>(COUNT).filter(lookups => lookups.month === now);
  if (everybodys.reduce((sum, { count }) => sum + count, 0) >= mostLookups()) {
    log.warn({ limit: mostLookups() }, 'CHANNEL3_MONTHLY_LOOKUPS is used up');
    return false;
  }
  const mine = store.kv<Lookups>(COUNT);
  const count = mine?.month === now ? mine.count : 0;
  store.setKv(COUNT, { month: now, count: count + 1 } satisfies Lookups);
  return true;
}

/** Refusals that somebody who runs the server can do something about. */
const FOR_THE_OWNER: Record<number, string> = {
  401: 'Channel3 does not accept CHANNEL3_API_KEY',
  402: 'Channel3 wants to be paid: the free lookups of this month are used up',
};

/* ---------- the question ---------- */
/** Null without a key, over the limit, or when nothing is known about this address. */
export async function lookUpProduct(dresser: Dresser, url: string): Promise<Product | null> {
  const key = keyOnServer();
  if (!key || !mayLookUp(dresser)) {
    return null;
  }
  try {
    const service = (process.env.CHANNEL3_BASE_URL || 'https://api.trychannel3.com').replace(
      /\/+$/,
      '',
    );
    const response = await fetch(`${service}/v1/lookup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(TIMEOUT),
      redirect: 'error',
    });
    if (!response.ok) {
      await response.body?.cancel();
      const forTheOwner = FOR_THE_OWNER[response.status];
      dresser.log[forTheOwner ? 'warn' : 'info'](
        { status: response.status, shop: new URL(url).hostname },
        forTheOwner ?? 'Channel3 has no such product',
      );
      return null;
    }
    const answer = z.object({ product: Found }).safeParse(await response.json());
    return answer.success ? productFrom(answer.data.product, url) : null;
  } catch (error) {
    dresser.log.info({ err: String(error).slice(0, 120) }, 'Channel3 did not answer');
    return null;
  }
}

/* ---------- the answer ---------- */
const optionNamed = (words: RegExp) => (option: { name: string }) => words.test(option.name);
const isSize = optionNamed(/size|rozmiar|größe|grösse|taille|talla|taglia|maat/i);
const isColour = optionNamed(/colou?r|kolor|farbe|couleur|colore|kleur/i);

const inStock = (stock: z.infer<typeof Stock>) => (stock ? stock === 'InStock' : undefined);

const sizesOf = ({ variants }: Found): Size[] =>
  (variants?.options.find(isSize)?.values ?? [])
    .filter(({ exists }) => exists !== false)
    .map(({ label, available }) => ({ size: tidySize(label), inStock: inStock(available) }));

/** The one that is chosen, or the last part of "Bluza Regular Fit - Czarny" when that is a colour. */
function colourOf({ title, variants }: Found): string | undefined {
  const chosen = variants?.selected.find(isColour)?.label;
  if (chosen) {
    return tidyColour(chosen);
  }
  const lastPart = title.split(/\s[-–—]\s/).at(-1)!;
  const isColourName = lastPart !== title && (hexOf(lastPart) || colourIn(lastPart));
  return isColourName ? tidyColour(lastPart) : undefined;
}

/** The offer of this very shop. Others may sell it for another price. */
const offerOf = ({ offers }: Found, host: string) =>
  offers.find(({ domain }) => host === domain || host.endsWith(`.${domain}`));

function productFrom(found: Found, url: string): Product | null {
  const host = new URL(url).hostname;
  const shop = shopOf(host);
  const offer = offerOf(found, host);
  if (!offer) {
    return null;
  }
  const { price } = offer;
  const named = found.brands[0]?.name;
  // a shop with many brands is no brand
  const brand = named && (shop.own || named !== shop.name) ? named : undefined;
  const colour = colourOf(found);
  const isPlain = ({ shot_type }: Found['images'][number]) => PLAIN_VIEWS.includes(shot_type ?? '');
  const images = [...found.images.filter(isPlain), ...found.images.filter(x => !isPlain(x))];
  const was = price?.compare_at_price;
  return {
    name: tidyName(found.title.replace(/^[\s–—-]+/, ''), brand, shop.name, colour),
    brand: brand ?? (shop.own ? shop.name : undefined),
    colour,
    ...(price && { price: price.price, currency: price.currency.toUpperCase() }),
    ...(price && was && was > price.price && { was }),
    sizes: sizesOf(found),
    inStock: inStock(offer.availability),
    comp: fibresInText((found.materials ?? []).join(', ')),
    images: images.map(image => image.url),
    code: codeIn(url),
    url,
    shop: shop.name,
    how: 'lookup',
  };
}
