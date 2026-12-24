// Whether a piece looks older or younger than the person.
import type { Item } from '../types.ts';
import type { Note } from './judge.ts';
import { dressAge, type Person } from './person.ts';
import { cutOf } from './rules.ts';
import { toneOf } from './tones.ts';

/** How old a piece reads: -1 teenage, 1 middle-aged. A convention of its time, so mild, and never applied to smart occasions. */
const REGISTER: Partial<Record<Item['type'], number>> = {
  hoodie: -0.45,
  sweats: -0.6,
  cap: -0.35,
  tee: -0.15,
  jeans: -0.1,
  sneaker: -0.15,
  polo: 0.2,
  cardigan: 0.3,
  blazer: 0.5,
  gilet: 0.65,
  loafer: 0.3,
  chinos: 0.25,
  trousers: 0.15,
  coat: 0.15,
  heel: 0.1,
};
const PATTERN_REGISTER: Partial<Record<Item['pattern'], number>> = { print: -0.45, check: 0.15 };
/** From -1 to 1, see REGISTER: the kind, moved by its pattern, colour, cut and name. */
export function registerOf(item: Item) {
  const tone = toneOf(item.hex);
  const isSand = tone === 'beige' || tone === 'cream';
  const register =
    (REGISTER[item.type] ?? 0) +
    (PATTERN_REGISTER[item.pattern] ?? 0) +
    (['chinos', 'coat'].includes(item.type) && isSand ? 0.3 : 0) +
    (cutOf(item) === 'wide' ? -0.2 : 0) +
    (/\b(tweed|quilted|boat|deck|trench|waxed)\b/i.test(item.name) ? 0.3 : 0) +
    (/\b(graphic|logo|cargo|varsity)\b/i.test(item.name) ? -0.3 : 0);
  return Math.max(-1, Math.min(1, register));
}

export function ageNotes(item: Item, person: Person): Note[] {
  const age = dressAge(person);
  const register = registerOf(item);
  if (age === undefined) {
    return [];
  }
  if (age < 33 && register > 0.4) {
    const weight = age < 27 ? 2.4 : 1.6;
    const value = -Math.min(0.9, (register - 0.4) * weight + 0.2);
    return [{ k: 'age', v: value, text: 'Looks older than you' }];
  }
  if (age >= 21 && register < -0.55) {
    return [tooYoungNote(age, person.look.seems === 'younger')];
  }
  return [];
}
function tooYoungNote(age: number, seemsYounger: boolean): Note {
  let value = seemsYounger ? -0.45 : -0.2;
  if (age > 30) {
    value = -0.6;
  }
  return {
    k: 'age',
    v: value,
    text: seemsYounger ? 'Makes you look younger still' : 'Looks younger than you',
  };
}
