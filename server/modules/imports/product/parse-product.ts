// Everything a shop page states about its product. Structured data comes first, then what the page shows.
import { type CheerioAPI, load } from 'cheerio';
import { cap } from '../../../../shared/logic.ts';
import { careIn, moneyIn } from '../../wardrobe/garment-words.ts';
import { inColour, siblings } from '../gallery.ts';
import { tidyColour, tidyName } from './names.ts';
import { careInText, fibresInText, pageText } from './page-text.ts';
import { picturesIn, priceOf, stockOf, textOf } from './page-values.ts';
import { codeIn, tidyUrl } from './product-address.ts';
import { type PageFacts, productInData } from './product-in-data.ts';
import { productInScripts, type ScriptFacts } from './product-in-scripts.ts';
import type { Product } from './product-types.ts';
import { looksLikePicture } from './shop-pictures.ts';
import { type Shop, shopOf } from './shops.ts';
import { jsonLd, microdata } from './structured-data.ts';

/** A page with what its sources say about the product. */
interface Page {
  $: CheerioAPI;
  html: string;
  /** as it was asked for */
  url: string;
  text: string;
  money: ReturnType<typeof moneyIn>;
  /** the schema.org data */
  data: PageFacts;
  scripts: ScriptFacts | null;
  /** the first of these meta tags that is there */
  meta: (...names: string[]) => string | undefined;
}

const MOST_SIZES = 60;
const MOST_PICTURES = 12;

/** Null when the page is not about one product. */
export function parseProduct(html: string, url: string): { product: Product; text: string } | null {
  const page = openPage(html, url);
  const title = titleOf(page);
  if (!title) {
    return null;
  }
  const link = linkOf(page);
  const site = shopOf(new URL(url).hostname);
  const shop = site.known ? site.name : (page.meta('og:site_name') ?? site.name);
  const statedBrand = brandOf(page, site);
  const brand = statedBrand && tidyBrand(statedBrand);
  const colour = colourOf(page);
  const { price, currency, was } = paymentOf(page);
  const { comp, care } = fabricOf(page);
  const sizes = page.data.sizes?.length ? page.data.sizes : (page.scripts?.sizes ?? []);
  const inStock = isInStock(page, sizes);
  const code = codeIn(link) ?? page.data.code;
  return {
    text: page.text,
    product: {
      name: tidyName(title, brand, shop, colour),
      ...(brand && { brand: isShoutedBrand(brand) ? inCapitals(brand) : brand }),
      ...(colour && { colour: tidyColour(colour) }),
      ...(price && { price }),
      ...(was && { was }),
      ...(currency && { currency: currency.toUpperCase() }),
      sizes: sizes.slice(0, MOST_SIZES),
      ...(inStock !== undefined && { inStock }),
      comp,
      ...(care && { care }),
      ...(page.scripts?.colours && !colour && { colours: page.scripts.colours }),
      ...picturesOf(page, title, link, colour),
      ...(code && { code: code.slice(0, 40) }),
      url: link,
      shop,
      how: 'page',
    },
  };
}

function openPage(html: string, url: string): Page {
  const $ = load(html);
  const text = pageText(html);
  const money = moneyIn(text);
  const data = productInData(jsonLd($), url) ?? productInData(microdata($), url) ?? {};
  const shownPrices = money.map(({ price }) => price);
  return {
    $,
    html,
    url,
    text,
    money,
    data,
    scripts: productInScripts($, url, shownPrices),
    meta: (...names) => {
      for (const name of names) {
        const value = $(`meta[property="${name}"],meta[name="${name}"],meta[itemprop="${name}"]`)
          .first()
          .attr('content')
          ?.trim();
        if (value) {
          return textOf(value);
        }
      }
    },
  };
}

function titleOf({ data, scripts, meta }: Page) {
  const isProductPage =
    /product/i.test(meta('og:type') ?? '') || !!meta('product:price:amount', 'og:price:amount');
  return (
    data.name ?? scripts?.name ?? (isProductPage ? meta('og:title', 'twitter:title') : undefined)
  );
}

/** The address the page gives itself, unless it leads elsewhere or leaves out the code of this colour. */
function linkOf({ $, url, meta }: Page) {
  const canonical = $('link[rel="canonical"]').attr('href') ?? meta('og:url');
  const link = tidyUrl(url);
  try {
    const asked = new URL(url);
    const own = new URL(canonical ?? '', url);
    const isHere =
      /^https?:$/.test(own.protocol) && own.hostname === asked.hostname && own.pathname.length > 1;
    const losesCode =
      asked.pathname.startsWith(own.pathname + '/') && codeIn(url) !== codeIn(own.href);
    if (isHere && !losesCode) {
      return tidyUrl(own.href + (own.search ? '' : new URL(link).search));
    }
  } catch {
    /* the address asked for is used */
  }
  return link;
}

const brandOf = ({ data, scripts, meta }: Page, site: Shop) =>
  data.brand ??
  scripts?.brand ??
  meta('product:brand', 'og:brand', 'brand') ??
  (site.own ? site.name : undefined);
const tidyBrand = (brand: string) =>
  cap(brand.replace(/^brand:\s*/i, ''))
    .replace(/^asos design/i, 'ASOS DESIGN')
    .slice(0, 60);
/** Short ones such as COS and H&M are written like this. */
const isShoutedBrand = (brand: string) =>
  brand === brand.toUpperCase() && brand.length > 5 && !/^ASOS/.test(brand);
const inCapitals = (brand: string) =>
  brand.toLowerCase().replace(/(?:^|\s)\S/g, start => start.toUpperCase());

const colourOf = ({ data, scripts, meta, text }: Page) =>
  data.colour ??
  scripts?.colour ??
  meta('product:color', 'og:color', 'color') ??
  /(?:^|\n)\s*(?:colou?r|farbe|couleur|color|kolor)\s*:?\s*\n?\s*([\p{L}][\p{L} /&-]{2,30})(?:\n|$)/iu
    .exec(text)?.[1]
    ?.trim();

/* ---------- what it costs ---------- */
function paymentOf(page: Page) {
  const { data, scripts, meta, money } = page;
  const inPriceBox = priceBox(page);
  const statedPrice = priceOf(
    meta('product:price:amount', 'og:price:amount', 'product:sale_price:amount'),
  );
  const price = data.price ?? statedPrice ?? scripts?.price ?? inPriceBox?.at(-1)?.price;
  // what the scripts say about a price only counts for their own price
  const fromScripts = price === scripts?.price ? scripts : null;
  const currency =
    data.currency ??
    fromScripts?.currency ??
    meta('product:price:currency', 'og:price:currency') ??
    money.find(shown => shown.price === price)?.currency ??
    inPriceBox?.[0]?.currency;
  const was = data.was ?? fromScripts?.was ?? crossedOutPrice(page, price);
  return { price, currency, was };
}

const priceBox = ({ $ }: Page) =>
  $('[class*="price" i],[data-testid*="price" i],[data-qa*="price" i]')
    .toArray()
    .slice(0, 6)
    .map(element => moneyIn($(element).text()))
    .find(money => money.length);

function crossedOutPrice({ $ }: Page, price?: number) {
  const old = $(
    'del,s,strike,[class*="was" i],[class*="old-price" i],[class*="price--compare" i],[class*="original" i]',
  )
    .toArray()
    .slice(0, 8)
    .flatMap(element => moneyIn($(element).text()))[0]?.price;
  return old && price && old > price && old < price * 12 ? old : undefined;
}

/* ---------- fabric, care and stock ---------- */
function fabricOf({ html, text, data, scripts }: Page) {
  const shownFibres = fibresInText(text);
  const shownCare = careInText(text);
  const closedText = shownFibres.length && shownCare ? '' : pageText(html, 200_000, true);
  const comp =
    [
      data.comp ?? [],
      shownFibres,
      fibresInText(closedText),
      fibresInText(scripts?.fabric ?? ''),
      fibresInText(scripts?.words ?? ''),
      fibresInText(data.about ?? ''),
    ].find(fibres => fibres.length) ?? [];
  const cares = [careIn(scripts?.washing ?? ''), shownCare, careInText(closedText)].filter(
    care => !!care,
  );
  return { comp, care: cares.find(care => care.temp) ?? cares[0] };
}

function isInStock({ data, meta }: Page, sizes: Product['sizes']) {
  if (data.inStock !== undefined) {
    return data.inStock;
  }
  if (sizes.some(size => size.inStock !== undefined)) {
    return sizes.some(size => size.inStock);
  }
  const availability = meta('product:availability', 'og:availability');
  return availability ? stockOf({ availability }) : undefined;
}

/* ---------- pictures ---------- */
function picturesOf(page: Page, title: string, link: string, colour?: string) {
  const { html, url, data, scripts, meta } = page;
  const code = codeIn(link);
  const images = [
    ...new Set([
      ...(data.images ?? []),
      ...(scripts?.images ?? []),
      ...picturesIn(meta('og:image:secure_url', 'og:image', 'twitter:image'), url),
    ]),
  ].slice(0, MOST_PICTURES);
  const others = siblings(html, images, picturesNamed(page, title), code);
  const inThisColour = colour ? [] : inColour(url, [...images, ...others], code);
  const more = [...others, ...(inThisColour.length ? images : [])].filter(
    address => !inThisColour.includes(address),
  );
  return {
    images: inThisColour.length ? inThisColour : images,
    ...(more.length && { more }),
  };
}

/** Pictures described with every word of the product's name. One word alone fits other products too. */
function picturesNamed({ $, url }: Page, title: string) {
  const words = title.toLowerCase().match(/\p{L}{3,}/gu) ?? [];
  if (words.length < 2) {
    return [];
  }
  const addresses = $('img[alt]')
    .toArray()
    .filter(image => {
      const description = $(image).attr('alt')!.toLowerCase();
      return words.every(word => description.includes(word));
    })
    .map(image => $(image).attr('src') ?? $(image).attr('data-src'));
  return picturesIn(addresses, url).filter(looksLikePicture);
}

const WALL =
  /access denied|are you (?:a )?(?:human|robot)|captcha|just a moment|pardon our interruption|unusual traffic|verify (?:that )?you are|request (?:has been )?blocked|enable javascript and cookies|bot detection|zugriff verweigert|accès refusé/i;

/** Akamai, for example at Zara: an empty page that comes back with the answer of a script. */
const CHECK = /[?&]bm-verify=/;

/** The product on a page, and whether the page is only a wall in front of it. Runs apart, see core/isolate.ts. */
export const readPage = (html: string, url: string, isPage: boolean, isSmall: boolean) => ({
  parsed: isPage ? parseProduct(html, url) : null,
  isWall:
    isSmall && (CHECK.test(html) || WALL.test(pageText(html, 3000) + load(html)('title').text())),
});
