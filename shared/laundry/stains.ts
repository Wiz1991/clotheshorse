// A stain on a garment: what made it, and what to do before the wash. It is kept as a tag, "stain: wine".
// The steps follow the guides of Texas A&M AgriLife, Mississippi State University Extension and the Smithsonian. Heat sets a stain, so nothing goes in the dryer before it is gone. Enzymes and alkali eat wool and silk.
import { isSilk, isWool, wipes } from '../clothes/cloth.ts';
import type { Item } from '../types.ts';
import { care } from './care.ts';

interface Treatment {
  label: string;
  /** Before the wash. */
  first: string;
  /** The same for wool and silk. */
  gently: string;
}
const DETERGENT = 'Liquid detergent on it, 10 min';
const WOOL_DETERGENT = 'Dab with wool detergent';
const COLD_SOAK = { first: 'Soak in cold water, 30 min', gently: 'Dab with cold water' };

export const STAINS = {
  grease: { label: 'Grease', first: DETERGENT, gently: WOOL_DETERGENT },
  food: { label: 'Food', first: 'Rinse cold, liquid detergent on it', gently: WOOL_DETERGENT },
  drink: { label: 'Coffee or wine', ...COLD_SOAK },
  blood: { label: 'Blood', ...COLD_SOAK },
  sweat: { label: 'Sweat', first: DETERGENT, gently: WOOL_DETERGENT },
  grass: { label: 'Grass', first: 'Stain remover on it, 10 min', gently: WOOL_DETERGENT },
  mud: {
    label: 'Mud',
    first: 'Let dry, brush off, liquid detergent on it',
    gently: 'Let dry, brush off',
  },
  makeup: { label: 'Make-up', first: DETERGENT, gently: WOOL_DETERGENT },
  ink: { label: 'Ink', first: 'Dab with alcohol from the back', gently: 'Ask a cleaner' },
  other: { label: 'Other', first: DETERGENT, gently: WOOL_DETERGENT },
} satisfies Record<string, Treatment>;
export type Stain = keyof typeof STAINS;
export const STAIN_NAMES = Object.keys(STAINS) as [Stain, ...Stain[]];

const PREFIX = 'stain: ';
const isStainTag = (tag: string) =>
  tag.startsWith(PREFIX) && Object.hasOwn(STAINS, tag.slice(PREFIX.length));

export const stainOf = (item: Item): Stain | undefined =>
  item.tags.find(isStainTag)?.slice(PREFIX.length) as Stain | undefined;

/** The tags with this stain in the place of any other. Without one: it is gone. */
export const withStain = (tags: string[], stain?: Stain | null) => [
  ...tags.filter(tag => !isStainTag(tag)),
  ...(stain ? [PREFIX + stain] : []),
];

/** Leather and the like is wiped, and that is all there is to say. */
export const canTreatStain = (item: Item) => !wipes(item) && care(item).wash !== 'wipe';

export function treatmentOf(item: Item, stain: Stain): string {
  if (care(item).wash === 'dryclean') {
    return 'Show it to the cleaner';
  }
  const { first, gently } = STAINS[stain];
  const isDelicate = isWool(item) || isSilk(item) || care(item).wash === 'wool';
  // alcohol dissolves acetate
  const isAcetate = item.comp.some(({ fibre }) => /acetat/i.test(fibre));
  return isDelicate || (stain === 'ink' && isAcetate) ? gently : first;
}
