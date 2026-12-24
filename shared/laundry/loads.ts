// Which load a piece belongs to, and what to know before starting one.
import { labelSaysDyeRuns } from '../care-rules.ts';
import { isFine, isWool } from '../clothes/cloth.ts';
import { hsl } from '../clothes/colour.ts';
import { cap, shortName } from '../clothes/names.ts';
import type { Item } from '../types.ts';
import { care } from './care.ts';
import { tumbles } from './dryer.ts';
import type { Dry } from './wash-time.ts';
import { weigh } from './weight.ts';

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
