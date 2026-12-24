// What the words and numbers of a size chart mean: which measurement a label names, its unit, and how Dresser keeps it.
import type { GarmentFit } from '../../../shared/types.ts';

export type Field = keyof GarmentFit;
export type Unit = 'cm' | 'in';

// order matters: "sleeve length" is a sleeve, "waist" on its own comes after "body width"
const FIELD_NAMES: [Field | null, RegExp][] = [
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

export const fieldOf = (label: string) =>
  FIELD_NAMES.find(([, words]) => words.test(label))?.[0] ?? null;
/** Whether a text speaks of any measurement that Dresser keeps. */
export const namesAField = (text: string) =>
  FIELD_NAMES.some(([field, words]) => field && words.test(text));

export const numbersIn = (text: string) =>
  [
    ...text
      .replace(/(\d)\s?1\/2/g, '$1.5')
      .replace(/(\d)\s?1\/4/g, '$1.25')
      .replace(/(\d)\s?3\/4/g, '$1.75')
      .replace(/½/g, '.5')
      .replace(/¼/g, '.25')
      .replace(/¾/g, '.75')
      .matchAll(/\d{1,3}(?:[.,]\d{1,2})?/g),
  ].map(match => +match[0].replace(',', '.'));

export const isRange = (text: string) =>
  /\d\s?(?:-|–|—|to|bis|à|\/)\s?\d{2}/.test(text.replace(/\d\s?1\/[24]|3\/4/g, '1'));

export function unitOf(text: string): Unit | null {
  if (/\bcm\b|centimet|zentimeter/i.test(text)) {
    return 'cm';
  }
  return /\b(?:in|inch(?:es)?|zoll|pouces|pulgadas)\b\.?|\d\s?(?:"|”|″)/i.test(text) ? 'in' : null;
}

/** The number in a cell that has one. Of "54 cm / 21.3 in" the centimetres. */
export function valueIn(cell: string): number {
  const numbers = numbersIn(cell);
  const hasBothUnits = /cm/i.test(cell) && /in|"|”|″/i.test(cell) && numbers.length > 1;
  if (!hasBothUnits) {
    return numbers[0];
  }
  const centimetres = cell.match(/([\d.,]+)\s*cm/i)?.[1] ?? '';
  return numbersIn(centimetres)[0] ?? numbers[0];
}

/** Brings one number to centimetres and to the way Dresser measures: chest, shoulder, sleeve, length and hem flat, waist and hip all the way round. */
export function toDresserMeasure(
  field: Field,
  label: string,
  value: number,
  unit: Unit,
  soFar: GarmentFit,
): number | null {
  let size = unit === 'in' ? value * 2.54 : value;
  const isFlat = /flat|half|across|pit to pit|1\/2|halb|demi|à plat/i.test(label);
  const isRound = /circumference|around|full|umfang|tour|contorno|circonferenza/i.test(label);
  if (field === 'chest' && (isRound || (!isFlat && size > 76))) {
    size /= 2;
  }
  if (field === 'hem' && (isRound || size > 60)) {
    size /= 2;
  }
  if (field === 'waist' && !isRound && (isFlat || size < 58)) {
    size *= 2;
  }
  if (field === 'hip' && !isRound && (isFlat || size < 76)) {
    size *= 2;
  }
  const isFromNeck = /cent(?:er|re) back|rückenmitte|milieu dos/i.test(label);
  if (field === 'sleeve' && isFromNeck && soFar.shoulder) {
    size -= soFar.shoulder / 2;
  }
  const [least, most] = LIMITS[field];
  return size >= least && size <= most ? Math.round(size * 10) / 10 : null;
}
