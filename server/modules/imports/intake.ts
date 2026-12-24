// The way from "a link", "a code", "an order line" or "a receipt" to a draft with facts and a picture.
import { basename } from 'node:path';
import { type ParsedMail, simpleParser } from 'mailparser';
import { namesUnkept } from '../../../shared/language/garment-words.ts';
import { cap, NOT_KEPT } from '../../../shared/logic.ts';
import type { Draft, Item, ItemPhotos, PictureCall } from '../../../shared/types.ts';
import { hasAI, hasSearch } from '../../ai/language.ts';
import { hasPictures } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { apart } from '../../core/isolate.ts';
import { webUrl } from '../../core/safe-fetch.ts';
import { Fail, id } from '../../core/store.ts';
import { isAway } from '../../storage/storage.ts';
import { labelDoubts } from '../capture/draft-product.ts';
import { identify } from '../capture/identify.ts';
import { canRead, readPrint } from '../capture/ocr.ts';
import { type ProductLink, productLinkIn } from '../capture/product-link.ts';
import { isSameColour, shade } from '../capture/shade.ts';
import { rgb } from '../pictures/fidelity/colour.ts';
import { lift } from '../pictures/lift.ts';
import { colourIn, describe, hexOf, moneyIn, typeOf, unkept } from '../wardrobe/garment-words.ts';
import {
  askReceipt,
  clean,
  dateIn,
  fromText,
  type Line,
  lineItem,
  type Message,
  type Order,
  orderId,
  understand,
} from './orders.ts';
import { aloneElsewhere, findElsewhere } from './other-shops.ts';
import {
  codeIn,
  cutShop,
  garmentPicture,
  type Product,
  productFromText,
  readProduct,
  type Shown,
  shopNamed,
  shopOf,
  shopPicture,
  tidyUrl,
  toItem,
} from './product.ts';
import { codeOf } from './product-code.ts';
import { findByLabel, findProducts } from './product-finder/product-finder.agent.ts';
import { readChart } from './size-chart.ts';

export const newDraft = (
  r: Dresser,
  d: Omit<Partial<Draft>, 'id' | 'created'> & Pick<Draft, 'from'>,
): Draft => {
  const x: Draft = {
    state: 'working',
    item: {},
    unsure: [],
    ...d,
    id: id('d'),
    created: Date.now(),
  };
  r.store.change(() => r.store.put('draft', x));
  return x;
};
/** Changes a draft, or does nothing when the person has already thrown it away. */
export function patch(
  r: Dresser,
  i: string,
  p: Partial<Draft> | ((d: Draft) => Partial<Draft>),
): Draft | null {
  const d = r.store.get('draft', i);
  if (!d) {
    return null;
  }
  const n = { ...d, ...(typeof p === 'function' ? p(d) : p) };
  r.store.change(() => r.store.put('draft', n));
  return n;
}
const ready = { state: 'ready' as const, step: undefined, error: undefined };
const final = (e: unknown) => e instanceof Fail && e.code !== 'ai_down';
export const fail = (r: Dresser, i: string, error: string) =>
  patch(r, i, { state: 'failed', step: undefined, error });
const guessed = (p: Partial<Item>) =>
  Object.fromEntries(
    (['name', 'type', 'colour'] as const).filter(k => p[k]).map(k => [k, 'guess' as const]),
  );

/* ---------- links, codes, words ---------- */
/** Finds the web address in what a phone shares: "Look at this shirt https://…". */
export function linkIn(text: string): string | null {
  const m =
    /https?:\/\/[^\s<>"']+/i.exec(text)?.[0].replace(/[).,;!?]+$/, '') ??
    (/^(?:[\w-]+\.)+[a-z]{2,}\/\S*$/i.test(text.trim()) ? 'https://' + text.trim() : null);
  if (!m) {
    return null;
  }
  try {
    return tidyUrl(m);
  } catch {
    return null;
  }
}
/** The words in the path of a web address. */
const inPath = (url: string) =>
  decodeURIComponent(new URL(url).pathname)
    .split('/')
    .map(x =>
      x
        .replace(/\.html?$/, '')
        .replace(/-p\d{6,}$|\bprd\b|^\d+$|-?[A-Z]{0,2}\d{5,}.*$/g, '')
        .replace(/[-_+]+/g, ' ')
        .trim(),
    );
/** What a web address gives away by itself: the shop, the code, and often the name. */
function fromAddress(url: string): Partial<Item> {
  const u = new URL(url);
  const s = shopOf(u.hostname);
  const code = codeIn(url);
  const slug = inPath(url)
    .filter(x => typeOf(x))
    .sort((a, b) => b.length - a.length)[0];
  const name = slug && slug.length < 90 ? cap(slug) : undefined;
  const d = name ? describe(name) : {};
  return {
    ...d,
    ...(name && { name }),
    url,
    store: s.name,
    ...(s.own && { brand: s.name }),
    ...(code && { code }),
    src: {
      ...guessed({ ...d, name }),
      ...(s.own && { brand: 'shop' }),
      ...(code && { code: 'shop' }),
    },
  };
}
/** `others`: the same product at other shops, when a search has found them already. */
async function applyProduct(r: Dresser, i: string, p: Product, html?: string, others?: Product[]) {
  const d = r.store.get('draft', i);
  if (!d) {
    return;
  }
  if (unkept(p.name) && !d.item.type) {
    return void fail(r, i, NOT_KEPT);
  }
  const { item, unsure } = toItem(p, d.item);
  const doubts = labelDoubts(d, item, p, unsure);
  const notes = [...(doubts.notes ?? [])];
  if (p.how === 'search') {
    notes.push(`${p.shop} does not let this server in, so these facts come from a web search.`);
  }
  const chart =
    html && item.type && item.size
      ? await apart('chart', html, item.type, item.size, true).catch(() => null)
      : null;
  if (chart?.kind === 'garment' && !item.fit) {
    item.fit = chart.fit;
    item.src = { ...item.src, fit: 'shop' };
  }
  patch(r, i, {
    item,
    unsure: doubts.unsure,
    candidates: undefined,
    step: 'Getting the picture',
    ...(p.sizes.length > 1 && { sizes: [...new Set(p.sizes.map(s => s.size))] }),
    notes: notes.length ? notes : undefined,
  });
  const about = {
    name: item.name,
    type: item.type,
    colour: item.src?.colour === 'guess' ? undefined : item.colour,
  };
  const hasOwn = !!item.photos?.front;
  const isOtherColour =
    hasOwn && !p.colours?.length && isSameColour(about.colour, p.colour) === false;
  let got = item.photos?.shop || isOtherColour ? null : await garmentPicture(r, p, about);
  if (got?.lift && others?.length) {
    const alone = await aloneElsewhere(r, others, about);
    got = alone ? { photos: { shop: alone } } : got;
  }
  const shop = item.photos?.shop ?? got?.photos.shop;
  const now = got
    ? patch(r, i, x => ({
        item: {
          ...x.item,
          photos: {
            ...x.item.photos,
            ...got.photos,
            // the shop's picture before one's own, unless somebody is wearing it
            ...(hasOwn && !got.lift && { shown: 'shop' as const }),
          },
        },
      }))
    : r.store.get('draft', i);
  if (!now) {
    return;
  }
  if (shop && (!now.item.type || !now.item.colour)) {
    patch(r, i, { step: 'Looking at the picture' });
    const more = await identify(r, now).catch(e =>
      e instanceof Fail && e.code === 'not_kept' ? null : {},
    );
    if (!more) {
      return void fail(r, i, NOT_KEPT);
    }
    patch(r, i, more);
  }
  if (got?.lift) {
    // a photo of one's own is there to show, so nothing has to be made
    takeOff(r, i, got, hasOwn ? 'done' : 'busy', !!others);
  } else if (shop) {
    patch(r, i, { step: 'Cutting out the picture' });
    r.jobs.add('draft.cut', { draft: i, shop });
  } else {
    patch(r, i, ready);
  }
}
/** Job draft.link: a product link, a code from a tag, words, or the text of a shop page. */
export async function runLink(
  r: Dresser,
  { id: i, text }: { id: string; text: string },
): Promise<void> {
  const d = r.store.get('draft', i);
  if (!d) {
    return;
  }
  const url = linkIn(text);
  const long = text.length > 300 || text.trim().split('\n').length > 4;
  if (!url && !long && namesUnkept(text)) {
    return void fail(r, i, NOT_KEPT);
  }
  if (long) {
    // the page itself, copied by hand because the shop keeps servers out
    patch(r, i, { step: 'Reading the text' });
    const known = url ?? d.item.url;
    const { product, sure } = await productFromText(r, text, known);
    if (!product) {
      return void fail(
        r,
        i,
        'No product was found in that text. Copy the part of the page with the name, price and composition.',
      );
    }
    await applyProduct(r, i, { ...product, url: known ?? '' });
    if (!sure) {
      patch(r, i, x => ({ unsure: [...new Set([...x.unsure, 'name', 'type', 'price'])] }));
    }
    return void patch(r, i, x => {
      if (!x.item.type || !x.item.size) {
        return {};
      }
      const c = readChart(text, x.item.type, x.item.size);
      return c.kind === 'garment' && !x.item.fit
        ? { item: { ...x.item, fit: c.fit, src: { ...x.item.src, fit: 'shop' } } }
        : {};
    });
  }
  const labelLink = productLinkIn(text);
  if (labelLink) {
    return runLabelLink(r, i, labelLink);
  }
  if (url) {
    patch(r, i, x => ({
      step: `Opening ${shopOf(new URL(url).hostname).name}`,
      item: {
        ...fromAddress(url),
        ...x.item,
        url,
        src: { ...fromAddress(url).src, ...x.item.src },
      },
    }));
    const f = await readProduct(r, url);
    if (f.state === 'ok') {
      return applyProduct(r, i, clear(r, i, f.product), f.html);
    }
    // the address alone may be enough to start with; the person fills in the rest
    const x = r.store.get('draft', i);
    if (!x) {
      return;
    }
    if (!x.item.type && inPath(url).some(unkept)) {
      return void fail(r, i, NOT_KEPT);
    }
    if (f.state === 'blocked' && x.item.name) {
      return void patch(r, i, {
        ...ready,
        notes: [f.message],
        unsure: ['name', 'type', 'colour', 'size'].filter(
          k => x.item.src?.[k as 'name'] === 'guess' || !x.item[k as 'name'],
        ),
      });
    }
    return void fail(r, i, f.message);
  }
  const { country } = r.store.settings();
  const code = codeOf(text, country);
  const tint = code && text.length > code.code.length + 3 ? colourIn(text) : null; // "Uniqlo 450531 navy"
  if (code) {
    patch(r, i, x => ({
      step: code.shop ? `Looking it up at ${code.shop}` : 'Looking up the barcode',
      item: {
        ...(tint && { colour: cap(tint) }),
        ...x.item,
        code: code.code,
        src: { ...(tint && { colour: 'you' as const }), ...x.item.src, code: 'label' },
      },
    }));
    for (const u of code.urls) {
      const f = await readProduct(r, u, { web: false }).catch(() => null);
      if (
        f?.state === 'ok' &&
        f.product.url.replace(/\W/g, '').includes(code.code.replace(/\W/g, ''))
      ) {
        return applyProduct(r, i, f.product, f.html);
      }
    }
  } else {
    patch(r, i, { step: `Searching for "${text.trim().slice(0, 40)}"` });
  }
  if (!hasSearch()) {
    return void fail(
      r,
      i,
      code
        ? `${code.shop ?? 'The shop'} could not be asked about ${code.code} directly. Paste the link of the product page.`
        : 'Searching by name is not set up on this server. Paste the link of the product page.',
    );
  }
  const found = await findProducts(r, text, code);
  if (!found.length) {
    return void fail(
      r,
      i,
      code
        ? `Nothing was found for ${code.code}. It may no longer be sold. Take a photo of it instead.`
        : 'Nothing was found. Add the shop or the colour, or paste a link.',
    );
  }
  patch(r, i, { ...ready, candidates: found, unsure: ['name', 'type', 'colour', 'size'] });
}
/** The QR code of a care label. Some brands show the product behind it, others a page about recycling, so the number inside is searched for as well. */
async function runLabelLink(r: Dresser, draft: string, link: ProductLink): Promise<void> {
  const { ean, site, url } = link;
  patch(r, draft, d => ({
    step: 'Looking up the label',
    item: { ...d.item, code: ean, src: { ...d.item.src, code: 'label' } },
  }));
  const page = await readProduct(r, url, { web: false }).catch(() => null);
  if (page?.state === 'ok') {
    return applyProduct(r, draft, page.product, page.html);
  }
  const { exact, others, maybe } = hasSearch()
    ? await findByLabel(r, { ean, ...(site && { site }) })
    : { exact: undefined, others: [], maybe: [] };
  if (exact) {
    return applyProduct(r, draft, exact, undefined, others);
  }
  if (maybe.length) {
    const unsure = ['name', 'type', 'colour', 'size'];
    return void patch(r, draft, { ...ready, candidates: maybe, unsure });
  }
  fail(r, draft, 'This code leads to no product. Take a photo of the whole label instead.');
}
/** Guesses made from the address give way to what the page says. */
function clear(r: Dresser, i: string, p: Product): Product {
  patch(r, i, d => {
    const src = { ...d.item.src };
    const item: Partial<Item> = { ...d.item };
    for (const k of ['name', 'type', 'colour'] as const) {
      if (src[k] === 'guess') {
        delete item[k];
        delete src[k];
      }
    }
    if (!src.colour) {
      delete item.hex;
    }
    delete item.pattern;
    delete item.texture;
    return { item: { ...item, src } };
  });
  return p;
}

/** The shop only shows it on somebody. The draft is ready with that picture; the garment by itself follows when it is made, now or once it is kept. */
function takeOff(
  r: Dresser,
  i: string,
  got: Shown,
  worn: 'busy' | 'later' | 'done',
  searched = false,
) {
  const can = hasPictures();
  const { shop } = got.photos;
  const { views, tint } = got.lift!;
  const hex =
    tint &&
    '#' +
      rgb(tint)
        .map(c => c.toString(16).padStart(2, '0'))
        .join('');
  patch(r, i, d => ({
    ...ready,
    item: {
      ...d.item,
      photos: { ...d.item.photos, worn: can ? worn : 'done' },
      ...(hex && { hex: shade(d.item.colour, { hex, name: '' }).hex }),
    },
  }));
  if (can && worn === 'busy') {
    r.jobs.add('draft.lift', { shop, views, tint, searched }, { key: 'lift:' + shop });
  }
}
/** Whoever has this shop picture now: the draft, or the garment it has become. */
const holder = (r: Dresser, shop: string) => {
  const d = r.store.all('draft').find(d => d.item.photos?.shop === shop);
  const i = d ? undefined : r.store.all('item').find(i => i.photos.shop === shop);
  return d
    ? {
        id: d.id,
        item: d.item,
        set: (p: Partial<ItemPhotos>, notes?: string[]) =>
          void patch(r, d.id, x => ({
            item: { ...x.item, photos: { ...x.item.photos, ...p } },
            ...(notes && { notes: [...(x.notes ?? []), ...notes] }),
          })),
      }
    : i
      ? {
          id: i.id,
          item: i as Partial<Item>,
          set: (p: Partial<ItemPhotos>) =>
            void r.store.change(() => {
              const n = r.store.get('item', i.id);
              if (n) {
                r.store.put('item', { ...n, photos: { ...n.photos, ...p }, updated: Date.now() });
              }
            }),
        }
      : null;
};
export interface LiftJob {
  shop: string;
  views?: string[];
  tint?: [number, number, number];
  /** other shops were looked at already */
  searched?: boolean;
}
/** Job draft.lift: a picture of only the garment, from another shop, or else made from the shop's pictures of somebody wearing it. What was ordered is written down, so a restart does not pay twice. */
export async function runLift(
  r: Dresser,
  { shop, views, tint, searched }: LiftJob,
  stopping: () => boolean,
): Promise<void> {
  const h = holder(r, shop);
  const key = 'lift:' + shop;
  if (!h) {
    return void r.store.change(() => {
      r.store.setKv(key, null);
      r.store.setKv(foundFor(shop), null);
    });
  }
  const type = h.item.type;
  if (!type) {
    return h.set({ worn: 'done' });
  }
  if (!searched && !r.store.kv(key) && (await useOtherShop(r, shop, h.item))) {
    return;
  }
  const shots: Buffer[] = [];
  for (const m of [shop, ...(views ?? h.item.photos?.more ?? [])].slice(0, 4)) {
    if (r.media.row(m)) {
      shots.push(await r.media.read(m));
    }
  }
  const calls = () => r.store.kv<PictureCall[]>(key) ?? [];
  const got = await lift(r, { ...h.item, type }, shots, {
    key: 'lift',
    tint,
    book: {
      calls,
      save: c =>
        r.store.setKv(key, [
          ...calls().filter(x => x.key !== c.key || (x.state === 'failed' && x.at !== c.at)),
          c,
        ]),
      alive: () => !!holder(r, shop),
      stopping,
    },
  });
  const now = holder(r, shop);
  r.store.change(() => {
    r.store.setKv(key, null);
    now?.set({ worn: 'done', ...(got && { flat: got.media }) }, got ? undefined : [NOT_ALONE]);
  });
}
const foundFor = (shop: string) => 'elsewhere:' + shop;
/** What the search found is written down, so that a picture that can't be stored yet does not pay for it again. */
async function otherPicture(r: Dresser, shop: string, item: Partial<Item>) {
  let found = r.store.kv<Product[]>(foundFor(shop));
  if (!found) {
    found = await findElsewhere(r, item);
    r.store.setKv(foundFor(shop), found);
  }
  return aloneElsewhere(r, found, item);
}
/** Puts the picture of another shop in the place of the one with somebody in it. */
async function useOtherShop(r: Dresser, shop: string, item: Partial<Item>): Promise<boolean> {
  if (!hasSearch()) {
    return false;
  }
  const alone = await otherPicture(r, shop, item).catch(e => {
    if (isAway(e)) {
      throw e;
    }
    r.log.info({ code: e?.code }, 'other shops not looked at');
    return null;
  });
  r.store.setKv(foundFor(shop), null);
  const now = alone && holder(r, shop);
  if (!now) {
    return false;
  }
  const more = [...(now.item.photos?.more ?? []), shop];
  now.set({ shop: alone, more, worn: undefined });
  r.jobs.add('draft.cut', { draft: now.id, shop: alone });
  return true;
}
export const NOT_ALONE =
  'No good picture of the clothing alone could be made, so this is the shop photo.';
export const liftDead = (r: Dresser, { shop }: LiftJob) => {
  r.store.setKv('lift:' + shop, null);
  r.store.setKv(foundFor(shop), null);
  holder(r, shop)?.set({ worn: 'done' }, [NOT_ALONE]);
};
/** Job draft.cut: the garment without its background. The draft may have become an item in the meantime. */
export async function runCut(r: Dresser, { draft, shop }: { draft: string; shop: string }) {
  if (!r.media.row(shop)) {
    return void patch(r, draft, ready);
  }
  const { cut, colour } = await cutShop(r, shop);
  const it = r.store.all('item').find(x => x.photos.shop === shop);
  const add = <T extends Partial<Item>>(x: T): T => {
    const known = !!x.colour && x.src?.colour !== 'guess';
    const tone = colour && shade(known ? x.colour : undefined, colour);
    return {
      ...x,
      ...(cut && { photos: { ...x.photos, cut } }),
      ...(colour &&
        tone && {
          hex: tone.hex,
          ...(!known && { colour: cap(colour.name), src: { ...x.src, colour: 'photo' as const } }),
          ...(tone.fits &&
            colour.pattern &&
            (!x.pattern || x.pattern === 'plain') && { pattern: colour.pattern }),
        }),
    };
  };
  if (r.store.get('draft', draft)) {
    patch(r, draft, d => ({ ...(d.state === 'working' ? ready : {}), item: add(d.item) }));
  } else if (it && !it.photos.cut && cut) {
    r.store.change(() => r.store.put('item', { ...add(it), updated: Date.now() }));
  }
}

/* ---------- order lines ---------- */
const flat = (s = '') => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
export const lineKey = (l: Pick<Line, 'name' | 'size'>) => `${flat(l.name)}|${flat(l.size)}`;
const sameThing = (a: Partial<Item>, l: Line, shop: string) =>
  a.store === shop &&
  ((!!l.code && flat(a.code) === flat(l.code) && (!l.size || a.size === l.size)) ||
    (flat(a.name) === flat(l.name) && (a.size ?? '') === (l.size ?? '')));
export const matching = (r: Dresser, l: Line, shop: string) => ({
  drafts: r.store.all('draft').filter(d => sameThing(d.item, l, shop)),
  items: r.store.all('item').filter(i => sameThing(i, l, shop)),
});
const MOST = 100; // pieces from one message or receipt: more is a mistake or a prank
/** One draft for each piece bought, never the same piece twice. Returns the new ones. */
export function addLines(
  r: Dresser,
  o: Pick<Order, 'shop' | 'id' | 'at' | 'lines'>,
  how: {
    from: 'mail' | 'receipt';
    skip?: (l: Line) => boolean;
    doubt?: boolean;
    pics?: Map<string, string>;
  },
): Draft[] {
  const { currency } = r.store.settings();
  const out: Draft[] = [];
  const count = new Map<string, number>();
  for (const l of o.lines) {
    for (let q = 0; q < l.qty; q++) {
      if (out.length >= MOST) {
        return out;
      }
      const k = lineKey(l);
      const n = count.get(k) ?? 0;
      count.set(k, n + 1);
      if (how.skip?.(l)) {
        continue;
      }
      // without an order number the same thing in the same shop within six weeks is the same purchase
      if (!o.id && n === 0) {
        const near = (t?: number) => t !== undefined && Math.abs(t - o.at) < 45 * 864e5;
        const m = matching(r, l, o.shop);
        if (m.drafts.some(d => near(d.orderedAt)) || m.items.some(i => near(i.bought))) {
          continue;
        }
      }
      r.store.change(() => {
        if (
          !r.store.firstTime(`line:${flat(o.shop)}:${o.id ?? Math.floor(o.at / 864e5)}:${k}:${n}`)
        ) {
          return;
        }
        const { item, unsure } = lineItem(l, {
          shop: o.shop,
          at: o.at,
          currency,
          from: how.from === 'mail' ? 'order' : 'receipt',
        });
        const twin = matching(r, l, o.shop).items.find(
          i => !o.at || !i.bought || Math.abs(i.bought - o.at) > 864e5,
        );
        const pic = l.image && how.pics?.get(l.image);
        if (how.doubt) {
          for (const x of ['name', 'type', 'size', 'colour', 'price'] as const) {
            if (!unsure.includes(x)) {
              unsure.push(x);
            }
            if (item.src?.[x]) {
              item.src[x] = 'guess';
            }
          }
        }
        const d: Draft = {
          id: id('d'),
          from: how.from,
          state: 'working',
          step: 'Getting the picture',
          item: { ...item, ...(pic && { photos: { shop: pic } }) },
          unsure,
          orderedAt: o.at,
          created: Date.now(),
          ...(o.id && { orderId: o.id }),
          ...(twin && {
            notes: [`You may already have this: ${twin.name}${twin.size ? `, ${twin.size}` : ''}.`],
          }),
        };
        r.store.put('draft', d);
        out.push(d);
        r.jobs.add('draft.shop', {
          id: d.id,
          image: l.image && /^https?:/i.test(l.image) ? l.image : undefined,
          url: l.url,
        });
      });
    }
  }
  return out;
}
const shut = new Map<string, number>(); // shops that turned this server away today
/** Job draft.shop: picture and facts for an order line. Never pays: only pages the shop lets a server read. */
/** False when a page is clearly about something else, because a shop has given the code to another product or the email named the wrong one. */
export function sameGarment(item: Pick<Partial<Item>, 'name' | 'type'>, title: string): boolean {
  const t = typeOf(title);
  const words = (s = ''): string[] => s.toLowerCase().match(/\p{L}{4,}/gu) ?? [];
  return (
    !t || !item.type || t === item.type || words(title).some(w => words(item.name).includes(w))
  );
}
export async function runShop(
  r: Dresser,
  { id: i, image, url }: { id: string; image?: string; url?: string },
) {
  let taken: Shown | undefined;
  let d: Draft | null | undefined = r.store.get('draft', i);
  if (!d) {
    return;
  }
  if (!d.item.photos?.shop && image) {
    const shop = await shopPicture(r, [image], { min: 60 });
    if (shop) {
      d = patch(r, i, x => ({ item: { ...x.item, photos: { ...x.item.photos, shop } } }));
    }
    if (!d) {
      return;
    }
  }
  const code = d.item.code ? codeOf(d.item.code, r.store.settings().country) : null;
  const own = shopNamed(d.item.store ?? '')?.[0];
  const direct =
    url && /^https?:/i.test(url) && codeIn(url) && shopOf(webUrl(url).hostname).name === own
      ? [url]
      : code && code.shop === own
        ? code.urls
        : [];
  for (const u of direct.slice(0, 1)) {
    const host = new URL(u).hostname;
    if (Date.now() - (shut.get(host) ?? 0) < 864e5) {
      continue;
    }
    const f = await readProduct(r, u, { web: false }).catch(() => null);
    if (f?.state === 'blocked') {
      shut.set(host, Date.now());
    }
    if (f?.state !== 'ok') {
      continue;
    }
    const p = f.product;
    if (!sameGarment(d.item, p.name)) {
      continue;
    }
    const near = (a?: string, b?: string) => !a || !b || hexOf(a) === hexOf(b);
    const { item } = toItem({ ...p, colour: d.item.colour ? undefined : p.colour }, d.item);
    const got =
      item.photos?.shop || !near(p.colour, d.item.colour)
        ? null
        : await garmentPicture(
            r,
            p,
            { name: d.item.name, type: d.item.type, colour: d.item.colour },
            { free: true },
          );
    const shop = got?.photos.shop;
    const chart =
      f.html && item.type && item.size
        ? await apart('chart', f.html, item.type, item.size, true).catch(() => null)
        : null;
    if (got) {
      taken = got;
    }
    d = patch(r, i, x => ({
      item: {
        ...item,
        ...x.item,
        comp: item.comp,
        care: item.care,
        url: item.url,
        ...(shop && { photos: { ...x.item.photos, ...got!.photos } }),
        ...(chart?.kind === 'garment' && { fit: chart.fit }),
        src: {
          ...item.src,
          ...x.item.src,
          ...(chart?.kind === 'garment' && { fit: 'shop' as const }),
        },
      },
    }));
    if (!d) {
      return;
    }
  }
  const shop = d.item.photos?.shop;
  if (shop && !d.item.type) {
    const more = await identify(r, d).catch(e =>
      e instanceof Fail && e.code === 'not_kept' ? null : {},
    );
    if (!more) {
      return void r.store.change(() => r.store.del('draft', i));
    }
    patch(r, i, more);
  } // socks in an order are left out without a word
  if (taken?.lift) {
    return takeOff(r, i, taken, 'later');
  }
  patch(r, i, ready);
  if (shop) {
    r.jobs.add('draft.cut', { draft: i, shop });
  }
}

/* ---------- mail and receipts ---------- */
export const parseMail = (b: Buffer) =>
  simpleParser(b, { skipImageLinks: true, skipTextToHtml: true });
export const toMessage = (m: ParsedMail): Message => ({
  from: m.from?.value[0]?.address ?? '',
  name: m.from?.value[0]?.name || undefined,
  subject: (m.subject ?? '').slice(0, 300),
  date: m.date && +m.date > 0 && +m.date < Date.now() + 864e5 ? +m.date : Date.now(),
  html: m.html ? m.html.slice(0, 3e6) : undefined,
  text: (m.text ?? '').slice(0, 200_000),
});
/** Pictures that travelled inside the message, saved for the lines that show them. */
export async function inside(
  r: Dresser,
  m: ParsedMail,
  lines: Line[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const l of lines) {
    const c = /^cid:(.+)$/i.exec(l.image ?? '')?.[1];
    const a = c && m.attachments.find(x => x.cid === c || x.contentId === `<${c}>`);
    if (a && a.contentType.startsWith('image/') && !out.has(l.image!)) {
      try {
        out.set(l.image!, (await r.media.save(a.content, 'shop', { max: 2000 })).id);
      } catch (e) {
        if (isAway(e)) {
          throw e; /* else it was not a picture after all */
        }
      }
    }
  }
  return out;
}
/** The words in a PDF. Empty for a scan. */
export const pdfText = (b: Buffer): Promise<string> => apart('pdf', new Uint8Array(b));
/** An order from a message, looking into an attached PDF when the message itself lists nothing. */
export async function orderIn(r: Dresser, m: ParsedMail): Promise<Order> {
  const msg = toMessage(m);
  const o = await understand(r, msg);
  if (o.kind !== 'order' || o.lines.length) {
    return o;
  }
  for (const a of m.attachments
    .filter(a => a.contentType === 'application/pdf' && a.size < 10e6)
    .slice(0, 3)) {
    const t = await pdfText(a.content).catch(() => '');
    const lines = t ? receiptLines(t, r.store.settings().currency, o.shop) : [];
    if (lines.length) {
      return { ...o, lines, id: o.id ?? orderId(t) };
    }
  }
  return o;
}
/** Tills print prices without a currency sign, at the end of the line. */
export function receiptLines(text: string, currency: string, shop = ''): Line[] {
  const cur = moneyIn(text)[0]?.currency ?? currency;
  return clean(
    fromText(
      text
        .replace(/[^\S\n]{4,}/g, x => (x.includes('\t') ? '\t' : '   '))
        .split('\n')
        .map(l =>
          moneyIn(l).length
            ? l
            : l.replace(/(?<![\d.,/])(\d{1,4}[.,]\d{2})\s*[A-Z*]{0,2}\s*$/, `$1 ${cur}`),
        )
        .join('\n'),
    ),
    shop,
  );
}

/** `path`: its name in the inbox. Earlier versions wrote a whole path there, so only the end of it counts. */
export interface Upload {
  name: string;
  path: string;
  type: 'pdf' | 'mail';
}
const inbox = (r: Dresser, f: Pick<Upload, 'path'>) => r.media.file('inbox/' + basename(f.path));
export async function keep(
  r: Dresser,
  b: Buffer,
  name: string,
  type: Upload['type'],
): Promise<Upload> {
  const f = { name, path: id('f') + (type === 'pdf' ? '.pdf' : '.eml'), type };
  await r.media.files.put(inbox(r, f), b);
  return f;
}
export const forget = (r: Dresser, files: Upload[] = []) =>
  r.media.files.remove(files.map(f => inbox(r, f)));
/** Job draft.receipt: pictures (parts of one receipt), a PDF, a saved email or text. The draft that stands for the receipt gives way to one draft per garment. */
export async function runReceipt(
  r: Dresser,
  {
    id: i,
    media = [],
    files = [],
    text,
  }: { id: string; media?: string[]; files?: Upload[]; text?: string },
) {
  if (!r.store.get('draft', i)) {
    return void (await forget(r, files));
  }
  const { country, currency } = r.store.settings();
  const smart = hasAI();
  const made: Draft[] = [];
  let seen = false;
  let why = '';
  const top = (t: string) =>
    t
      .split('\n')
      .slice(0, 5)
      .map(l =>
        shopNamed(
          cap(
            l
              .trim()
              .toLowerCase()
              .replace(/\s+(?:plc|ltd|limited|gmbh|retail)\b.*$/, ''),
          ),
        ),
      )
      .find(Boolean)?.[0];
  const shopIn = (t: string) =>
    top(t) ?? shopNamed(t.slice(0, 600))?.[0] ?? shopNamed(t)?.[0] ?? '';
  const words = async (t: string, doubt: boolean, pdf?: Buffer) => {
    let shop = shopIn(t);
    const rules = receiptLines(t, currency, shop);
    const good =
      !doubt &&
      rules.length > 0 &&
      rules.every(l => typeOf(l.name) && l.price !== undefined && l.size);
    let lines = rules;
    let at = dateIn(t);
    let sure = good;
    if (!good && smart) {
      try {
        const a = await askReceipt(r, {
          text: t,
          ...(pdf && !t.trim() && { pdfs: [pdf], text: undefined }),
        });
        if (a.said.kind === 'return' || a.said.kind === 'cancel') {
          return void (why = 'That is a return, so nothing was added.');
        }
        lines = a.lines;
        at ??= a.at;
        shop ||= a.said.shop ?? '';
        sure = true;
      } catch (e) {
        if (!final(e)) {
          throw e;
        }
        why = (e as Fail).message;
      }
    }
    if (!lines.length && t.split('\n').some(l => unkept(l.replace(/[\d.,€£$]+/g, ' ')))) {
      why ||= NOT_KEPT;
    }
    seen ||= lines.length > 0;
    made.push(
      ...addLines(
        r,
        { shop, id: orderId(t), at: at ?? Date.now(), lines },
        { from: 'receipt', doubt: !sure },
      ),
    );
  };
  if (text?.trim()) {
    patch(r, i, { step: 'Reading the text' });
    await words(text, false);
  }
  for (const f of files) {
    const b = await r.media.files.get(inbox(r, f));
    if (!b) {
      continue;
    }
    patch(r, i, { step: `Reading ${f.name}` });
    if (f.type === 'mail') {
      const m = await parseMail(b);
      const o = await orderIn(r, m);
      if (o.kind === 'return' || o.kind === 'cancel') {
        why = 'That email is about a return, so nothing was added.';
        continue;
      }
      seen ||= o.lines.length > 0;
      if (o.lines.length) {
        made.push(...addLines(r, o, { from: 'mail', pics: await inside(r, m, o.lines) }));
      } else {
        await words(`${m.subject ?? ''}\n${m.text ?? ''}`, false);
      }
    } else {
      const t = await pdfText(b).catch(() => '');
      if (t.replace(/\s/g, '').length > 40) {
        await words(t, false);
      } else if (smart) {
        await words('', true, b);
      } else {
        why = 'That PDF is a scan without text. Take a photo of the receipt instead.';
      }
    }
  }
  if (media.length) {
    patch(r, i, {
      step: media.length > 1 ? `Reading ${media.length} pictures` : 'Reading the picture',
    });
    const pics = await Promise.all(media.map(m => r.media.read(m)));
    let done = false;
    if (smart) {
      try {
        const a = await askReceipt(r, { images: pics });
        done = true;
        seen ||= a.lines.length > 0;
        made.push(
          ...addLines(
            r,
            {
              shop: shopNamed(a.said.shop ?? '')?.[0] ?? a.said.shop ?? '',
              id: a.said.orderId?.toUpperCase() ?? undefined,
              at: a.at ?? Date.now(),
              lines: a.lines,
            },
            { from: 'receipt' },
          ),
        );
      } catch (e) {
        if (!final(e)) {
          throw e;
        }
        why = (e as Fail).message;
      }
    }
    if (!done) {
      if (!canRead()) {
        why ||= 'Pictures cannot be read on this server. Paste the text of the receipt instead.';
      } else {
        const t = await readPrint(pics, country);
        const l = receiptLines(t, currency, shopIn(t));
        seen ||= l.length > 0;
        made.push(
          ...addLines(
            r,
            { shop: shopIn(t), id: orderId(t), at: dateIn(t) ?? Date.now(), lines: l },
            { from: 'receipt', doubt: true },
          ),
        );
      }
    }
    // the receipt itself stays with its garments, as proof of purchase
    for (const d of made) {
      patch(r, d.id, x => ({
        item: {
          ...x.item,
          photos: { ...x.item.photos, more: [...(x.item.photos?.more ?? []), ...media] },
        },
      }));
    }
  }
  await forget(r, files).catch(e =>
    r.log.error(e),
  ) /* what was read must not be read again because of this */;
  if (made.length) {
    return void r.store.change(() => r.store.del('draft', i));
  }
  fail(
    r,
    i,
    seen
      ? 'Everything on it is already here.'
      : why || 'No clothes were found on it. Try a sharper picture, or paste the text.',
  );
}
/** Shop, receipt and cut-out pictures that no draft, garment, deal or undo step points to any more. */
export async function tidyMedia(r: Dresser, now = Date.now()) {
  const old = r.media.old(now - 864e5, ['shop', 'receipt', 'cut']);
  if (!old.length) {
    return;
  }
  const used = r.store.mentions([], now);
  for (const i of old) {
    if (!used.includes(i)) {
      await r.media.remove(i);
    }
  }
}
/** Uploads whose job was taken back. A job that still wants one gives up after a day. */
export async function tidyInbox(r: Dresser, now = Date.now()) {
  const late = (await r.media.files.list(r.media.file('inbox/')))
    .filter(o => o.at < now - 2 * 864e5)
    .map(o => o.key);
  if (late.length) {
    await r.media.files.remove(late);
  }
}
