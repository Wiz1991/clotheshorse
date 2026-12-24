// The words people use for kinds of clothes, for colours and for how a piece looks.
import { slot } from '../clothes/kinds.ts';
import type { GarmentType, Item, Slot, Tone } from '../types.ts';

const inSlots =
  (...places: Slot[]) =>
  (type: GarmentType) =>
    places.includes(slot({ type }));
export type Kinds = GarmentType[] | ((type: GarmentType) => boolean);
export const isOneOf = (kinds: Kinds, type: GarmentType) =>
  typeof kinds === 'function' ? kinds(type) : kinds.includes(type);

/** How people call things: what it says, and what they often mean by it as well. Longer names first. */
export const KIND_WORDS: [words: RegExp, says: Kinds, oftenMeans?: GarmentType[]][] = [
  [/t[- ]?shirts?|tee[- ]?shirts?|tees?|tank tops?/, ['tee']],
  [/sweat ?shirts?/, ['knit', 'hoodie']],
  [/polo ?shirts?|polos?/, ['polo'], ['tee', 'shirt']],
  [/over ?shirts?/, ['overshirt']],
  [/(?:roll|turtle|polo)[- ]?necks?/, ['roll'], ['knit']],
  [/shirts?|blouses?/, ['shirt'], ['tee', 'polo', 'overshirt']],
  [/jumpers?|sweaters?|pullovers?|knitwear/, ['knit'], ['cardigan', 'roll', 'hoodie']],
  [/cardigans?/, ['cardigan']],
  [/hood(?:ie|y|ies)s?/, ['hoodie']],
  [/suit jackets?|blazers?|suits?/, ['blazer']],
  [/rain ?(?:jackets?|coats?)|anoraks?|shells?/, ['shell'], ['jacket', 'coat']],
  [/gilets?|body ?warmers?|vests?/, ['gilet'], ['tee']],
  [/jackets?/, ['jacket', 'shell'], ['coat', 'blazer', 'overshirt']],
  [/(?:over|trench |puffer )?coats?/, ['coat'], ['jacket', 'shell']],
  [
    /sweat ?pants|jogg(?:ers|ing (?:bottoms|pants))|track ?(?:suit )?(?:bottoms|pants)|sweats/,
    ['sweats'],
    ['trousers'],
  ],
  [/leggings/, ['leggings']],
  [/jeans/, ['jeans']],
  [/chinos/, ['chinos'], ['trousers']],
  [/swim(?:wear|ming trunks| shorts)|trunks/, ['swimwear'], ['shorts']],
  [/shorts/, ['shorts']],
  [/trousers|pants|slacks/, ['trousers', 'chinos'], ['jeans', 'sweats']],
  [/skirts?/, ['skirt']],
  [/dress(?:es)?/, ['dress']],
  [/jump ?suits?|overalls/, ['jumpsuit']],
  [/trainers?|sneakers?|running shoes/, ['sneaker']],
  [/boots?/, ['boot']],
  [/loafers?|dress shoes|smart shoes|brogues/, ['loafer']],
  [/sandals?|flip ?flops/, ['sandal']],
  [/heels?/, ['heel']],
  [/shoes?/, inSlots('shoes')],
  [/beanies?/, ['beanie']],
  [/caps?/, ['cap'], ['beanie']],
  [/hats?/, ['beanie', 'cap']],
  [/scar(?:f|fs|ves)/, ['scarf']],
  [/gloves?/, ['gloves']],
  [/belts?/, ['belt']],
  [/bags?|backpacks?|rucksacks?/, ['bag']],
  [/pyjamas|pajamas|pjs/, ['sleepwear']],
  [/tops?/, inSlots('top', 'mid')],
  [/bottoms/, inSlots('bottom')],
];
/** Colour families for each word: the ones it says, and the ones that may be called so too. */
export const TONE_WORDS: Record<string, [says: Tone[], maybe: Tone[]]> = {
  white: [['white'], ['cream']],
  cream: [['cream'], ['white', 'beige']],
  beige: [['beige'], ['cream', 'brown']],
  sand: [['beige'], ['cream']],
  tan: [['beige', 'brown'], []],
  camel: [['beige', 'brown'], []],
  khaki: [['beige', 'olive'], ['green']],
  brown: [['brown'], ['beige']],
  grey: [['grey', 'charcoal'], []],
  charcoal: [['charcoal'], ['grey', 'black']],
  black: [['black'], ['charcoal']],
  navy: [['navy'], ['blue']],
  blue: [['blue', 'navy', 'sky'], ['teal']],
  teal: [['teal'], ['green', 'blue']],
  petrol: [['teal'], ['blue', 'green']],
  green: [['green', 'olive'], ['teal']],
  olive: [['olive'], ['green']],
  yellow: [['yellow'], ['orange']],
  orange: [['orange'], ['red', 'yellow']],
  red: [['red'], ['burgundy']],
  burgundy: [['burgundy'], ['red']],
  maroon: [['burgundy'], ['red']],
  pink: [['pink'], ['red']],
  purple: [['purple'], ['pink']],
};
/** Said without saying which one. Words about age or love still count where somebody wrote them down. */
const FILLERS = new Set(
  'the my that this those these a an of i im ive am is are was be it its one ones with on in at to for from and or also always usually often wear wearing wore worn have had got get just really some pair which who where when has text written something thing kind like home home house now again still only say says said saying remember called named know reads'.split(
    ' ',
  ),
);
const WEAK = new Set(
  'old new favourite favorite nice good big small comfy cosy cozy warm thick thin washed out faded'.split(
    ' ',
  ),
);
export const isWeak = (word: string) => WEAK.has(word);

/** The words that say something, in small letters, without accents and fillers. */
export const plainly = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/['’]/g, '')
    .replace(/\bgray/g, 'grey')
    .replace(/[^\p{L}\p{N}-]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(word => word && !FILLERS.has(word));
/** The same as one text with a space around every word. */
export const padded = (text: string) => ` ${plainly(text).join(' ')} `;

/** The kinds somebody names when that is all they say: "boots". Null when there is more to it, or none. */
export function kindOnly(text: string): GarmentType[] | null {
  const said = plainly(text)
    .filter(word => !isWeak(word))
    .join(' ');
  const kinds = KIND_WORDS.find(([words]) => new RegExp(`^(?:${words.source})$`).test(said))?.[1];
  return Array.isArray(kinds) ? kinds : null;
}
export const namesKind = (text: string) => {
  const said = padded(text);
  return KIND_WORDS.some(([words]) => new RegExp(` (?:${words.source}) `).test(said));
};
const UNKEPT =
  / (?:socks?|tights|stockings|underwear|undies|underpants|undershirts?|boxers?(?: (?:shorts|briefs))?|briefs|panties|knickers|thongs?|bras?|bralettes?)(?= )/g;
/** Only socks or underwear, which are not kept here. "Sock boots" are boots. */
export const namesUnkept = (text: string) => {
  const said = padded(text);
  const rest = said.replace(UNKEPT, ' ');
  return rest !== said && !namesKind(rest);
};

const LOOK_WORDS: [RegExp, (item: Item) => boolean][] = [
  [/^strip/, item => item.pattern === 'stripe'],
  [/^(check|plaid|tartan)/, item => item.pattern === 'check'],
  [/^(print|graphic|logo|picture|slogan)/, item => item.pattern === 'print'],
  [/^(corduroy|cord)$/, item => item.texture === 'cord'],
  [/^denim$/, item => item.texture === 'denim' || item.type === 'jeans'],
  [/^wool/, item => (item.comp ?? []).some(part => /wool/i.test(part.fibre))],
  [/^plain$/, item => item.pattern === 'plain'],
  [/^cable/, item => item.texture === 'cable'],
  [/^leather$/, item => item.texture === 'leather'],
  [/^fleece$/, item => item.texture === 'fleece'],
];
/** "Striped", "denim": the word is about a pattern or a cloth, and the piece has it. */
export const looksLike = (word: string, item: Item) =>
  LOOK_WORDS.some(([words, isSo]) => words.test(word) && isSo(item));
