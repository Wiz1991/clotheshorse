// Finding things worth buying, and keeping an eye on prices. Whatever a search claims, the shop's own page has the last word.
import { z } from 'zod';
import {
  DAY,
  dressy,
  gaps,
  HOUR,
  type Idea,
  isShoe,
  offSeason,
  outfits,
  pieces,
  similar,
  slot,
  styleOf,
  TYPES,
} from '../../../shared/logic.ts';
import { ideasFor } from '../../../shared/sample.ts';
import { cutOf, judge, lab, person, ruleName, toneOf, whyNotes } from '../../../shared/stylist.ts';
import type { Advice, Deal, Forecast, Item, Settings, Watch } from '../../../shared/types.ts';
import { ask, hasSearch, NOT_HERE } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import {
  codeIn,
  cutShop,
  type Product,
  picturesOf,
  readProduct,
  shopOf,
  shopPicture,
  tidyUrl,
} from '../imports/product.ts';
import { notify, unnotify } from '../notifications/notifications.ts';
import { tryFinds } from '../pictures/try-on.ts';
import { dayKey } from '../planning/calendar.ts';
import { called } from '../planning/reminders.ts';
import { freshAdvice } from '../style/stylist.ts';
import { describe, hexOf, tidySize } from '../wardrobe/garment-words.ts';

/* ---------- reading a shop page ---------- */
export const money = (n: number, c = 'GBP') => {
  try {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: c,
      minimumFractionDigits: n % 1 ? 2 : 0,
    }).format(n);
  } catch {
    return `${n} ${c}`;
  }
};
const plain = (s: string) =>
  tidySize(s)
    .toUpperCase()
    .replace(/^(EU|EUR|W)\s?(?=\d)/, '')
    .replace(/\s/g, '');
export const sameSize = (a: string, b: string) => plain(a) === plain(b);
const waist = (s: string) => /^(\d{2})(?:\/(\d{2}))?$/.exec(tidySize(s));
/** The wanted size in the list of a shop. Trousers come as 32 in one shop and as 32/32 in the next: where only waists are sold the waist decides, and somebody who wants a waist takes any length, rather one that is there. */
export function sizeAmong<T extends { size: string; inStock?: boolean }>(
  all: T[],
  size: string,
): T | undefined {
  const same = all.find(x => sameSize(x.size, size));
  const w = waist(size);
  if (same || !w) {
    return same;
  }
  if (w[2] && all.some(x => waist(x.size)?.[2])) {
    return undefined;
  }
  const fits = all.filter(x => waist(x.size)?.[1] === w[1]);
  return fits.find(x => x.inStock !== false) ?? fits[0];
}
export interface Seen {
  title: string;
  price?: number;
  currency?: string;
  was?: number;
  colour?: string;
  images: string[] /** the wanted size, or the product itself when none is wanted; undefined when the page does not say */;
  inStock?: boolean /** everything the page says */;
  product: Product;
}
const SAY = {
  blocked: 'The shop does not let Dresser read this page.',
  gone: 'The shop no longer has this page.',
  other: 'There is no single product on this page.',
  down: 'The shop did not answer.',
};
/** Read the page itself, never a search: a price from a search can be weeks old. */
export async function look(r: Dresser, url: string, size?: string): Promise<Seen> {
  const f = await readProduct(r, url, { web: false });
  if (f.state !== 'ok') {
    throw new Fail(422, f.state, SAY[f.state]);
  }
  const p = f.product;
  const one = size ? sizeAmong(p.sizes, size) : undefined;
  // a size that is missing from a full list is not for sale, a page without a list says nothing about sizes
  const inStock = !size
    ? p.inStock
    : one
      ? (one.inStock ?? (p.inStock === false ? false : undefined))
      : p.sizes.length > 1 || p.inStock === false
        ? false
        : /^one size$/i.test(size)
          ? p.inStock
          : undefined;
  return {
    title: p.name,
    price: one?.price ?? p.price,
    currency: p.currency,
    was: p.was,
    colour: p.colour,
    images: p.images,
    inStock,
    product: p,
  };
}
/** A small copy of the picture: pages of this app never load anything from a shop. */
const picture = async (r: Dresser, urls: string[]) =>
  (await shopPicture(r, urls, { max: 1000 }).catch(() => null)) ?? undefined;
const drop = (r: Dresser, d: { image?: string }) => {
  if (d.image) {
    r.media.remove(d.image).catch(() => {});
  }
};
const gone = (e: unknown) => e instanceof Fail && e.code === 'gone';

/* ---------- what to look for ---------- */
interface Want {
  item: Item;
  size?: string;
  why: string;
  gap?: string;
  replaces?: string /** why it suits this person, best first */;
  reasons: string[] /** own pieces it was thought of with */;
  with: string[];
}
/** The size to ask for: what the person set, or what they own most of. */
export function sizeFor(
  items: Item[],
  sizes: Settings['sizes'],
  i: Pick<Item, 'type'>,
): string | undefined {
  const s = slot(i);
  const set =
    Object.entries(sizes).find(([k, v]) => v && k.toLowerCase() === i.type) ??
    Object.entries(sizes).find(([k, v]) => v && k.toLowerCase() === s);
  if (set) {
    return set[1];
  }
  const most = (a: Item[]) => {
    const n = new Map<string, number>();
    for (const x of a) {
      if (x.size && x.src.size !== 'guess') {
        n.set(tidySize(x.size), (n.get(tidySize(x.size)) ?? 0) + 1);
      }
    }
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  return (
    most(items.filter(x => x.type === i.type)) ??
    (s === 'extra'
      ? undefined
      : most(items.filter(x => slot(x) === s && isShoe(x) === (s === 'shoes'))))
  );
}
const MARK = /^(replace|replace soon|buy again|buy another|wanted|look for)$/i;
const list = (a: string[]) =>
  a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
/** The own pieces an idea looks best with, without belts and scarves. The first ideas come with an outfit, the others get theirs here. */
const around = (x: Idea, items: Item[], s: Settings) => {
  const own = items.filter(i => !i.home && !i.sport);
  const o =
    x.with ??
    outfits(
      [...own, x.item],
      { ...x.best, now: Date.now(), person: person(items, s) },
      { n: 1, lock: { [slot(x.item)]: x.item } },
    )[0];
  const has = new Set(own.map(i => i.id));
  return o ? pieces(o.o).filter(i => has.has(i.id) && slot(i) !== 'extra') : [];
};
const why = (x: Idea, w: Item[]) =>
  w.length
    ? `Goes with your ${list(w.slice(0, 3).map(called))}.`
    : `Makes ${x.total} new outfits with what you own.`;
export function wants(
  items: Item[],
  settings: Settings,
  turn = 0,
  /** how the coming days feel, in °C */ feels?: number,
  /** only this one: the key of an idea, or again-<item id> */ only?: string,
  advice?: Advice,
): Want[] {
  const marked: Want[] = items
    .filter(i => i.tags?.some(t => MARK.test(t)) && (!only || only === 'again-' + i.id))
    .slice(0, 3)
    .map(i => ({
      item: { ...i, id: 'again-' + i.id },
      size: i.size ? tidySize(i.size) : sizeFor(items, settings.sizes, i),
      why: `${i.tags.some(t => /^replace/i.test(t)) ? 'To replace' : 'Another one like'} your ${called(i)}.`,
      replaces: i.id,
      reasons: [],
      with: [],
    }));
  const all = gaps({ items, settings }, ideasFor({ items, settings, advice })).ideas.sort(
    (a, b) => offSeason(a.item, feels) - offSeason(b.item, feels),
  );
  const rest = all.slice(2, 12);
  const from = rest.length ? (turn * 2) % rest.length : 0;
  const pick = [...all.slice(0, 2), ...[...rest.slice(from), ...rest.slice(0, from)].slice(0, 2)]; // the two best every time, the others in turn
  const want = (x: Idea): Want => {
    const w = around(x, items, settings);
    const said = advice?.why[x.key];
    return {
      item: x.item,
      size: sizeFor(items, settings.sizes, x.item),
      why: why(x, w),
      gap: x.key,
      reasons: [...(said ? [said] : []), ...x.why],
      with: w.map(i => i.id),
    };
  };
  if (only) {
    return [...marked, ...all.filter(x => x.key === only).map(want)].slice(0, 1);
  }
  return [...marked, ...pick.map(want)];
}
const SAID = {
  slim: /\b(slim|skinny|tapered)\b/i,
  straight: /\bstraight\b/i,
  wide: /\b(wide|relaxed|baggy|loose|barrel)\b/i,
};
/** The cut in the words shops use: "straight leg", "relaxed fit". Nothing when the name says it already. */
const cutWords = (i: Item, name: string) => {
  const c = cutOf(i);
  return !c || (SAID[c].test(name) && (slot(i) !== 'bottom' || /\b(leg|fit)\b/i.test(name)))
    ? ''
    : slot(i) === 'bottom'
      ? `${c} leg`
      : c === 'straight'
        ? 'regular fit'
        : c === 'wide'
          ? 'relaxed fit'
          : 'slim fit';
};
/** Everything that leaves this server for a search: garment, cut, colour, size, country, taste, and what the person said they never or always want. No name, measurements, age or skin colour, and no list of what is owned. */
export function searchText(w: Want[], s: Settings, items: Item[]) {
  const country = new Intl.DisplayNames(['en'], { type: 'region' }).of(s.country) ?? s.country;
  const who = s.dept === 'any' ? '' : s.dept === 'men' ? "men's " : "women's ";
  const style = styleOf(items)?.words;
  const tidy = (x: string) =>
    x
      .replace(/[^\p{L}\p{N} .,&'/-]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60);
  const line = (x: Want) => {
    const kind = TYPES[x.item.type].label.toLowerCase();
    const name = x.replaces
      ? `${kind}${x.item.texture !== 'jersey' ? `, ${x.item.texture}` : ''}`
      : x.item.name.toLowerCase();
    const cut = cutWords(x.item, name);
    return `${who}${tidy(name)}${cut ? `, ${cut}` : ''}, ${tidy(x.item.colour.toLowerCase())}${x.size ? `, size ${tidy(x.size)}` : ''}`;
  };
  const rules = (say: 'never' | 'love') =>
    (s.look?.rules ?? [])
      .filter(q => q.say === say)
      .map(q => tidy(ruleName(q).toLowerCase()))
      .filter(Boolean)
      .slice(0, 20)
      .join(', ');
  const never = rules('never');
  const love = rules('love');
  return [
    `Find offers that can be bought online right now and delivered in ${country}, priced in ${s.currency}:`,
    ...w.map((x, i) => `${i}. ${line(x)}`),
    s.budget ? `No more than ${money(s.budget, s.currency)} each.` : '',
    s.shops.length
      ? `Look first at: ${s.shops.slice(0, 12).map(tidy).filter(Boolean).join(', ')}.`
      : '',
    style ? `Taste: ${style.join(', ').toLowerCase()}.` : '',
    love ? `Prefers: ${love}.` : '',
    never ? `Avoid: ${never}.` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
const HOW =
  'You look for clothes for sale. Search the web, then list up to two offers for each numbered line, ten at most. Match the colour and the cut of the line. Prefer reduced prices and well-made things over the cheapest. Each url must be the page of one single product, copied from a search result, never a category, search or article page and never an address you made up. want is the number of the line. price is what it costs now, or null when you did not see it. Leave a line out rather than stretch it.';
const Found = z.object({
  offers: z.array(
    z.object({
      want: z.number().int(),
      title: z.string(),
      url: z.string(),
      price: z.number().nullable(),
      currency: z.string().nullable(),
    }),
  ),
});

/* ---------- what was found ---------- */
const LISTING =
  /(?:^|\/)(?:search|suche|recherche|category|categories|kategorie|collections?|brands?|sale|new-?in|shop-all|all)(?:\/|$)/i;
/** Does this address lead to one product? Asked only when the page itself stays closed. */
export function single(url: string): boolean {
  if (codeIn(url)) {
    return true;
  }
  const u = new URL(url);
  const parts = u.pathname.split('/').filter(Boolean);
  const last = parts.at(-1) ?? '';
  if (
    ['q', 'query', 'search', 's', 'k'].some(k => u.searchParams.has(k)) ||
    (LISTING.test(u.pathname) && !/\/products?\//i.test(u.pathname))
  ) {
    return false;
  }
  return parts.length > 1 || /\d/.test(last) || last.split('-').length > 3;
}
const far = (a: string, b: string) => {
  const x = lab(a);
  const y = lab(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};
/** The real product as a piece of clothing. Only what the page leaves out comes from the idea it was found for. */
export function asItem(
  want: Item,
  p: Partial<Pick<Product, 'brand' | 'colour' | 'comp'>> & { name: string },
  size?: string,
  hex?: string,
): Item {
  const d = describe(p.name, p.colour);
  const type = d.type ?? want.type;
  const now = Date.now();
  const as = d.hex ?? hex ?? want.hex;
  const i: Item = {
    id: 'find',
    type,
    name: p.name.slice(0, 120),
    brand: p.brand ?? '',
    colour: d.colour ?? (d.hex || hex ? '' : want.colour),
    hex: as,
    pattern: d.pattern ?? 'plain',
    texture: d.texture ?? want.texture,
    size: size ?? '',
    comp: p.comp ?? [],
    f: type === want.type ? dressy(want) : TYPES[type].f,
    ...(d.rain && { rain: true }),
    tags: [],
    status: 'ready',
    wears: 0,
    total: 0,
    photos: {},
    src: {},
    created: now,
    updated: now,
  };
  const cut = cutOf(i);
  return { ...i, art: { type, color: as, ...(cut && { cut }) } };
}
/** What stays with a find: enough to try it on now, and to learn from later. */
const facts = ({
  type,
  name,
  brand,
  colour,
  hex,
  pattern,
  texture,
  size,
  comp,
  f,
  rain,
  art,
}: Item): Partial<Item> => ({
  type,
  name,
  brand,
  colour,
  hex,
  pattern,
  texture,
  size,
  comp,
  f,
  ...(rain && { rain }),
  art,
});

/* ---------- a run ---------- */
const BUSY = 'deals:running';
const KEEP = 21 * DAY;
const CLOSED = ['blocked', 'other'];
const known = (r: Dresser, url: string) => r.store.known('deal:' + url);
export async function runDeals(r: Dresser, o: { manual?: boolean; only?: string } = {}) {
  const { store } = r;
  if (!hasSearch()) {
    throw new Fail(409, 'no_ai', NOT_HERE);
  }
  const mine = () => store.all('item').filter(i => i.status !== 'away');
  const worn = mine().filter(i => !i.home);
  if (!o.manual && (worn.length < 5 || worn.every(i => i.sample))) {
    return 0; // nothing to go by yet, so do not spend money
  }
  await notify(r, {
    key: BUSY,
    kind: 'job',
    title: 'Looking through the shops',
    body: 'This takes a few minutes.',
    link: '#shop',
  });
  try {
    const advice = await freshAdvice(r);
    const s = store.settings();
    const items = mine();
    const who = person(items, s);
    const turn = store.kv<number>('deals:turn') ?? 0;
    const sky = (store.kv<Forecast>('forecast')?.hours ?? []).slice(0, 14 * 24);
    const w = wants(
      items,
      s,
      turn,
      sky.length > 48 ? sky.reduce((a, h) => a + h.feels, 0) / sky.length : undefined,
      o.only,
      advice,
    );
    if (!w.length) {
      if (o.manual) {
        await notify(r, {
          key: 'deals',
          kind: 'deal',
          title: 'Nothing to look for yet',
          body: 'Add a few tops, bottoms and shoes first, so Dresser can see what is missing.',
          link: '#shop',
        });
      }
      return 0;
    }
    const listed = new Set<string>();
    const a = await ask(r, {
      what: 'deals',
      model: 'think',
      system: HOW,
      text: searchText(w, s, items),
      schema: Found,
      web: {
        maxUses: 8,
        country: s.country,
        listed: u => {
          try {
            listed.add(tidyUrl(u));
          } catch {
            /* no address */
          }
        },
      },
      maxTokens: 12_000,
    });
    const have = new Set([
      ...store.all('deal').map(d => d.url),
      ...store.all('watch').map(x => x.url),
      ...items.flatMap(i => {
        try {
          return i.url ? [tidyUrl(i.url)] : [];
        } catch {
          return [];
        }
      }),
    ]);
    const good: Deal[] = [];
    const maybe: Deal[] = [];
    const shots = new Map<string, string[]>();
    const also = new Map<string, string>();
    const from = new Map<string, Want>();
    /** The product itself must suit the person, not only the idea it was found for. Its own reasons count; those of the idea only while it is the same kind of thing in the same colour. */
    const suits = (want: Want, thing: Item): string[] | null => {
      if (slot(thing) !== slot(want.item)) {
        return null; // the search named one thing, the page sells another
      }
      if (items.some(i => i.id !== want.replaces && similar(i, thing))) {
        return null; // already owned
      }
      const v = judge(thing, who, { owned: !!want.replaces });
      if (v.no) {
        return null;
      }
      const same = thing.type === want.item.type && toneOf(thing.hex) === toneOf(want.item.hex);
      return [...new Set([...(same ? want.reasons : []), ...whyNotes(v, 2)])].slice(0, 3);
    };
    for (const f of a.offers.slice(0, 14)) {
      const want = w[f.want];
      let url: string;
      try {
        url = tidyUrl(f.url);
      } catch {
        continue;
      }
      if (!want || have.has(url) || known(r, url) || new URL(url).pathname.length < 2) {
        continue;
      }
      have.add(url); // without the address of the thing itself it is no suggestion
      const base = {
        id: id('d'),
        url,
        shop: shopOf(new URL(url).hostname).name,
        size: want.size,
        why: want.why,
        forGap: want.gap,
        with: want.with,
        state: 'new' as const,
        found: Date.now(),
        checked: Date.now(),
      };
      let p: Seen;
      try {
        p = await look(r, url, want.size);
      } catch (e) {
        // The shop is there but does not let a server read its pages, as many do. Then what the search said is all there is, and it is marked as such. A page that does not answer, or that no search result named, is no find.
        if (
          !(e instanceof Fail) ||
          !CLOSED.includes(e.code) ||
          (e.code === 'other' && !codeIn(url)) ||
          !single(url) ||
          (listed.size && !listed.has(url))
        ) {
          continue;
        }
        if (
          !f.price ||
          !(f.price > 0) ||
          f.currency?.toUpperCase() !== s.currency ||
          (s.budget && f.price > s.budget)
        ) {
          continue;
        }
        const title = f.title.replace(/\s+/g, ' ').trim().slice(0, 120);
        if (!title) {
          continue;
        }
        const thing = asItem(want.item, { name: title }, want.size);
        const reasons = suits(want, thing);
        if (reasons) {
          const d: Deal = {
            ...base,
            title,
            price: f.price,
            currency: s.currency,
            verified: false,
            item: facts(thing),
            reasons,
          };
          maybe.push(d);
          from.set(d.id, want);
        }
        continue;
      }
      const real = p.product.url;
      if (real !== url) {
        if (have.has(real) || known(r, real)) {
          continue;
        }
        have.add(real);
      } // the same thing under another address
      const price =
        p.price ?? (f.currency?.toUpperCase() === s.currency ? (f.price ?? undefined) : undefined);
      const currency = p.price === undefined ? s.currency : p.currency;
      if (
        !price ||
        currency !== s.currency ||
        (s.budget && price > s.budget) ||
        p.inStock === false
      ) {
        continue;
      }
      // several colours and no word on which one this is: the one closest to what was looked for
      const colour =
        p.colour ??
        (p.product.colours ?? [])
          .map(c => ({ name: c.name, hex: hexOf(c.name) }))
          .filter(c => c.hex)
          .sort((x, y) => far(x.hex!, want.item.hex) - far(y.hex!, want.item.hex))[0]?.name;
      const pics = colour && colour !== p.colour ? picturesOf(p.product, colour) : [];
      const images = pics.length ? pics : p.images;
      let image: string | undefined;
      let hex: string | undefined;
      if (!describe(p.title, colour).hex && images.length && (image = await picture(r, images))) {
        const c = await cutShop(r, image);
        hex = c.colour?.hex;
        if (c.cut) {
          drop(r, { image: c.cut });
        }
      } // a colour called "Moon" is measured
      const thing = asItem(want.item, { ...p.product, name: p.title, colour }, want.size, hex);
      const reasons = suits(want, thing);
      if (!reasons) {
        drop(r, { image });
        continue;
      }
      const d: Deal = {
        ...base,
        title: p.title.slice(0, 120),
        price,
        currency: s.currency,
        inStock: p.inStock,
        verified: p.price !== undefined && p.inStock === true,
        ...(p.price !== undefined && p.was && p.was > p.price && { was: p.was }),
        ...(image && { image }),
        item: facts(thing),
        reasons,
      };
      shots.set(d.id, images);
      if (real !== url) {
        also.set(d.id, real);
      }
      from.set(d.id, want);
      (d.verified ? good : maybe).push(d);
    }
    // at most five, no more than two of a kind, and unconfirmed ones only to fill up to three
    const n = new Map<Want, number>();
    const few = (d: Deal) => {
      const k = from.get(d.id)!;
      const c = n.get(k) ?? 0;
      n.set(k, c + 1);
      return c < 2;
    };
    const first = good.filter(few).slice(0, 5);
    const out = [...first, ...maybe.filter(few).slice(0, Math.max(0, 3 - first.length))];
    const now = Date.now();
    for (const d of [...good, ...maybe]) {
      if (!out.includes(d)) {
        drop(r, d);
      }
    }
    for (const d of out) {
      d.image ??= await picture(r, shots.get(d.id) ?? []);
      store.firstTime('deal:' + d.url);
      if (also.has(d.id)) {
        store.firstTime('deal:' + also.get(d.id));
      }
    }
    if (out.length) {
      store.change(() =>
        out.forEach((d, i) => store.put('deal', { ...d, found: now - i, checked: now - i * 1000 })),
      ); // newest first is how they are listed, so the surest come out on top
    }
    store.setKv('deals:turn', turn + 1);
    await tryFinds(r);
    if (out.length) {
      const sure = first.length;
      await notify(
        r,
        {
          key: `deals:${dayKey(now)}`,
          kind: 'deal',
          title: out.length === 1 ? 'One new find' : `${out.length} new finds`,
          body: list(out.slice(0, 3).map(d => `${d.title}, ${money(d.price, d.currency)}`)) + '.',
          link: '#shop',
          due: now + 7 * DAY,
        },
        { push: sure > 0 },
      );
      unnotify(r, 'deals');
    } else if (o.manual) {
      await notify(r, {
        key: 'deals',
        kind: 'deal',
        title: 'Nothing worth showing this time',
        body: 'Dresser looked and found nothing in your size that suits you and that it could confirm.',
        link: '#shop',
      });
    }
    return out.length;
  } finally {
    unnotify(r, BUSY);
  }
}
/** Once a day: is it still there, in this size, at this price? Old finds make room for new ones. Discarded ones are left alone: they are kept for good, and never read again. */
export async function recheckDeals(r: Dresser) {
  const now = Date.now();
  const end = (d: Deal) =>
    r.store.change(() => {
      drop(r, d);
      r.store.del('deal', d.id);
    });
  for (const d of r.store.all('deal')) {
    if (d.state === 'new' && (d.found ?? d.checked) < now - KEEP) {
      end(d);
    }
  }
  for (const d of r.store
    .all('deal')
    .filter(d => (d.state === 'new' || d.state === 'saved') && d.checked < now - 20 * HOUR)
    .sort((a, b) => a.checked - b.checked)
    .slice(0, 15)) {
    let p: Seen;
    try {
      p = await look(r, d.url, d.size);
    } catch (e) {
      if (gone(e) && d.state === 'new') {
        end(d);
      } else if (r.store.get('deal', d.id)) {
        r.store.put('deal', { ...r.store.need('deal', d.id), checked: now, verified: false });
      }
      continue;
    }
    const n = r.store.get('deal', d.id);
    if (!n || n.state !== d.state) {
      continue;
    }
    if (p.inStock === false && n.state === 'new') {
      end(n);
      continue;
    }
    const price = p.price !== undefined && p.currency === n.currency ? p.price : undefined;
    const next: Deal = {
      ...n,
      checked: now,
      inStock: p.inStock,
      verified: price !== undefined && p.inStock === true,
      price: price ?? n.price,
      was: price !== undefined && p.was && p.was > price ? p.was : undefined,
    };
    r.store.change(() => r.store.put('deal', next));
    if (!process.env.VITEST) {
      await new Promise(f => setTimeout(f, 1500 + Math.random() * 2500));
    }
  }
}

/** The next run: at night, at no fixed minute, so shops are not all asked at once. */
export const nextRun = (every: 'daily' | 'weekly', last: number | null, now = Date.now()) => {
  const d = new Date(
    last ? Math.max(now, last + (every === 'daily' ? 1 : 7) * DAY - 12 * HOUR) : now,
  );
  if (d.getHours() >= 2) {
    d.setDate(d.getDate() + 1);
  }
  d.setHours(2, Math.floor(Math.random() * 210), 0, 0);
  return d.getTime();
};

/* ---------- price watch ---------- */
const TRIES = 5;
const soon = (now: number) => now + (20 + Math.random() * 8) * HOUR;
/** Read the page once and say so when it got cheaper or the size is back. Needs no key. */
export async function checkWatch(r: Dresser, i: string) {
  const { store } = r;
  const w = store.get('watch', i);
  const now = Date.now();
  if (!w || w.state === 'off') {
    return;
  }
  const key = (k: string) => `watch:${i}:${k}`;
  const hush = () => {
    for (const n of store.all('notice')) {
      if (n.key.startsWith(key(''))) {
        unnotify(r, n.key);
      }
    }
  };
  let p: Seen;
  try {
    p = await look(r, w.url, w.size);
    if (p.price === undefined) {
      throw new Fail(422, 'no_price', 'There is no price on this page that Dresser can read.');
    }
  } catch (e) {
    const n = store.get('watch', i);
    if (!n || n.state === 'off') {
      return;
    }
    const fails = (n.fails ?? 0) + 1;
    const broken = fails >= TRIES;
    store.change(() =>
      store.put('watch', {
        ...n,
        fails,
        error: (e as Error).message,
        next: soon(now),
        last: now,
        state: broken ? 'broken' : n.state,
      }),
    );
    if (broken) {
      hush();
      await notify(r, {
        key: key('broken'),
        kind: 'deal',
        title: 'A price can no longer be followed',
        body: `${n.title}: ${(e as Error).message.replace(/\.$/, '')}. Dresser tried ${TRIES} times.`,
        link: '#shop',
      });
    }
    return;
  }
  const image = w.image ?? (await picture(r, p.images));
  const n = store.get('watch', i);
  if (!n || n.state === 'off') {
    if (!w.image && image) {
      drop(r, { image });
    }
    return;
  }
  const price = p.price!;
  const cur = p.currency ?? n.currency;
  const same = n.currency === undefined || n.currency === cur;
  const was = same ? n.price : undefined;
  const low = same ? n.low : undefined;
  const title = p.title.slice(0, 120) || n.title;
  const first = n.last === undefined || was === undefined;
  const next: Watch = {
    ...n,
    title,
    image,
    price,
    currency: cur,
    low: Math.min(low ?? price, price),
    prices:
      same && n.prices?.at(-1)?.price === price
        ? n.prices
        : [...(same ? (n.prices ?? []) : []), { at: now, price }].slice(-60),
    last: now,
    next: soon(now),
    state: 'on',
    error: undefined,
    fails: undefined,
    inStock: p.inStock,
  };
  store.change(() => store.put('watch', next));
  const back = n.inStock === false && p.inStock === true;
  const there = p.inStock !== false;
  const hit = n.target !== undefined && price <= n.target;
  let say: { k: string; title: string; body: string } | null = null;
  if (back) {
    say = {
      k: 'back:' + dayKey(now),
      title: n.size ? `Size ${n.size} is back` : 'Back in stock',
      body: `${title}, ${money(price, cur)}.`,
    };
  } else if (there && hit && (first || was! > n.target!)) {
    say = {
      k: 'target:' + price,
      title: `Down to ${money(price, cur)}`,
      body: `${title} is at the price you wanted${was !== undefined && was > price ? `. It was ${money(was, cur)}` : ''}.`,
    };
  } else if (
    there &&
    n.target === undefined &&
    !first &&
    low !== undefined &&
    price <= low * 0.97
  ) {
    say = {
      k: 'low:' + price,
      title: `Down to ${money(price, cur)}`,
      body: `${title} was ${money(was!, cur)}. This is the lowest since you started watching.`,
    };
  }
  if (say || !there || (was !== undefined && price > was)) {
    hush();
  }
  if (say) {
    await notify(
      r,
      {
        key: key(say.k),
        kind: 'deal',
        title: say.title,
        body: say.body,
        link: '#shop',
        due: now + 14 * DAY,
      },
      { push: true },
    );
  }
}
