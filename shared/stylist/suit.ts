// What the person adds to the value of an outfit.
import { hsl } from '../clothes/colour.ts';
import type { Outfit } from '../outfits/outfit.ts';
import type { Item, Occasion } from '../types.ts';
import { registerOf } from './age-notes.ts';
import { colourNotes } from './colour-notes.ts';
import { judge, valueOf } from './judge.ts';
import { dressAge, type Person } from './person.ts';

const known = new WeakMap<Person, WeakMap<Item, number>>();
/** What the person adds to the value of an owned piece in an outfit. Small next to weather and occasion. */
export function suit(item: Item, person: Person): number {
  let values = known.get(person);
  if (!values) {
    values = new WeakMap();
    known.set(person, values);
  }
  let value = values.get(item);
  if (value === undefined) {
    value = judge(item, person, { owned: true, smart: true }).v * 0.5;
    values.set(item, value);
  }
  return value;
}

/** The whole look: does it read too old or too young, and does it cut a short person in half? */
export function together(outfit: Outfit, person: Person, style: Occasion): number {
  let value = 0;
  if (style !== 'smart' && style !== 'sporty') {
    value = afterAge(value, outfit, person);
  }
  // the colour next to the face says more than all the others: one to avoid is only worn when little else is clean
  const face = outfit.mid ?? outfit.full ?? outfit.top;
  if (face) {
    const colour = valueOf(colourNotes(face, person));
    value += colour < 0 ? colour * 1.6 : colour * 0.4;
  }
  return afterProportions(value, outfit, person);
}
function afterAge(value: number, outfit: Outfit, person: Person) {
  const { outer, mid, top, full, bottom, shoes } = outfit;
  const items = [outer, mid, top, full, bottom, shoes].filter((item): item is Item => !!item);
  const age = dressAge(person);
  if (age === undefined || !items.length) {
    return value;
  }
  const register = items.reduce((sum, item) => sum + registerOf(item), 0) / items.length;
  if (age < 33 && register > 0.2) {
    value -= Math.min(1, (register - 0.2) * 3.5);
  }
  if (age >= 21 && register < -0.3) {
    value -= Math.min(0.8, (-0.3 - register) * (person.look.seems === 'younger' ? 4 : 2));
  }
  return value;
}
/** Two halves close in lightness make a short person look taller. */
function afterProportions(value: number, outfit: Outfit, { shape }: Person) {
  const above = outfit.mid ?? outfit.top;
  const isShort = shape.tall === 'short' || shape.legs === 'short';
  if (!isShort || !above || !outfit.bottom) {
    return value;
  }
  const contrast = Math.abs(hsl(above.hex).l - hsl(outfit.bottom.hex).l);
  if (contrast > 0.55) {
    return value - 0.25;
  }
  return contrast < 0.3 && contrast > 0.07 ? value + 0.15 : value;
}
