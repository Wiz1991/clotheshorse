// What may go in the dryer, on which programme, and what dries another way.
import { hasRule } from '../care-rules.ts';
import type { Fabric, Item, Programme } from '../types.ts';
import { care } from './care.ts';
import { type Cloth, clothOf, gentleness, isMadeFor } from './cloths.ts';
import { stainOf } from './stains.ts';
import type { Dry } from './wash-time.ts';
import { weigh } from './weight.ts';

/** Drying programmes that may take a cloth, best first. Wool and silk only when they are named. */
const DRIES: Record<Cloth, Fabric[]> = {
  cotton: ['cotton', 'mixed', 'synthetic'],
  synthetic: ['synthetic', 'mixed'],
  delicate: ['delicate', 'synthetic'],
  silk: ['silk'],
  wool: ['wool'],
  outdoor: ['outdoor', 'synthetic'],
  down: ['down', 'synthetic'],
};
const HOT_ENOUGH: Cloth[] = ['cotton', 'synthetic', 'outdoor', 'down'];
/** Weights are rough, so a sum that is over by a rounding error still fits. */
const ROUNDING = 0.01;

/** Heat would set a stain that is still there. */
const mustHang = (item: Item) =>
  hasRule(item, 'line-dry') || hasRule(item, 'dry-flat') || !!stainOf(item);
/** The heat a label allows in a dryer: 0 none, 1 low, 2 normal. Without dots it is low, and so it is for whatever is delicate. */
export function heatOf(item: Item): 0 | 1 | 2 {
  const { wash, tumble, heat } = care(item);
  const isWashed = wash === 'machine' || wash === 'wool';
  if (!isWashed || !tumble || mustHang(item)) {
    return 0;
  }
  return heat === 2 && HOT_ENOUGH.includes(clothOf(item)) ? 2 : 1;
}

/** How far down the list of the item's cloth the programme stands. 0 is best, -1 is not at all. */
function placeOf(item: Item, programme: Programme) {
  if (programme.special) {
    return isMadeFor(programme.special, item) ? 0 : -1;
  }
  return DRIES[clothOf(item)].findIndex(fabric => programme.fabrics.includes(fabric));
}
/** Ready for the cupboard, unless it is all shirts that get ironed. Setting a time by hand comes last. */
function levelPenalty({ level }: Programme, isForIroning: boolean) {
  switch (level) {
    case 'iron':
      return isForIroning ? 0 : 2;
    case 'extra':
      return 1.5;
    case 'time':
      return 2.5;
    default:
      return isForIroning ? 1 : 0;
  }
}
/** Every drying programme that is safe for all of these, best first. Low heat suits a piece that may have normal heat, never the other way round. */
export function dryersFor(items: Item[], dryer?: Dry): Programme[] {
  if (!dryer?.dryer || !dryer.dries || !items.length || items.some(item => !heatOf(item))) {
    return [];
  }
  const gentlest = items.some(item => heatOf(item) === 1) ? 1 : 0;
  const kg = weigh(items);
  const isForIroning = items.every(item => item.type === 'shirt' && care(item).iron > 0);
  const safe: { programme: Programme; score: number }[] = [];
  for (const programme of dryer.dries) {
    const extraGentle = gentleness(programme.action) - gentlest;
    if (programme.use !== 'dry' || extraGentle < 0) {
      continue;
    }
    const places = items.map(item => placeOf(item, programme));
    if (places.includes(-1)) {
      continue;
    }
    const score =
      (programme.special ? 1.5 : 0) -
      places.reduce((sum, place) => sum + place, 0) / places.length -
      extraGentle * 0.8 -
      levelPenalty(programme, isForIroning) -
      (programme.quick ? 3 : 0) -
      (programme.kg && kg > programme.kg ? 2 : 0) -
      programme.unsure.length * 0.5;
    safe.push({ programme, score });
  }
  return safe.sort((one, other) => other.score - one.score).map(({ programme }) => programme);
}
/** Whether a piece goes in the dryer: on which programme, or just true while its programmes are not on file. Wool and silk need a programme that names them. */
export function tumbles(item: Item, dryer?: Dry): Programme | true | null {
  if (!dryer?.dryer || !heatOf(item)) {
    return null;
  }
  if (dryer.dries?.length) {
    return dryersFor([item], dryer)[0] ?? null;
  }
  return ['wool', 'silk'].includes(clothOf(item)) ? null : true;
}

const isWoolly = (item: Item) =>
  clothOf(item) === 'wool' || item.type === 'knit' || item.type === 'cardigan';
/** The words on the label decide, then the kind of garment: a wet jumper stretches on a hanger. */
const driesFlat = (item: Item) =>
  hasRule(item, 'dry-flat') || (isWoolly(item) && !hasRule(item, 'line-dry'));

/** One turn of the dryer. */
export interface Tumble {
  /** only with drying programmes on file */
  programme?: Programme;
  heat: 1 | 2;
  items: Item[];
}
/** What happens to things after the wash: which turns of the dryer, what hangs, what lies flat. A dryer holds less than the drum, so one wash can need several turns. */
export function drying(
  items: Item[],
  dryer?: Dry,
): { tumble: Tumble[]; hang: Item[]; flat: Item[] } {
  const inDryer = items.filter(item => tumbles(item, dryer));
  const others = items.filter(item => !inDryer.includes(item));
  return {
    tumble: turnsFor(inDryer, dryer),
    hang: others.filter(item => !driesFlat(item)),
    flat: others.filter(driesFlat),
  };
}
interface Turn {
  programme: Programme;
  items: Item[];
}
function turnsFor(items: Item[], dryer?: Dry): Tumble[] {
  if (!items.length) {
    return [];
  }
  if (!dryer?.dries?.length) {
    return [{ heat: Math.min(...items.map(heatOf)) as 1 | 2, items }];
  }
  const turns: Turn[] = [];
  for (const item of items) {
    const programme = tumbles(item, dryer) as Programme;
    const same = turns.find(turn => turn.programme.id === programme.id);
    if (same) {
      same.items.push(item);
    } else {
      turns.push({ programme, items: [item] });
    }
  }
  while (joinTwo(turns, items, dryer)) {
    // until no two of them fit together any more
  }
  return turns.flatMap(({ programme, items: all }) =>
    splitByWeight(all, programme.kg).map(
      (part): Tumble => ({ programme, heat: gentleness(programme.action) ? 1 : 2, items: part }),
    ),
  );
}
/** One turn for two when one programme is safe for all of it and it fits. */
function joinTwo(turns: Turn[], items: Item[], dryer: Dry) {
  for (const one of turns) {
    for (const other of turns) {
      if (one === other) {
        continue;
      }
      const all = items.filter(item => one.items.includes(item) || other.items.includes(item));
      const programme = dryersFor(all, dryer).find(({ kg }) => !kg || weigh(all) <= kg + ROUNDING);
      if (programme) {
        one.programme = programme;
        one.items = all;
        turns.splice(turns.indexOf(other), 1);
        return true;
      }
    }
  }
  return false;
}
/** As many as fit in one go, then the rest. The order is kept, so the urgent ones go first. */
export function splitByWeight(items: Item[], most = Infinity): Item[][] {
  const parts: Item[][] = [];
  for (const item of items) {
    const roomy = parts.find(part => weigh([...part, item]) <= most + ROUNDING);
    if (roomy) {
      roomy.push(item);
    } else {
      parts.push([item]);
    }
  }
  return parts;
}
