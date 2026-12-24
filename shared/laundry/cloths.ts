// What kind of cloth a piece is, and how it has to be handled in a machine.
// Labels and manuals rarely give a spin speed for a garment, so SPIN holds careful limits of our own. The programme's own maximum still applies.
import { labelSaysDyeRuns } from '../care-rules.ts';
import { isFine, isSilk, isSynth, isWool } from '../clothes/cloth.ts';
import { hsl } from '../clothes/colour.ts';
import type { Action, Fabric, Item } from '../types.ts';
import { care } from './care.ts';

export type Cloth = 'cotton' | 'synthetic' | 'delicate' | 'silk' | 'wool' | 'outdoor' | 'down';
/** From rough to gentle. */
export const ACTIONS = ['normal', 'mild', 'verymild'] as const;
export const gentleness = (action: Action) => ACTIONS.indexOf(action);
const SPIN: Record<Cloth, number> = {
  cotton: 1200,
  synthetic: 800,
  delicate: 600,
  silk: 600,
  wool: 800,
  outdoor: 800,
  down: 1000,
};

const isDown = (item: Item) =>
  (item.comp ?? []).some(part => /\bdown\b|daune|duvet|plum/i.test(part.fibre));
export const isDenim = (item: Item) => item.type === 'jeans' || item.texture === 'denim';

export function clothOf(item: Item): Cloth {
  if (isWool(item) || care(item).wash === 'wool') {
    return 'wool';
  }
  if (isSilk(item)) {
    return 'silk';
  }
  if (isFine(item)) {
    return 'delicate';
  }
  if (isDown(item)) {
    return 'down';
  }
  if (item.type === 'shell') {
    return 'outdoor';
  }
  return isSynth(item) ? 'synthetic' : 'cotton';
}
/** Neither a label nor a fabric is on file. */
export const unknown = (item: Item) => !item.care && !item.comp?.length;

/** How gently it must be handled. The label decides. Where it was not read for the bars under the tub, the cloth does, on the careful side. */
export function actionOf(item: Item): Action {
  const cloth = clothOf(item);
  if (cloth === 'wool' || cloth === 'silk') {
    return 'verymild';
  }
  if (item.care?.mild !== undefined && cloth !== 'delicate') {
    return item.care.mild ? 'mild' : 'normal';
  }
  const isUnsure = unknown(item) && !isDenim(item);
  return cloth !== 'cotton' || isUnsure ? 'mild' : 'normal';
}
/** The highest rpm that is kind to all of it. */
export const spinOf = (items: Item[]) =>
  Math.min(
    ...items.map(item => {
      const most = SPIN[clothOf(item)];
      return care(item).mild ? Math.min(800, most) : most;
    }),
  );

export const lightness = (item: Item) => hsl(item.hex).l;
export const isDark = (item: Item) => lightness(item) <= 0.72;
/** The highest temperature it may have. */
export const warmestFor = (item: Item) => (unknown(item) ? 30 : (care(item).temp ?? 30));
export const isMachineLabelled = (item: Item) => item.care?.wash === 'machine';

const isSturdyCloth = (item: Item) => ['cotton', 'synthetic'].includes(clothOf(item));
/** Whether a piece is one of the things a special programme is made for. Rainwear may go with the sportswear when its label allows the machine. */
const MADE_FOR: Partial<Record<Fabric, (item: Item) => boolean>> = {
  dark: item => isDark(item) && isSturdyCloth(item),
  denim: item => isDenim(item) && isDark(item),
  shirts: item => item.type === 'shirt' && isSturdyCloth(item),
  sport: item =>
    (clothOf(item) === 'synthetic' && !!item.sport) ||
    (clothOf(item) === 'outdoor' && isMachineLabelled(item)),
  outdoor: item => clothOf(item) === 'outdoor',
  down: item => clothOf(item) === 'down',
  wool: item => clothOf(item) === 'wool',
  silk: item => clothOf(item) === 'silk',
  delicate: item => clothOf(item) === 'delicate',
};
export const isMadeFor = (special: Fabric, item: Item) => !!MADE_FOR[special]?.(item);

/** What the label warns about. Without a warning: denim always gives off some dye, anything dark or strong does while it is new. */
export const losesDye = (item: Item) =>
  (labelSaysDyeRuns(item) && lightness(item) <= 0.58) ||
  (isDenim(item) && lightness(item) < 0.45 && lightness(item) > 0.13) ||
  (item.total < 4 && (lightness(item) < 0.35 || (hsl(item.hex).s > 0.5 && lightness(item) < 0.6)));
export const isPale = (item: Item) => lightness(item) > 0.58 && !losesDye(item);
