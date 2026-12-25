// Everything about the person and the wardrobe that goes with a question about style: no name, no brands, no prices.
import { DAY, kindOf, slot } from '../../../../shared/logic.ts';
import {
  contrastOf,
  cutOf,
  depthOf,
  dressAge,
  EYES,
  HAIRS,
  nearest,
  person,
  ruleName,
  shapeOf,
  TONES,
  toneOf,
} from '../../../../shared/stylist.ts';
import type {
  Item,
  LikedLooks,
  Look,
  Occasion,
  Settings,
  WearLog,
} from '../../../../shared/types.ts';
import { quoted } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';

export function describePerson({ store }: Dresser): string {
  const settings = store.settings();
  const { look } = settings;
  const items = store.all('item').filter(item => item.status !== 'away');
  return [
    sayDepartment(settings),
    sayMeasurements(settings),
    sayBuild(settings),
    sayColouring(look),
    sayAge(look, dressAge(person(items, settings))),
    ...sayTones(look),
    ...sayRules(look),
    look.liked && `Pictures of looks they like show: ${quoted('liked', sayTaste(look.liked))}`,
    look.board && `The board they save looks on shows: ${quoted('board', sayTaste(look.board))}`,
    look.note && `In their own words: ${quoted('note', tidy(look.note, 400))}`,
    sayOccasions(store.log(Date.now() - 90 * DAY)),
    sayWardrobe(items),
  ]
    .filter(Boolean)
    .join('\n');
}

/** Words that somebody typed or a shop wrote, without anything that is not a word. */
const tidy = (text: string, length: number) =>
  text
    .replace(/[^\p{L}\p{N} .,&'/-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, length);

/* ---------- the person ---------- */
const DEPARTMENTS: Record<Settings['dept'], string> = {
  any: 'no preference',
  men: "men's",
  women: "women's",
};
const sayDepartment = ({ dept }: Settings) => `Department: ${DEPARTMENTS[dept]}.`;

function sayMeasurements({ body }: Settings): string {
  const measurements: [string, number | undefined][] = [
    ['height', body.height],
    ['chest', body.chest],
    ['waist', body.waist],
    ['hips', body.hip],
    ['shoulders', body.shoulder],
    ['inside leg', body.inseam],
  ];
  const known = measurements.flatMap(([name, length]) =>
    length ? [`${name} ${Math.round(length)} cm`] : [],
  );
  return known.length ? `Measurements: ${known.join(', ')}.` : '';
}
function sayBuild(settings: Settings): string {
  const { tall, build } = shapeOf(settings);
  const known = [tall, build].filter(Boolean);
  return known.length ? `Build: ${known.join(', ')}.` : '';
}

const nameOf = (colour: string, names: [string, string][]) =>
  nearest(colour, names, ([, hex]) => hex)[0].toLowerCase();
function sayHair({ bald, hair }: Look) {
  if (bald) {
    return 'no hair';
  }
  return hair && `${nameOf(hair, HAIRS)} hair ${hair}`;
}
function sayColouring(look: Look): string {
  const { skin, eyes } = look;
  const contrast = contrastOf(look);
  const known = [
    skin && `${depthOf(skin)} skin ${skin}`,
    sayHair(look),
    eyes && `${nameOf(eyes, EYES)} eyes ${eyes}`,
  ].filter(Boolean);
  if (!known.length) {
    return '';
  }
  const parts = [...known, ...(contrast ? [`${contrast} contrast`] : [])];
  return `Colouring, measured in a photo or picked: ${parts.join(', ')}.`;
}

const SEEMS: Partial<Record<NonNullable<Look['seems']>, string>> = {
  younger: ', looks younger',
  older: ', looks older',
};
function sayAge({ born, seems }: Look, dressFor?: number): string {
  if (!born) {
    return '';
  }
  const age = new Date().getFullYear() - born;
  const advice = dressFor ? `. Dress for about ${Math.round(dressFor)}` : '';
  return `Age: ${age}${(seems && SEEMS[seems]) ?? ''}${advice}.`;
}

/* ---------- what they like ---------- */
const CLEAR_OPINION = 0.25;
function sayTones({ tones }: Look): string[] {
  const opinions = Object.entries(tones ?? {}) as [keyof typeof TONES, number][];
  const namesOf = (isMeant: (opinion: number) => boolean) =>
    opinions
      .filter(([, opinion]) => isMeant(opinion))
      .map(([tone]) => TONES[tone].name.toLowerCase())
      .join(', ');
  const liked = namesOf(opinion => opinion > CLEAR_OPINION);
  const disliked = namesOf(opinion => opinion < -CLEAR_OPINION);
  return [
    liked && `Preferred next to the face: ${liked}.`,
    disliked && `Not liked next to the face: ${disliked}.`,
  ].filter(line => !!line) as string[];
}
const sayTaste = ({ words, onYou }: LikedLooks) => tidy([words, ...onYou].join('. '), 700);
function sayRules({ rules = [] }: Look): string[] {
  const namesOf = (say: 'never' | 'love') =>
    rules
      .filter(rule => rule.say === say)
      .map(ruleName)
      .join(', ')
      .toLowerCase();
  const never = namesOf('never');
  const love = namesOf('love');
  return [never && `Will not wear: ${never}.`, love && `Wants more of: ${love}.`];
}

/* ---------- what they wear ---------- */
function sayOccasions(log: WearLog[]): string {
  const timesBy = new Map<Occasion, number>();
  for (const { occ } of log) {
    timesBy.set(occ, (timesBy.get(occ) ?? 0) + 1);
  }
  if (!timesBy.size) {
    return '';
  }
  const mostOften = [...timesBy].sort(([, one], [, other]) => other - one);
  return `Dressed for lately: ${mostOften.map(([occasion, times]) => `${occasion} ${times}`).join(', ')}.`;
}
function sayWardrobe(items: Item[]): string {
  const mostWorn = items
    .filter(item => !item.home && slot(item) !== 'base')
    .sort((one, other) => (other.total || 0) - (one.total || 0))
    .slice(0, 120);
  return `Wardrobe, most worn first:\n${quoted('wardrobe', mostWorn.map(sayItem).join('\n'))}`;
}
function sayItem(item: Item): string {
  const colour = tidy(item.colour, 30) || TONES[toneOf(item.hex)].name;
  const facts = [
    kindOf(item),
    `${colour.toLowerCase()} ${item.hex}`,
    item.pattern !== 'plain' && item.pattern,
    item.texture,
    cutOf(item),
    `worn ${item.total || 0} times`,
  ];
  return `- ${facts.filter(Boolean).join(', ')}`;
}
