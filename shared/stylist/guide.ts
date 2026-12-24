// What to look for and what to leave, in a few words each.
import type { Item, Tone } from '../types.ts';
import { colourNotes } from './colour-notes.ts';
import { valueOf } from './judge.ts';
import { dressAge, type Person } from './person.ts';
import type { Shape } from './shape.ts';
import { TONES } from './tones.ts';

interface Advice {
  yes: string[];
  no: string[];
}
const NOTHING: Advice = { yes: [], no: [] };

function forBuild({ build, line }: Shape): Advice {
  if (build === 'slim') {
    return { yes: ['Straight or wide trousers', 'Thick knits, layers'], no: ['Skinny jeans'] };
  }
  if (build === 'athletic' || build === 'broad' || line === 'v') {
    return {
      yes: ['Straight trousers', 'Room in the thigh'],
      no: build === 'broad' ? ['Skinny jeans', 'Clingy tops'] : ['Skinny jeans'],
    };
  }
  return build === 'full'
    ? { yes: ['Straight trousers', 'Open layers'], no: ['Clingy tops', 'Wide trousers'] }
    : NOTHING;
}
function forHeight({ tall, legs }: Shape): Advice {
  if (tall === 'short' || legs === 'short') {
    return {
      yes: ['Short jackets', 'Top and trousers close in colour'],
      no: ['Long coats', 'Turn-ups'],
    };
  }
  return tall === 'tall' ? { yes: ['Long coats'], no: [] } : NOTHING;
}
function forAge(person: Person): Advice {
  const age = dressAge(person);
  if (age === undefined || age >= 33) {
    return NOTHING;
  }
  const tooYoung = person.look.seems === 'younger' ? ['Hoodie with sweatpants', 'Loud prints'] : [];
  return {
    yes: ['Simple, current shapes'],
    no: ['Padded gilets', 'Blazer with chinos', ...tooYoung],
  };
}
/** All colours, the ones that suit best first. */
function rankTones(person: Person) {
  const isRefused = (tone: Tone) =>
    (person.look.rules ?? []).some(
      rule => rule.say === 'never' && rule.tone === tone && !rule.slot && !rule.type,
    );
  return (Object.keys(TONES) as Tone[])
    .map(tone => {
      const jumper = { type: 'knit', hex: TONES[tone].hex, name: '', texture: 'knit' } as Item;
      const value = valueOf(colourNotes(jumper, person)) + (isRefused(tone) ? -2 : 0);
      return { tone, value };
    })
    .sort((one, other) => other.value - one.value);
}

/** What to look for and what to leave, in a few words each. For the profile, so a wrong conclusion can be seen and corrected. */
export function guide(person: Person): Advice & { best: Tone[]; worst: Tone[] } {
  const advice = [forBuild(person.shape), forHeight(person.shape), forAge(person)];
  const yes = advice.flatMap(one => one.yes);
  const no = advice.flatMap(one => one.no).filter(text => !yes.includes(text));
  const firstFew = (texts: string[]) => [...new Set(texts)].slice(0, 5);
  const ranked = rankTones(person);
  const tonesOf = (some: typeof ranked) => some.map(({ tone }) => tone);
  return {
    yes: firstFew(yes),
    no: firstFew(no),
    best: tonesOf(ranked.filter(({ value }) => value > 0.2).slice(0, 6)),
    worst: tonesOf(ranked.filter(({ value }) => value < -0.22).slice(-5)),
  };
}
