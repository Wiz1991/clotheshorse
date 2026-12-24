// Garment measurements out of a size chart. Shops publish two kinds that look alike: what the garment measures, and which body it is meant for. Only the first says how something fits.
import { z } from 'zod';
import { TYPES } from '../../../shared/logic.ts';
import type { GarmentFit, GarmentType, Slot } from '../../../shared/types.ts';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import {
  type Field,
  fieldOf,
  isRange,
  namesAField,
  numbersIn,
  toDresserMeasure,
  type Unit,
  unitOf,
  valueIn,
} from './chart-measures.ts';
import { looksLikeSize, sizeMatch } from './chart-sizes.ts';
import { type Table, tablesIn } from './chart-tables.ts';
import { pageText } from './product/page-text.ts';

export interface Chart {
  fit: GarmentFit;
  note: string;
  kind: 'garment' | 'body' | 'none';
}
type Cell = [label: string, value: string];

const BODY_WORDS =
  /body (?:measurements?|size)|your (?:body|chest|waist|size|measurements)|to fit (?:chest|waist|bust|hips?)|find your size|how to measure yourself|körpermaße|deine maße|mensurations|mesures? (?:du|de votre) corps|medidas (?:del cuerpo|corporales)|misure (?:del )?corpo|model (?:is|wears)/i;
const GARMENT_WORDS =
  /garment (?:measurements?|dimensions?)|(?:product|item|clothing|finished) (?:measurements?|dimensions?)|(?:laid|lying|measured) flat|measured across|pit to pit|body width|body length|half chest|produktmaße|artikelmaße|flach gemessen|mesures? (?:du (?:produit|vêtement)|à plat)|medidas (?:del producto|de la prenda)|misure (?:del )?(?:prodotto|capo)|leg opening|front rise/i;

const BODY_CHART: Chart = {
  fit: {},
  kind: 'body',
  note: 'This chart says which body each size is for, not what the garment measures, so it was not used. Look for "garment" or "product measurements", or measure it lying flat.',
};
const noChart = (note: string): Chart => ({ fit: {}, kind: 'none', note });
const noSuchSize = (size: string) => noChart(`The chart has no size ${size}.`);
const shopNote = (size: string, unit: Unit) =>
  `The shop's own measurements of size ${size}${unit === 'in' ? ', turned from inches into centimetres' : ''}.`;

/* ---------- which measurements a garment has ---------- */
const UPPER_BODY: Field[] = ['chest', 'shoulder', 'length', 'sleeve', 'hem'];
const FIELDS_BY_SLOT: Partial<Record<Slot, Field[]>> = {
  base: UPPER_BODY,
  top: UPPER_BODY,
  mid: UPPER_BODY,
  outer: UPPER_BODY,
  bottom: ['waist', 'hip', 'rise', 'inseam', 'hem', 'length'],
  full: ['chest', 'shoulder', 'length', 'sleeve', 'waist', 'hip', 'inseam', 'rise', 'hem'],
};
const TROUSERS: GarmentType[] = ['jeans', 'chinos', 'trousers', 'sweats', 'leggings', 'shorts'];

function fieldsFor(type: GarmentType) {
  const fields = new Set<Field>(FIELDS_BY_SLOT[TYPES[type].slot] ?? []);
  // "length" on trousers is the outside leg, which Dresser does not use
  if (TROUSERS.includes(type)) {
    fields.delete('length');
  }
  return fields;
}

/* ---------- one table ---------- */
/** What a table says about one size. Null when it is not a size chart. */
function readTable(table: Table, size: string, allowed: Set<Field>): Chart | null {
  const width = Math.max(...table.rows.map(row => row.length));
  const rows = table.rows.map(row => (row.length === width - 1 ? ['', ...row] : row));
  const cells = cellsOfSize(rows, size);
  if (!cells || cells === 'no such size') {
    return cells && noSuchSize(size);
  }
  const measured = cells.filter(([label, value]) => fieldOf(label) && numbersIn(value).length);
  if (!measured.length) {
    return null;
  }
  const labels = cells.map(([label]) => label).join(' ');
  return judge(measured, `${table.around} ${labels} ${rows[0].join(' ')}`, allowed, size);
}

function cellsOfSize(rows: string[][], size: string): Cell[] | 'no such size' | null {
  const sizesAt = rows.findIndex(row => row.slice(1).filter(looksLikeSize).length > 1);
  const hasFieldsDown = rows.some((row, i) => i !== sizesAt && fieldOf(row[0]));
  if (sizesAt >= 0 && hasFieldsDown) {
    return cellsInColumn(rows, sizesAt, size);
  }
  const fieldsAt = rows.findIndex(row =>
    row.slice(1).some(cell => fieldOf(cell) || /neck|thigh|height/i.test(cell)),
  );
  return fieldsAt >= 0 ? cellsInRow(rows, fieldsAt, size) : null;
}

/** Sizes across the top, one measurement in each row. */
function cellsInColumn(rows: string[][], sizesAt: number, size: string): Cell[] | 'no such size' {
  const [best] = rows[sizesAt]
    .map((cell, column) => ({ column, match: column ? sizeMatch(cell, size) : 0 }))
    .sort((a, b) => b.match - a.match);
  if (!best.match) {
    return 'no such size';
  }
  return rows.filter((_, i) => i !== sizesAt).map(row => [row[0], row[best.column] ?? '']);
}

/** Measurements across the top, one size in each row. */
function cellsInRow(rows: string[][], fieldsAt: number, size: string) {
  const head = rows[fieldsAt];
  const body = rows.slice(fieldsAt + 1);
  const matchOf = (row: string[]) => {
    const secondIsSize = row.length > 2 && looksLikeSize(row[1] ?? '') && !fieldOf(head[1] ?? '');
    return Math.max(sizeMatch(row[0], size), secondIsSize ? sizeMatch(row[1], size) : 0);
  };
  const best = body.map(row => ({ row, match: matchOf(row) })).sort((a, b) => b.match - a.match)[0];
  if (!best?.match) {
    return body.some(row => looksLikeSize(row[0])) ? 'no such size' : null;
  }
  return head.map((label, i): Cell => [label, best.row[i] ?? '']).slice(1);
}

/* ---------- what the cells of one size say ---------- */
/** Decides whether the numbers are the garment or a body, and turns them into a fit. */
function judge(cells: Cell[], around: string, allowed: Set<Field>, size: string): Chart {
  if (!GARMENT_WORDS.test(around) && looksLikeBody(cells, around)) {
    return BODY_CHART;
  }
  const unit = unitOf(cells.flat().join(' ')) ?? unitOf(around) ?? guessUnit(cells);
  const fit = fitFrom(cells, allowed, unit);
  return Object.keys(fit).length
    ? { fit, kind: 'garment', note: shopNote(size, unit) }
    : noChart('No measurement in this chart fits this kind of garment.');
}

function looksLikeBody(cells: Cell[], around: string) {
  if (BODY_WORDS.test(around) || cells.some(([, value]) => isRange(value))) {
    return true;
  }
  const fields = cells.map(([label]) => fieldOf(label)!);
  const girths = fields.filter(field => ['chest', 'waist', 'hip'].includes(field));
  const hasOnlyBodyFields = fields.every(field =>
    ['chest', 'waist', 'hip', 'inseam', 'sleeve'].includes(field),
  );
  return hasOnlyBodyFields && girths.length > 1;
}

/** Below these a number can only be inches: no chest measures 22 cm. */
const LEAST_CENTIMETRES: Partial<Record<Field, number>> = {
  chest: 32,
  length: 38,
  shoulder: 25,
  waist: 45,
  hip: 45,
  inseam: 38,
};
function guessUnit(cells: Cell[]): Unit {
  const tooSmall = cells.filter(([label, cell]) => {
    const least = LEAST_CENTIMETRES[fieldOf(label)!];
    const value = valueIn(cell);
    return least !== undefined && value > 0 && value < least;
  });
  return tooSmall.length > cells.length / 2 ? 'in' : 'cm';
}

function fitFrom(cells: Cell[], allowed: Set<Field>, chartUnit: Unit): GarmentFit {
  const fit: GarmentFit = {};
  const hasFrontRise = cells.some(([label]) => /front/i.test(label));
  // the shoulder first, because a sleeve measured from the neck needs it
  const isShoulder = (label: string) => +/shoulder/i.test(label);
  for (const [label, cell] of [...cells].sort((a, b) => isShoulder(b[0]) - isShoulder(a[0]))) {
    const field = fieldOf(label)!;
    const isBackLength = field === 'length' && /back|rücken|dos/i.test(label);
    const isKnown = fit[field] !== undefined && !isBackLength;
    const isBackRise = field === 'rise' && /back/i.test(label) && hasFrontRise;
    if (!allowed.has(field) || isKnown || isBackRise) {
      continue;
    }
    const unit = /cm/i.test(cell) ? 'cm' : (unitOf(cell) ?? unitOf(label) ?? chartUnit);
    const measure = toDresserMeasure(field, label, valueIn(cell), unit, fit);
    if (measure !== null) {
      fit[field] = measure;
    }
  }
  return fit;
}

/* ---------- the whole chart ---------- */
/** Reads a chart by rules. kind 'none' means nothing usable was found. */
export function readChart(source: string, type: GarmentType, size: string, isHtml = false): Chart {
  const allowed = fieldsFor(type);
  if (!allowed.size) {
    return noChart('Measurements are only used for clothes, not for shoes and accessories.');
  }
  const text = isHtml ? pageText(source) : source;
  const tables = [...tablesIn(source, isHtml), ...(isHtml ? tablesIn(text, false) : [])];
  const charts = tables
    .map(table => readTable(table, size, allowed))
    .filter((chart): chart is Chart => !!chart);
  const fieldCount = (chart: Chart) => Object.keys(chart.fit).length;
  const [fullest] = charts
    .filter(chart => chart.kind === 'garment')
    .sort((a, b) => fieldCount(b) - fieldCount(a));
  if (fullest) {
    return fullest;
  }
  const bodyChart = charts.find(chart => chart.kind === 'body');
  return (
    (!bodyChart && readSentence(text, isHtml, allowed, size)) ||
    bodyChart ||
    charts[0] ||
    noChart('No size chart was found here.')
  );
}

/** "Chest 54 cm, length 70 cm": one size described in words. */
function readSentence(
  text: string,
  isHtml: boolean,
  allowed: Set<Field>,
  size: string,
): Chart | null {
  const cells = [
    ...text.matchAll(
      /(?<![a-zà-ÿ])((?:[a-zà-ÿ]+[ -]){0,3}[a-zà-ÿ]+)(\s*\([^)\n]{1,40}\))?\s*[:=–-]?\s*(\d{1,3}(?:[.,]\d{1,2})?\s?(?:cm|in(?:ch(?:es)?)?\b|"|”|″))/gi,
    ),
  ]
    .map(([, label, inBrackets, value]): Cell => [label + (inBrackets ?? ''), value])
    .filter(([label]) => fieldOf(label));
  const fields = new Set(cells.map(([label]) => fieldOf(label)));
  const isAboutGarment = GARMENT_WORDS.test(text) || (!BODY_WORDS.test(text) && !isHtml);
  if (fields.size < 2 || !isAboutGarment) {
    return null;
  }
  const namedSize = /(?:size|größe|taille|talla)\s*:?\s*((?:XX?S|S|M|L|X{1,3}L|\d{2}))\b/i.exec(
    text,
  )?.[1];
  if (namedSize && !sizeMatch(namedSize, size)) {
    return noChart(`These measurements are for size ${namedSize}, not ${size}.`);
  }
  const chart = judge(cells, text.slice(0, 3000), allowed, size);
  if (chart.kind === 'garment' && !namedSize) {
    return {
      ...chart,
      note: `Measurements from the shop. It does not say which size they are for, so check them against ${size}.`,
    };
  }
  return chart;
}

/* ---------- by a model ---------- */
const ChartAnswer = z.object({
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
const INSTRUCTIONS =
  'Read a clothing size chart. kind: garment when the numbers are the garment itself (often called product or garment measurements, or measured flat), body when they say which body a size is for. label: the row or column name as written. value: the number exactly as written for the size asked for, not converted. Leave out what is not listed for that size.';

/** Rules first. A model only for text they cannot read, and only numbers that really stand in the text are kept. */
export async function sizeChart(
  dresser: Dresser,
  source: string,
  type: GarmentType,
  size: string,
  isHtml = false,
): Promise<Chart> {
  const byRules = readChart(source, type, size, isHtml);
  const allowed = fieldsFor(type);
  if (byRules.kind !== 'none' || !hasAI() || !allowed.size) {
    return byRules;
  }
  const text = isHtml ? pageText(source) : source;
  if (!/\d{2}/.test(text) || !namesAField(text)) {
    return byRules;
  }
  try {
    const answer = await ask(dresser, {
      what: 'sizechart',
      schema: ChartAnswer,
      system: INSTRUCTIONS,
      text: `Garment: ${TYPES[type].label}. Size: ${size}.\n${quoted('chart', text.slice(0, 20_000))}`,
    });
    if (answer.kind === 'body') {
      return BODY_CHART;
    }
    if (answer.kind === 'unclear') {
      return byRules;
    }
    const fit = fitFromAnswer(answer, text, allowed);
    return Object.keys(fit).length
      ? {
          fit,
          kind: 'garment',
          note: `${shopNote(size, answer.unit)} Read by AI, so have a quick look.`,
        }
      : byRules;
  } catch (error) {
    if (error instanceof Fail) {
      return { ...byRules, note: `${byRules.note} ${error.message}` };
    }
    throw error;
  }
}

function fitFromAnswer(answer: z.infer<typeof ChartAnswer>, text: string, allowed: Set<Field>) {
  const inText = new Set(numbersIn(text));
  const fit: GarmentFit = {};
  for (const { field, label, value } of answer.values) {
    if (!allowed.has(field) || !inText.has(value)) {
      continue;
    }
    const measure = toDresserMeasure(field, label, value, answer.unit, fit);
    if (measure !== null) {
      fit[field] = measure;
    }
  }
  return fit;
}
