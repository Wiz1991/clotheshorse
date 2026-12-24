// What the models are told, and everything that leaves this server for a search.
import { slot, styleOf, TYPES } from '../../../../shared/logic.ts';
import { cutOf, ruleName } from '../../../../shared/stylist.ts';
import type { Item, Settings } from '../../../../shared/types.ts';
import { money } from '../product-page.ts';
import type { Lesson } from './lessons.ts';
import type { SeenStyle } from './style-from-pictures.ts';
import type { Want } from './what-to-look-for.ts';

export const DESCRIBE_STYLE = `You describe how one person dresses, from pictures of their own clothes, so that similar clothes can be found in shops.
Name what repeats across the pieces: colours, cloth and surface, cut, details, how much pattern or print, how smart. Only what you can see.
Write to the person, plainly, without praise. summary is at most 45 words. likes and avoids are short phrases of at most six words, up to seven each. avoids lists only what is clearly absent from every piece.`;

export const SEARCH_SHOPS = `You look for clothes for sale. Search the web, then list up to three offers for each numbered line, twelve at most, from at least three different shops.
Match the colour, the cloth and the cut of the line. Prefer reduced prices and well-made things over the cheapest.
Each url must be the page of one single product, copied from a search result, never a category, search or article page and never an address you made up.
want is the number of the line. price is what it costs now, or null when you did not see it. Leave a line out rather than stretch it.`;

export const COMPARE_PICTURES = `You compare clothes from shops with the clothes a person owns, by looking at the pictures.
belongs: looks as if it already hangs in this wardrobe.
possible: it could be worn with several of their pieces, but it is a step away from their style.
no: the colour, print, shine, cut or lettering is foreign to this wardrobe, or it is made for somebody else, such as a cropped cut among straight ones.
Judge what you see. Be strict: most shop pieces are not right.
When something is said about the person, it counts too: a piece that belongs but works against their build or colouring, or that they never wear, is at most possible. What they say they like comes before what a stylist would advise.
reason is at most 12 words, written to the person, and names something visible that it shares with their clothes, or what is foreign.`;

/** Words of a person or a model, made safe to put into a search. */
const tidy = (text: string, longest = 60) =>
  text
    .replace(/[^\p{L}\p{N} .,&'/-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, longest);

const CUT_IN_NAME = {
  slim: /\b(slim|skinny|tapered)\b/i,
  straight: /\bstraight\b/i,
  wide: /\b(wide|relaxed|baggy|loose|barrel)\b/i,
};
const FIT = { slim: 'slim fit', straight: 'regular fit', wide: 'relaxed fit' };

/** The cut in the words shops use: "straight leg", "relaxed fit". Nothing when the name says it already. */
function cutWords(item: Item, name: string): string {
  const cut = cutOf(item);
  const isBottom = slot(item) === 'bottom';
  if (!cut || (CUT_IN_NAME[cut].test(name) && (!isBottom || /\b(leg|fit)\b/i.test(name)))) {
    return '';
  }
  return isBottom ? `${cut} leg` : FIT[cut];
}

function describeWant(want: Want, department: string): string {
  const { item } = want;
  const kind = TYPES[item.type].label.toLowerCase();
  const cloth = item.texture === 'jersey' ? '' : `, ${item.texture}`;
  const name = want.isLikeOwn ? kind + cloth : item.name.toLowerCase();
  return [
    `${department}${tidy(name)}`,
    cutWords(item, name),
    tidy(item.colour.toLowerCase()),
    want.size && `size ${tidy(want.size)}`,
  ]
    .filter(Boolean)
    .join(', ');
}

function rulesOf(settings: Settings, say: 'never' | 'love'): string {
  return (settings.look?.rules ?? [])
    .filter(rule => rule.say === say)
    .map(rule => tidy(ruleName(rule).toLowerCase()))
    .filter(Boolean)
    .slice(0, 20)
    .join(', ');
}

function tasteOf(items: Item[], style?: SeenStyle | null): string {
  if (style) {
    return tidy(style.corrected ?? [style.summary, ...style.likes].join(', '), 600);
  }
  return styleOf(items)?.words.join(', ').toLowerCase() ?? '';
}

export interface SearchContext {
  settings: Settings;
  items: Item[];
  style?: SeenStyle | null;
  lessons?: Lesson[];
}
const DEPARTMENT = { any: '', men: "men's ", women: "women's " };

/** Garment, cut, colour, size, country, taste, and what the person said they never or always want. No name, measurements, age or skin colour, and no list of what is owned. */
export function searchText(wants: Want[], context: SearchContext): string {
  const { settings, items, style, lessons = [] } = context;
  const country =
    new Intl.DisplayNames(['en'], { type: 'region' }).of(settings.country) ?? settings.country;
  const shops = settings.shops
    .slice(0, 12)
    .map(shop => tidy(shop))
    .filter(Boolean);
  const taste = tasteOf(items, style);
  const unlike = style && !style.corrected ? style.avoids.map(words => tidy(words)) : [];
  const loves = rulesOf(settings, 'love');
  const never = rulesOf(settings, 'never');
  const ratherNot = lessons.map(lesson => tidy(lesson.words.toLowerCase()));
  return [
    `Find offers that can be bought online right now and delivered in ${country}, priced in ${settings.currency}:`,
    ...wants.map((want, index) => `${index}. ${describeWant(want, DEPARTMENT[settings.dept])}`),
    settings.budget && `No more than ${money(settings.budget, settings.currency)} each.`,
    shops.length && `Look first at: ${shops.join(', ')}.`,
    taste && `Taste: ${taste.replace(/\.$/, '')}.`,
    unlike.length && `Not their style: ${unlike.join(', ')}.`,
    loves && `Prefers: ${loves}.`,
    never && `Avoid: ${never}.`,
    ratherNot.length && `Turned down before, so rather not: ${ratherNot.join(', ')}.`,
  ]
    .filter(Boolean)
    .join('\n');
}
