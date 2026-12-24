// What to do to a load besides choosing the programme.
import { hasRule } from '../care-rules.ts';
import { hsl } from '../clothes/colour.ts';
import type { GarmentType, Item } from '../types.ts';
import { clothOf, isDenim, isPale, lightness, losesDye, warmestFor } from './cloths.ts';
import type { Setting } from './programmes.ts';

export interface Tip {
  text: string;
  ids?: string[];
}
const ZIPS = [
  'jeans',
  'chinos',
  'trousers',
  'shorts',
  'hoodie',
  'jacket',
  'shell',
  'gilet',
  'overshirt',
  'skirt',
];
const isFine = (item: Item) => ['delicate', 'silk'].includes(clothOf(item));

const TIPS: [string, (item: Item) => boolean][] = [
  ['Treat stain', item => item.tags.some(tag => /\bstain/i.test(tag))],
  [
    'Inside out',
    item =>
      hasRule(item, 'inside-out') ||
      isDenim(item) ||
      item.pattern === 'print' ||
      lightness(item) < 0.35 ||
      clothOf(item) === 'wool',
  ],
  ['Zips closed', item => hasRule(item, 'fasten') || ZIPS.includes(item.type)],
  ['Mesh bag', item => hasRule(item, 'wash-bag') || isFine(item) || item.type === 'swimwear'],
];
export function tipsFor(items: Item[], setting?: Setting): Tip[] {
  const tips: Tip[] = TIPS.map(([text, isFor]) => ({
    text,
    ids: items.filter(isFor).map(item => item.id),
  })).filter(tip => tip.ids.length);
  const hatesSoftener = (item: Item) =>
    item.sport || ['outdoor', 'down'].includes(clothOf(item)) || hasRule(item, 'no-softener');
  if (items.some(hatesSoftener) || setting?.programme.softener === false) {
    tips.push({ text: 'No softener' });
  }
  return tips;
}

export function detergentFor(items: Item[]): string {
  const cloths = new Set(items.map(clothOf));
  if (cloths.has('wool') || cloths.has('silk')) {
    return 'Wool and silk detergent';
  }
  if (cloths.has('delicate')) {
    return 'Gentle detergent';
  }
  if (cloths.has('outdoor') || cloths.has('down')) {
    return 'Liquid detergent';
  }
  const isWhite = items.every(
    item => lightness(item) > 0.88 && hsl(item.hex).s < 0.3 && item.pattern === 'plain',
  );
  return isWhite && items.every(item => item.care?.bleach) ? 'White detergent' : 'Colour detergent';
}

/** Why nothing on this machine is safe for it. */
export function noProgrammeText(items: Item[]): string {
  const cloths = new Set(items.map(clothOf));
  if (cloths.has('wool')) {
    return 'No wool programme on this machine';
  }
  if (cloths.has('silk')) {
    return 'No silk programme on this machine';
  }
  if (cloths.has('down')) {
    return 'No programme for down on this machine';
  }
  if (cloths.has('outdoor')) {
    return 'No programme for rainwear on this machine';
  }
  return `No programme this gentle at ${Math.min(...items.map(warmestFor))}° or cooler`;
}

/** Dye could run: which pieces to leave out, the smaller side. */
export function dyeRiskIn(items: Item[]): Item[] {
  const running = items.filter(losesDye);
  const pale = items.filter(isPale);
  if (!running.length || !pale.length) {
    return [];
  }
  return running.length > pale.length ? pale : running;
}
