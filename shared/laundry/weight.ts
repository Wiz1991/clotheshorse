// Rough weights, only to judge how full a machine is.
import type { GarmentType, Item } from '../types.ts';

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
