// The styles people dress for, and the words that ask for one.
import type { Occasion } from '../types.ts';

/** What people say they are going to do. Nobody picks one of these, but each asks for a style, so "dinner on Friday" goes on working. */
export type Event = 'sport' | 'formal' | 'date' | 'evening' | 'work' | 'day';
export const EVENTS: [Event, Occasion, RegExp][] = [
  [
    'sport',
    'sporty',
    /\b(gym|run|running|sport|hike|hiking|climb|training|workout|football|tennis|padel|yoga|cycling|swim|ski)/i,
  ],
  [
    'formal',
    'smart',
    /\b(wedding|smart(?![\s-]?casual)|formal|funeral|ceremony|gala|black tie|graduation)/i,
  ],
  ['date', 'smartcasual', /\b(date|girlfriend|boyfriend|anniversar|valentine|wife|husband)/i],
  [
    'evening',
    'smartcasual',
    /\b(dinner|restaurant|theatre|theater|gallery|party|drinks|birthday|opera|bar\b)/i,
  ],
  [
    'work',
    'smartcasual',
    /\b(work|office|meeting|client|interview|present|conference|standup|onsite)/i,
  ],
  [
    'day',
    'casual',
    /\b(every|casual|errand|coffee|walk|shopping|nothing|relax|pub|cinema|friends?|brunch|lunch|market|park|travel|flight|train to)/i,
  ],
];
const NAMED: [Occasion, RegExp][] = [
  ['smartcasual', /\b(smart|business)[\s-]?casual\b/i],
  ['street', /\b(street(?:wear| style)?|skat(?:e|ing)|hip.?hop|festival|gig|concert|rave)\b/i],
  ['sporty', /\bsporty\b/i],
];
export const eventIn = (text: string): Event | null =>
  EVENTS.find(([, , words]) => words.test(text))?.[0] ?? null;
/** The style that words ask for: its own name first, then what somebody is going to. */
export const styleIn = (text: string): Occasion | null =>
  NAMED.find(([, words]) => words.test(text))?.[0] ??
  EVENTS.find(([, , words]) => words.test(text))?.[1] ??
  null;
const wordsFor = (wanted: Occasion) =>
  new RegExp(
    [
      ...NAMED.filter(([style]) => style === wanted).map(([, words]) => words.source),
      ...EVENTS.filter(([, style]) => style === wanted).map(([, , words]) => words.source),
    ].join('|'),
    'i',
  );

/** `f`: how dressy it is, 1 to 5. `tol`: how far from that a piece may be before it counts against it. */
export const OCC: Record<Occasion, { label: string; f: number; tol: number; words: RegExp }> = {
  casual: { label: 'Casual', f: 2.5, tol: 0.8, words: wordsFor('casual') },
  street: { label: 'Street', f: 2, tol: 0.9, words: wordsFor('street') },
  smartcasual: { label: 'Smart casual', f: 3.4, tol: 0.6, words: wordsFor('smartcasual') },
  smart: { label: 'Smart', f: 4.2, tol: 0.5, words: wordsFor('smart') },
  sporty: { label: 'Sporty', f: 1.1, tol: 0.6, words: wordsFor('sporty') },
};
export const OCCASIONS = Object.keys(OCC) as Occasion[];

const OLD_OCCASIONS: Record<string, Occasion> = {
  everyday: 'casual',
  work: 'smartcasual',
  date: 'smartcasual',
  dinner: 'smartcasual',
  active: 'sporty',
};
/** A style from data that may be from the time of occasions. */
export function asStyle(value: unknown): Occasion {
  if (typeof value !== 'string') {
    return 'casual';
  }
  if (Object.hasOwn(OLD_OCCASIONS, value)) {
    return OLD_OCCASIONS[value];
  }
  return Object.hasOwn(OCC, value) ? (value as Occasion) : 'casual';
}
