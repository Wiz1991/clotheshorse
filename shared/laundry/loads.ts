// Which load a piece belongs to, and what to know before starting one.
import { labelSaysDyeRuns } from '../care-rules.ts';
import { isFine, isWool } from '../clothes/cloth.ts';
import { hsl } from '../clothes/colour.ts';
import { cap, shortName } from '../clothes/names.ts';
import type { GarmentType, Item } from '../types.ts';
import { tumbles } from '../washing.ts';
import { care } from './care.ts';
import type { Dry } from './wash-time.ts';

export type LoadKey = 'dark' | 'light' | 'delicate' | 'wool' | 'hand' | 'clean' | 'wipe';
export const LOADS: Record<LoadKey, { name: string; how: string }> = {
  dark: { name: 'Darks', how: '30°, inside out' },
  light: { name: 'Lights', how: '40°' },
  delicate: { name: 'Delicates', how: 'Gentle cycle at 30°' },
  wool: { name: 'Wool', how: 'Wool cycle at 30°, dry flat' },
  hand: { name: 'Hand wash', how: 'Cool water, press dry' },
  clean: { name: 'Dry cleaner', how: 'Drop off, allow 4 days' },
  wipe: { name: 'Wipe clean', how: 'Damp cloth, no machine' },
};
export function loadOf(item: Item): LoadKey {
  switch (care(item).wash) {
    case 'dryclean':
      return 'clean';
    case 'wool':
      return 'wool';
    case 'wipe':
      return 'wipe';
    case 'hand':
      return 'hand';
  }
  if (isWool(item)) {
    return 'wool';
  }
  if (isFine(item)) {
    return 'delicate';
  }
  return hsl(item.hex).l > 0.72 ? 'light' : 'dark';
}

/** Rough dry weight in kg, only to judge how full a machine is. */
export const KG: Partial<Record<GarmentType, number>> = {
  tee: 0.2,
  shirt: 0.25,
  polo: 0.25,
  roll: 0.3,
  knit: 0.45,
  cardigan: 0.5,
  hoodie: 0.7,
  overshirt: 0.6,
  blazer: 0.8,
  coat: 1.6,
  jacket: 0.9,
  shell: 0.5,
  gilet: 0.5,
  jeans: 0.8,
  chinos: 0.55,
  trousers: 0.5,
  sweats: 0.55,
  leggings: 0.2,
  shorts: 0.25,
  skirt: 0.35,
  dress: 0.45,
  jumpsuit: 0.6,
  beanie: 0.1,
  cap: 0.1,
  scarf: 0.2,
  gloves: 0.1,
  sleepwear: 0.45,
  swimwear: 0.15,
};
const USUAL_KG = 0.3;
export const weigh = (items: Item[]) =>
  items.reduce((sum, item) => sum + (KG[item.type] ?? USUAL_KG), 0);

const WOOL_KG = 1.6;
const DRUM_KG = 4;

export interface LoadRisk {
  text: string;
  /** the pieces to leave out to be safe */
  out: Item[];
}
export interface LoadPlan {
  temp?: number;
  because?: Item;
  /** 1 is a full machine */
  fill: number | null;
  risks: LoadRisk[];
  /** keep out of the dryer */
  hang: Item[];
}
const lightness = (item: Item) => hsl(item.hex).l;
const warmest = (item: Item) => care(item).temp ?? 30;

/** What to know before starting a load: the coolest label wins, how full it is, and what could go wrong. */
export function planLoad(key: LoadKey, items: Item[], dryer?: Dry): LoadPlan {
  const isNormalWash = key === 'dark' || key === 'light';
  const coolest =
    isNormalWash || key === 'wool'
      ? [...items].sort((one, other) => warmest(one) - warmest(other))[0]
      : undefined;
  const isLimited = coolest !== undefined && items.some(item => warmest(item) > warmest(coolest));
  const risks = isNormalWash ? [dyeRisk(items), unlabelledRisk(items)] : [];
  return {
    temp: coolest && warmest(coolest),
    because: isLimited ? coolest : undefined,
    fill: fillOf(key, items),
    risks: risks.filter(risk => risk !== null),
    hang: dryer?.dryer && isNormalWash ? items.filter(item => !tumbles(item, dryer)) : [],
  };
}
function fillOf(key: LoadKey, items: Item[]) {
  if (key === 'hand' || key === 'clean' || key === 'wipe') {
    return null;
  }
  return weigh(items) / (key === 'wool' ? WOOL_KG : DRUM_KG);
}
/** Denim always gives some dye off, anything dark or strong does while it is new. */
const losesDye = (item: Item) =>
  (labelSaysDyeRuns(item) && lightness(item) <= 0.58) ||
  (item.type === 'jeans' && lightness(item) < 0.45 && lightness(item) > 0.13) ||
  (item.total < 4 && (lightness(item) < 0.35 || (hsl(item.hex).s > 0.5 && lightness(item) < 0.6)));

function dyeRisk(items: Item[]): LoadRisk | null {
  const running = items.filter(losesDye);
  const pale = items.filter(item => lightness(item) > 0.58 && !running.includes(item));
  if (!running.length || !pale.length) {
    return null;
  }
  const names = (some: Item[], many: string) =>
    some.length > 2 ? many : some.map(item => `the ${shortName(item)}`).join(' and ');
  return {
    text: `${cap(names(running, 'the darkest items'))} can lose dye onto ${names(pale, 'the paler ones')}.`,
    // leave out the smaller side
    out: running.length > pale.length ? pale : running,
  };
}
function unlabelledRisk(items: Item[]): LoadRisk | null {
  const unlabelled = items.filter(item => !item.care && !item.comp?.length);
  if (!unlabelled.length) {
    return null;
  }
  const which =
    unlabelled.length > 1 ? `${unlabelled.length} of these` : `the ${shortName(unlabelled[0])}`;
  return {
    text: `No care label on file for ${which}. Check it before washing.`,
    out: unlabelled,
  };
}
