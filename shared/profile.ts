// The person in a few lines, for every model that has to keep in mind who the clothes are for. Pure, no I/O.
// Conclusions only: no name, no measurements, no birth year. It still says more than a web search may know, so it never goes into one.
import {
  contrastOf,
  depthOf,
  EYES,
  guide,
  HAIRS,
  nearest,
  person,
  ruleName,
  TONES,
} from './stylist.ts';
import type { Advice, Look, State, Tone } from './types.ts';

const LONGEST_NOTE = 400;
const DEPARTMENT = { any: '', men: "Wears men's clothes", women: "Wears women's clothes" };

const oneLine = (text: string, longest = 200) => text.replace(/\s+/g, ' ').trim().slice(0, longest);
const toneNames = (tones: Tone[]) => tones.map(tone => TONES[tone].name.toLowerCase()).join(', ');
const nameOf = (hex: string, list: [string, string][]) =>
  nearest(hex, list, ([, colour]) => colour)[0].toLowerCase();

function colouringOf(look: Look): string {
  const contrast = contrastOf(look);
  return [
    look.skin && `${depthOf(look.skin)} skin`,
    look.bald ? 'no hair' : look.hair && `${nameOf(look.hair, HAIRS)} hair`,
    look.eyes && `${nameOf(look.eyes, EYES)} eyes`,
    contrast && `${contrast} contrast`,
  ]
    .filter(Boolean)
    .join(', ');
}
const rulesOf = (look: Look, say: 'never' | 'love') =>
  (look.rules ?? [])
    .filter(rule => rule.say === say)
    .map(rule => ruleName(rule).toLowerCase())
    .slice(0, 20)
    .join(', ');

/** What a stylist would remember about this person. Empty when nothing is known. What they said themselves comes first. */
export function profileInWords({
  items,
  settings,
  advice,
}: Pick<State, 'items' | 'settings'> & { advice?: Advice }): string {
  const { look, dept } = settings;
  const who = person(items, settings);
  const { yes, no, best, worst } = guide(who);
  const { tall, build } = who.shape;
  const suits = advice?.suits?.length ? advice.suits : yes;
  const avoid = advice?.avoid?.length ? advice.avoid : no;
  const lines: [label: string, words: string | undefined][] = [
    ['Never wears', rulesOf(look, 'never')],
    ['Likes', rulesOf(look, 'love')],
    ['In their own words', look.note && JSON.stringify(oneLine(look.note, LONGEST_NOTE))],
    ['Looks they like', look.liked && oneLine(look.liked.words, 500)],
    ['Looks they save', look.board && oneLine(look.board.words, 500)],
    ['Department', DEPARTMENT[dept]],
    ['Build', [tall === 'average' ? 'average height' : tall, build].filter(Boolean).join(', ')],
    ['Colouring', colouringOf(look)],
    ['Suits them', suits.join(', ')],
    ['Works less on them', avoid.join(', ')],
    ['Best colours near the face', toneNames(best)],
    ['Weaker colours near the face', toneNames(worst)],
    ['A stylist said', advice?.sum && oneLine(advice.sum, 600)],
  ];
  return lines
    .filter(([, words]) => words)
    .map(([label, words]) => `${label}: ${words!.replace(/\.$/, '')}.`)
    .join('\n');
}
