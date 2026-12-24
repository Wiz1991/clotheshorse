// An idea for something to buy, in the colour and cut that suit the person best.
import { slot } from '../clothes/kinds.ts';
import type { Cut, Item, Slot, Tone } from '../types.ts';
import { judge } from './judge.ts';
import type { Person } from './person.ts';
import { cutOf } from './rules.ts';
import { TONES, toneOf } from './tones.ts';

const PALETTE: Partial<Record<Slot, Tone[]>> = {
  top: ['white', 'navy', 'black', 'charcoal', 'sky', 'cream', 'olive', 'burgundy', 'brown'],
  mid: [
    'navy',
    'charcoal',
    'grey',
    'green',
    'burgundy',
    'cream',
    'brown',
    'olive',
    'black',
    'teal',
    'blue',
    'orange',
  ],
  outer: ['navy', 'black', 'charcoal', 'olive', 'brown', 'beige'],
  bottom: ['navy', 'black', 'charcoal', 'olive', 'brown', 'grey', 'beige'],
  shoes: ['black', 'brown', 'white'],
};
const NAMED: Partial<Record<Tone, string>> = { orange: 'Rust', green: 'Forest', sky: 'Pale blue' };
/** How much better another colour or cut has to be. */
const CLEARLY = 0.3;

/** These come in one colour, or their colour is what makes them what they are. */
const keepsColour = (item: Item) =>
  ['jeans', 'dress', 'skirt', 'jumpsuit', 'sneaker'].includes(item.type) ||
  item.texture === 'linen' ||
  item.texture === 'satin';

const inTone = (item: Item, tone: Tone): Item => ({
  ...item,
  hex: TONES[tone].hex,
  colour: NAMED[tone] ?? TONES[tone].name,
  ...(item.art && { art: { ...item.art, color: TONES[tone].hex } }),
});
/** The same idea, in the colour and cut that suit best. Kept as it is unless something is clearly better. */
export function tailored(item: Item, person: Person): Item {
  const own = recut(item, person);
  if (keepsColour(item)) {
    return own;
  }
  const isPossible = (tone: Tone) =>
    tone !== toneOf(own.hex) && (item.texture !== 'oxford' || ['white', 'sky'].includes(tone));
  let best = own;
  let verdict = judge(own, person);
  for (const tone of (PALETTE[slot(item)] ?? []).filter(isPossible)) {
    const other = inTone(own, tone);
    const otherVerdict = judge(other, person);
    const isBetter = verdict.no || otherVerdict.v > verdict.v + CLEARLY;
    if (!otherVerdict.no && isBetter) {
      best = other;
      verdict = otherVerdict;
    }
  }
  return best;
}

const CUT_NAMES: Record<Cut, string> = { slim: 'Tapered', wide: 'Wide', straight: 'Straight' };
const inCut = (item: Item, cut: Cut): Item => ({
  ...item,
  name: item.name.replace(/\b(tapered|slim|straight|wide)\b/i, CUT_NAMES[cut]),
  art: { ...item.art!, cut },
});
function recut(item: Item, person: Person): Item {
  const own = cutOf(item);
  if (slot(item) !== 'bottom' || !own || !item.art) {
    return item;
  }
  let best = item;
  let value = judge(item, person).v;
  for (const cut of (['straight', 'slim', 'wide'] as Cut[]).filter(one => one !== own)) {
    const other = inCut(item, cut);
    const otherValue = judge(other, person).v;
    if (otherValue > value + CLEARLY) {
      best = other;
      value = otherValue;
    }
  }
  return best;
}
