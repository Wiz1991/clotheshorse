// How a piece has to be cleaned.

import { isFine, isLeather, isMostly, isSynth, isWool, wipes } from '../clothes/cloth.ts';
import { hsl } from '../clothes/colour.ts';
import type { Care, Item } from '../types.ts';

const COTTON = /cotton|baumwoll|coton|algod|katoen/i;
const STANDS_LOW_HEAT = /cotton|baumwoll|coton|algod|katoen|polyester|polyamid|nylon/i;

/** Plain cotton things that low heat in a dryer does no harm. What stretches, is printed, or is made of anything else or of something unknown hangs. */
const isSturdy = (item: Item) =>
  ['tee', 'sweats', 'hoodie', 'sleepwear'].includes(item.type) &&
  !item.sport &&
  item.pattern !== 'print' &&
  !isSynth(item) &&
  isMostly(item, COTTON) &&
  item.comp.every(
    part =>
      STANDS_LOW_HEAT.test(part.fibre) ||
      (/elast|spandex|lycra/i.test(part.fibre) && part.pct <= 3),
  );

const goesToTheCleaner = (item: Item) =>
  (['coat', 'trousers', 'blazer'].includes(item.type) && isWool(item)) ||
  item.type === 'blazer' ||
  isLeather(item) ||
  (isMostly(item, /silk|viscose/i) && item.type === 'dress');

/** What the label says. Without one, and for whatever was not read from it, the cloth decides, on the careful side. */
export function care(item: Item): Care {
  if (item.care) {
    return item.care.tumble === undefined && item.care.wash === 'machine'
      ? { ...item.care, tumble: isSturdy(item) }
      : item.care;
  }
  if (wipes(item)) {
    return { wash: 'wipe', iron: 0, bleach: false, tumble: false };
  }
  if (goesToTheCleaner(item)) {
    return { wash: 'dryclean', iron: 1, bleach: false, tumble: false };
  }
  if (isWool(item)) {
    return { wash: 'wool', temp: 30, iron: 1, bleach: false, tumble: false };
  }
  if (isFine(item)) {
    return { wash: 'machine', temp: 30, mild: true, iron: 1, bleach: false, tumble: false };
  }
  return {
    wash: 'machine',
    temp: hsl(item.hex).l > 0.85 && !isSynth(item) ? 40 : 30,
    iron: isSynth(item) ? 1 : 2,
    bleach: false,
    tumble: isSturdy(item),
  };
}
export const dryClean = (item: Item) => care(item).wash === 'dryclean';
