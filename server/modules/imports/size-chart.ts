// Garment measurements out of a size chart. Shops publish two kinds that look alike: what the garment measures, and which body it is meant for. Only the first says how something fits.
import { load } from 'cheerio';
import { z } from 'zod';
import { TYPES } from '../../../shared/logic.ts';
import type { GarmentFit, GarmentType } from '../../../shared/types.ts';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { pageText } from './product.ts';

export interface Chart {
  fit: GarmentFit;
  note: string;
  kind: 'garment' | 'body' | 'none';
}
type Field = keyof GarmentFit;
type Unit = 'cm' | 'in';
// order matters: "sleeve length" is a sleeve, "waist" on its own comes after "body width"
const NAMES: [Field | null, RegExp][] = [
  [
    null,
    /neck|collar|kragen|thigh|oberschenkel|bicep|armhole|height|größe des|körpergröße|weight|knee|cup|foot|outseam|side length|strap/i,
  ],
  ['sleeve', /sleeve|ärmel|manche|manga|manica|\barm\b/i],
  ['shoulder', /shoulder|schulter|épaule|carrure|hombro|spall/i],
  [
    'inseam',
    /inseam|inside leg|inner leg|innenbein|schrittl|entrejambe|entrepierna|interno gamba|leg length/i,
  ],
  ['rise', /\brise\b|leibhöhe|fourche|\btiro\b|cavallo/i],
  ['hem', /\bhem\b|leg opening|ankle|bottom width|saum|bas de jambe|\bbajo\b|fondo/i],
  [
    'chest',
    /chest|bust|pit to pit|armpit|body width|half width|brust|oberweite|poitrine|pecho|torace|petto|^\s*(?:width|breite|largeur|ancho)\b/i,
  ],
  ['waist', /waist|\bbund|taille|cintura|\bvita\b/i],
  ['hip', /\bhips?\b|seat|hüfte|gesäß|hanche|bassin|cadera|fianchi/i],
  ['length', /length|länge|longueur|\blargo\b|lunghezza/i],
];
const LIMITS: Record<Field, [number, number]> = {
  chest: [35, 85],
  shoulder: [30, 70],
  length: [35, 150],
  sleeve: [10, 95],
  waist: [55, 150],
  hip: [70, 170],
  rise: [15, 45],
  inseam: [5, 100],
  hem: [8, 90],
};
const fieldOf = (s: string) => NAMES.find(([, re]) => re.test(s))?.[0] ?? null;
const BODY =
  /body (?:measurements?|size)|your (?:body|chest|waist|size|measurements)|to fit (?:chest|waist|bust|hips?)|find your size|how to measure yourself|körpermaße|deine maße|mensurations|mesures? (?:du|de votre) corps|medidas (?:del cuerpo|corporales)|misure (?:del )?corpo|model (?:is|wears)/i;
const GARMENT =
  /garment (?:measurements?|dimensions?)|(?:product|item|clothing|finished) (?:measurements?|dimensions?)|(?:laid|lying|measured) flat|measured across|pit to pit|body width|body length|half chest|produktmaße|artikelmaße|flach gemessen|mesures? (?:du (?:produit|vêtement)|à plat)|medidas (?:del producto|de la prenda)|misure (?:del )?(?:prodotto|capo)|leg opening|front rise/i;
const nums = (s: string) =>
  [
    ...s
      .replace(/(\d)\s?1\/2/g, '$1.5')
      .replace(/(\d)\s?1\/4/g, '$1.25')
      .replace(/(\d)\s?3\/4/g, '$1.75')
      .replace(/½/g, '.5')
      .replace(/¼/g, '.25')
      .replace(/¾/g, '.75')
      .matchAll(/\d{1,3}(?:[.,]\d{1,2})?/g),
  ].map(m => +m[0].replace(',', '.'));
const range = (s: string) =>
  /\d\s?(?:-|–|—|to|bis|à|\/)\s?\d{2}/.test(s.replace(/\d\s?1\/[24]|3\/4/g, '1'));
const unitOf = (s: string): Unit | null =>
  /\bcm\b|centimet|zentimeter/i.test(s)
    ? 'cm'
    : /\b(?:in|inch(?:es)?|zoll|pouces|pulgadas)\b\.?|\d\s?(?:"|”|″)/i.test(s)
      ? 'in'
      : null;
/** Brings one number to centimetres and to the way Dresser measures: chest, shoulder, sleeve, length and hem flat, waist and hip all the way round. */
function settle(f: Field, label: string, v: number, unit: Unit, got: GarmentFit): number | null {
  let x = unit === 'in' ? v * 2.54 : v;
  const flat = /flat|half|across|pit to pit|1\/2|halb|demi|à plat/i.test(label);
  const round = /circumference|around|full|umfang|tour|contorno|circonferenza/i.test(label);
  if (f === 'chest' && (round || (!flat && x > 76))) {
    x /= 2;
  }
  if (f === 'hem' && (round || x > 60)) {
    x /= 2;
  }
  if (f === 'waist' && !round && (flat || x < 58)) {
    x *= 2;
  }
  if (f === 'hip' && !round && (flat || x < 76)) {
    x *= 2;
  }
  if (f === 'sleeve' && /cent(?:er|re) back|rückenmitte|milieu dos/i.test(label) && got.shoulder) {
    x -= got.shoulder / 2; // measured from the neck
  }
  const [a, b] = LIMITS[f];
  return x >= a && x <= b ? Math.round(x * 10) / 10 : null;
}
const norm = (s: string) =>
  s
    .toUpperCase()
    .replace(/\b(?:SIZE|EU|EUR|UK|US|W|TAILLE|GRÖSSE|GRÖßE|GR)\b\.?:?/g, ' ')
    .replace(/^W(?=\d)/, '')
    .replace(/\s+/g, ' ')
    .trim();
const WORD: Record<string, string> = {
  'EXTRA SMALL': 'XS',
  SMALL: 'S',
  MEDIUM: 'M',
  LARGE: 'L',
  'EXTRA LARGE': 'XL',
  'X-SMALL': 'XS',
  'X-LARGE': 'XL',
  '2XL': 'XXL',
  '3XL': 'XXXL',
};
const same = (cell: string, size: string) => {
  const c = norm(cell);
  const s = norm(size);
  const k = (x: string) => WORD[x] ?? x;
  if (!c || !s) {
    return 0;
  }
  if (k(c) === k(s)) {
    return 3;
  }
  const bits = c.split(/[\s/(),|]+/).map(k);
  const first = k(s.split(/[/\s(]/)[0]);
  return bits.includes(k(s)) ? 2 : bits.length <= 3 && bits.includes(first) ? 1 : 0;
};
const sizey = (s: string) =>
  /^(?:size\s*)?(?:(?:EU|UK|US|EUR|W)?\s?\d{2,3}(?:\s?[/x]\s?(?:L\s?)?\d{2})?|\d?X{0,3}[SML]|[2-5]XL|XX?S|S\/M|M\/L|L\/XL|small|medium|large|x-?(?:small|large)|one size)(?:\s*\([^)]*\))?$/i.test(
    s.trim(),
  );

interface Table {
  rows: string[][];
  around: string;
}
function tables(src: string, html: boolean): Table[] {
  if (html) {
    const $ = load(src);
    return $('table')
      .toArray()
      .slice(0, 30)
      .map(t => ({
        rows: $(t)
          .find('tr')
          .toArray()
          .map(tr =>
            $(tr)
              .find('th,td')
              .toArray()
              .map(c => $(c).text().replace(/\s+/g, ' ').trim()),
          )
          .filter(r => r.length > 1),
        around: (
          $(t).find('caption').text() +
          ' ' +
          $(t)
            .parents()
            .slice(0, 3)
            .toArray()
            .map(p => $(p).clone().children('table,div:has(table)').remove().end().text())
            .join(' ')
            .slice(0, 700) +
          ' ' +
          $(t).prevAll().slice(0, 3).text()
        ).replace(/\s+/g, ' '),
      }))
      .filter(t => t.rows.length > 1);
  }
  const out: Table[] = [];
  let rows: string[][] = [];
  let before = '';
  const done = () => {
    if (rows.length > 1) {
      out.push({ rows, around: before.slice(-500) });
    }
    rows = [];
  };
  for (const l of src.split('\n')) {
    const c = l
      .trim()
      .split(/\s*\|\s*|\t+|\s{2,}|\s*;\s*/)
      .map(x => x.trim())
      .filter(Boolean);
    const loose = c.length < 2 && /\d/.test(l) ? l.trim().split(/\s+/) : c;
    if (c.length > 1) {
      rows.push(c);
    } else if (rows.length && loose.length > 2 && loose.length >= rows[0].length) {
      const n = rows[0].length - 1;
      rows.push([loose.slice(0, -n).join(' '), ...loose.slice(-n)]);
    } else {
      done();
      before += ' ' + l;
    }
  }
  done();
  // a plain copy of a table often keeps only single spaces
  if (!out.length) {
    const w = src
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
      .map(l => l.split(/\s+/));
    const h = w.findIndex(l => l.filter(sizey).length > 1);
    if (h >= 0) {
      const sizes = w[h].filter(sizey);
      const n = sizes.length;
      const body = w
        .slice(h + 1)
        .filter(l => l.length > n && l.slice(-n).every(x => /\d/.test(x)))
        .map(l => [l.slice(0, -n).join(' '), ...l.slice(-n)]);
      if (body.length) {
        out.push({
          rows: [['', ...sizes], ...body],
          around: w.slice(0, h).flat().join(' ').slice(-500),
        });
      }
    }
  }
  return out;
}
function readTable(t: Table, size: string, allow: Set<Field>): Chart | null {
  const width = Math.max(...t.rows.map(r => r.length));
  const rows = t.rows.map(r => (r.length === width - 1 ? ['', ...r] : r));
  const across = rows.findIndex(
    r => r.slice(1).filter(c => fieldOf(c) || /neck|thigh|height/i.test(c)).length > 0,
  );
  const sizesAcross = rows.findIndex(r => r.slice(1).filter(sizey).length > 1);
  let cells: [label: string, value: string][] = [];
  if (sizesAcross >= 0 && rows.some((r, i) => i !== sizesAcross && fieldOf(r[0]))) {
    const head = rows[sizesAcross];
    const col = head.map((c, i) => [i ? same(c, size) : 0, i]).sort((a, b) => b[0] - a[0])[0];
    if (!col[0]) {
      return { fit: {}, kind: 'none', note: `The chart has no size ${size}.` };
    }
    cells = rows.filter((_, i) => i !== sizesAcross).map(r => [r[0], r[col[1]] ?? '']);
  } else if (across >= 0) {
    const head = rows[across];
    const row = rows
      .slice(across + 1)
      .map(
        r =>
          [
            Math.max(
              same(r[0], size),
              r.length > 2 && sizey(r[1] ?? '') && !fieldOf(head[1] ?? '') ? same(r[1], size) : 0,
            ),
            r,
          ] as const,
      )
      .sort((a, b) => b[0] - a[0])[0];
    if (!row?.[0]) {
      return rows.slice(across + 1).some(r => sizey(r[0]))
        ? { fit: {}, kind: 'none', note: `The chart has no size ${size}.` }
        : null;
    }
    cells = head.map((h, i): [string, string] => [h, row[1][i] ?? '']).slice(1);
  } else {
    return null;
  }
  const known = cells.filter(([l, v]) => fieldOf(l) && nums(v).length);
  if (!known.length) {
    return null;
  }
  return judge(
    known,
    t.around + ' ' + cells.map(c => c[0]).join(' ') + ' ' + rows[0].join(' '),
    allow,
    size,
  );
}
function judge(cells: [string, string][], around: string, allow: Set<Field>, size: string): Chart {
  const garment = GARMENT.test(around);
  const body = BODY.test(around);
  const fields = cells.map(c => fieldOf(c[0])!);
  const only =
    fields.every(f => ['chest', 'waist', 'hip', 'inseam', 'sleeve'].includes(f)) &&
    !fields.includes('shoulder') &&
    !fields.includes('length');
  if (
    !garment &&
    (body ||
      cells.some(c => range(c[1])) ||
      (only && fields.filter(f => ['chest', 'waist', 'hip'].includes(f)).length > 1))
  ) {
    return {
      fit: {},
      kind: 'body',
      note: 'This chart says which body each size is for, not what the garment measures, so it was not used. Look for "garment" or "product measurements", or measure it lying flat.',
    };
  }
  const fit: GarmentFit = {};
  const all = cells.map(c => c.join(' ')).join(' ');
  const said = unitOf(all) ?? unitOf(around);
  const pick = (v: string) => {
    const n = nums(v);
    return /cm/i.test(v) && /in|"|”|″/i.test(v) && n.length > 1
      ? (nums(v.match(/([\d.,]+)\s*cm/i)?.[1] ?? '')[0] ?? n[0])
      : n[0];
  };
  const guess = cells.filter(([l, v]) => {
    const f = fieldOf(l)!;
    const x = pick(v);
    return (
      ['chest', 'length', 'shoulder', 'waist', 'hip', 'inseam'].includes(f) &&
      x > 0 &&
      x < (f === 'length' || f === 'inseam' ? 38 : f === 'chest' ? 32 : f === 'shoulder' ? 25 : 45)
    );
  }).length;
  const unit: Unit = said ?? (guess > cells.length / 2 ? 'in' : 'cm'); // a chest of 22 can only be inches
  for (const [l, v] of [...cells].sort(
    (a, b) => +/shoulder/i.test(b[0]) - +/shoulder/i.test(a[0]),
  )) {
    const f = fieldOf(l)!;
    const u = unitOf(v) ?? unitOf(l) ?? unit;
    if (
      !allow.has(f) ||
      (fit[f] !== undefined && !(f === 'length' && /back|rücken|dos/i.test(l))) ||
      (f === 'rise' && /back/i.test(l) && cells.some(c => /front/i.test(c[0])))
    ) {
      continue;
    }
    const x = settle(f, l, pick(v), /cm/i.test(v) ? 'cm' : u, fit);
    if (x !== null) {
      fit[f] = x;
    }
  }
  return Object.keys(fit).length
    ? {
        fit,
        kind: 'garment',
        note: `The shop's own measurements of size ${size}${unit === 'in' ? ', turned from inches into centimetres' : ''}.`,
      }
    : { fit: {}, kind: 'none', note: 'No measurement in this chart fits this kind of garment.' };
}
const wanted = (type: GarmentType) =>
  new Set<Field>(
    (
      {
        top: ['chest', 'shoulder', 'length', 'sleeve', 'hem'],
        bottom: ['waist', 'hip', 'rise', 'inseam', 'hem', 'length'],
        full: ['chest', 'shoulder', 'length', 'sleeve', 'waist', 'hip', 'inseam', 'rise', 'hem'],
      } as Record<string, Field[]>
    )[
      (
        {
          top: 'top',
          mid: 'top',
          outer: 'top',
          base: 'top',
          bottom: 'bottom',
          full: 'full',
        } as Record<string, string>
      )[TYPES[type].slot] ?? ''
    ] ?? [],
  );
const wantedFor = (type: GarmentType) => {
  const w = wanted(type);
  if (['jeans', 'chinos', 'trousers', 'sweats', 'leggings', 'shorts'].includes(type)) {
    w.delete('length');
  }
  return w;
}; // "length" on trousers is the outside leg, which Dresser does not use
/** Reads a chart by rules. kind 'none' means nothing usable was found. */
export function readChart(src: string, type: GarmentType, size: string, html = false): Chart {
  const allow = wantedFor(type);
  const none: Chart = { fit: {}, kind: 'none', note: 'No size chart was found here.' };
  if (!allow.size) {
    return {
      ...none,
      note: 'Measurements are only used for clothes, not for shoes and accessories.',
    };
  }
  const all = [...tables(src, html), ...(html ? tables(pageText(src), false) : [])]
    .map(t => readTable(t, size, allow))
    .filter((c): c is Chart => !!c);
  const good = all
    .filter(c => c.kind === 'garment')
    .sort((a, b) => Object.keys(b.fit).length - Object.keys(a.fit).length)[0];
  if (good) {
    return good;
  }
  // "Chest 54 cm, length 70 cm": one size described in words
  const text = html ? pageText(src) : src;
  const cells = [
    ...text.matchAll(
      /(?<![a-zà-ÿ])((?:[a-zà-ÿ]+[ -]){0,3}[a-zà-ÿ]+)(\s*\([^)\n]{1,40}\))?\s*[:=–-]?\s*(\d{1,3}(?:[.,]\d{1,2})?\s?(?:cm|in(?:ch(?:es)?)?\b|"|”|″))/gi,
    ),
  ]
    .map((m): [string, string] => [m[1] + (m[2] ?? ''), m[3]])
    .filter(c => fieldOf(c[0]));
  if (
    cells.length > 1 &&
    new Set(cells.map(c => fieldOf(c[0]))).size > 1 &&
    !all.some(c => c.kind === 'body')
  ) {
    const named = /(?:size|größe|taille|talla)\s*:?\s*((?:XX?S|S|M|L|X{1,3}L|\d{2}))\b/i.exec(
      text,
    )?.[1];
    if (GARMENT.test(text) || (!BODY.test(text) && !html)) {
      if (named && !same(named, size)) {
        return { ...none, note: `These measurements are for size ${named}, not ${size}.` };
      }
      const c = judge(cells, text.slice(0, 3000), allow, size);
      if (c.kind === 'garment' && !named) {
        c.note = `Measurements from the shop. It does not say which size they are for, so check them against ${size}.`;
      }
      return c;
    }
  }
  return all.find(c => c.kind === 'body') ?? all[0] ?? none;
}
const answer = z.object({
  kind: z.enum(['garment', 'body', 'unclear']),
  unit: z.enum(['cm', 'in']),
  values: z
    .array(
      z.object({
        field: z.enum([
          'chest',
          'shoulder',
          'length',
          'sleeve',
          'waist',
          'hip',
          'rise',
          'inseam',
          'hem',
        ]),
        label: z.string().max(80),
        value: z.number(),
      }),
    )
    .max(12),
});
/** Rules first. A model only for text they cannot read, and only numbers that really stand in the text are kept. */
export async function sizeChart(
  r: Dresser,
  src: string,
  type: GarmentType,
  size: string,
  html = false,
): Promise<Chart> {
  const c = readChart(src, type, size, html);
  if (c.kind !== 'none' || !hasAI() || !wantedFor(type).size) {
    return c;
  }
  const text = html ? pageText(src) : src;
  if (!/\d{2}/.test(text) || !NAMES.some(([f, re]) => f && re.test(text))) {
    return c;
  }
  try {
    const a = await ask(r, {
      what: 'sizechart',
      schema: answer,
      system:
        'Read a clothing size chart. kind: garment when the numbers are the garment itself (often called product or garment measurements, or measured flat), body when they say which body a size is for. label: the row or column name as written. value: the number exactly as written for the size asked for, not converted. Leave out what is not listed for that size.',
      text: `Garment: ${TYPES[type].label}. Size: ${size}.\n${quoted('chart', text.slice(0, 20_000))}`,
    });
    if (a.kind === 'body') {
      return judge([['chest', '1-20']], '', wantedFor(type), size);
    }
    if (a.kind === 'unclear') {
      return c;
    }
    const there = new Set(nums(text));
    const allow = wantedFor(type);
    const fit: GarmentFit = {};
    for (const v of a.values) {
      if (allow.has(v.field) && there.has(v.value)) {
        const x = settle(v.field, v.label, v.value, a.unit, fit);
        if (x !== null) {
          fit[v.field] = x;
        }
      }
    }
    return Object.keys(fit).length
      ? {
          fit,
          kind: 'garment',
          note: `The shop's own measurements of size ${size}${a.unit === 'in' ? ', turned from inches into centimetres' : ''}. Read by AI, so have a quick look.`,
        }
      : c;
  } catch (e) {
    if (e instanceof Fail) {
      return { ...c, note: `${c.note} ${e.message}` };
    }
    throw e;
  }
}
