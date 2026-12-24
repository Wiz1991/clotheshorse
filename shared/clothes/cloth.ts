// What a piece is made of and what follows from it: how warm it is, how it is cleaned, where it goes after a day.
import type { After, GarmentType, Item } from '../types.ts';
import { info, isShoe, slot } from './kinds.ts';

type WithFabric = Pick<Item, 'comp'>;

/** Cloth that tears, felts or loses its shape in a normal wash. */
const SILK = /silk|seide|soie|seda|seta/i;
const FINE = /viscose|rayon|modal|lyocell|tencel|cupro|acetate|lace/i;

export const isMostly = (item: WithFabric, fibre: RegExp) =>
  (item.comp ?? []).some(part => fibre.test(part.fibre) && part.pct >= 40);
export const isWool = (item: WithFabric) =>
  isMostly(item, /wool|cashmere|merino|alpaca|mohair|laine|lana|wolle/i);
export const isSilk = (item: WithFabric) =>
  (item.comp ?? []).some(part => SILK.test(part.fibre) && part.pct >= 15);
export const isFine = (item: WithFabric) => isSilk(item) || isMostly(item, FINE);
export const isSynth = (item: WithFabric) => isMostly(item, /polyester|nylon|polyamid|acrylic/i);
export const isLeather = (item: Item) =>
  item.texture === 'leather' || isMostly(item, /leather|suede|nubuck|leder|cuir|cuero|pelle/i);
export const stretchy = (item: { type: GarmentType; comp?: Item['comp'] }) =>
  item.type === 'leggings' ||
  (item.comp ?? []).some(part => /elast|spandex|lycra/i.test(part.fibre) && part.pct >= 1);

export const isPatterned = (item: Item) => !!item.pattern && item.pattern !== 'plain';
export const isChunky = (item: Item) =>
  ['cable', 'waffle', 'cord', 'rib', 'twill', 'melange', 'fleece'].includes(item.texture);

// asked a hundred thousand times per plan, so remembered per garment (a changed garment is a new object)
const knownWarmths = new WeakMap<Item, number>();
export const warmth = (item: Item) => {
  let value = knownWarmths.get(item);
  if (value === undefined) {
    value = item.warm ?? info(item).clo * warmthFactor(item);
    knownWarmths.set(item, value);
  }
  return value;
};
function warmthFactor(item: Item) {
  if (isWool(item) && slot(item) === 'mid') {
    return 1.1;
  }
  if (item.texture === 'fleece') {
    return 1.2;
  }
  return item.texture === 'linen' ? 0.8 : 1;
}

/** What happens to a piece after wearing: straight to the laundry, on the pile of things to wear again, or back in the wardrobe. No counting: when something from the pile is washed is up to the person. */
export const after = (item: Item): After => item.after ?? usuallyAfter(item);
function usuallyAfter(item: Item): After {
  const usual = info(item).after;
  if (slot(item) === 'outer' || isShoe(item) || isLeather(item) || usual === 'wardrobe') {
    return 'wardrobe';
  }
  if (item.sport) {
    return 'laundry';
  }
  const staysFresh = (item.home && slot(item) !== 'base') || (item.type === 'tee' && isWool(item));
  return usual === 'laundry' && staysFresh ? 'worn' : usual;
}

/** Shoes, belts and bags are cleaned by hand, when somebody says so. */
export const wipes = (item: Item) => isShoe(item) || item.type === 'belt' || item.type === 'bag';
