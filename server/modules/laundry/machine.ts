// The washing machine and the dryer: what they are, their manuals, and their programmes read from those manuals.
// A wrong figure can ruin clothes, so the manual is read twice on its own, both readings are compared, and every figure is looked up on the page it is said to come from.
// Where they differ the gentler figure counts and the person is asked to check it.
import { load } from 'cheerio';
import { z } from 'zod';
import type {
  Action,
  Dryness,
  Fabric,
  Machine,
  Programme,
  Settings,
} from '../../../shared/types.ts';
import { ask, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { apart } from '../../core/isolate.ts';
import { safeFetch } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';

const MB = 1024 * 1024;
const BIG = 60 * MB;
export const FABRICS = [
  'cotton',
  'synthetic',
  'mixed',
  'delicate',
  'wool',
  'silk',
  'denim',
  'dark',
  'shirts',
  'sport',
  'outdoor',
  'down',
  'towels',
  'hand',
] as const satisfies Fabric[];
/** 'machine' washes, and may dry as well. 'dryer' is one that stands beside it. */
export type Which = 'machine' | 'dryer';
const CALLED: Record<Which, string> = { machine: 'washing machine', dryer: 'tumble dryer' };
/** Where the manual is kept, and where one waits that was sent and not read yet. */
export const manualFile = (r: Dresser, of: Which = 'machine') =>
    r.media.file(of === 'dryer' ? 'manual-dryer.pdf' : 'manual.pdf'),
  manualNew = (r: Dresser, of: Which = 'machine') =>
    r.media.file(of === 'dryer' ? 'manual-dryer-new.pdf' : 'manual-new.pdf');
export const machine = (r: Dresser, of: Which = 'machine') => r.store.kv<Machine>(of);
const canDry = (m?: Machine | null) => !!m?.programmes.some(p => p.use === 'dry');
/** Puts a machine on file, inside a change. When it is the first that dries, an old "no dryer" no longer holds. */
export function putMachine(r: Dresser, of: Which, m: Machine | null) {
  const dried = canDry(machine(r, of));
  r.store.setKv(of, m);
  if (!dried && canDry(m) && r.store.kv<Partial<Settings>>('settings')?.dryer === false) {
    r.store.setSettings({ dryer: undefined });
  }
}
/** Changes what is on file. Does nothing when the machine was taken away meanwhile. */
export function patchMachine(r: Dresser, of: Which, p: Partial<Machine>) {
  const m = machine(r, of);
  if (m) {
    r.store.change(() => putMachine(r, of, { ...m, ...p }));
  }
}

/* ---------- which machine ---------- */
const Plate = z.object({
  brand: z.string().max(60).nullable(),
  model: z.string().max(80).nullable(),
  kg: z.number().nullable(),
  washer: z.boolean(),
});
/** Brand and model from a photo of the type plate or the front. */
export async function identify(r: Dresser, photos: Buffer[], of: Which = 'machine') {
  const a = await ask(r, {
    what: 'machine',
    images: photos,
    schema: Plate,
    text: `These photos show a ${CALLED[of]} or its type plate. Give the brand and the exact model number as printed.
- The plate is usually inside the door or on its frame. The model may be called Model, Mod., Type, E-Nr., PNC or Art. No. Take the one a shop would use, such as WX840-T2, not the serial number (S/N, FD).
- kg: the largest load, when it is printed.
- washer: false when this is not a ${of === 'dryer' ? 'tumble dryer' : 'washing machine or washer-dryer'}.
- null for whatever cannot be read. One wrong character finds the wrong manual, so do not guess.`,
  });
  if (!a.washer && !a.model) {
    throw new Fail(422, 'no_machine', `No ${CALLED[of]} in this photo`);
  }
  if (!a.model) {
    throw new Fail(422, 'no_model', 'No model number in this photo');
  }
  return {
    brand: a.brand ?? '',
    model: a.model,
    ...(a.kg && a.kg > 2 && a.kg < 30 && { kg: a.kg }),
  };
}

/* ---------- the manual ---------- */
const Manuals = z.object({
  manuals: z
    .array(
      z.object({
        title: z.string().max(200),
        url: z.string().max(2000),
        exact: z.boolean(),
        language: z.string().max(40).nullable(),
      }),
    )
    .max(8),
  series: z.boolean(),
  models: z.array(z.string().max(60)).max(60),
});
const MOST_MODELS = 8;
export interface FoundManuals {
  manuals: { title: string; url: string; exact: boolean }[];
  /** Exact models to choose from, when what was typed is a whole series: "PerfectCare 600". Empty when it is one model. */
  models: string[];
}
const flat = (s: string) =>
  s
    .toUpperCase()
    .normalize('NFKD')
    .replace(/[^A-Z0-9]/g, '');
/** Looks for the manual on the web. Only addresses the search really returned come back. Some services search without saying what they found: then an address counts as a guess, and the PDF behind it has to name the model (see runMachine). */
export async function findManuals(
  r: Dresser,
  brand: string,
  model: string,
  of: Which = 'machine',
): Promise<FoundManuals> {
  const listed = new Set<string>();
  const key = (u: string) => {
    try {
      const x = new URL(u);
      return x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, '') + x.search;
    } catch {
      return u;
    }
  };
  const a = await ask(r, {
    what: 'machine',
    model: 'think',
    schema: Manuals,
    web: {
      maxUses: 6,
      country: r.store.settings().country,
      listed: u => {
        listed.add(key(u));
      },
    },
    text: `Find the instruction manual (user manual, operating instructions) of this ${CALLED[of]}. ${quoted('machine', `${brand} ${model}`)}
- Best is the PDF itself on the maker's own site, then the maker's support page for this model, then a library of manuals. No shops, forums, videos, spare parts, installation leaflets, energy labels or quick guides.
- exact: true only when the result itself names this model number or a version of it that differs only in colour or country.
- Prefer English. Another language is fine when there is no English one.
- Give only addresses that came up in your search, best first. An empty list is a good answer when there is nothing.
- series: true when this is the name of a whole range and not one model number, such as "Serie 6", "W1" or "EcoBubble". Machines of one range have different programmes, so do not choose one of them.
- models: only for a series: the exact model numbers in it that came up in your search, those sold in this country first, eight at most. Otherwise empty.`,
  });
  const isSilent = !listed.size;
  const manuals = a.manuals
    .filter(m => /^https?:\/\//i.test(m.url) && (isSilent || listed.has(key(m.url))))
    .map(({ title, url, exact }) => ({ title, url, exact: exact && !isSilent }))
    .sort((a, b) => +b.exact - +a.exact);
  return { manuals, models: a.series ? [...new Set(a.models)].slice(0, MOST_MODELS) : [] };
}
const isPdf = (b: Buffer) => b.subarray(0, 1024).includes('%PDF-');
/** Fetches a manual. From an ordinary page it follows the link to the PDF. */
export async function fetchManual(
  url: string,
  model: string,
): Promise<{ pdf: Buffer; url: string }> {
  const o = { max: BIG, timeout: 60_000, accept: 'application/pdf,text/html;q=0.9,*/*;q=0.5' };
  const first = await safeFetch(url, o);
  if (first.status >= 400) {
    throw new Fail(502, 'gone', 'That manual is not there any more');
  }
  if (isPdf(first.body)) {
    return { pdf: first.body, url: first.url };
  }
  if (!/html/i.test(first.type)) {
    throw new Fail(415, 'no_pdf', 'That address is not a PDF');
  }
  const $ = load(first.body.toString('utf8'));
  const want = flat(model).slice(0, 6);
  const found: { url: string; score: number }[] = [];
  $('a[href]').each((_, e) => {
    const href = $(e).attr('href')!;
    const text = `${$(e).text()} ${$(e).attr('title') ?? ''} ${href}`;
    let u: URL;
    try {
      u = new URL(href, first.url);
    } catch {
      return;
    }
    if (!/^https?:$/.test(u.protocol) || !/\.pdf(?:$|[?#])|\/pdf\/|format=pdf/i.test(u.href)) {
      return;
    }
    found.push({
      url: u.href,
      score:
        (/manual|instruction|user guide|bedienung|gebrauch|notice|mode d.emploi|istruzioni|handleiding|instrucciones/i.test(
          text,
        )
          ? 3
          : 0) +
        (want && flat(text).includes(want) ? 2 : 0) +
        (/english|\ben\b|en[-_]gb/i.test(text) ? 1 : 0) -
        (/energy|label|install|quick|spare|declaration|warranty|fiche|datasheet/i.test(text)
          ? 4
          : 0),
    });
  });
  for (const f of found
    .filter(f => f.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)) {
    try {
      const x = await safeFetch(f.url, o);
      if (x.status < 400 && isPdf(x.body)) {
        return { pdf: x.body, url: x.url };
      }
    } catch {
      /* the next one */
    }
  }
  throw new Fail(415, 'no_pdf', 'No PDF on that page');
}
/** Whether a manual is for this model: the number itself, or its first characters when versions differ only at the end. */
export function names(pages: string[], model: string): 'yes' | 'family' | 'no' | 'unknown' {
  const all = flat(pages.join(' '));
  const m = flat(model.split('/')[0]);
  if (all.length < 400) {
    return 'unknown';
  }
  if (m.length > 2 && all.includes(m)) {
    return 'yes';
  }
  // makers print families: WX840.. or WX8 with dots for the letters that change
  for (let n = m.length - 1; n >= Math.max(5, Math.ceil(m.length * 0.6)); n--) {
    if (all.includes(m.slice(0, n))) {
      return 'family';
    }
  }
  return 'no';
}

/* ---------- which pages ---------- */
const WORDS =
  /cottons?\b|baumwolle|coton|katoen|cotone|algod|easy.?care|pflegeleicht|synth[eé]ti|sintetic|delicat|fein|wool|wolle|laine|\blana\b|silk|seide|soie|seta|mixed|\bmix\b|quick|express|rapid|eco\b|sport|jeans|shirts|hemden|dark|cupboard dry|iron dry|extra dry|schranktrocken|bügeltrocken|extratrocken|prêt à (?:ranger|repasser)|asciutto|kastdroog|strijkdroog/gi;
const LANG: Record<string, RegExp> = {
  en: /\b(the|and|with|for|your|of|is|laundry)\b/gi,
  de: /\b(und|der|die|das|mit|für|wäsche|nicht)\b/gi,
  fr: /\b(les|des|et|avec|pour|linge|une|dans)\b/gi,
  es: /\b(los|las|con|para|ropa|una|del)\b/gi,
  it: /\b(gli|con|per|della|bucato|sono|una)\b/gi,
  nl: /\b(het|een|met|voor|wasgoed|niet|van)\b/gi,
};
export const langOf = (t: string) => {
  const n = Object.entries(LANG)
    .map(([k, re]) => [k, (t.match(re) ?? []).length] as const)
    .sort((a, b) => b[1] - a[1])[0];
  return n[1] >= 6 ? n[0] : '';
};
const figures = (t: string) => {
  const c = (re: RegExp, most: number) => Math.min(most, (t.match(re) ?? []).length);
  return (
    c(/\b(?:20|30|40|60|90|95)\s?°/g, 10) +
    c(/\d(?:[.,]\d)?\s?kg\b/gi, 8) * 1.5 +
    c(/\b\d{3,4}\s?(?:rpm|r\.p\.m|min-1|min⁻¹|u\/min|tr\/min|giri|t\/min)/gi, 8) * 1.5 +
    Math.min(10, new Set((t.match(WORDS) ?? []).map(w => w.toLowerCase())).size)
  );
};
/** The pages worth reading: programme tables first, then the drawer and how to prepare laundry. Counted from 1. Empty when the PDF holds pictures of pages instead of words. */
export function pagesFor(texts: string[], most = 18): number[] {
  if (texts.join('').length < texts.length * 80) {
    return [];
  }
  const langs = texts.map(langOf);
  const count = (l: string) => langs.filter(x => x === l).length;
  const lang =
    count('en') >= Math.min(6, texts.length / 4)
      ? 'en'
      : Object.keys(LANG).sort((a, b) => count(b) - count(a))[0];
  // a table has few ordinary words, so a page without a language belongs to its neighbours
  const mine = texts.map((_, i) => {
    for (let d = 0; d < 4; d++) {
      for (const k of [i - d, i + d]) {
        if (langs[k]) {
          return langs[k] === lang;
        }
      }
    }
    return true;
  });
  const score = texts.map((t, i) => (mine[i] ? figures(t) : 0));
  const top = Math.max(...score);
  const pick = new Set<number>();
  if (top < 8) {
    return [];
  }
  const best = [...score.keys()].sort((a, b) => score[b] - score[a]);
  for (const i of best) {
    if (pick.size >= most - 5 || score[i] < Math.max(8, top * 0.35)) {
      break;
    }
    pick.add(i);
  }
  for (const i of [...pick]) {
    for (const k of [i - 1, i + 1]) {
      if (pick.size < most - 4 && score[k] >= 6) {
        pick.add(k);
      }
    }
  }
  const TROUBLE =
    /troubleshoot|\bfaults?\b|störung|cause\/remedy|index\b|guasti|pannes?\b|averías/i;
  const also = (re: RegExp, n: number, least = 2) =>
    texts
      .map(
        (t, i) =>
          [
            i,
            mine[i] && !TROUBLE.test(t)
              ? new Set((t.match(re) ?? []).map(x => x.toLowerCase())).size +
                (t.match(re) ?? []).length / 20
              : 0,
          ] as const,
      )
      .filter(x => x[1] >= least)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .forEach(([i]) => pick.size < most && pick.add(i));
  also(
    /compartment (?:[iv]+|[1-3]|[a-c])\b|main wash|pre-?wash|detergent (?:drawer|dispenser|compartment)|dispenser drawer|einspülkammer|waschmittelschublade|bac à (?:produits|lessive)|cassetto|cubeta/gi,
    3,
  );
  also(/spin speed|temperatures?\b|drehzahl|temperatur\b|essorage|centrifuga|centrifugado/gi, 2);
  also(
    /cupboard dry|iron dry|extra dry|tumble dry(?:ing)?|drying (?:programme|time|load)|schranktrocken|bügeltrocken|trockenprogramm|séchage|prêt à (?:ranger|repasser)|asciugatura|secado\b|kastdroog|droogprogramma/gi,
    3,
  );
  also(
    /inside out|zips?\b|zipper|laundry (?:net|bag)|care label|sort (?:the |your )?laundry|auf links|reißverschl|wäschenetz|à l.envers|fermetures/gi,
    2,
  );
  return [...pick].sort((a, b) => a - b).map(i => i + 1);
}

/* ---------- reading it ---------- */
export const Reading = z.object({
  kg: z.number().nullable(),
  dryKg: z.number().nullable(),
  temps: z.array(z.number()).max(12),
  spins: z.array(z.number()).max(16),
  drawerMain: z.string().max(20).nullable(),
  drawerSoftener: z.string().max(20).nullable(),
  programmes: z
    .array(
      z.object({
        name: z.string().max(60),
        about: z.string().max(160).nullable(),
        washes: z.boolean(),
        dries: z.boolean(),
        dryness: z.enum(['iron', 'cupboard', 'extra', 'time']).nullable(),
        fabrics: z.array(z.enum(FABRICS)).max(8),
        special: z.enum(FABRICS).nullable(),
        action: z.enum(['normal', 'mild', 'verymild']),
        temps: z.array(z.number()).max(12),
        maxTemp: z.number().nullable(),
        maxSpin: z.number().nullable(),
        maxKg: z.number().nullable(),
        minutes: z.number().nullable(),
        quick: z.boolean(),
        softener: z.boolean().nullable(),
        page: z.number().nullable(),
      }),
    )
    .max(40),
  notes: z.array(z.object({ text: z.string().max(140), page: z.number().nullable() })).max(8),
});
export type Read = z.infer<typeof Reading>;
const prompt = (
  where: string,
) => `${where} Read out every programme of the machine for an app that tells its owner exactly what to select. A wrong figure can shrink or ruin clothes: copy figures from the tables, never fill in what is usual for such machines.
For the machine:
- kg: its largest load for washing, or for drying when it only dries. dryKg: for a washer-dryer the largest load it dries, which is less than it washes. null for any other machine. temps: every temperature that can be selected, 0 for cold. spins: every spin speed that can be selected in rpm, 0 for no spin. Empty when the manual does not list them.
- drawerMain, drawerSoftener: the sign on the drawer compartment for the main wash detergent and for softener, such as "II" or "2". null when it is only a picture.
For each programme:
- name: exactly as printed on the machine's panel, in that language. When the manual shows the panel name and a translation, take the panel name.
- about: in your own words, a few words on what it is for.
- washes: false for rinse, spin, drain, drum cleaning, steam or refresh programmes without a wash, and for programmes that only dry.
- dries: true when it dries with heat, by itself or right after washing. A drying level or a drying time that is chosen on its own, such as "Cupboard dry", is a programme too: list each. false when drying can only be added to it.
- dryness: how dry it leaves things. iron: still a little damp, for ironing. cupboard: ready to put away, also when the manual says "dry" or "normal". extra: for thick or many-layered things. time: one chooses how long it runs. null when it does not dry.
- fabrics: only what the manual says it is for. cotton: robust cotton or linen. synthetic: easy-care, synthetics and blends. mixed: cotton and synthetics together. delicate: delicates, viscose, lace, satin. wool and silk only when they are named. hand: it is said to suit things labelled hand wash. dark, denim, shirts, sport, outdoor (waterproof, membrane), down, towels only when named.
- special: when the programme is made for one kind of thing only and not for ordinary laundry, that kind, such as shirts, dark, denim, sport, outdoor, down or towels. Its name usually says so. null for cotton, easy-care, mixed, delicate, quick and other general ones.
- action: verymild for wool, silk or hand-wash programmes; mild for easy-care, delicate, sportswear, outdoor and other gentle ones; normal for cotton and other full-strength programmes, also for quick ones unless they are called gentle. For a programme that dries it is the heat: mild when the manual says low temperature, low heat or gentle drying, verymild for wool, silk or finishing, normal for all others and whenever the manual does not say.
- temps: the temperatures that can be selected for it, 0 for cold. When only a maximum is given, leave it empty and give maxTemp.
- A range such as "cold - 40 - 60 °C" stands for every temperature of the machine from the first to the last: list them all when the manual says which the machine has, else only the printed ones. The same goes for spin speeds.
- maxSpin in rpm, maxKg in kg (without options that shorten the programme; for one that dries, the most it dries), minutes for its usual setting, for drying with that load. quick: a short programme for lightly soiled things.
- softener: false when the manual says not to use softener with it.
- page: the page of the manual its row is on.
- null for anything the manual does not say.
notes: up to 8 warnings of this manual that protect clothes, short and in your own words.`;
export const question = (src: {
  pdf?: unknown;
  pages?: number[];
  brand: string;
  model: string;
  of?: Which;
}) =>
  prompt(
    `This is ${src.pdf ? 'part of the manual' : 'a set of photos of the manual'} of a ${CALLED[src.of ?? 'machine']}. ${quoted('machine', `${src.brand} ${src.model}`)}\n${src.pages ? `The file holds pages ${src.pages.join(', ')} of the manual in this order. Give pages by these numbers.` : src.pdf ? 'Give pages as counted from the first page of the file.' : 'Give the number of the photo as page.'} If the manual covers several models, use what applies to this one.`,
  );
/** Reads the programmes once. */
const readOnce = (
  r: Dresser,
  src: {
    pdf?: Buffer;
    photos?: Buffer[];
    pages?: number[];
    brand: string;
    model: string;
    of?: Which;
  },
  turn: number,
) =>
  ask(r, {
    what: 'machine:read',
    model: 'think',
    effort: turn ? 'medium' : 'high',
    maxTokens: 16_000,
    schema: Reading,
    ...(src.pdf ? { pdfs: [src.pdf] } : { images: src.photos }),
    text: question(src),
  });
const same = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
const eq = (a: number[], b: number[]) => a.length === b.length && a.every(x => b.includes(x));
const RANK: Action[] = ['normal', 'mild', 'verymild'];
const DAMP: Dryness[] = ['iron', 'cupboard', 'time', 'extra'];
const list = (a: number[], lo: number, hi: number) =>
  [...new Set(a.filter(n => Number.isFinite(n) && (n === 0 || (n >= lo && n <= hi))))].sort(
    (x, y) => x - y,
  );
/** What a programme does, from both readings. When they do not agree that it only washes, it is never used as a wash; when they do not agree that it dries, it is not used at all. */
function useOf(
  p: Read['programmes'][number],
  q: Read['programmes'][number] | undefined,
  whole: unknown,
): Programme['use'] {
  const washes = p.washes && (q?.washes ?? true);
  const one = p.dries || !!q?.dries;
  const both = p.dries && (q?.dries ?? true);
  return both && !p.washes && !q?.washes
    ? 'dry'
    : !whole || !washes
      ? 'other'
      : one
        ? 'washdry'
        : 'wash';
}
/** Two readings become one. Agreement counts only when the figure is really on the page. */
export function settle(
  a: Read,
  b: Read,
  texts?: string[],
): Pick<Machine, 'kg' | 'dryKg' | 'spins' | 'drawer' | 'programmes' | 'notes'> {
  const low = (x?: number | null, y?: number | null) =>
    x && y ? Math.min(x, y) : x || y || undefined;
  const kg = low(a.kg, b.kg);
  const dryKg = low(a.dryKg, b.dryKg);
  const both = (x: number[], y: number[]) => (y.length ? x.filter(n => y.includes(n)) : x);
  const all = list(
    [
      ...both(a.temps, b.temps),
      ...a.programmes.flatMap(p =>
        p.temps.filter(t => b.programmes.some(q => q.temps.includes(t))),
      ),
    ],
    15,
    95,
  );
  const spins = list(both(a.spins, b.spins), 100, 2000);
  const near = (p?: number | null) =>
    texts && p ? [p - 2, p - 1, p].map(i => texts[i] ?? '').join('\n') : '';
  const out: Programme[] = [];
  const used = new Set<string>();
  // tables print a range by its ends and the setting in the middle: whatever the machine has in between can be selected as well, and is cooler than what is allowed
  const between = (t: number[]) =>
    t.length > 1 ? list([...t, ...all.filter(x => x > t[0] && x < t.at(-1)!)], 15, 95) : t;
  const tempsOf = (p: Read['programmes'][number]) => {
    const t = between(list(p.temps, 15, 95));
    if (!t.length && !p.maxTemp && p.washes && /\b40\s?[-–/]\s?60\b/.test(p.name)) {
      return [
        40,
      ]; /* by law this programme is for cotton labelled 40° or 60°, and has no other setting */
    }
    return t.length
      ? p.maxTemp
        ? t.filter(x => x <= p.maxTemp!)
        : t
      : p.maxTemp
        ? all.filter(x => x <= p.maxTemp!).length
          ? all.filter(x => x <= p.maxTemp!)
          : [p.maxTemp]
        : [];
  };
  for (const p of a.programmes) {
    const key = same(p.name);
    if (!key || out.some(o => same(o.name) === key)) {
      continue;
    }
    const q =
      b.programmes.find(x => same(x.name) === key) ??
      b.programmes.find(
        x =>
          !a.programmes.some(y => same(y.name) === same(x.name)) &&
          x.page === p.page &&
          Math.min(same(x.name).length, key.length) > 3 &&
          (same(x.name).includes(key) || key.includes(same(x.name))),
      );
    const text = near(p.page);
    const flatText = same(text);
    const unsure = new Set<Programme['unsure'][number]>();
    const printed = !text || flatText.includes(key);
    if (q) {
      used.add(same(q.name));
    }
    if (!q && text && !printed) {
      continue; // only one reading saw it, and it is not on that page
    }
    if (!q || !printed) {
      unsure.add('name');
    }
    const has = (n: number | undefined, unit: RegExp) =>
      !text ||
      n === undefined ||
      (new RegExp(`(?<![\\d.,])${String(n).replace('.', '[.,]')}(?![\\d])`).test(text) &&
        unit.test(text));
    const ta = tempsOf(p);
    const tb = q ? tempsOf(q) : ta;
    const temps = tb.length ? ta.filter(t => tb.includes(t)) : ta;
    const hot = temps.length ? Math.max(...temps) : undefined;
    if ((q && !eq(ta, tb)) || (hot && !has(hot, /°|cold|kalt/i))) {
      unsure.add('temps');
    }
    const spin = low(p.maxSpin, q?.maxSpin);
    const kgs = low(p.maxKg, q?.maxKg);
    if ((q && (p.maxSpin ?? 0) !== (q.maxSpin ?? 0)) || !has(spin, /./)) {
      unsure.add('spin');
    }
    if ((q && (p.maxKg ?? 0) !== (q.maxKg ?? 0)) || !has(kgs, /kg/i)) {
      unsure.add('kg');
    }
    // what decides over fine things needs both readings
    const fabrics = q ? p.fabrics.filter(f => q.fabrics.includes(f)) : p.fabrics;
    const action = RANK[Math.min(RANK.indexOf(p.action), q ? RANK.indexOf(q.action) : 2)];
    const fine = (x: Read['programmes'][number]) =>
      x.fabrics
        .filter(f => ['wool', 'silk', 'delicate', 'hand', 'down', 'outdoor'].includes(f))
        .sort()
        .join();
    if (q && (fine(p) !== fine(q) || p.action !== q.action)) {
      unsure.add('fabrics');
    }
    const special = p.special ?? q?.special ?? undefined;
    if (q && (p.special ?? null) !== (q.special ?? null)) {
      unsure.add('fabrics');
    }
    // drying needs both readings. One that only one of them says dries must not be taken for a plain wash
    const use = useOf(p, q, temps.length || fabrics.length);
    const dries = use === 'dry' || use === 'washdry';
    const level =
      p.dryness && q?.dryness
        ? DAMP[Math.min(DAMP.indexOf(p.dryness), DAMP.indexOf(q.dryness))]
        : (p.dryness ?? q?.dryness ?? undefined);
    if (q && (p.dries !== q.dries || p.washes !== q.washes)) {
      unsure.add('fabrics');
    }
    if (use === 'dry' && !fabrics.length) {
      unsure.add('fabrics');
    }
    if (dries && ((q && p.dryness !== q.dryness) || !level)) {
      unsure.add('level');
    }
    const minutes =
      p.minutes && q?.minutes
        ? Math.max(p.minutes, q.minutes)
        : (p.minutes ?? q?.minutes ?? undefined);
    out.push({
      id: `${key.slice(0, 30)}-${out.length + 1}`,
      name: p.name.trim(),
      use,
      fabrics,
      ...(special && { special }),
      action,
      temps: use === 'dry' ? [] : temps,
      ...(spin !== undefined && use !== 'dry' && { spin }),
      ...(dries && level && { level }),
      ...(kgs && { kg: kgs }),
      ...(minutes && minutes > 4 && minutes < 600 && { minutes: Math.round(minutes) }),
      ...((p.quick || q?.quick) && { quick: true }),
      ...((p.softener === false || q?.softener === false) && { softener: false }),
      ...(p.about && { about: p.about }),
      ...(p.page && { page: p.page }),
      unsure: [...unsure],
      by: 'manual',
    });
  }
  // seen only the second time: kept when the name is on its page, to be checked
  for (const q of b.programmes) {
    const key = same(q.name);
    const text = near(q.page);
    if (
      !key ||
      used.has(key) ||
      out.some(o => same(o.name) === key) ||
      !text ||
      !same(text).includes(key)
    ) {
      continue;
    }
    const t = tempsOf(q);
    out.push({
      id: `${key.slice(0, 30)}-${out.length + 1}`,
      name: q.name.trim(),
      use: useOf(q, q, true),
      fabrics: q.fabrics,
      ...(q.special && { special: q.special }),
      action: q.action,
      temps: t,
      ...(q.maxSpin && !(q.dries && !q.washes) && { spin: q.maxSpin }),
      ...(q.dries && q.dryness && { level: q.dryness }),
      ...(q.maxKg && { kg: q.maxKg }),
      ...(q.minutes && { minutes: q.minutes }),
      ...(q.quick && { quick: true }),
      ...(q.softener === false && { softener: false }),
      ...(q.about && { about: q.about }),
      ...(q.page && { page: q.page }),
      unsure:
        q.dries && !q.washes
          ? ['name', 'kg', 'fabrics', 'level']
          : ['name', 'temps', 'spin', 'kg', 'fabrics'],
      by: 'manual',
    });
  }
  const agree = <K extends 'drawerMain' | 'drawerSoftener'>(k: K) =>
    a[k] && b[k] && same(a[k]!) === same(b[k]!) ? a[k]!.trim() : undefined;
  return {
    ...(kg && kg > 2 && kg < 30 && { kg }),
    ...(dryKg && dryKg > 0.5 && dryKg < 30 && (!kg || dryKg <= kg) && { dryKg }),
    spins,
    drawer: {
      ...(agree('drawerMain') && { main: agree('drawerMain') }),
      ...(agree('drawerSoftener') && { softener: agree('drawerSoftener') }),
    },
    programmes: out,
    notes: a.notes.map(n => ({ text: n.text, ...(n.page && { page: n.page }) })),
  };
}
/** The whole reading: pages picked, read twice, compared. */
export async function readManual(
  r: Dresser,
  src: { pdf?: Buffer; photos?: Buffer[]; brand: string; model: string; of?: Which },
  step: (t: string) => void,
) {
  let texts: string[] | undefined;
  let pages: number[] | undefined;
  let pdf = src.pdf;
  if (pdf) {
    texts = await apart('pages', new Uint8Array(pdf));
    const pick = pagesFor(texts);
    const n = texts.length;
    if (pick.length) {
      pages = pick;
      pdf = Buffer.from(await apart('cut', new Uint8Array(pdf), pick));
      if (pdf.length > 20 * MB) {
        throw new Fail(413, 'too_big', 'This manual is too big to read');
      }
    } else {
      if (n > 90 || pdf.length > 20 * MB) {
        pages = Array.from({ length: Math.min(n, 60) }, (_, i) => i + 1);
        pdf = Buffer.from(await apart('cut', new Uint8Array(pdf), pages));
        if (pdf.length > 20 * MB) {
          throw new Fail(413, 'too_big', 'This manual is too big to read');
        }
      }
      if (texts.join('').length < n * 80) {
        texts = undefined;
      }
    }
    step(pages ? `Reading ${pages.length} pages` : 'Reading');
  }
  const [a, b] = await Promise.all([0, 1].map(t => readOnce(r, { ...src, pdf, pages }, t)));
  const got = settle(a, b, texts);
  if (!got.programmes.some(p => p.use === (src.of === 'dryer' ? 'dry' : 'wash'))) {
    throw new Fail(422, 'no_programmes', 'No programmes found in this manual');
  }
  return { ...got, count: texts?.length ?? src.photos?.length };
}

/* ---------- jobs ---------- */
export interface Work {
  at: number;
  of?: Which /** find: search the web. url: this address. file: the PDF that was sent. photos: pictures of pages. */;
  from: 'find' | 'url' | 'file' | 'photos';
  url?: string;
  title?: string;
  media?: string[];
}
export async function runMachine(r: Dresser, w: Work) {
  const of = w.of ?? 'machine';
  const m = machine(r, of);
  if (!m || m.at !== w.at) {
    return;
  }
  const step = (t: string) => {
    if (machine(r, of)?.at === w.at) {
      patchMachine(r, of, { step: t });
    }
  };
  let pdf: Buffer | undefined;
  let url: string | undefined;
  let title = w.title ?? `${m.brand} ${m.model}`.trim();
  let other = false;
  let photos: Buffer[] | undefined;
  if (w.from === 'find') {
    step('Looking for the manual');
    const { manuals: found, models } = await findManuals(r, m.brand, m.model, of);
    patchMachine(r, of, {
      found: models.length ? [] : found,
      models: models.length ? models : undefined,
    });
    if (models.length) {
      throw new Fail(409, 'series', `${m.model} is a series. Which one is yours?`);
    }
    let why = '';
    for (const f of found.slice(0, 5)) {
      step('Downloading the manual');
      try {
        const x = await fetchManual(f.url, m.model);
        const n = names(await apart('pages', new Uint8Array(x.pdf)), m.model);
        if (n === 'no' || (n === 'unknown' && !f.exact)) {
          why = 'other';
          continue;
        }
        pdf = x.pdf;
        url = x.url;
        title = f.title;
        break;
      } catch (e) {
        if (!(e instanceof Fail)) {
          throw e;
        }
        why ||= e.code;
      }
    }
    if (!pdf) {
      throw new Fail(
        404,
        'no_manual',
        !found.length
          ? 'No manual found'
          : why === 'other'
            ? 'No manual for exactly this model'
            : 'The manual could not be downloaded',
      );
    }
  } else if (w.from === 'url') {
    step('Downloading the manual');
    const x = await fetchManual(w.url!, m.model);
    pdf = x.pdf;
    url = x.url;
  } else if (w.from === 'file') {
    pdf = (await r.media.files.get(manualNew(r, of))) ?? undefined;
    if (!pdf) {
      throw new Fail(404, 'no_manual', 'The manual is gone. Send it again');
    }
  } else {
    photos = await Promise.all((w.media ?? []).map(i => r.media.read(i)));
  }
  if (pdf && w.from !== 'find') {
    const n = names(await apart('pages', new Uint8Array(pdf)), m.model);
    other = n === 'no';
  }
  step('Reading');
  const { count, ...got } = await readManual(
    r,
    { pdf, photos, brand: m.brand, model: m.model, of },
    step,
  );
  if (machine(r, of)?.at !== w.at) {
    return;
  }
  const kept =
    !!pdf &&
    (await r.media.files.put(manualFile(r, of), pdf).then(
      () => true,
      e => {
        r.log.error(e);
        return false;
      },
    )); // what was read and paid for counts, also when the PDF cannot be kept
  // programmes the person typed in stay
  const mine = (machine(r, of)?.programmes ?? []).filter(
    p => p.by === 'you' && !got.programmes.some(q => same(q.name) === same(p.name)),
  );
  patchMachine(r, of, {
    ...got,
    kg: got.kg ?? m.kg,
    sample: undefined,
    programmes: [...got.programmes, ...mine],
    manual: {
      title,
      ...(url && { url }),
      ...(count && { pages: count }),
      ...(kept && { file: true }),
      ...(other && { other: true }),
      at: Date.now(),
    },
    state: 'ready',
    step: undefined,
    error: undefined,
    found: undefined,
  });
}
