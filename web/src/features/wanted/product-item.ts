import { ctxOf, kindOf, outfits, pieces, slot, TYPES } from '../../../../shared/logic.ts';
import type { GarmentFit, GarmentType, Item, State } from '../../../../shared/types.ts';

/** Colours to draw a kind of garment in, as long as its own is not known. */
const USUAL_COLOURS: Partial<Record<GarmentType, string>> = {
  jeans: '#2b3f66',
  shirt: '#dfe5ee',
  dress: '#3a3c42',
  chinos: '#b7a27f',
  trousers: '#4a4d55',
  coat: '#3b3d42',
};
const PLAIN_COLOUR = '#5f6f86';
const SMART_FORMALITY = 3.6;
const MOST_MATCHES = 5;

interface Product {
  type: GarmentType;
  name: string;
  size: string;
  fit?: GarmentFit;
  /** What the shop says about it. */
  about?: Partial<Item>;
}

/** A product, before anything is known of it, as a garment that rules and drawings can work with. */
export const createProductItem = ({ type, name, size, fit, about }: Product): Item => ({
  brand: '',
  colour: '',
  hex: USUAL_COLOURS[type] ?? PLAIN_COLOUR,
  pattern: 'plain',
  texture: TYPES[type].slot === 'bottom' ? 'twill' : 'jersey',
  comp: [],
  tags: [],
  status: 'ready',
  wears: 0,
  total: 0,
  photos: {},
  src: {},
  created: 0,
  updated: 0,
  ...about,
  type,
  name: name || `The ${kindOf({ type })}`,
  size,
  fit,
  id: 'check',
});

/** Own pieces from the best outfits with it, the closest first. */
export function listGoesWith(state: State, item: Item): Item[] {
  const own = state.items.filter(other => !other.home && !other.sport && other.status !== 'away');
  const formality = item.f ?? TYPES[item.type].f;
  const style = formality >= SMART_FORMALITY ? 'smart' : 'casual';
  const part = slot(item);
  const temp = part === 'outer' || part === 'mid' ? 9 : 17;
  const best = outfits(
    [...own, item],
    { ...ctxOf(state, style), temp, rain: false },
    { lock: { [part]: item }, n: 3 },
  );
  return [...new Set(best.flatMap(({ o: outfit }) => pieces(outfit)))]
    .filter(other => other.id !== item.id && slot(other) !== 'extra')
    .slice(0, MOST_MATCHES);
}
