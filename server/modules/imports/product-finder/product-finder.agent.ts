// Finds the shop page of a garment: from words, from a code on a tag, or from everything its care label says. A model searches the web, then every page it names is opened here, because a model can be wrong about what a page says.
import type { Settings, ShopMatch } from '../../../../shared/types.ts';
import { defineAgent, hasSearch } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { tidyColour, tidyName } from '../product/names.ts';
import { fibresInText } from '../product/page-text.ts';
import { codeIn, isWebAddress, tidyUrl } from '../product/product-address.ts';
import type { Product } from '../product/product-types.ts';
import { readProduct } from '../product/read-product.ts';
import { shopPicture } from '../product/shop-pictures.ts';
import { shopNamed, shopOf } from '../product/shops.ts';
import type { Code } from '../product-code.ts';
import { articleOf } from './article-number.ts';
import { findByNumber } from './find-by-number.ts';
import { findPrompt, findQuestion, labelPrompt, labelQuestion } from './product-finder.prompt.ts';
import { type FoundMatch, matches } from './product-finder.schema.ts';

/** What a label gives to search with. */
export interface LabelClues {
  brand?: string;
  /** the brand's website, from a QR code: "lee.com" */
  site?: string;
  product?: string;
  /** the style or article number */
  style?: string;
  /** other long numbers on it, not explained there */
  numbers?: string[];
  ean?: string;
  colour?: string;
  size?: string;
  /** the company printed on it, which is often not the brand */
  maker?: string;
}
/** A page that was named by the model and is really there. `product` is missing when the shop does not let this server read it. */
interface OpenedMatch {
  match: FoundMatch;
  url: string;
  product: Product | null;
  text: string;
}

/** Pauses of a long search count as steps too. */
const limits = { usd: 0.75, steps: 6 };

const byWords = defineAgent({
  name: 'link:search',
  job: 'search',
  instructions: ({ code }) => findPrompt(code),
  prompt: ({ text, code, settings }: { text: string; code: Code | null; settings: Settings }) => ({
    text: findQuestion(text, code, settings),
  }),
  output: matches,
  web: ({ text, code, settings }) => ({
    maxUses: 5,
    country: settings.country,
    domains: code ? code.domains : sitesIn(text),
  }),
  limits,
});
const byLabel = defineAgent({
  name: 'find',
  job: 'search',
  instructions: labelPrompt,
  prompt: ({ clues, settings }: { clues: LabelClues; settings: Settings }) => ({
    text: labelQuestion(clues, settings),
  }),
  output: matches,
  web: ({ settings }) => ({ maxUses: 4, country: settings.country }),
  limits,
});

/** Shop pages that may be the garment, best first, each checked and with its picture stored here. */
export async function findProducts(
  dresser: Dresser,
  text: string,
  code: Code | null,
): Promise<ShopMatch[]> {
  const settings = dresser.store.settings();
  const answer = await byWords.run(dresser, { text, code, settings });
  const opened = await openAll(dresser, answer.matches);
  return Promise.all(opened.map(one => toShopMatch(dresser, one)));
}

/** A name alone fits too many things, and a number alone finds hardly anything unless the web knows it. */
export const canSearchBy = (clues: LabelClues) =>
  !!(
    clues.style ||
    clues.ean ||
    clues.numbers?.length ||
    (clues.product && (clues.brand || clues.site))
  );

export interface LabelSearch {
  /** the very product: its page shows the number that is on the label */
  exact?: Product;
  /** the same product at other shops, for their pictures */
  others: Product[];
  /** the number of the label that its page shows */
  number?: string;
  /** pages that may be it, for the person to choose from */
  maybe: ShopMatch[];
}
export async function findByLabel(dresser: Dresser, clues: LabelClues): Promise<LabelSearch> {
  const known = await findByNumber(dresser, clues);
  if (known) {
    return { exact: known.product, number: known.number, others: [], maybe: [] };
  }
  if (!hasSearch()) {
    return { others: [], maybe: [] };
  }
  const settings = dresser.store.settings();
  const answer = await byLabel.run(dresser, { clues, settings });
  const opened = await openAll(dresser, answer.matches);
  const [best, ...rest] = opened.filter(one => numberOn(one, clues));
  if (best) {
    const others = rest.map(productOf);
    return { exact: productOf(best), others, number: numberOn(best, clues), maybe: [] };
  }
  return {
    others: [],
    maybe: await Promise.all(opened.slice(0, 4).map(one => toShopMatch(dresser, one))),
  };
}

/* ---------- opening what was found ---------- */
async function openAll(dresser: Dresser, found: FoundMatch[]): Promise<OpenedMatch[]> {
  const urls = new Map<string, FoundMatch>();
  for (const match of found) {
    const url = tidied(match.url);
    if (url && !urls.has(url)) {
      urls.set(url, match);
    }
  }
  const opened = await Promise.all(
    [...urls].slice(0, 6).map(([url, match]) => open(dresser, url, match)),
  );
  return opened.filter(one => !!one);
}

/** Null for an address that does not exist: it was made up, or is out of date. */
async function open(dresser: Dresser, url: string, match: FoundMatch): Promise<OpenedMatch | null> {
  const page = await readProduct(dresser, match.url, { web: false }).catch(() => null);
  if (!page || page.state === 'gone') {
    return null;
  }
  return page.state === 'ok'
    ? { match, url, product: page.product, text: page.text }
    : { match, url, product: null, text: '' };
}

const tidied = (url: string) => {
  try {
    return tidyUrl(url);
  } catch {
    return null;
  }
};
const sitesIn = (text: string) => {
  const shop = shopNamed(text);
  const word = shop?.hosts.split('|')[0];
  return word ? [`${word}.com`] : undefined;
};

/* ---------- is it the one ---------- */
const flat = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, '');
/** The number on the label that the opened page shows too. What the model says does not count, and neither does its address: a page that could not be read may not exist. */
function numberOn({ product, text }: OpenedMatch, clues: LabelClues): string | undefined {
  if (!product) {
    return;
  }
  const page = [product.url, product.code, product.name, text].map(part => flat(part ?? ''));
  return [clues.style, ...(clues.numbers ?? []), clues.ean].find(
    number =>
      number &&
      (isSameArticle(number, product) ||
        (isTelling(number) && page.some(part => part.includes(flat(number))))),
  );
}
/** Labels add the colour to the number of the article, "5755/403/717", and web addresses leave it out. */
const isSameArticle = (number: string, { url }: Product) => {
  const code = codeIn(url);
  return !!code && articleOf(number) === code;
};
/** "501" is on many pages. */
const isTelling = (number: string) => number.length >= 6 && /\d{4}/.test(number);

/* ---------- into what the app keeps ---------- */
const productOf = (opened: OpenedMatch) => opened.product ?? fromSearch(opened);
/** The product as the search results describe it, for a shop that keeps servers out. */
function fromSearch({ match, url }: OpenedMatch): Product {
  const shop = shopOf(new URL(url).hostname);
  const code = codeIn(url) ?? match.code ?? undefined;
  return {
    name: tidyName(match.name, match.brand ?? undefined, shop.name, match.colour ?? undefined),
    ...(match.brand && { brand: match.brand }),
    ...(match.colour && { colour: tidyColour(match.colour) }),
    ...(match.price && { price: match.price }),
    ...(match.currency && { currency: match.currency }),
    sizes: [],
    comp: fibresInText(match.composition ?? ''),
    images: match.image && isWebAddress(match.image) ? [match.image] : [],
    ...(code && { code }),
    url,
    shop: shop.name,
    how: 'search',
  };
}

async function toShopMatch(dresser: Dresser, opened: OpenedMatch): Promise<ShopMatch> {
  const { match, url } = opened;
  const product = productOf(opened);
  const pictures = [
    ...product.images,
    ...(match.image && isWebAddress(match.image) ? [match.image] : []),
  ];
  const image = await shopPicture(dresser, pictures.slice(0, 3), { max: 800 }).catch(() => null);
  const brand = product.brand ?? match.brand;
  const price = product.price ?? match.price;
  const currency = product.currency ?? match.currency;
  const colour = product.colour ?? match.colour;
  const code = product.code ?? match.code;
  return {
    name: product.name,
    url: product.url || url,
    why: match.why,
    ...(brand && { brand }),
    ...(image && { image }),
    ...(price && { price }),
    ...(currency && { currency }),
    ...(colour && { colour }),
    ...(code && { code }),
  };
}
