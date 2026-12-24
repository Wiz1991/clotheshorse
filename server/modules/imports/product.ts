// Reading a product from a shop page: structured data first, then what the page shows, then a web search by a model when the shop does not let servers in.
import { type CheerioAPI, load } from 'cheerio';
import sharp from 'sharp';
import { z } from 'zod';
import { cap } from '../../../shared/logic.ts';
import type { Care, Fibre, Item, ItemPhotos, ShopMatch } from '../../../shared/types.ts';
import { ask, hasAI, hasSearch, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { apart } from '../../core/isolate.ts';
import { safeFetch, webUrl } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { each, isAway } from '../../storage/storage.ts';
import { type GarmentColour, garmentColour } from '../capture/colour.ts';
import { cutout } from '../capture/cutout.ts';
import {
  amount,
  careIn,
  colourIn,
  describe,
  fibresIn,
  hexOf,
  isSize,
  moneyIn,
  tidySize,
  typeOf,
  unkept,
} from '../wardrobe/garment-words.ts';
import { type About, clothAt, cropTo, inColour, pick, siblings } from './gallery.ts';

export interface Size {
  size: string;
  inStock?: boolean;
  price?: number;
}
export interface Product {
  name: string;
  brand?: string;
  colour?: string;
  price?: number /** price before the sale */;
  was?: number;
  currency?: string /** when the page sells several colours and does not say which one it shows */;
  colours?: { name: string; image?: string }[];
  sizes: Size[] /** any size, or the one-size item itself; unknown when the shop does not say */;
  inStock?: boolean;
  comp: Fibre[];
  care?: Care;
  images: string[] /** other pictures of it on the page, perhaps of another colour */;
  more?: string[];
  code?: string;
  url: string;
  shop: string /** page: read from the shop itself. search: what a web search found, so prices may be old. text: pasted by the person */;
  how: 'page' | 'search' | 'text';
}
export type Found =
  | {
      state: 'ok';
      product: Product /** what the page says, for size charts */;
      html?: string;
      text: string;
    }
  | { state: 'blocked' | 'gone' | 'other' | 'down'; message: string; url: string };

/* ---------- shops ---------- */
// name, the words in its web address, whether it sells its own brand only
const SHOPS: [string, string, boolean][] = [
  ['Zara', 'zara', true],
  ['Uniqlo', 'uniqlo', true],
  ['H&M', 'hm', true],
  ['Arket', 'arket', true],
  ['COS', 'cos|cosstores', true],
  ['Weekday', 'weekday', true],
  ['& Other Stories', 'stories', true],
  ['Monki', 'monki', true],
  ['ASOS', 'asos', false],
  ['Zalando', 'zalando(?:-lounge)?', false],
  ['Nike', 'nike', true],
  ['Adidas', 'adidas', true],
  ['Mango', 'mango|mangooutlet', true],
  ['Massimo Dutti', 'massimodutti', true],
  ['Pull&Bear', 'pullandbear', true],
  ['Bershka', 'bershka', true],
  ['Stradivarius', 'stradivarius', true],
  ["Levi's", 'levi', true],
  ['Ralph Lauren', 'ralphlauren', true],
  ['END.', 'endclothing', false],
  ['Mr Porter', 'mrporter', false],
  ['Net-a-Porter', 'net-a-porter', false],
  ['SSENSE', 'ssense', false],
  ['Farfetch', 'farfetch', false],
  ['M&S', 'marksandspencer', false],
  ['Next', 'next', false],
  ['Muji', 'muji', true],
  ['Patagonia', 'patagonia', true],
  ['The North Face', 'thenorthface', true],
  ['New Balance', 'newbalance', true],
  ['Vans', 'vans', true],
  ['Converse', 'converse', true],
  ['Puma', 'puma', true],
  ['Gap', 'gap', true],
  ['Everlane', 'everlane', true],
  ['Reiss', 'reiss', true],
  ['Superdry', 'superdry', true],
  ['Urban Outfitters', 'urbanoutfitters', false],
  ['Abercrombie & Fitch', 'abercrombie', true],
  ['Tommy Hilfiger', 'tommy', true],
  ['Calvin Klein', 'calvinklein', true],
  ['Lacoste', 'lacoste', true],
  ['Carhartt WIP', 'carhartt-wip', true],
  ['Dr. Martens', 'drmartens', true],
  ['Birkenstock', 'birkenstock', true],
  ['Lululemon', 'lululemon', true],
  ['Gymshark', 'gymshark', true],
  ['Decathlon', 'decathlon', false],
  ['John Lewis', 'johnlewis', false],
  ['Selfridges', 'selfridges', false],
  ['About You', 'aboutyou', false],
  ['Boozt', 'boozt', false],
  ['Amazon', 'amazon', false],
  ['Vinted', 'vinted', false],
  ['Grailed', 'grailed', false],
  ['Depop', 'depop', false],
  ['eBay', 'ebay', false],
];
/** The part of a host name that somebody had to register: "zara" in www.zara.co.uk. A shop's name further to the left proves nothing. */
const owned = (h: string) => {
  const p = h.split('.');
  return p.at(p.length > 2 && /^(?:co|com|org|net)$/.test(p.at(-2)!) ? -3 : -2) ?? h;
};
/** The shop behind a web address or mail domain. */
export function shopOf(host: string): { name: string; own: boolean; known: boolean } {
  const h = host.toLowerCase();
  const s = SHOPS.find(([, w]) => new RegExp(`^(?:${w})$`).test(owned(h)));
  if (s) {
    return { name: s[0], own: s[2], known: true };
  }
  const p = h
    .replace(/^(?:www\d?|shop|store|m|mail|email|news|e|order|orders|info)\./, '')
    .split('.');
  const main = p.length > 2 && !/^(?:co|com|org|net)$/.test(p.at(-2)!) ? p.at(-2)! : p[0];
  return { name: cap(main.replaceAll('-', ' ')), own: false, known: false };
}
/** A shop named in words ("zara oxford shirt"). */
const WORDY = new Set(['Next', 'Gap', 'COS', 'END.']); // also ordinary words, so only counted when written like the name
export const shopNamed = (words: string) =>
  SHOPS.find(([n]) =>
    new RegExp(
      `(?<![\\w&])${n.replace('.', '\\.').replace("'", "'?")}(?!\\w)`,
      WORDY.has(n) ? '' : 'i',
    ).test(words),
  );
const site = (host: string) => host.replace(/^www\d?\./, '');

/** The product code a shop puts in its web addresses, written the way its labels write it. */
export function codeIn(url: string): string | undefined {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return;
  }
  const p = u.pathname;
  const s = shopOf(u.hostname).name;
  let m = /-p0?(\d{4})(\d{3})\d?\.html/.exec(p);
  if (m && ['Zara', 'Massimo Dutti', 'Pull&Bear', 'Bershka', 'Stradivarius'].includes(s)) {
    return `${m[1]}/${m[2]}`;
  }
  m = /\/E?(\d{6})(?:-\d{3})?(?:\/|$)/.exec(p);
  if (m && s === 'Uniqlo') {
    return m[1];
  }
  m = /(?:productpage\.|-|_)(\d{10})(?:\.html|\/|$)/.exec(p) ?? /\/(\d{10})(?:\/|$)/.exec(p);
  if (m) {
    return m[1];
  }
  m = /\/([A-Z]{2}\d{4}-\d{3}|\d{6}-\d{3})(?:\/|$)/.exec(p);
  if (m) {
    return m[1];
  }
  m = /\/prd\/(\d{6,10})/.exec(p);
  if (m) {
    return m[1];
  }
  m = /\/([A-Z]{2}\d{4})\.html/.exec(p);
  return m && s === 'Adidas' ? m[1] : undefined;
}
/** Drops what only serves tracking, keeps what picks the colour or size. */
export function tidyUrl(raw: string): string {
  const u = webUrl(raw);
  for (const k of [...u.searchParams.keys()]) {
    if (
      /^(?:utm_.*|gclid|gbraid|wbraid|fbclid|msclkid|dclid|ttclid|igshid|mc_[ce]id|_ga|_gl|cmpid|cm_mmc|ref|ref_|referrer|affid|aff_.*|awc|irclickid|clickref|ranmid|raneaid|ransiteid|srsltid|yclid|_kx|_hs.*|trk.*)$/i.test(
        k,
      )
    ) {
      u.searchParams.delete(k);
    }
  }
  u.username = '';
  u.password = '';
  return u.href;
}

/* ---------- the page ---------- */
type Node = Record<string, any>;
const arr = <T>(x: T | T[] | null | undefined): T[] =>
  x === null || x === undefined ? [] : Array.isArray(x) ? x : [x];
const str = (x: unknown): string | undefined => {
  if (typeof x === 'number') {
    return String(x);
  }
  if (Array.isArray(x)) {
    return str(x[0]);
  }
  if (x && typeof x === 'object') {
    return str((x as Node).name ?? (x as Node)['@value'] ?? (x as Node).value);
  }
  if (typeof x !== 'string') {
    return;
  }
  const s = (/[<&]/.test(x) ? load(x).text() : x).replace(/\s+/g, ' ').trim();
  return s || undefined;
};
const num = (x: unknown) => {
  const n = typeof x === 'number' ? x : typeof x === 'string' ? amount(x) : NaN;
  return n > 0 && n < 1e6 ? n : undefined;
};
const kind = (n: Node, re: RegExp) =>
  arr(n['@type']).some(t => re.test(String(t).replace(/^.*[/#]/, '')));
/** Every JSON-LD node on a page. Shops leave comments, stray control characters and trailing semicolons in there. */
export function jsonLd($: CheerioAPI): Node[] {
  const out: Node[] = [];
  const walk = (n: any, d = 0) => {
    if (d > 6 || !n || typeof n !== 'object' || out.length > 2000) {
      return;
    }
    if (Array.isArray(n)) {
      return n.forEach(x => walk(x, d));
    }
    if (n['@type']) {
      out.push(n);
    }
    for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemReviewed', 'about']) {
      walk(n[k], d + 1);
    }
  };
  $('script[type*="ld+json"]').each((_, e) => {
    const t = $(e)
      .text()
      .replace(/^\s*(?:<!--|\/\*.*?\*\/|\/\/\s*<!\[CDATA\[)/s, '')
      .replace(/(?:-->|\/\/\s*\]\]>|;)\s*$/, '')
      .replace(/[\u0000-\u001f]+/g, ' ');
    try {
      walk(JSON.parse(t));
    } catch {
      try {
        walk(JSON.parse(t.replace(/,\s*([}\]])/g, '$1')));
      } catch {
        /* broken data is treated as missing */
      }
    }
  });
  return out;
}
/** Microdata (itemscope, itemprop) turned into the same shape as JSON-LD. */
export function microdata($: CheerioAPI): Node[] {
  const read = (el: any): Node => {
    const n: Node = {
      '@type': ($(el).attr('itemtype') ?? '').split(/\s+/)[0].replace(/^.*[/#]/, ''),
    };
    $(el)
      .find('[itemprop]')
      .each((_, p) => {
        if ($(p).parents('[itemscope]').get(0) !== el) {
          return;
        }
        const k = $(p).attr('itemprop')!;
        const v = $(p).is('[itemscope]')
          ? read(p)
          : ($(p).attr('content') ??
            $(p).attr('href') ??
            $(p).attr('src') ??
            $(p).attr('datetime') ??
            $(p).text().trim());
        for (const name of k.split(/\s+/)) {
          n[name] = n[name] === undefined ? v : [...arr(n[name]), v];
        }
      });
    return n;
  };
  return $('[itemscope][itemtype*="schema.org"]')
    .toArray()
    .filter(e => !$(e).is('[itemprop]'))
    .map(read);
}
const stock = (o: any): boolean | undefined => {
  const a = arr(o)
    .map(x => String(x?.availability ?? ''))
    .join(' ');
  return /in_?stock|limited|pre_?order|backorder|onlineonly|low.?stock/i.test(a)
    ? true
    : /out_?of_?stock|sold_?out|discontinued/i.test(a)
      ? false
      : undefined;
};
const pay = (o: any): { price?: number; currency?: string; was?: number } => {
  for (const x of arr(o)) {
    const spec = arr(x?.priceSpecification);
    const sale =
      spec.find(s => !/strike|list|srp|msrp/i.test(String(s?.priceType ?? ''))) ?? spec[0];
    const old = spec.find(s => /strike|list|srp|msrp/i.test(String(s?.priceType ?? '')));
    const price = num(x?.price) ?? num(x?.lowPrice) ?? num(sale?.price) ?? pay(x?.offers).price;
    if (price) {
      return {
        price,
        currency: str(x.priceCurrency) ?? str(sale?.priceCurrency) ?? pay(x?.offers).currency,
        was: num(old?.price),
      };
    }
  }
  return {};
};
const pics = (x: any, base: string): string[] =>
  arr(x)
    .flatMap(i => (typeof i === 'string' ? [i] : [i?.contentUrl ?? i?.url ?? i?.src]))
    .flatMap(s => {
      try {
        const u = new URL(String(s ?? '').replaceAll('&amp;', '&'), base);
        return s && /^https?:$/.test(u.protocol) ? [u.href] : [];
      } catch {
        return [];
      }
    });

function fromNodes(all: Node[], url: string): Partial<Product> | null {
  const list = all.filter(
    n => kind(n, /^(?:Product|ProductGroup|ProductModel|IndividualProduct)$/i) && str(n.name),
  );
  if (!list.length) {
    return null;
  }
  const here = new URL(url);
  const at = (n: Node) => {
    for (const s of [str(n.url), str(arr(n.offers)[0]?.url)]) {
      try {
        if (!s) {
          continue;
        }
        const u = new URL(s, url);
        if (u.pathname === here.pathname) {
          return u.search && u.search === here.search ? 3 : 2;
        }
      } catch {
        /* not an address */
      }
    }
    return [n.sku, n.productID, n.mpn].some(c => {
      const t = str(c)?.replace(/\W/g, '');
      return !!t && t.length > 5 && url.replace(/\W/g, '').includes(t);
    })
      ? 1
      : 0;
  };
  const base =
    list.find(n => kind(n, /Group/i)) ??
    [...list].sort((a, b) => at(b) - at(a) || +!!b.offers - +!!a.offers)[0];
  // colours and sizes come as hasVariant, or as several products with one name
  const kin = arr<Node>(base.hasVariant)
    .filter(v => v && typeof v === 'object')
    .concat(
      arr<Node>(base.hasVariant).length ? [] : list.filter(n => str(n.name) === str(base.name)),
    );
  const best = [...kin].sort((a, b) => at(b) - at(a))[0];
  const colours = new Set(kin.map(v => str(v.color)).filter(Boolean));
  const colour =
    (best && at(best) ? str(best.color) : undefined) ??
    str(base.color) ??
    (colours.size === 1 ? [...colours][0] : undefined);
  const mine = colour ? kin.filter(v => !str(v.color) || str(v.color) === colour) : kin;
  const sizes: Size[] = [];
  const add = (s: unknown, o: any) => {
    const t = str(s);
    if (!t || t.length > 24 || sizes.some(x => x.size === tidySize(t))) {
      return;
    }
    const p = pay(o).price;
    sizes.push({
      size: tidySize(t),
      ...(stock(o) !== undefined && { inStock: stock(o) }),
      ...(p && { price: p }),
    });
  };
  for (const v of mine) {
    add(v.size, v.offers);
  }
  if (!sizes.length) {
    for (const o of [
      ...arr<any>(base.offers),
      ...arr<any>(base.offers).flatMap(o => arr<any>(o?.offers)),
    ]) {
      add(o?.itemOffered?.size ?? o?.size ?? (isSize(str(o?.name) ?? '') ? o.name : undefined), o);
    }
  }
  const offers = [
    ...(best && at(best) ? arr(best.offers) : []),
    ...arr(base.offers),
    ...mine.flatMap(v => arr(v.offers)),
  ];
  const live = offers.filter(o => stock(o));
  const all1 = sizes.length
    ? sizes.some(s => s.inStock) || (sizes.every(s => s.inStock === false) ? false : undefined)
    : stock(offers.flatMap(o => [o, ...arr<any>(o?.offers)]));
  const material = [base, ...mine]
    .flatMap(n => [
      str(n.material),
      ...arr(n.additionalProperty).map(p =>
        /material|composition|fabric|fibre|fiber/i.test(str(p?.name) ?? '')
          ? str(p.value)
          : undefined,
      ),
    ])
    .filter(Boolean)
    .join('; ');
  return {
    name: str(base.name),
    brand: str(base.brand) ?? str(base.manufacturer) ?? str(best?.brand),
    colour,
    ...pay(live.length ? live : offers),
    sizes,
    inStock: all1,
    comp: fibresIn(`${material} `),
    images: [
      ...new Set([
        ...(best && at(best) ? pics(best.image, url) : []),
        ...pics(base.image, url),
        ...(best && !arr(base.image).length ? pics(best.image, url) : []),
      ]),
    ].slice(0, 12),
    code: str(base.mpn) ?? str(base.productGroupID) ?? str(base.sku) ?? str(best?.sku),
    care: undefined,
    ...(str(base.description) && { about: str(base.description) }),
  } as Partial<Product>;
}

/** Page data that apps leave in scripts: __NEXT_DATA__, window.__STATE__ = {…}. */
function* embedded($: CheerioAPI): Generator<any> {
  let left = 3e7; // characters looked at, over all scripts
  for (const e of $('script').toArray()) {
    const type = $(e).attr('type') ?? '';
    const t = $(e).text();
    if (t.length > 6e6 || /ld\+json/.test(type)) {
      continue;
    }
    if (/json/.test(type)) {
      try {
        yield JSON.parse(t);
      } catch {
        /* not data */
      }
      continue;
    }
    if (t.length < 80) {
      continue;
    }
    for (const m of t.matchAll(
      /(?:window\.|self\.|var |let |const )[\w.$[\]"']{2,60}\s*=\s*(?=[{[])/g,
    )) {
      const a = m.index + m[0].length;
      let d = 0;
      let q = '';
      let i = a;
      for (; i < t.length && left > 0; i++, left--) {
        const c = t[i];
        if (q) {
          if (c === '\\') {
            i++;
          } else if (c === q) {
            q = '';
          }
        } else if (c === '"' || c === "'") {
          q = c;
        } else if (c === '{' || c === '[') {
          d++;
        } else if ((c === '}' || c === ']') && !--d) {
          break;
        }
      }
      if (i - a > 60) {
        try {
          yield JSON.parse(t.slice(a, i + 1).replace(/:\s*undefined/g, ':null'));
        } catch {
          /* code, not data */
        }
      }
    }
    for (const m of t.matchAll(/=\s*'((?:\[\{|\{|\[)"(?:[^'\\]|\\.){60,}[\]}])'/g)) {
      try {
        yield JSON.parse(m[1].replace(/\\'/g, "'"));
      } catch {
        /* not data either */
      }
    }
  }
}
const key = (o: Node, re: RegExp) =>
  Object.keys(o).find(k => re.test(k) && o[k] !== null && o[k] !== '' && o[k] !== undefined);
/** The object in the page data that looks most like the product of this address. */
function fromState(
  $: CheerioAPI,
  url: string,
  shown: number[],
): (Partial<Product> & { words: string; washing?: string }) | null {
  let best: { o: Node; n: number } | null = null;
  let seen = 0;
  const flat = url.replace(/\W/g, '').toLowerCase();
  const words: string[] = [];
  const walk = (o: any, d: number) => {
    if (!o || typeof o !== 'object' || d > 16 || seen++ > 8e4) {
      return;
    }
    if (Array.isArray(o)) {
      return o.forEach(x => walk(x, d + 1));
    }
    for (const v of Object.values(o)) {
      if (typeof v === 'string' && v.length < 3000 && /\d\s?%/.test(v) && /[a-z]{4}/i.test(v)) {
        words.push(v);
      }
    }
    const name = key(o, /^(?:name|title|productName|displayName|product_name)$/);
    const nm = name && typeof o[name] === 'string' ? (o[name] as string) : '';
    if (nm.length > 2 && nm.length < 140) {
      const id = key(
        o,
        /^(?:id|code|sku|reference|articleCode|productId|product_id|l1Id|styleColor|displayReference)$/i,
      );
      const ids = id ? String(o[id]).replace(/\W/g, '').toLowerCase() : '';
      const n =
        (key(o, /^(?:price|prices|currentPrice|finalPrice|salePrice)$/i) ? 2 : 0) +
        (key(o, /^(?:images?|media|gallery|pictures|xmedia)$/i) ? 1 : 0) +
        (key(o, /colou?r/i) ? 1 : 0) +
        (key(o, /^(?:sizes|variants|skus|detail)$/i) ? 2 : 0) +
        (key(o, /composition|material|fabric/i) ? 2 : 0) +
        (key(o, /description/i) ? 1 : 0) +
        (ids.length > 4 && flat.includes(ids) ? 4 : 0) +
        (typeOf(nm) ? 1 : 0);
      if (n >= 5 && (!best || n > best.n)) {
        best = { o, n };
      }
    }
    for (const v of Object.values(o)) {
      walk(v, d + 1);
    }
  };
  const live = new Map<string, any>(); // ASOS keeps price and stock apart from the product
  for (const s of embedded($)) {
    if (Array.isArray(s) && s[0]?.productPrice && s[0]?.productId) {
      for (const x of s) {
        live.set(String(x.productId), x);
      }
    }
    walk(s, 0);
  }
  if (!best) {
    return words.length ? { words: words.join('\n') } : null;
  }
  const o = (best as { o: Node }).o;
  const pk = key(o, /^(?:currentPrice|finalPrice|salePrice|price|prices)$/i);
  const deep = (x: any, d = 0): number[] =>
    typeof x === 'number'
      ? [x]
      : typeof x === 'string' && /^[^\d]{0,4}\d[\d.,]*[^\d]{0,4}$/.test(x)
        ? [amount(x)]
        : x && typeof x === 'object' && d < 4
          ? Object.values(x).flatMap(v => deep(v, d + 1))
          : [];
  // some shops keep prices in cents, so a price only counts when the page also shows it
  const price = pk
    ? deep(o[pk])
        .flatMap(p => (shown.includes(p) ? [p] : shown.includes(p / 100) ? [p / 100] : []))
        .sort((a, b) => a - b)[0]
    : undefined;
  // a price that names its own currency needs no such proof
  const one = (x: any) =>
    typeof x?.value === 'number' && x.value > 0 && x.currency
      ? { price: x.value as number, currency: str(x.currency.code ?? x.currency) }
      : undefined;
  const pp = pk ? (o[pk] as any) : null;
  const full = one(pp) ?? one(pp?.base) ?? one(pp?.current) ?? one(pp?.regular);
  const cut = one(pp?.promo) ?? one(pp?.sale);
  const now = live.get(String(o.id ?? '')) ?? [...live].find(([k]) => flat.includes(k))?.[1];
  const told: { price?: number; currency?: string; was?: number } = now
    ? {
        price: num(now.productPrice.current?.value),
        currency: str(now.productPrice.currency),
        was: num(now.productPrice.previous?.value),
      }
    : cut && full && cut.price < full.price
      ? { ...cut, was: full.price }
      : (full ?? cut ?? {});
  const inStock = new Map<string, boolean>(
    arr<any>(now?.variants).map(v => [String(v.id), !!v.isInStock]),
  );
  // colours, each with its own picture when the page lists them by colour code
  const find = (x: any, codes: string[], d = 0): string | undefined => {
    if (!x || typeof x !== 'object' || d > 2 || Array.isArray(x)) {
      return;
    }
    for (const c of codes) {
      if (x[c]) {
        const u = pics(
          typeof x[c] === 'string' ? x[c] : (x[c].image ?? x[c].url ?? x[c].src),
          url,
        )[0];
        if (u && !/chip|swatch/i.test(u)) {
          return u;
        }
      }
    }
    for (const v of Object.values(x)) {
      const u = find(v, codes, d + 1);
      if (u) {
        return u;
      }
    }
  };
  const colours = arr<any>(o[key(o, /^colou?rs$/i) ?? '']).flatMap(c => {
    const n = str(c?.name ?? c?.displayName ?? c?.label);
    const codes = [c?.displayCode, c?.code, c?.id].filter(Boolean).map(String);
    return n
      ? [
          {
            name: tidyColour(n),
            codes,
            image: find(o.images, codes) ?? pics(c.image ?? c.mainImage, url)[0],
          },
        ]
      : [];
  });
  const asked = [...new URL(url).searchParams]
    .filter(([k]) => /colou?r/i.test(k))
    .map(([, v]) => v);
  const mine =
    colours.find(c =>
      c.codes.some(k => asked.includes(k) || asked.includes(k.replace(/^COL/, ''))),
    ) ?? (colours.length === 1 ? colours[0] : undefined);
  const washing = Object.entries(o).flatMap(([k, v]) =>
    /^(?:washing|care|laundry)/i.test(k) && typeof v === 'string' && careIn(v) ? [v] : [],
  )[0];
  const sk = key(o, /^(?:sizes|variants|skus)$/i) ?? '';
  const sizes = arr<any>(o[sk]).flatMap((v): Size[] => {
    const raw = str(v?.brandSize ?? v?.size ?? v?.name ?? v?.title ?? v?.label ?? v);
    const s = raw && !isSize(raw) ? raw.split(/\s+-\s+/)[0] : raw;
    const a =
      inStock.get(String(v?.variantId ?? v?.id)) ??
      v?.available ??
      v?.inStock ??
      v?.isInStock ??
      v?.availability ??
      v?.stock;
    return s && isSize(s)
      ? [
          {
            size: tidySize(s),
            ...(typeof a === 'boolean'
              ? { inStock: a }
              : typeof a === 'number'
                ? { inStock: a > 0 }
                : typeof a === 'string'
                  ? { inStock: !/out|sold|unavail|coming/i.test(a) }
                  : {}),
          },
        ]
      : [];
  });
  const ck = key(o, /^(?:colou?r|colou?rName|colou?rDescription|colou?rLabel)$/i);
  const ik = key(o, /^(?:images?|media|gallery|pictures)$/i);
  const bk = key(o, /^(?:brand|brandName|vendor)$/i);
  return {
    name: str(o[key(o, /^(?:name|title|productName|displayName|product_name)$/)!]),
    brand: bk && str(o[bk]),
    colour: mine?.name ?? (ck && str(o[ck])),
    ...(!mine &&
      colours.length > 1 && {
        colours: colours.map(({ name, image }) => ({ name, ...(image && { image }) })),
      }),
    price: told.price ?? price,
    ...(told.currency && { currency: told.currency }),
    ...(told.was && told.price && told.was > told.price && { was: told.was }),
    sizes: [...new Map(sizes.map(x => [x.size, x])).values()],
    ...(washing && { washing }),
    images: mine?.image
      ? [mine.image]
      : ik
        ? pics(
            arr(o[ik]).map((i: any) =>
              typeof i === 'string' ? i : (i?.url ?? i?.src ?? i?.baseUrl ?? i?.image),
            ),
            url,
          )
        : [],
    words: words.join('\n'),
  };
}

/** The page as a person reads it: one line per block, without menus and scripts. */
export function pageText(html: string, max = 60_000, closed = false): string {
  const $ = load(html);
  $(
    'script,style,noscript,svg,template,nav,header,footer,iframe' +
      (closed ? '' : ',[hidden],[aria-hidden="true"]'),
  ).remove();
  $('br').replaceWith('\n');
  $('td,th').append(' \t');
  $('p,div,li,tr,dt,dd,h1,h2,h3,h4,h5,h6,section,article,button,label,option')
    .append('\n')
    .prepend('\n');
  return $('body')
    .text()
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ ?\n ?(?:\s*\n)*/g, '\n')
    .trim()
    .slice(0, max);
}
/** Fibre content anywhere in a longer text. Linings and trims only count when nothing else is given. */
export function compIn(text: string): Fibre[] {
  let spare: Fibre[] = [];
  for (const m of text.matchAll(/\d{1,3}(?:[.,]\d)?\s?%/g)) {
    const before = text.slice(Math.max(0, m.index - 45), m.index);
    const lead = before.trimEnd().split(/[\n;]/).at(-1)!.slice(-30) + ' ';
    const after = text.slice(m.index, m.index + 200);
    const line = fibresIn(lead + after.split('\n')[0]);
    const f = line.length ? line : fibresIn(lead + after);
    if (!f.length) {
      continue;
    }
    if (
      !/lining|futter|doublure|forro|fodera|pocket|trim|filling|padding|rib\b|sole/i.test(before)
    ) {
      return f;
    }
    if (!spare.length) {
      spare = f;
    }
  }
  return spare;
}
export function careFrom(text: string) {
  for (const m of text.matchAll(
    /wash|dry clean|wäsche|waschen|reinigung|lavage|lavar|lavare|lavable/gi,
  )) {
    const c = careIn(text.slice(Math.max(0, m.index - 120), m.index + 400));
    if (c) {
      return c;
    }
  }
}
/** A shop's title without its own name, the brand, the colour and shouting. */
export function tidyName(name: string, brand?: string, shop?: string, colour?: string): string {
  const flat = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
  const noise = [brand, shop, colour].filter((x): x is string => !!x).map(flat);
  const parts = name
    .split(/\s+[|–—·•-]\s+|\s*\|\s*/)
    .filter(
      p =>
        p.trim() &&
        !noise.includes(flat(p)) &&
        !noise
          .slice(0, 2)
          .some(x => x.length > 1 && flat(p).startsWith(x) && flat(p).length < x.length + 14) &&
        !/^(?:men|women|mens|womens|men's|women's|unisex|kids|damen|herren|homme|femme|official.*|buy online|sale|new)$/i.test(
          p.trim(),
        ),
    );
  let s = (parts[0] ?? name).trim();
  for (const x of [brand, shop]) {
    if (x && s.toLowerCase().startsWith(x.toLowerCase() + ' ') && s.length > x.length + 3) {
      s = s.slice(x.length).trim();
    }
  }
  s = s
    .replace(/^(?:wo)?men[’']?s\s+/i, '')
    .replace(/\s+(?:wo)?men[’']?s\s+shoes?$/i, '')
    .replace(/\s+(?:wo)?men[’']s\s+/i, ' ')
    .replace(/\s+in\s+(?:the\s+)?colou?r\s+.*$/i, '');
  if (colour && s.toLowerCase().endsWith(' in ' + colour.toLowerCase())) {
    s = s.slice(0, -colour.length - 4);
  }
  return cap(
    s === s.toUpperCase() && /[A-Z]{4}/.test(s)
      ? s.toLowerCase().replace(/\bt-shirt/g, 'T-shirt')
      : s,
  ).slice(0, 120);
}
/** Everything a shop page states about its product, or null when the page is not about one product. */
export function parseProduct(html: string, url: string): { product: Product; text: string } | null {
  const $ = load(html);
  const meta = (...n: string[]) => {
    for (const x of n) {
      const v = $(`meta[property="${x}"],meta[name="${x}"],meta[itemprop="${x}"]`)
        .first()
        .attr('content')
        ?.trim();
      if (v) {
        return str(v);
      }
    }
  };
  const text = pageText(html);
  const money = moneyIn(text);
  const shown = money.map(m => m.price);
  const ld = fromNodes(jsonLd($), url);
  const md = ld ? null : fromNodes(microdata($), url);
  const st = fromState($, url, shown);
  const a = ld ?? md ?? {};
  const og =
    /product/i.test(meta('og:type') ?? '') || !!meta('product:price:amount', 'og:price:amount');
  const title = a.name ?? st?.name ?? (og ? meta('og:title', 'twitter:title') : undefined);
  if (!title) {
    return null;
  }
  const canon = $('link[rel="canonical"]').attr('href') ?? meta('og:url');
  let link = tidyUrl(url);
  try {
    const c = new URL(canon ?? '', url);
    if (
      /^https?:$/.test(c.protocol) &&
      c.hostname === new URL(url).hostname &&
      c.pathname.length > 1
    ) {
      const q = new URL(link).search;
      if (!(new URL(url).pathname.startsWith(c.pathname + '/') && codeIn(url) !== codeIn(c.href))) {
        link = tidyUrl(c.href + (c.search ? '' : q));
      }
    }
  } catch {
    /* the address asked for is used */
  }
  const s = shopOf(new URL(url).hostname);
  const shop = s.known ? s.name : (meta('og:site_name') ?? s.name);
  const brand =
    a.brand ??
    st?.brand ??
    meta('product:brand', 'og:brand', 'brand') ??
    (s.own ? s.name : undefined);
  const colour =
    a.colour ??
    st?.colour ??
    meta('product:color', 'og:color', 'color') ??
    /(?:^|\n)\s*(?:colou?r|farbe|couleur|color)\s*:?\s*\n?\s*([\p{L}][\p{L} /&-]{2,30})(?:\n|$)/iu
      .exec(text)?.[1]
      ?.trim();
  const box = $('[class*="price" i],[data-testid*="price" i],[data-qa*="price" i]')
    .toArray()
    .slice(0, 6)
    .map(e => moneyIn($(e).text()))
    .find(m => m.length);
  const mp = num(meta('product:price:amount', 'og:price:amount', 'product:sale_price:amount'));
  const price = a.price ?? mp ?? st?.price ?? box?.at(-1)?.price;
  const currency =
    a.currency ??
    (price === st?.price ? st?.currency : undefined) ??
    meta('product:price:currency', 'og:price:currency') ??
    money.find(m => m.price === price)?.currency ??
    box?.[0]?.currency;
  const old = $(
    'del,s,strike,[class*="was" i],[class*="old-price" i],[class*="price--compare" i],[class*="original" i]',
  )
    .toArray()
    .slice(0, 8)
    .flatMap(e => moneyIn($(e).text()))[0]?.price;
  const was =
    a.was ??
    (price === st?.price ? st?.was : undefined) ??
    (old && price && old > price && old < price * 12 ? old : undefined);
  const about = (a as { about?: string }).about ?? '';
  const closed = compIn(text).length && careFrom(text) ? '' : pageText(html, 200_000, true);
  const comp =
    [a.comp ?? [], compIn(text), compIn(closed), compIn(st?.words ?? ''), compIn(about)].find(
      c => c.length,
    ) ?? [];
  const washes = [careIn(st?.washing ?? ''), careFrom(text), careFrom(closed)].filter(c => !!c);
  const care = washes.find(c => c.temp) ?? washes[0];
  const sizes = a.sizes?.length ? a.sizes : (st?.sizes ?? []);
  const av = meta('product:availability', 'og:availability');
  const inStock =
    a.inStock ??
    (sizes.some(x => x.inStock !== undefined)
      ? sizes.some(x => x.inStock)
      : av
        ? stock({ availability: av })
        : undefined);
  const images = [
    ...new Set([
      ...(a.images ?? []),
      ...(st?.images ?? []),
      ...pics(meta('og:image:secure_url', 'og:image', 'twitter:image'), url),
    ]),
  ].slice(0, 12);
  const known = title.toLowerCase().match(/\p{L}{3,}/gu) ?? [];
  const named =
    known.length < 2
      ? []
      : pics(
          $('img[alt]')
            .toArray()
            .filter(e => {
              const alt = $(e).attr('alt')!.toLowerCase();
              return known.every(w => alt.includes(w));
            })
            .map(e => $(e).attr('src') ?? $(e).attr('data-src')),
          url,
        ).filter(looksLikePicture);
  const found = siblings(html, images, named, codeIn(link));
  const right = colour ? [] : inColour(url, [...images, ...found], codeIn(link));
  const more = [...found, ...(right.length ? images : [])].filter(u => !right.includes(u));
  const tidy =
    brand &&
    cap(brand.replace(/^brand:\s*/i, ''))
      .replace(/^asos design/i, 'ASOS DESIGN')
      .slice(0, 60);
  return {
    text,
    product: {
      name: tidyName(title, tidy, shop, colour),
      ...(tidy && {
        brand:
          tidy === tidy.toUpperCase() && tidy.length > 5 && !/^ASOS/.test(tidy)
            ? tidy.toLowerCase().replace(/(?:^|\s)\S/g, x => x.toUpperCase())
            : tidy,
      }),
      ...(colour && { colour: tidyColour(colour) }),
      ...(price && { price }),
      ...(was && { was }),
      ...(currency && { currency: currency.toUpperCase() }),
      sizes: sizes.slice(0, 60),
      ...(inStock !== undefined && { inStock }),
      comp,
      ...(care && { care }),
      ...(st?.colours && !colour && { colours: st.colours }),
      images: right.length ? right : images,
      ...(more.length && { more }),
      ...((codeIn(link) ?? a.code) && { code: (codeIn(link) ?? a.code)!.slice(0, 40) }),
      url: link,
      shop,
      how: 'page',
    },
  };
}
/** "09 BLACK" and "NAVY/WHITE" the way a person writes them. */
export const tidyColour = (c: string) => {
  const s = c
    .replace(/^\d{1,3}\s*[-–]?\s*(?=\p{L})/u, '')
    .split(/\s*\/\s*/)
    .slice(0, 2)
    .join(' and ')
    .replace(/\s+/g, ' ')
    .trim();
  return cap(
    s === s.toUpperCase() || s === s.toLowerCase() || /\s[A-Z]/.test(s) ? s.toLowerCase() : s,
  ).slice(0, 40);
};

const WALL =
  /access denied|are you (?:a )?(?:human|robot)|captcha|just a moment|pardon our interruption|unusual traffic|verify (?:that )?you are|request (?:has been )?blocked|enable javascript and cookies|bot detection|zugriff verweigert|accès refusé/i;
/** The product on a page, and whether the page is only a wall in front of it. */
export const readPage = (html: string, url: string, good: boolean, small: boolean) => ({
  p: good ? parseProduct(html, url) : null,
  short: small && WALL.test(pageText(html, 3000) + load(html)('title').text()),
});
/** Reads the product at an address. `web: false` never pays for a search. Private or malformed addresses throw. */
export async function readProduct(
  r: Dresser,
  raw: string,
  o: { web?: boolean } = {},
): Promise<Found> {
  const url = tidyUrl(raw);
  const host = webUrl(url).hostname;
  const shop = shopOf(host).name;
  let miss: Exclude<Found, { state: 'ok' }>;
  try {
    const f = await safeFetch(raw.trim(), {
      accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      max: 12 * 2 ** 20,
    });
    const html = f.body.toString(
      /charset=["']?(?:iso-8859-1|windows-1252|latin1)/i.test(
        f.type + f.body.subarray(0, 2000).toString('latin1'),
      )
        ? 'latin1'
        : 'utf8',
    );
    if (f.status === 404 || f.status === 410) {
      return { state: 'gone', message: `${shop} no longer has this page.`, url };
    }
    const { p, short } = await apart(
      'page',
      html,
      f.url,
      f.status < 400 && /html|xml|^$/i.test(f.type),
      f.body.length < 60_000,
    );
    if (p && !(short && !p.product.price)) {
      await shopify(p.product, html, f.url);
      return { state: 'ok', product: p.product, html, text: p.text };
    }
    miss =
      f.status >= 500 && !short
        ? { state: 'down', message: `${shop} is not answering right now.`, url }
        : f.status >= 400 || short
          ? {
              state: 'blocked',
              message: `${shop} does not let this server read its pages. The link is kept. Open the page yourself, copy its text and paste it here, or send a screenshot.`,
              url,
            }
          : {
              state: 'other',
              message:
                'No single product was found on that page. Open the product itself and share that link.',
              url,
            };
  } catch (e) {
    if (!(e instanceof Fail) || ['bad_url', 'private_url'].includes(e.code)) {
      throw e;
    }
    miss = { state: 'down', message: e.message, url };
  }
  if (o.web === false || !hasSearch()) {
    return miss;
  }
  try {
    const p = await searchPage(r, url, host);
    if (p) {
      return { state: 'ok', product: p, text: '' };
    }
  } catch (e) {
    if (!(e instanceof Fail)) {
      throw e;
    }
    r.log.info({ code: e.code }, 'product search failed');
    if (e.code === 'budget') {
      miss.message += ` ${e.message}`;
    }
  }
  return miss;
}
/** Shopify shops publish every size and its stock beside the page. */
async function shopify(p: Product, html: string, url: string) {
  const m = /\/products\/[^/?#]+/.exec(new URL(url).pathname);
  if (
    !m ||
    !/cdn\.shopify\.com|Shopify\.(?:theme|shop)/.test(html) ||
    (p.sizes.some(s => s.inStock !== undefined) && p.images.length > 2)
  ) {
    return;
  }
  try {
    const f = await safeFetch(new URL(`${m[0]}.js`, url).href, {
      accept: 'application/json',
      timeout: 8000,
      max: 2 ** 21,
    });
    if (f.status !== 200) {
      return;
    }
    const j = JSON.parse(f.body.toString('utf8')) as Node;
    const opt = arr<any>(j.options).map(x => String(str(x) ?? ''));
    const si = opt.findIndex(x => /size|größe|taille/i.test(x));
    const ci = opt.findIndex(x => /colou?r|farbe|couleur/i.test(x));
    const want = new URL(url).searchParams.get('variant');
    const v = arr<any>(j.variants);
    const me = v.find(x => String(x.id) === want) ?? v.find(x => x.available) ?? v[0];
    const colour = ci >= 0 ? me?.options?.[ci] : undefined;
    if (colour && !p.colour) {
      p.colour = tidyColour(colour);
    }
    if (si >= 0) {
      p.sizes = v
        .filter(x => ci < 0 || x.options?.[ci] === colour)
        .map(x => ({
          size: tidySize(String(x.options[si])),
          inStock: !!x.available,
          price: x.price / 100,
        }));
    }
    p.inStock = p.sizes.length ? p.sizes.some(s => s.inStock) : !!me?.available;
    if (me?.price) {
      p.price = me.price / 100;
    }
    if (me?.compare_at_price > me?.price) {
      p.was = me.compare_at_price / 100;
    }
    const shots = [
      ...arr<any>(j.media)
        .filter(x => x?.media_type === 'image')
        .map(x => x.src),
      ...arr<any>(j.images),
    ];
    const other = pics(shots, url).filter(
      u => !p.images.some(i => i.split('?')[0] === u.split('?')[0]),
    );
    if (other.length) {
      p.more = [...new Set([...other, ...(p.more ?? [])])].slice(0, 16);
    }
  } catch {
    /* the page itself was enough */
  }
}

/* ---------- with a model ---------- */
const facts = z.object({
  found: z.boolean(),
  name: z.string().max(200).nullable(),
  brand: z.string().max(80).nullable(),
  colour: z.string().max(60).nullable(),
  price: z.number().nullable(),
  currency: z.string().max(3).nullable(),
  composition: z.string().max(600).nullable(),
  care: z.string().max(600).nullable(),
  code: z.string().max(40).nullable(),
  sizes: z.array(z.string().max(20)).max(40),
  images: z.array(z.string()).max(6),
});
const FACTS =
  'name: the product name without the brand. composition: the exact words about fibres and percentages, copied, outer fabric first. care: the exact care words, copied. colour: the colour of this exact version. images: full addresses of product pictures that you saw, never made up.';
const http = (u: string) => /^https?:\/\//i.test(u);
const made = (
  a: z.infer<typeof facts>,
  url: string,
  shop: { name: string; own: boolean },
  how: Product['how'],
): Product | null => {
  if (!a.found || !a.name) {
    return null;
  }
  const brand = a.brand ?? (shop.own ? shop.name : undefined);
  const code = (http(url) ? codeIn(url) : undefined) ?? a.code ?? undefined;
  const care = careIn(a.care ?? '');
  return {
    name: tidyName(a.name, brand, shop.name, a.colour ?? undefined),
    ...(brand && { brand }),
    ...(a.colour && { colour: tidyColour(a.colour) }),
    ...(a.price && a.price > 0 && { price: a.price }),
    ...(a.currency && /^[a-z]{3}$/i.test(a.currency) && { currency: a.currency.toUpperCase() }),
    sizes: a.sizes.filter(isSize).map(s => ({ size: tidySize(s) })),
    comp: compIn(a.composition ?? ''),
    ...(care && { care }),
    images: a.images.filter(http),
    ...(code && { code }),
    url,
    shop: shop.name,
    how,
  };
};
async function searchPage(r: Dresser, url: string, host: string): Promise<Product | null> {
  const a = await ask(r, {
    what: 'link:product',
    system: `Find the facts of one product for sale. ${FACTS} found: false when you cannot find this exact product.`,
    text: `The product at this address: ${quoted('address', url)}${codeIn(url) ? ` Its product code is ${codeIn(url)}.` : ''}\nThe shop does not answer automated requests, so use web search to find what is known about exactly this product.`,
    schema: facts,
    web: { maxUses: 4, country: r.store.settings().country, domains: [site(host)] },
  });
  return made(a, url, shopOf(host), 'search');
}
const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\d%]/gu, '');
/** A product from page text the person pasted. */
export async function productFromText(
  r: Dresser,
  text: string,
  url?: string,
): Promise<{ product: Product | null; sure: boolean }> {
  const shop = url
    ? shopOf(new URL(url).hostname)
    : (() => {
        const s = shopNamed(text);
        return s ? { name: s[0], own: s[2] } : { name: '', own: false };
      })();
  if (hasAI()) {
    try {
      const a = await ask(r, {
        what: 'link:product',
        system: `Read one product from the text of a shop page. ${FACTS} The page also lists other products: ignore them. found: false when the text is not about a garment, shoes or an accessory.`,
        text: quoted('page', text.slice(0, 40_000)),
        schema: facts,
      });
      const p = made(a, url ?? '', shop, 'text');
      // copied words must really be there
      if (p) {
        if (a.composition && !squash(text).includes(squash(a.composition))) {
          p.comp = compIn(text);
        }
        if (p.price && !moneyIn(text).some(m => m.price === p.price)) {
          delete p.price;
        }
        return { product: p, sure: true };
      }
    } catch (e) {
      if (!(e instanceof Fail)) {
        throw e;
      }
    }
  }
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);
  const top = lines.slice(0, 3).find(l => l.length < 90 && (typeOf(l) || unkept(l)));
  const name =
    top && unkept(top)
      ? top
      : (lines.find(l => l.length < 90 && l.length > 4 && typeOf(l) && !/[:?]|%|\.$/.test(l)) ??
        lines.find(l => l.length < 90 && typeOf(l)));
  if (!name) {
    return { product: null, sure: false };
  }
  const at = Math.max(0, text.indexOf(name));
  const money = moneyIn(text.slice(at))[0] ?? moneyIn(text)[0];
  const colour =
    /(?:colou?r|farbe|couleur)\s*:?\s*\n?\s*([\p{L}][\p{L} /-]{2,30})/iu.exec(text)?.[1] ??
    colourIn(name) ??
    undefined;
  const code =
    /(?:art(?:icle|ikel)?\.?\s*(?:no|nr|number|nummer)\.?|product (?:code|id|number)|ref(?:erence)?\.?|style)\s*:?\s*([A-Z\d][A-Z\d/.-]{4,20})/i.exec(
      text,
    )?.[1];
  return {
    sure: false,
    product: {
      name: tidyName(name, undefined, shop.name, colour),
      ...(shop.own && { brand: shop.name }),
      ...(colour && { colour: tidyColour(colour) }),
      ...(money && { price: money.price, currency: money.currency }),
      sizes: [],
      comp: compIn(text),
      ...(careFrom(text) && { care: careFrom(text) }),
      images: [],
      ...(((url && codeIn(url)) || code) && { code: (url && codeIn(url)) || code }),
      url: url ?? '',
      shop: shop.name,
      how: 'text',
    },
  };
}

/* ---------- codes and words ---------- */
export type Code = {
  kind: 'uniqlo' | 'zara' | 'hm' | 'nike' | 'adidas' | 'ean';
  code: string;
  shop?: string;
  domains?: string[] /** pages to try before paying for a search */;
  urls: string[];
};
const checksum = (d: string) => {
  const n = [...d].map(Number);
  const c = n.pop()!;
  return (10 - (n.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0) % 10)) % 10 === c;
};
const LANG: Record<string, [uniqlo: string, hm: string]> = {
  GB: ['uk/en', 'en_gb'],
  IE: ['eu-ie/en', 'en_ie'],
  US: ['us/en', 'en_us'],
  CA: ['ca/en', 'en_ca'],
  AU: ['au/en', 'en_au'],
  DE: ['de/de', 'de_de'],
  AT: ['eu-at/de', 'de_at'],
  FR: ['fr/fr', 'fr_fr'],
  ES: ['es/es', 'es_es'],
  IT: ['it/it', 'it_it'],
  NL: ['nl/en', 'nl_nl'],
  BE: ['be/en', 'en_be'],
  SE: ['se/en', 'sv_se'],
  DK: ['dk/en', 'da_dk'],
  PL: ['pl/en', 'pl_pl'],
};
/** What kind of code a tag shows, or null when it is just words. */
export function codeOf(text: string, country = 'GB'): Code | null {
  const whole = exact(text, country);
  if (whole || text.length > 90) {
    return whole;
  }
  // "Uniqlo 450531 navy": a code among a few words. A code of one shop's shape next to another shop's name belongs to the shop that was named.
  const token =
    /(?<![\d/-])(?:\d{4}\/\d{3}(?:\/\d{3})?|E?\d{6}(?:-\d{3})?|\d{10}|\d{7,8}|\d{12,14}|[A-Z]{2}\d{4}-?\d{3})(?![\d/-])/i.exec(
      text,
    )?.[0];
  const c = token ? exact(token, country) : null;
  const s = shopNamed(text);
  if (!c) {
    return null;
  }
  return !s ||
    !c.shop ||
    s[0] === c.shop ||
    c.domains?.some(d => new RegExp(`^(?:${s[1]})\\.`).test(d))
    ? { ...c, ...(s && { shop: s[0] }), ...(s && c.shop && s[0] !== c.shop && { urls: [] }) }
    : { kind: c.kind, code: c.code, shop: s[0], urls: [] };
}
function exact(text: string, country: string): Code | null {
  const t = text
    .trim()
    .toUpperCase()
    .replace(
      /^(?:ART(?:ICLE|IKEL)?|REF(?:ERENCE)?|STYLE|CODE|EAN|NO|NR)[.:\s#]*(?:NO|NR)?[.:\s#]*/,
      '',
    );
  const bare = t.replace(/[\s-]/g, '');
  const [uq, hm] = LANG[country] ?? LANG.GB;
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})\s?\/\s?(\d{3})(?:\s?\/\s?(\d{3}))?(?:\s?\/\s?\d{2})?$/.exec(t))) {
    return {
      kind: 'zara',
      code: [m[1], m[2], m[3]].filter(Boolean).join('/'),
      shop: 'Zara',
      domains: [
        'zara.com',
        'massimodutti.com',
        'pullandbear.com',
        'bershka.com',
        'stradivarius.com',
      ],
      urls: [],
    };
  }
  if (/^[A-Z]{2}\d{4}-?\s?\d{3}$/.test(t)) {
    const c = bare.slice(0, 6) + '-' + bare.slice(6);
    return { kind: 'nike', code: c, shop: 'Nike', domains: ['nike.com'], urls: [] };
  }
  if (/^\d{6}-\d{3}$/.test(t)) {
    return { kind: 'nike', code: t, shop: 'Nike', urls: [] };
  }
  if ((m = /^(?:\d{2,3}[- ])?E?(\d{6})(?:-\d{3})?$/.exec(t))) {
    return {
      kind: 'uniqlo',
      code: m[1],
      shop: 'Uniqlo',
      domains: ['uniqlo.com'],
      urls: [`https://www.uniqlo.com/${uq}/products/E${m[1]}-000/00`],
    };
  }
  if (/^\d{8}$|^\d{12,14}$/.test(bare) && checksum(bare)) {
    return { kind: 'ean', code: bare, urls: [] };
  }
  if (/^\d{7}(?:\d{3})?$/.test(bare)) {
    return {
      kind: 'hm',
      code: bare,
      shop: 'H&M',
      domains: ['hm.com', 'arket.com', 'cos.com', 'weekday.com', 'stories.com', 'monki.com'],
      urls: bare.length === 10 ? [`https://www2.hm.com/${hm}/productpage.${bare}.html`] : [],
    };
  }
  if (/^[A-Z]{2}\d{4}$/.test(bare)) {
    return {
      kind: 'adidas',
      code: bare,
      shop: 'Adidas',
      domains: ['adidas.com', 'adidas.co.uk', 'adidas.de'],
      urls: [],
    };
  }
  return null;
}
const hits = z.object({
  matches: z
    .array(
      z.object({
        name: z.string().max(200),
        brand: z.string().max(80).nullable(),
        url: z.string(),
        image: z.string().nullable(),
        price: z.number().nullable(),
        currency: z.string().max(3).nullable(),
        colour: z.string().max(60).nullable(),
        code: z.string().max(40).nullable(),
        why: z.string().max(160),
      }),
    )
    .max(8),
});
/** Shop pages that may be the garment, best first, each checked and with its picture stored here. Needs a model that searches the web. */
export async function findProducts(
  r: Dresser,
  text: string,
  code: Code | null,
): Promise<ShopMatch[]> {
  const set = r.store.settings();
  const named = code ? undefined : shopNamed(text);
  const domains =
    code?.domains ??
    (named
      ? [named[1].split('|')[0] === 'hm' ? 'hm.com' : `${named[1].split('|')[0]}.com`]
      : undefined);
  const a = await ask(r, {
    what: 'link:search',
    schema: hits,
    web: { maxUses: 5, country: set.country, domains },
    system: `Find the shop page of a garment someone owns. Return pages about one product each: the brand's own shop first, then well-known shops, then archived or resale listings when it is no longer sold. Leave out search pages, category pages, reviews and blogs. url and image: full addresses you saw in the results, never made up. why: at most ten words on what matches, such as "Same product code". Return an empty list rather than something that only looks similar${code ? ': the product code must match' : ''}.`,
    text: `${code ? `Product code from the tag: ${quoted('code', code.code)}${code.shop ? ` It looks like a ${code.shop} code.` : code.kind === 'ean' ? ' It is an EAN barcode number.' : ''}${text.trim().length > code.code.length + 3 ? ` They typed: ${quoted('words', text.slice(0, 200))}` : ''}` : `What the person typed: ${quoted('words', text.slice(0, 300))}`}\nThey live in ${set.country}${set.dept === 'any' ? '' : ` and usually buy from the ${set.dept}'s department`}.`,
  });
  const seen = new Set<string>();
  const list = a.matches
    .filter(m => {
      try {
        const u = tidyUrl(m.url);
        return !seen.has(u) && !!seen.add(u);
      } catch {
        return false;
      }
    })
    .slice(0, 6);
  const out = await Promise.all(
    list.map(async (m): Promise<ShopMatch | null> => {
      const page = await readProduct(r, m.url, { web: false }).catch(() => null);
      if (!page || page.state === 'gone') {
        return null; // an address that does not exist was made up or is out of date
      }
      const p = page.state === 'ok' ? page.product : null;
      const image = await shopPicture(
        r,
        [...(p?.images ?? []), ...(m.image && http(m.image) ? [m.image] : [])].slice(0, 3),
        { max: 800 },
      ).catch(() => null);
      return {
        name:
          p?.name ??
          tidyName(
            m.name,
            m.brand ?? undefined,
            shopOf(new URL(m.url).hostname).name,
            m.colour ?? undefined,
          ),
        url: p?.url ?? tidyUrl(m.url),
        why: m.why,
        ...((p?.brand ?? m.brand) && { brand: p?.brand ?? m.brand! }),
        ...(image && { image }),
        ...((p?.price ?? m.price) && { price: p?.price ?? m.price! }),
        ...((p?.currency ?? m.currency) && { currency: p?.currency ?? m.currency! }),
        ...((p?.colour ?? m.colour) && { colour: p?.colour ?? m.colour! }),
        ...((p?.code ?? m.code) && { code: p?.code ?? m.code! }),
      };
    }),
  );
  return out.filter((m): m is ShopMatch => !!m);
}

/* ---------- pictures ---------- */
const JUNK =
  /(?:^|[/_.-])(?:pixel|track(?:ing|er)?|beacon|open|spacer|blank|transparent|logo|logos|icon|icons|sprite|badge|social|facebook|instagram|twitter|tiktok|youtube|pinterest|app-?store|google-?play|banner|header|footer|visa|mastercard|paypal|klarna)(?:[/_.-]|$)|1x1|\.gif(?:\?|$)|\.svg(?:\?|$)/i;
export const looksLikePicture = (u: string) => {
  try {
    const x = new URL(u);
    return /^https?:$/.test(x.protocol) && !JUNK.test(x.pathname) && u.length < 1500;
  } catch {
    return false;
  }
};
/** The same picture asked for in a useful size, then as it was given. */
export function larger(u: string): string[] {
  const x = new URL(u);
  if (x.hostname === 'images.asos-media.com' && !x.search) {
    return [`${x.href}?$n_1280w$&wid=1125&fit=constrain`, u];
  }
  if (x.hostname === 'static.nike.com' && x.pathname.includes('/t_default/')) {
    return [x.href.replace('/t_default/', '/t_PDP_1728_v1/'), u];
  }
  let hit = false;
  for (const k of [...x.searchParams.keys()]) {
    if (/^(?:w|width|wid|imwidth|sw|imw)$/i.test(k) && +x.searchParams.get(k)! < 1000) {
      x.searchParams.set(k, '1200');
      hit = true;
    } else if (/^(?:h|height|hei|sh|imh)$/i.test(k)) {
      x.searchParams.delete(k);
      hit = true;
    }
  }
  const p = x.pathname
    .replace(/\/w\/\d{2,3}\//, '/w/1126/')
    .replace(/_(?:\d{2,3}x\d{0,3}|small|medium|thumb|compact)(?=\.(?:jpe?g|png|webp)$)/i, '');
  if (p !== x.pathname) {
    x.pathname = p;
    hit = true;
  }
  return hit ? [x.href, u] : [u];
}
const small = async (b: Buffer) =>
  sharp(b, { limitInputPixels: 80e6 })
    .flatten({ background: '#fff' })
    .resize(48, 60, { fit: 'fill' })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer();
/** How much of a picture is skin, and how even its edge is: a garment alone on a plain ground is worth more than a model shot. */
async function plainness(b: Buffer) {
  const d = await small(b);
  let skin = 0;
  const edge: number[][] = [[], [], []];
  for (let y = 0; y < 60; y++) {
    for (let x = 0; x < 48; x++) {
      const i = (y * 48 + x) * 3;
      const [R, G, B] = [d[i], d[i + 1], d[i + 2]];
      const cb = 128 - 0.169 * R - 0.331 * G + 0.5 * B;
      const cr = 128 + 0.5 * R - 0.419 * G - 0.081 * B;
      if (y < 26 && R > 80 && cr > 138 && cr < 172 && cb > 85 && cb < 125 && R - B > 25) {
        skin++;
      }
      if (x < 2 || y < 2 || x > 45 || y > 57) {
        edge.forEach((e, c) => e.push(d[i + c]));
      }
    }
  }
  const dev =
    edge.reduce((s, e) => {
      const m = e.reduce((a, v) => a + v, 0) / e.length;
      return s + Math.sqrt(e.reduce((a, v) => a + (v - m) ** 2, 0) / e.length);
    }, 0) / 3;
  return -(skin / (48 * 26)) * 4 - dev / 40;
}
async function download(u: string, min: number): Promise<Buffer | null> {
  for (const x of larger(u)) {
    try {
      const f = await safeFetch(x, {
        accept: 'image/avif,image/webp,image/png,image/jpeg,*/*;q=0.5',
        max: 15 * 2 ** 20,
        timeout: 12_000,
      });
      if (f.status !== 200) {
        continue;
      }
      const m = await sharp(f.body, { limitInputPixels: 80e6 }).metadata();
      const w = m.width ?? 0;
      const h = m.height ?? 0;
      if (m.format === 'svg' || w < min || h < min || w / h > 2.6 || h / w > 3.2) {
        continue;
      }
      const { channels, isOpaque } = await sharp(f.body).stats();
      if (channels.slice(0, 3).every(c => c.stdev < 3) && isOpaque) {
        continue;
      }
      return f.body; // a flat colour is a spacer
    } catch {
      /* the next address may work */
    }
  }
  return null;
}
/** Downloads the best garment picture from a list and stores it. Returns its media id, or null when none is a real picture. */
export async function shopPicture(
  r: Dresser,
  urls: string[],
  o: { /** shortest side in pixels */ min?: number; max?: number } = {},
): Promise<string | null> {
  const got = (
    await Promise.all(
      [...new Set(urls)]
        .filter(looksLikePicture)
        .slice(0, 6)
        .map(u => download(u, o.min ?? 120)),
    )
  ).filter((b): b is Buffer => !!b);
  if (!got.length) {
    return null;
  }
  const scored = await Promise.all(
    got.map(async (b, i) => ({ b, s: (await plainness(b).catch(() => -9)) - i * 0.04 })),
  );
  const best = scored.sort((a, b) => b.s - a.s)[0]; // the shop's own order breaks ties
  try {
    return (await r.media.save(best.b, 'shop', { max: o.max ?? 2000 })).id;
  } catch (e) {
    if (isAway(e)) {
      throw e;
    }
    return null;
  }
}
export interface Shown {
  photos: Pick<
    ItemPhotos,
    'shop' | 'more' | 'worn'
  > /** what the extraction needs, when the shop only has pictures of somebody wearing it */;
  lift?: { views: string[]; tint?: [number, number, number] };
}
/** The garment by itself, from all the pictures of the product. When there is none: the best one of somebody wearing it, cut to the garment, with the other views. `free`: no question to a model that costs money. */
export async function garmentPicture(
  r: Dresser,
  p: Product,
  about: About,
  o: { free?: boolean } = {},
): Promise<Shown | null> {
  const mine = picturesOf(p, about.colour);
  const urls = [
    ...new Set([
      ...mine,
      ...p.images.filter(u => !p.colours?.length || mine.includes(u)),
      ...(p.more ?? []),
    ]),
  ]
    .filter(looksLikePicture)
    .slice(0, 14);
  if (!mine.length) {
    return null;
  }
  const got: (Buffer | null)[] = urls.map(() => null);
  await each(urls.keys(), 4, async i => {
    got[i] = await download(urls[i], mine.includes(urls[i]) ? 120 : 280);
  });
  const all = got.filter(b => !!b);
  const sure = got.slice(0, mine.length).filter(b => !!b).length;
  if (!sure) {
    return null;
  }
  const c = await pick(r, all, about, sure, o.free);
  const save = async (b: Buffer, max = 2000) => (await r.media.save(b, 'shop', { max })).id;
  try {
    if (!c.worn) {
      return { photos: { shop: await save(all[c.main]) } };
    }
    const views: string[] = [];
    for (const i of c.others) {
      views.push(await save(all[i], 1400));
    }
    const crop = c.part && (await cropTo(all[c.main], c.part));
    const shop = await save(crop ?? all[c.main]);
    const full = crop && (await save(all[c.main]));
    const tint = await clothAt(all[c.main], c.cloth);
    return {
      photos: {
        shop,
        worn: 'done',
        ...((full || views.length) && { more: [...(full ? [full] : []), ...views] }),
      },
      lift: { views, ...(tint && { tint }) },
    };
  } catch (e) {
    if (isAway(e)) {
      throw e;
    }
    return null;
  }
}
/** Cuts the garment out of its shop picture. Returns what to add to the item; nothing when the result is not good enough. */
export async function cutShop(
  r: Dresser,
  shop: string,
): Promise<{ cut?: string; colour?: GarmentColour }> {
  try {
    const c = await cutout(await r.media.read(shop));
    if (!c.confident) {
      return {};
    }
    const m = await r.media.save(c.image, 'cut');
    const colour = await garmentColour(c.image).catch(() => undefined);
    return { cut: m.id, ...(colour?.metrics && { colour }) };
  } catch (e) {
    if (isAway(e)) {
      throw e;
    }
    r.log.info(
      { err: String((e as Error)?.message ?? e).slice(0, 120) },
      'no cut-out for a shop picture',
    );
    return {};
  }
}

/** The pictures of one colour of a product. Empty when the page has several colours and none of them is this one. */
export function picturesOf(p: Product, colour?: string): string[] {
  if (!colour || !p.colours?.length) {
    return p.images;
  }
  const flat = (c: string) => c.toLowerCase().replace(/[^\p{L}]/gu, '');
  const same = p.colours.filter(c => flat(c.name) === flat(colour));
  const near = p.colours.filter(c => hexOf(c.name) && hexOf(c.name) === hexOf(colour));
  const hit = same[0] ?? (near.length === 1 ? near[0] : undefined);
  return hit?.image ? [hit.image] : [];
}
/** What a product says about an item, with where each fact came from. Facts the person or a label already gave stay. */
export function toItem(
  p: Product,
  had: Partial<Item> = {},
): { item: Partial<Item>; unsure: string[] } {
  const src = { ...had.src };
  const item: Partial<Item> = { ...describe(p.name, p.colour), ...had };
  const unsure = new Set<string>();
  const weak = p.how !== 'page';
  const put = <K extends 'name' | 'brand' | 'colour' | 'comp' | 'care' | 'price' | 'code'>(
    k: K,
    v: Item[K] | undefined,
    doubt = false,
  ) => {
    if (
      v === undefined ||
      (Array.isArray(v) && !v.length) ||
      (['you', 'label', 'order', 'receipt'].includes(src[k] ?? '') && item[k])
    ) {
      return;
    }
    item[k] = v;
    src[k] = doubt ? 'guess' : 'shop';
    if (doubt) {
      unsure.add(k);
    }
  };
  put('name', p.name);
  put('brand', p.brand);
  put('colour', p.colour);
  put('comp', p.comp, p.how === 'search');
  put('care', p.care, p.how === 'search');
  put('price', p.price, p.how === 'search');
  put('code', p.code);
  if (item.type && !src.type) {
    src.type = 'shop';
  }
  if (!item.type) {
    unsure.add('type');
  }
  if (!item.colour) {
    unsure.add('colour');
  }
  if (item.price === p.price && p.currency) {
    item.currency = p.currency;
  }
  if (p.url) {
    item.url = p.url;
  }
  if (p.shop && !item.store) {
    item.store = p.shop;
  }
  if (weak && !p.brand) {
    unsure.add('brand');
  }
  if (p.sizes.length === 1 && !item.size) {
    item.size = p.sizes[0].size;
    src.size = 'shop';
  }
  if (!item.size) {
    unsure.add('size');
  }
  return { item: { ...item, src }, unsure: [...unsure] };
}
