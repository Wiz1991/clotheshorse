// Which clothes to look for: what is to be replaced, what is missing, and more of what is worn most. Rules only, no AI.
import {
  gaps,
  type Idea,
  isShoe,
  lookPieceName,
  offSeason,
  outfits,
  pieces,
  similar,
  slot,
  TYPES,
} from '../../../../shared/logic.ts';
import { ideasFor } from '../../../../shared/sample.ts';
import { judge, person, toneOf } from '../../../../shared/stylist.ts';
import type { Advice, Item, SavedLook, Settings } from '../../../../shared/types.ts';
import { called } from '../../planning/reminders.ts';
import { tidySize } from '../../wardrobe/garment-words.ts';

/** Each line of a search costs money, and more than four make the answers worse. */
const LINES = 4;
const WORN_OFTEN = 5;
const MARK = /^(replace|replace soon|buy again|buy another|wanted|look for)$/i;

/** One line of the search. */
export interface Want {
  item: Item;
  size?: string;
  why: string;
  /** The key of the idea it came from. */
  gap?: string;
  /** The own piece it takes the place of. */
  replaces?: string;
  /** Modelled on an own piece. Its name may be private, so only the kind of garment is searched for. */
  isLikeOwn?: boolean;
  /** Why it suits this person, best first. */
  reasons: string[];
  /** Own pieces it was thought of with. */
  with: string[];
}

export const inWords = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;

/* ---------- sizes ---------- */
function mostCommonSize(items: Item[]): string | undefined {
  const count = new Map<string, number>();
  for (const item of items) {
    if (item.size && item.src.size !== 'guess') {
      const size = tidySize(item.size);
      count.set(size, (count.get(size) ?? 0) + 1);
    }
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** The size to ask for: what the person set, or what they own most of. */
export function sizeFor(
  items: Item[],
  sizes: Settings['sizes'],
  wanted: Pick<Item, 'type'>,
): string | undefined {
  const place = slot(wanted);
  const setFor = (name: string) =>
    Object.entries(sizes).find(([key, size]) => size && key.toLowerCase() === name)?.[1];
  const known =
    setFor(wanted.type) ??
    setFor(place) ??
    mostCommonSize(items.filter(item => item.type === wanted.type));
  if (known || place === 'extra') {
    return known;
  }
  return mostCommonSize(
    items.filter(item => slot(item) === place && isShoe(item) === (place === 'shoes')),
  );
}

/* ---------- to replace, or to buy again ---------- */
const isMarked = (item: Item) => item.tags?.some(tag => MARK.test(tag));

function replacementFor(item: Item, items: Item[], settings: Settings): Want {
  const isWornOut = item.tags.some(tag => /^replace/i.test(tag));
  return {
    item: { ...item, id: `again-${item.id}` },
    size: item.size ? tidySize(item.size) : sizeFor(items, settings.sizes, item),
    why: `${isWornOut ? 'To replace' : 'Another one like'} your ${called(item)}.`,
    replaces: item.id,
    isLikeOwn: true,
    reasons: [],
    with: [],
  };
}

/* ---------- more of what is worn most ---------- */
/** The piece worn most, in another colour that this person wears a lot. */
function moreOfMostWorn(items: Item[], settings: Settings): Want | undefined {
  const own = items
    .filter(item => !item.home && !item.sport && !['base', 'extra'].includes(slot(item)))
    .sort((a, b) => (b.total || 0) - (a.total || 0));
  const favourite = own[0];
  if (!favourite || (favourite.total || 0) < WORN_OFTEN) {
    return undefined;
  }
  const who = person(items, settings);
  const inColourOf = (donor: Item): Item => ({
    ...favourite,
    id: `more-${favourite.id}`,
    brand: '',
    colour: donor.colour,
    hex: donor.hex,
    photos: {},
    tags: [],
  });
  const item = own
    .filter(donor => toneOf(donor.hex) !== toneOf(favourite.hex))
    .map(inColourOf)
    .find(idea => !own.some(piece => similar(piece, idea)) && !judge(idea, who).no);
  return (
    item && {
      item,
      size: sizeFor(items, settings.sizes, item),
      why: `Like your ${called(favourite)}, which you wear most.`,
      isLikeOwn: true,
      reasons: [],
      with: [],
    }
  );
}

/* ---------- what is missing ---------- */
/** The own pieces an idea looks best with, without belts and scarves. The first ideas come with an outfit, the others get theirs here. */
function wornWith(idea: Idea, items: Item[], settings: Settings): Item[] {
  const own = items.filter(item => !item.home && !item.sport);
  const best =
    idea.with ??
    outfits(
      [...own, idea.item],
      { ...idea.best, now: Date.now(), person: person(items, settings) },
      { n: 1, lock: { [slot(idea.item)]: idea.item } },
    )[0];
  const ownIds = new Set(own.map(item => item.id));
  return best ? pieces(best.o).filter(item => ownIds.has(item.id) && slot(item) !== 'extra') : [];
}

function wantFromIdea(idea: Idea, items: Item[], settings: Settings, advice?: Advice): Want {
  const companions = wornWith(idea, items, settings);
  const advised = advice?.why[idea.key];
  return {
    item: idea.item,
    size: sizeFor(items, settings.sizes, idea.item),
    why: companions.length
      ? `Goes with your ${inWords(companions.slice(0, 3).map(called))}.`
      : `Makes ${idea.total} new outfits with what you own.`,
    gap: idea.key,
    reasons: [...(advised ? [advised] : []), ...idea.why],
    with: companions.map(item => item.id),
  };
}

/* ---------- a piece of a look they saved ---------- */
/** `key`: look-<id of the look>-<type of the piece>. */
function wantFromLook(key: string, looks: SavedLook[], items: Item[], settings: Settings): Want[] {
  const look = looks.find(({ id }) => key.startsWith(`look-${id}-`));
  const piece = look?.pieces.find(({ type }) => key === `look-${look.id}-${type}`);
  if (!piece) {
    return [];
  }
  const { cut, ...seen } = piece;
  const item: Item = {
    ...seen,
    id: key,
    name: lookPieceName({ ...piece, colour: cut ?? '' }),
    brand: '',
    texture: 'jersey',
    size: '',
    comp: [],
    tags: [],
    status: 'ready',
    wears: 0,
    total: 0,
    photos: {},
    src: {},
    created: 0,
    updated: 0,
  };
  return [
    {
      item,
      size: sizeFor(items, settings.sizes, item),
      why: 'For a look you saved.',
      gap: key,
      reasons: ['From a look you saved'],
      with: [],
    },
  ];
}

/** The two best ideas every time, the others in turn. */
function ideasInTurn(ideas: Idea[], turn: number): Idea[] {
  const others = ideas.slice(2, 12);
  const start = others.length ? (turn * 2) % others.length : 0;
  return [...ideas.slice(0, 2), ...others.slice(start), ...others.slice(0, start)];
}

export interface LookOptions {
  /** How many searches there were: the ideas after the first two take turns. */
  turn?: number;
  /** How the coming days feel, in °C. */
  feels?: number;
  /** Only this one: the key of an idea, again-<item id>, or look-<look id>-<type>. */
  only?: string;
  /** The looks on the board they follow. */
  looks?: SavedLook[];
  advice?: Advice;
}
export function whatToLookFor(
  items: Item[],
  settings: Settings,
  { turn = 0, feels, only, looks = [], advice }: LookOptions = {},
): Want[] {
  if (only?.startsWith('look-')) {
    return wantFromLook(only, looks, items, settings);
  }
  const toReplace = items
    .filter(item => isMarked(item) && (!only || only === `again-${item.id}`))
    .slice(0, 3)
    .map(item => replacementFor(item, items, settings));
  const ideas = gaps({ items, settings }, ideasFor({ items, settings, advice })).ideas.sort(
    (a, b) => offSeason(a.item, feels) - offSeason(b.item, feels),
  );
  const toWant = (idea: Idea) => wantFromIdea(idea, items, settings, advice);
  if (only) {
    return [...toReplace, ...ideas.filter(idea => idea.key === only).map(toWant)].slice(0, 1);
  }
  const [first, second, ...others] = ideasInTurn(ideas, turn);
  const more = moreOfMostWorn(items, settings);
  const missing = [first, second].filter(idea => idea !== undefined);
  return [
    ...toReplace,
    ...missing.map(toWant),
    ...(more ? [more] : []),
    ...others.slice(0, LINES).map(toWant),
  ].slice(0, LINES);
}
