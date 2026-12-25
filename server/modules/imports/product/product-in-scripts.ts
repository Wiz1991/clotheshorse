// The product in the data that a shop's own app reads, for pages without schema.org data or with little in it.
import type { CheerioAPI } from 'cheerio';
import { amount, careIn, isSize, tidySize, typeOf } from '../../wardrobe/garment-words.ts';
import { colourOfAddress, coloursOf, picturesOf } from './colours-in-scripts.ts';
import { dataInScripts } from './page-scripts.ts';
import { fieldLike, listOf, type PageNode, priceOf, textOf } from './page-values.ts';
import type { Product, Size } from './product-types.ts';

export type ScriptFacts = Partial<Product> & {
  /** every text with a percentage in it, which may be the fabric */
  words: string;
  /** what the product itself says about its fabric, a line for each part */
  fabric?: string;
  /** how to wash it */
  washing?: string;
};

const NAME = /^(?:name|title|productName|displayName|product_name)$/;
const PRICE = /^(?:currentPrice|finalPrice|salePrice|price|prices)$/i;

const flatten = (text: string) => text.replace(/\W/g, '').toLowerCase();

/** The object in the page data that looks most like the product of this address. `shownPrices`: what a person sees on the page. */
export function productInScripts(
  $: CheerioAPI,
  url: string,
  shownPrices: number[],
): ScriptFacts | null {
  const { product, words, live } = searchScripts($, url);
  if (!product) {
    return words ? { words } : null;
  }
  const current = live.get(String(product.id ?? '')) ?? liveByAddress(live, url);
  const payment = paymentOf(product, current);
  const price = payment.price ?? provenPrice(product, shownPrices);
  const colours = coloursOf(product, url);
  const colour = colourOfAddress(colours, url);
  const colourField = fieldLike(
    product,
    /^(?:colou?r|colou?rName|colou?rDescription|colou?rLabel)$/i,
  );
  const brandField = fieldLike(product, /^(?:brand|brandName|vendor)$/i);
  const fabric = fabricOf(product);
  const washing = washingOf(product);
  return {
    name: textOf(product[fieldLike(product, NAME)!]),
    brand: brandField && textOf(product[brandField]),
    colour: colour?.name ?? (colourField && textOf(product[colourField])),
    ...(!colour &&
      colours.length > 1 && {
        colours: colours.map(({ name, image }) => ({ name, ...(image && { image }) })),
      }),
    price,
    ...(payment.currency && { currency: payment.currency }),
    ...(payment.was && payment.price && payment.was > payment.price && { was: payment.was }),
    sizes: sizesOf(product, current),
    ...(fabric && { fabric }),
    ...(washing && { washing }),
    images: colour?.image ? [colour.image] : picturesOf(product, url),
    words,
  };
}

/* ---------- finding it ---------- */
const DEEPEST = 16;
const MOST_NODES = 8e4;
const ENOUGH = 5;

function searchScripts($: CheerioAPI, url: string) {
  const flatUrl = flatten(url);
  const words: string[] = [];
  const best: { node?: PageNode; score: number } = { score: 0 };
  let seen = 0;
  const walk = (value: any, depth: number) => {
    if (!value || typeof value !== 'object' || depth > DEEPEST || seen++ > MOST_NODES) {
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(one => walk(one, depth + 1));
      return;
    }
    const fields = Object.values(value);
    for (const field of fields) {
      if (isAboutPercentages(field)) {
        words.push(field);
      }
    }
    const score = likeness(value, flatUrl);
    if (score >= ENOUGH && score > best.score) {
      Object.assign(best, { node: value, score });
    }
    for (const field of fields) {
      walk(field, depth + 1);
    }
  };
  // ASOS keeps price and stock apart from the product
  const live = new Map<string, any>();
  for (const data of dataInScripts($)) {
    if (Array.isArray(data) && data[0]?.productPrice && data[0]?.productId) {
      for (const one of data) {
        live.set(String(one.productId), one);
      }
    }
    walk(data, 0);
  }
  return { product: best.node, words: words.join('\n'), live };
}

const isAboutPercentages = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.length < 3000 &&
  /\d\s?%/.test(value) &&
  /[a-z]{4}/i.test(value);

/** How much an object looks like the product of this address. Nothing without a name counts. */
function likeness(node: PageNode, flatUrl: string) {
  const nameField = fieldLike(node, NAME);
  const name = nameField && typeof node[nameField] === 'string' ? node[nameField] : '';
  if (name.length <= 2 || name.length >= 140) {
    return 0;
  }
  const idField = fieldLike(
    node,
    /^(?:id|code|sku|reference|articleCode|productId|product_id|l1Id|styleColor|displayReference)$/i,
  );
  const id = idField ? flatten(String(node[idField])) : '';
  const signs: [isThere: unknown, points: number][] = [
    [fieldLike(node, /^(?:price|prices|currentPrice|finalPrice|salePrice)$/i), 2],
    [fieldLike(node, /^(?:images?|media|gallery|pictures|xmedia)$/i), 1],
    [fieldLike(node, /colou?r/i), 1],
    [fieldLike(node, /^(?:sizes|variants|skus|detail)$/i), 2],
    [fieldLike(node, /composition|material|fabric/i), 2],
    [fieldLike(node, /description/i), 1],
    [id.length > 4 && flatUrl.includes(id), 4],
    [typeOf(name), 1],
  ];
  return signs.reduce((sum, [isThere, points]) => sum + (isThere ? points : 0), 0);
}

function liveByAddress(live: Map<string, any>, url: string) {
  const flatUrl = flatten(url);
  return [...live].find(([id]) => flatUrl.includes(id))?.[1];
}

/* ---------- what it costs ---------- */
interface Payment {
  price?: number;
  currency?: string;
  was?: number;
}

function paymentOf(product: PageNode, live: any): Payment {
  if (live) {
    return {
      price: priceOf(live.productPrice.current?.value),
      currency: textOf(live.productPrice.currency),
      was: priceOf(live.productPrice.previous?.value),
    };
  }
  const priceField = fieldLike(product, PRICE);
  const prices = priceField ? product[priceField] : null;
  const full =
    priceWithCurrency(prices) ??
    priceWithCurrency(prices?.base) ??
    priceWithCurrency(prices?.current) ??
    priceWithCurrency(prices?.regular);
  const reduced = priceWithCurrency(prices?.promo) ?? priceWithCurrency(prices?.sale);
  if (reduced && full && reduced.price < full.price) {
    return { ...reduced, was: full.price };
  }
  return full ?? reduced ?? {};
}

/** A price that names its own currency needs no proof. */
const priceWithCurrency = (price: any) =>
  typeof price?.value === 'number' && price.value > 0 && price.currency
    ? {
        price: price.value as number,
        currency: textOf(price.currency.code ?? price.currency),
      }
    : undefined;

/** Some shops keep prices in cents, so a price only counts when the page also shows it. */
function provenPrice(product: PageNode, shownPrices: number[]): number | undefined {
  const priceField = fieldLike(product, PRICE);
  if (!priceField) {
    return;
  }
  return numbersIn(product[priceField])
    .map(price => [price, price / 100].find(one => shownPrices.includes(one)))
    .filter(price => price !== undefined)
    .sort((a, b) => a - b)[0];
}

function numbersIn(value: any, depth = 0): number[] {
  if (typeof value === 'number') {
    return [value];
  }
  if (typeof value === 'string' && /^[^\d]{0,4}\d[\d.,]*[^\d]{0,4}$/.test(value)) {
    return [amount(value)];
  }
  return value && typeof value === 'object' && depth < 4
    ? Object.values(value).flatMap(one => numbersIn(one, depth + 1))
    : [];
}

/* ---------- its sizes and care ---------- */
function sizesOf(product: PageNode, live: any): Size[] {
  const liveStock = new Map<string, boolean>(
    listOf<any>(live?.variants).map(variant => [String(variant.id), !!variant.isInStock]),
  );
  const field = fieldLike(product, /^(?:sizes|variants|skus)$/i) ?? '';
  const sizes = new Map<string, Size>();
  for (const variant of listOf<any>(product[field])) {
    const size = sizeOf(variant);
    if (size) {
      const inStock =
        liveStock.get(String(variant?.variantId ?? variant?.id)) ?? statedStock(variant);
      sizes.set(size, { size, ...(inStock !== undefined && { inStock }) });
    }
  }
  return [...sizes.values()];
}

/** "M - Chest 38-40" is size M. */
function sizeOf(variant: any) {
  const text = textOf(
    variant?.brandSize ??
      variant?.size ??
      variant?.name ??
      variant?.title ??
      variant?.label ??
      variant,
  );
  const size = text && !isSize(text) ? text.split(/\s+-\s+/)[0] : text;
  return size && isSize(size) ? tidySize(size) : undefined;
}

/** Shops write it as yes or no, as a count, or in words. */
function statedStock(variant: any): boolean | undefined {
  const stock =
    variant?.available ??
    variant?.inStock ??
    variant?.isInStock ??
    variant?.availability ??
    variant?.stock;
  switch (typeof stock) {
    case 'boolean':
      return stock;
    case 'number':
      return stock > 0;
    case 'string':
      return !/out|sold|unavail|coming/i.test(stock);
  }
}

/** "Lining: 100% polyester", also where the parts are the fields of an object. */
const fabricOf = (product: PageNode) =>
  Object.entries(product)
    .filter(([field]) => /^(?:material|fabric)s?$|composition$/i.test(field))
    .flatMap(([, value]) =>
      typeof value === 'string'
        ? [value]
        : Object.entries(value ?? {}).map(([part, fibres]) =>
            typeof fibres === 'string' ? `${part}: ${fibres}` : '',
          ),
    )
    .filter(isAboutPercentages)
    .join('\n');

const washingOf = (product: PageNode) =>
  Object.entries(product)
    .filter(([field]) => /^(?:washing|care|laundry)|instructions?$/i.test(field))
    .map(([, value]) => sentencesIn(value).join('. '))
    .find(words => !!careIn(words));

/** Every text of more than one word in it, however deep. */
function sentencesIn(value: unknown, depth = 0): string[] {
  if (typeof value === 'string') {
    return /\s/.test(value.trim()) ? [value] : [];
  }
  return value && typeof value === 'object' && depth < 5
    ? Object.values(value).flatMap(one => sentencesIn(one, depth + 1))
    : [];
}
