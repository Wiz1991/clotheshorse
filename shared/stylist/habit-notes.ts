// What the wardrobe says about a new piece. Only once there is enough of it to say anything.
import { slot } from '../clothes/kinds.ts';
import { kindOf } from '../clothes/names.ts';
import type { GarmentType, Item, Tone } from '../types.ts';
import type { Note } from './judge.ts';
import { isLoudTone, isNearFace, isPaleTone, type Person } from './person.ts';
import { TONES, toneOf } from './tones.ts';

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

export function habitNotes(item: Item, person: Person): Note[] {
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
