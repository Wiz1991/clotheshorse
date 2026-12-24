// A product from a shop as a piece of clothing, so that the same rules can judge it as judge the wardrobe.
import { dressy, TYPES } from '../../../../shared/logic.ts';
import { cutOf, lab } from '../../../../shared/stylist.ts';
import type { Item } from '../../../../shared/types.ts';
import type { Product } from '../../imports/product/product-types.ts';
import { describe, hexOf } from '../../wardrobe/garment-words.ts';

type Known = Partial<Pick<Product, 'brand' | 'colour' | 'comp'>> & { name: string };

/** Only what the page leaves out comes from the piece that was looked for. */
export function asItem(wanted: Item, known: Known, size?: string, measuredHex?: string): Item {
  const words = describe(known.name, known.colour);
  const type = words.type ?? wanted.type;
  const hex = words.hex ?? measuredHex ?? wanted.hex;
  const isColourKnown = !!(words.hex || measuredHex);
  const now = Date.now();
  const item: Item = {
    id: 'find',
    type,
    name: known.name.slice(0, 120),
    brand: known.brand ?? '',
    colour: words.colour ?? (isColourKnown ? '' : wanted.colour),
    hex,
    pattern: words.pattern ?? 'plain',
    texture: words.texture ?? wanted.texture,
    size: size ?? '',
    comp: known.comp ?? [],
    f: type === wanted.type ? dressy(wanted) : TYPES[type].f,
    ...(words.rain && { rain: true }),
    tags: [],
    status: 'ready',
    wears: 0,
    total: 0,
    photos: {},
    src: {},
    created: now,
    updated: now,
  };
  const cut = cutOf(item);
  return { ...item, art: { type, color: hex, ...(cut && { cut }) } };
}

/** What stays with a find: enough to try it on now, and to learn from later. */
export function factsOf(item: Item): Partial<Item> {
  const { type, name, brand, colour, hex, pattern, texture, size, comp, f, rain, art } = item;
  return {
    type,
    name,
    brand,
    colour,
    hex,
    pattern,
    texture,
    size,
    comp,
    f,
    ...(rain && { rain }),
    art,
  };
}

const distance = (one: string, other: string) => {
  const a = lab(one);
  const b = lab(other);
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
};

/** Several colours on the page and no word on which one this is: the one closest to what was looked for. */
export function closestColour(product: Product, wantedHex: string): string | undefined {
  return (product.colours ?? [])
    .flatMap(({ name }) => {
      const hex = hexOf(name);
      return hex ? [{ name, far: distance(hex, wantedHex) }] : [];
    })
    .sort((a, b) => a.far - b.far)[0]?.name;
}
