// Whether a piece suits a person, and why.

import { slot } from '../clothes/kinds.ts';
import { kindOf } from '../clothes/names.ts';
import type { Item, StyleRule } from '../types.ts';
import { type GarmentType, type Tone } from '../types.ts';
import { ageNotes } from './age-notes.ts';
import { buildNotes } from './build-notes.ts';
import { colourNotes } from './colour-notes.ts';
import type { Person } from './person.ts';
import { isLoudTone, isNearFace, isPaleTone } from './person.ts';
import { matches, narrowness, ruleName } from './rules.ts';
import { TONES, toneOf } from './tones.ts';

// What the wardrobe says about a new piece. Only once there is enough of it to say anything.

const ENOUGH_BOTTOMS = 3;
const ENOUGH_TOPS = 5;
const ENOUGH_FOR_PRINTS = 10;
const ENOUGH_FOR_KINDS = 12;
/** Kinds that many people never wear. */
const PARTICULAR: GarmentType[] = [
  'blazer',
  'gilet',
  'cardigan',
  'roll',
  'heel',
  'skirt',
  'dress',
  'jumpsuit',
  'cap',
  'sandal',
];

const note = (value: number, text: string): Note => ({ k: 'habit', v: value, text });
const shareOf = (worn: Map<Tone, number>, tone: Tone) =>
  (worn.get(tone) ?? 0) / [...worn.values()].reduce((sum, value) => sum + value, 0);

function trouserNote(tone: Tone, share: number): Note {
  const name = `${TONES[tone].name.toLowerCase()} trousers`;
  if (share > 0.2) {
    return note(0.25, `You wear ${name} a lot`);
  }
  if (share) {
    return note(0.1, `You wear ${name}`);
  }
  return note(isPaleTone(tone) || isLoudTone(tone) ? -0.9 : -0.2, `You own no ${name}`);
}
function topNote(tone: Tone, share: number, loudShare: number): Note | null {
  const name = TONES[tone].name.toLowerCase();
  if (share > 0.15) {
    return note(0.25, `You wear ${name} a lot`);
  }
  if (share) {
    return null;
  }
  const isUnlikeThem = isLoudTone(tone) && loudShare < 0.06;
  return note(isUnlikeThem ? -0.6 : -0.1, `You own nothing in ${name}`);
}

function habitNotes(item: Item, person: Person): Note[] {
  const tone = toneOf(item.hex);
  const notes: (Note | null)[] = [];
  if (slot(item) === 'bottom' && person.bottoms >= ENOUGH_BOTTOMS) {
    notes.push(trouserNote(tone, shareOf(person.low, tone)));
  }
  if (isNearFace(item) && person.tops >= ENOUGH_TOPS) {
    notes.push(topNote(tone, shareOf(person.near, tone), person.loud));
  }
  const isNewKind = PARTICULAR.includes(item.type) && !person.kinds.get(item.type);
  if (isNewKind && person.own >= ENOUGH_FOR_KINDS) {
    notes.push(note(-0.35, `You own no ${kindOf(item)}`));
  }
  if (item.pattern === 'print' && person.own >= ENOUGH_FOR_PRINTS) {
    notes.push(note(-0.3, 'You wear almost no prints'));
  }
  return notes.filter(one => one !== null);
}

export interface Note {
  k: 'you' | 'colour' | 'build' | 'age' | 'habit';
  v: number;
  text: string;
}
export interface Verdict {
  /** about -2 to 2 */
  v: number;
  notes: Note[];
  /** why it must not be suggested */
  no?: string;
}
export const valueOf = (notes: Note[]) => notes.reduce((sum, { v }) => sum + v, 0);

/** Below this it does not suit on balance, so it is not suggested. */
const WORSE = -0.3;

function refusal(rule: StyleRule): Verdict {
  const text = `You said no to ${ruleName(rule).toLowerCase()}`;
  return { v: -2, notes: [{ k: 'you', v: -2, text }], no: text };
}
/** Judge one piece for one person. `owned`: a piece they already have is never refused for being unusual, only ranked. */
export function judge(
  item: Item,
  person: Person,
  { owned, smart }: { owned?: boolean; smart?: boolean } = {},
): Verdict {
  const rules = (person.look.rules ?? []).filter(rule => matches(rule, item));
  const never = rules.find(rule => rule.say === 'never');
  const love = rules.find(rule => rule.say === 'love');
  if (never && !(love && narrowness(love) > narrowness(never))) {
    return refusal(never);
  }
  const notes: Note[] = [];
  if (love) {
    notes.push({ k: 'you', v: 0.8, text: `You like ${ruleName(love).toLowerCase()}` });
  }
  notes.push(...colourNotes(item, person), ...buildNotes(item, person));
  if (!smart) {
    notes.push(...ageNotes(item, person));
  }
  if (!owned) {
    notes.push(...habitNotes(item, person).filter(note => !love || note.v > 0));
  }
  const value = Math.max(-2, Math.min(2, valueOf(notes)));
  const worst = [...notes].sort((one, other) => one.v - other.v)[0];
  return {
    v: value,
    notes: notes.sort((one, other) => Math.abs(other.v) - Math.abs(one.v)),
    ...(!owned && value <= WORSE && { no: worst.text }),
  };
}

/** The reasons worth showing for something that was picked: the best ones, each about something else. That it is like what they already wear is no reason to buy it. */
export const whyNotes = ({ notes }: Verdict, most = 2) => {
  const good = notes.filter(note => note.v > 0);
  return good
    .filter(
      (note, index) => note.k !== 'habit' && good.findIndex(other => other.k === note.k) === index,
    )
    .slice(0, most)
    .map(note => note.text);
};
