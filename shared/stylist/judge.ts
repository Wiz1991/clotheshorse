// Whether a piece suits a person, and why.
import type { Item, StyleRule } from '../types.ts';
import { ageNotes } from './age-notes.ts';
import { buildNotes } from './build-notes.ts';
import { colourNotes } from './colour-notes.ts';
import { habitNotes } from './habit-notes.ts';
import type { Person } from './person.ts';
import { matches, narrowness, ruleName } from './rules.ts';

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
