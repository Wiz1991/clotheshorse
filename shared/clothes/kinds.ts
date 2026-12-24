// The kinds of clothes there are and what is usual for each.
import type { After, GarmentType, Item, Slot } from '../types.ts';

type TypeInfo = { slot: Slot; label: string; after: After; clo: number; dry: number; f: number };
// Wears before a wash, warmth (clo), hours to dry on an indoor rack, dressiness 1-5.
// Wear limits sit between cleaning-industry advice and what UK adults report doing (WRAP 2022). Drying times are cautious estimates.
export const TYPES: Record<GarmentType, TypeInfo> = {
  tee: { slot: 'top', label: 'T-shirt', after: 'laundry', clo: 0.09, dry: 12, f: 2 },
  shirt: { slot: 'top', label: 'Shirt', after: 'laundry', clo: 0.22, dry: 20, f: 3.6 },
  polo: { slot: 'top', label: 'Polo', after: 'laundry', clo: 0.14, dry: 14, f: 2.8 },
  roll: { slot: 'top', label: 'Roll neck', after: 'worn', clo: 0.26, dry: 24, f: 3.6 },
  knit: { slot: 'mid', label: 'Jumper', after: 'worn', clo: 0.32, dry: 30, f: 3 },
  cardigan: { slot: 'mid', label: 'Cardigan', after: 'worn', clo: 0.3, dry: 30, f: 3 },
  hoodie: { slot: 'mid', label: 'Hoodie', after: 'worn', clo: 0.34, dry: 36, f: 1.6 },
  overshirt: { slot: 'mid', label: 'Overshirt', after: 'worn', clo: 0.3, dry: 24, f: 2.8 },
  blazer: { slot: 'mid', label: 'Blazer', after: 'wardrobe', clo: 0.36, dry: 24, f: 4.2 },
  gilet: { slot: 'mid', label: 'Gilet', after: 'wardrobe', clo: 0.24, dry: 24, f: 2.4 },
  coat: { slot: 'outer', label: 'Coat', after: 'wardrobe', clo: 0.62, dry: 48, f: 3.8 },
  jacket: { slot: 'outer', label: 'Jacket', after: 'wardrobe', clo: 0.42, dry: 36, f: 2.6 },
  shell: { slot: 'outer', label: 'Rain jacket', after: 'wardrobe', clo: 0.34, dry: 12, f: 2.2 },
  jeans: { slot: 'bottom', label: 'Jeans', after: 'worn', clo: 0.24, dry: 36, f: 2.6 },
  chinos: { slot: 'bottom', label: 'Chinos', after: 'worn', clo: 0.22, dry: 24, f: 3 },
  trousers: { slot: 'bottom', label: 'Trousers', after: 'worn', clo: 0.26, dry: 24, f: 4 },
  sweats: { slot: 'bottom', label: 'Sweatpants', after: 'worn', clo: 0.28, dry: 24, f: 1 },
  leggings: { slot: 'bottom', label: 'Leggings', after: 'laundry', clo: 0.16, dry: 10, f: 1.4 },
  shorts: { slot: 'bottom', label: 'Shorts', after: 'worn', clo: 0.08, dry: 10, f: 1.6 },
  skirt: { slot: 'bottom', label: 'Skirt', after: 'worn', clo: 0.18, dry: 18, f: 3.2 },
  dress: { slot: 'full', label: 'Dress', after: 'worn', clo: 0.3, dry: 20, f: 3.6 },
  jumpsuit: { slot: 'full', label: 'Jumpsuit', after: 'worn', clo: 0.4, dry: 24, f: 3.2 },
  sneaker: { slot: 'shoes', label: 'Trainers', after: 'wardrobe', clo: 0.03, dry: 0, f: 2.2 },
  boot: { slot: 'shoes', label: 'Boots', after: 'wardrobe', clo: 0.1, dry: 0, f: 3.4 },
  loafer: { slot: 'shoes', label: 'Shoes', after: 'wardrobe', clo: 0.03, dry: 0, f: 4 },
  sandal: { slot: 'shoes', label: 'Sandals', after: 'wardrobe', clo: 0.01, dry: 0, f: 1.8 },
  heel: { slot: 'shoes', label: 'Heels', after: 'wardrobe', clo: 0.02, dry: 0, f: 4.2 },
  beanie: { slot: 'extra', label: 'Beanie', after: 'wardrobe', clo: 0.05, dry: 12, f: 2 },
  cap: { slot: 'extra', label: 'Cap', after: 'wardrobe', clo: 0.02, dry: 12, f: 1.8 },
  scarf: { slot: 'extra', label: 'Scarf', after: 'wardrobe', clo: 0.06, dry: 20, f: 3.2 },
  gloves: { slot: 'extra', label: 'Gloves', after: 'wardrobe', clo: 0.04, dry: 20, f: 3 },
  belt: { slot: 'extra', label: 'Belt', after: 'wardrobe', clo: 0, dry: 0, f: 3.4 },
  bag: { slot: 'extra', label: 'Bag', after: 'wardrobe', clo: 0, dry: 0, f: 3 },
  sleepwear: { slot: 'base', label: 'Pyjamas', after: 'worn', clo: 0.4, dry: 20, f: 1 },
  swimwear: { slot: 'base', label: 'Swimwear', after: 'laundry', clo: 0.02, dry: 8, f: 1.4 },
};
/** Two kinds there once were. People wash and count their own socks and underwear, so they are not kept here: what is in the database from before stays there and is never read. Only a packing list says how many to take. */
export const UNKEPT = ['socks', 'underwear'];
export const NOT_KEPT = 'Socks and underwear are not kept here.';
export const isKept = (item?: { type?: string | null }) => !UNKEPT.includes(item?.type ?? '');
/** Slots drawn in an outfit, outermost first. */
export const SLOTS: Slot[] = ['outer', 'mid', 'top', 'full', 'bottom', 'shoes', 'extra'];
export const SLOT_NAMES: Record<Slot, string> = {
  outer: 'Coats and jackets',
  mid: 'Jumpers and layers',
  top: 'Tops',
  full: 'Dresses',
  bottom: 'Bottoms',
  shoes: 'Shoes',
  extra: 'Accessories',
  base: 'Sleep and swim',
};

export const info = (item: Pick<Item, 'type'>) => TYPES[item.type] ?? TYPES.tee;
export const slot = (item: Pick<Item, 'type'>) => info(item).slot;
export const isShoe = (item: Item) => slot(item) === 'shoes';
/** From 1, for sport, to 5, for a black tie. */
export const dressy = (item: Item) => item.f ?? info(item).f;
