// Which programmes of a washing machine are safe for a load, and which is best.
import type { Fabric, Item, Machine, Programme } from '../types.ts';
import {
  actionOf,
  type Cloth,
  clothOf,
  gentleness,
  isDark,
  isMachineLabelled,
  isMadeFor,
  spinOf,
  warmestFor,
} from './cloths.ts';
import { weigh } from './weight.ts';

export interface Setting {
  programme: Programme;
  temp: number;
  spin?: number;
  /** kg this load may weigh */
  max?: number;
}
export type Washer = Pick<Machine, 'programmes' | 'kg' | 'spins'>;

/** How much of the drum a programme may fill, from rough to gentle. */
const DRUM_SHARE = [1, 2 / 3, 1 / 3];
/** Programmes that may take a cloth, best first. */
const TAKES: Record<Cloth, Fabric[]> = {
  cotton: ['cotton', 'mixed', 'synthetic', 'delicate'],
  synthetic: ['synthetic', 'mixed', 'delicate'],
  delicate: ['delicate', 'silk'],
  silk: ['silk'],
  wool: ['wool'],
  outdoor: ['outdoor'],
  down: ['down'],
};
const GENERAL: Fabric[] = ['cotton', 'synthetic', 'mixed', 'delicate', 'wool', 'silk'];

/** What a machine without a manual on file can be expected to do. Its names are never shown. */
export const USUAL: Washer = {
  spins: [],
  programmes: (
    [
      ['cotton', 'normal', 7, ['cotton', 'mixed']],
      ['synthetic', 'mild', 3.5, ['synthetic', 'mixed', 'outdoor']],
      ['delicate', 'mild', 2, ['delicate', 'down']],
      ['wool', 'verymild', 2, ['wool', 'silk']],
    ] as const
  ).map(([id, action, kg, fabrics]) => ({
    id,
    name: id,
    use: 'wash',
    fabrics: [...fabrics],
    action,
    temps: [0, 20, 30, 40, 60],
    kg,
    unsure: [],
    by: 'you',
  })),
};

/** Warm enough to clean, and no warmer than the strictest label. Dark dye keeps longer at 30°. */
export function targetOf(items: Item[]) {
  const isTender = items.some(
    item => !['cotton', 'synthetic'].includes(clothOf(item)) || isDark(item),
  );
  return Math.min(...items.map(warmestFor), isTender ? 30 : 40);
}

/** How gently the programme has to move for this piece. A manual that names wool or silk has settled that. */
function gentlenessFor(item: Item, programme: Programme) {
  const cloth = clothOf(item);
  if ((cloth === 'wool' || cloth === 'silk') && programme.fabrics.includes(cloth)) {
    return item.care?.mild ? 1 : 0;
  }
  return gentleness(actionOf(item));
}
/** A special programme only takes what it is made for. Null for one that takes the general kinds. */
function onlyFor({ special, fabrics }: Programme): Fabric[] | null {
  if (special) {
    return [special];
  }
  return fabrics.some(fabric => GENERAL.includes(fabric))
    ? null
    : fabrics.filter(fabric => fabric !== 'hand');
}
/** How far down the list of each cloth the programme stands. 0 is best, null when it does not take all of it. */
function placesOf(items: Item[], programme: Programme): number[] | null {
  const only = onlyFor(programme);
  if (only) {
    return items.every(item => only.some(fabric => isMadeFor(fabric, item))) ? [0] : null;
  }
  const placeOf = (cloth: Cloth) => {
    const place = TAKES[cloth].findIndex(fabric => programme.fabrics.includes(fabric));
    const mayGoWithSynthetics =
      cloth === 'outdoor' &&
      programme.fabrics.includes('synthetic') &&
      items.filter(item => clothOf(item) === cloth).every(isMachineLabelled);
    return place < 0 && mayGoWithSynthetics ? 2 : place;
  };
  const places = [...new Set(items.map(clothOf))].map(placeOf);
  return places.includes(-1) ? null : places;
}
/** The warmest that is warm enough, or the coolest there is. Null when all are too hot. */
function temperatureFor({ temps }: Programme, most: number, wanted: number) {
  const allowed = temps.filter(temp => temp <= most);
  const enough = allowed.filter(temp => temp <= wanted);
  if (enough.length) {
    return Math.max(...enough);
  }
  return allowed.length ? Math.min(...allowed) : null;
}
function spinFor(programme: Programme, washer: Washer, items: Item[]) {
  const most = Math.min(programme.spin ?? Infinity, spinOf(items));
  const choices = washer.spins.filter(spin => spin <= most);
  if (choices.length) {
    return Math.max(...choices);
  }
  const isUnknown = programme.spin === undefined && !washer.spins.length;
  return isUnknown || !Number.isFinite(most) ? undefined : most;
}
function roomFor(programme: Programme, washer: Washer) {
  const limits = [
    programme.kg,
    washer.kg && washer.kg * DRUM_SHARE[gentleness(programme.action)],
  ].filter((kg): kg is number => !!kg);
  return limits.length ? Math.round(Math.min(...limits) * 10) / 10 : undefined;
}

/** Every programme that is safe for all of these, best first. `isByHand`: only programmes the manual allows for things to wash by hand. */
export function safeFor(
  washer: Washer,
  items: Item[],
  isByHand = false,
  use: 'wash' | 'washdry' = 'wash',
): Setting[] {
  const most = Math.min(...items.map(warmestFor));
  const wanted = targetOf(items);
  const kg = weigh(items);
  const safe: { setting: Setting; score: number }[] = [];
  for (const programme of washer.programmes) {
    const gentlest = Math.max(...items.map(item => gentlenessFor(item, programme)));
    const extraGentle = gentleness(programme.action) - gentlest;
    const isWrongKind = programme.use !== use || !programme.temps.length;
    if (isWrongKind || extraGentle < 0 || (isByHand && !programme.fabrics.includes('hand'))) {
      continue;
    }
    const places = placesOf(items, programme);
    const temp = temperatureFor(programme, most, wanted);
    if (!places || temp === null) {
      continue;
    }
    const spin = spinFor(programme, washer, items);
    const max = roomFor(programme, washer);
    // closest in cloth, temperature and movement; made for exactly this; long enough to clean
    const score =
      (onlyFor(programme) ? 1.5 : 0) -
      (places.reduce((sum, place) => sum + place, 0) / places.length) * 2 -
      extraGentle * 1.2 -
      Math.abs(temp - wanted) / 10 -
      (programme.quick ? 3 : 0) -
      (max && kg > max ? 2 : 0) -
      programme.unsure.length * 0.5;
    const setting = { programme, temp, ...(spin !== undefined && { spin }), ...(max && { max }) };
    safe.push({ setting, score });
  }
  return safe.sort((one, other) => other.score - one.score).map(({ setting }) => setting);
}
