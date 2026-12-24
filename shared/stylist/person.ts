// One person, as far as the rules need to know them: how they look and what they wear.
import { slot } from '../clothes/kinds.ts';
import type { Item, Look, Settings, Tone } from '../types.ts';
import { type Shape, shapeOf } from './shape.ts';
import { toneOf } from './tones.ts';

export interface Person {
  look: Look;
  shape: Shape;
  dept: Settings['dept'];
  age?: number;
  /** How much they wear each colour next to the face, and on the legs. */
  near: Map<Tone, number>;
  low: Map<Tone, number>;
  /** How much they wear each kind. */
  kinds: Map<string, number>;
  own: number;
  bottoms: number;
  tops: number;
  /** The share of loud colours next to the face. */
  loud: number;
}
const LOUD = new Set<Tone>(['yellow', 'orange', 'red', 'pink', 'purple']);
const PALE = new Set<Tone>(['white', 'cream', 'yellow', 'pink', 'sky']);
export const isLoudTone = (tone: Tone) => LOUD.has(tone);
export const isPaleTone = (tone: Tone) => PALE.has(tone);

export const isNearFace = (item: Pick<Item, 'type'>) =>
  ['top', 'mid', 'outer', 'full'].includes(slot(item)) || item.type === 'scarf';

const known = new WeakMap<Item[], WeakMap<Settings, Person>>();
/** Everything the rules need, worked out once per state. */
export function person(items: Item[], settings: Settings, year = new Date().getFullYear()): Person {
  let people = known.get(items);
  if (!people) {
    people = new WeakMap();
    known.set(items, people);
  }
  let someone = people.get(settings);
  if (!someone) {
    someone = describe(items, settings, year);
    people.set(settings, someone);
  }
  return someone;
}
function describe(items: Item[], settings: Settings, year: number): Person {
  const look = settings.look ?? {};
  const own = items.filter(item => !item.home && !item.sport && slot(item) !== 'base');
  const nearFace = own.filter(isNearFace);
  const bottoms = own.filter(item => slot(item) === 'bottom');
  const age = ageOf(look, year);
  return {
    look,
    shape: look.derived?.shape ?? shapeOf(settings),
    dept: settings.dept,
    ...(age !== undefined && { age }),
    near: wornBy(nearFace, item => toneOf(item.hex)),
    low: wornBy(bottoms, item => toneOf(item.hex)),
    kinds: wornBy<string>(own, item => item.type),
    own: own.length,
    bottoms: bottoms.length,
    tops: nearFace.length,
    loud: own.length
      ? nearFace.filter(item => isLoudTone(toneOf(item.hex))).length / own.length
      : 0,
  };
}
function ageOf(look: Look, year: number) {
  if (look.derived) {
    return look.derived.age || undefined;
  }
  return look.born ? year - look.born : undefined;
}
/** How much is worn of each colour or kind. A piece counts more the more it was worn. */
function wornBy<K>(items: Item[], keyOf: (item: Item) => K): Map<K, number> {
  const sums = new Map<K, number>();
  for (const item of items) {
    const weight = 1 + Math.min(40, item.total || 0) / 10;
    sums.set(keyOf(item), (sums.get(keyOf(item)) ?? 0) + weight);
  }
  return sums;
}

/** The age to dress for: the real one, moved a little by how the person comes across. */
export const dressAge = ({ age, look }: Person) => {
  if (age === undefined) {
    return undefined;
  }
  if (look.seems === 'younger') {
    return age - Math.min(5, age * 0.15);
  }
  return look.seems === 'older' ? age + 4 : age;
};

/** How much is known, for saying what would help most. */
export const missing = ({ look, shape }: Person) =>
  [
    !look.eyes || !look.skin ? ('colouring' as const) : null,
    !shape.build ? ('build' as const) : null,
    !look.born ? ('age' as const) : null,
  ].filter(part => !!part);
