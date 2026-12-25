import { asWritten, dressy, hsl, similar, slot } from '../../../../../shared/logic.ts';
import type { Item } from '../../../../../shared/types.ts';
import { family } from '../../../lib/colour.ts';

export interface Twin {
  item: Item;
  /** The same piece, not only one that looks like it. */
  sure: boolean;
}

const UNKNOWN_COLOUR = '#8a8d94';
const CLOSE_LIGHTNESS = 0.12;
const CLOSE_FORMALITY = 0.5;

/** Letters and digits only, so that spelling does not matter. */
const normalise = (text = '') => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

const isSameText = (one?: string, other?: string) => {
  const text = normalise(one);
  return !!text && text === normalise(other);
};

const isNearColour = (one: Item, other: Item) =>
  Math.abs(hsl(one.hex).l - hsl(other.hex).l) < CLOSE_LIGHTNESS &&
  family(one.hex) === family(other.hex);

/** Is it in the wardrobe already? The same article number, or the same name, brand and colour, says so for certain. */
export function findTwin(found: Partial<Item>, owned: Item[]): Twin | null {
  if (!found.type) {
    return null;
  }
  const item = { ...found, comp: found.comp ?? [], hex: found.hex ?? UNKNOWN_COLOUR } as Item;
  const own = owned.filter(other => !other.sample);
  const same =
    own.find(other => isSameText(item.code, other.code)) ??
    own.find(
      other =>
        (isSameText(item.name, other.name) ||
          isSameText(asWritten(item, 'name'), asWritten(other, 'name'))) &&
        isSameText(item.brand, other.brand) &&
        isNearColour(other, item),
    );
  if (same) {
    return { item: same, sure: true };
  }
  if (!found.hex || slot(item) === 'base') {
    return null;
  }
  const alike = own.find(other => isAlike(other, item));
  return alike ? { item: alike, sure: false } : null;
}

function isAlike(owned: Item, item: Item) {
  const isOtherBrand =
    item.brand && owned.brand && normalise(item.brand) !== normalise(owned.brand);
  return (
    similar(owned, item) &&
    isNearColour(owned, item) &&
    Math.abs(dressy(owned) - dressy(item)) < CLOSE_FORMALITY &&
    !isOtherBrand
  );
}
