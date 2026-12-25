// Which garment somebody means: "the green shirt", "that old Uniqlo tee with the band on it". It says how sure it is, and is only sure when one piece clearly fits all the words.
import { hsl } from './clothes/colour.ts';
import { lookOf } from './clothes/names.ts';
import {
  isOneOf,
  isWeak,
  KIND_WORDS,
  type Kinds,
  looksLike,
  namesKind,
  padded,
  plainly,
  TONE_WORDS,
} from './language/garment-words.ts';
import { toneOf } from './stylist/tones.ts';
import type { GarmentType, Item } from './types.ts';

// How well a word fits what is written about a piece.

/** One letter wrong, missing or too many in a longer word: speech and typing do that. */
function isAlmost(one: string, other: string) {
  if (one.length < 5 || Math.abs(one.length - other.length) > 1) {
    return false;
  }
  let inOne = 0;
  let inOther = 0;
  let mistakes = 0;
  while (inOne < one.length && inOther < other.length) {
    if (one[inOne] === other[inOther]) {
      inOne++;
      inOther++;
      continue;
    }
    mistakes++;
    if (mistakes > 1) {
      return false;
    }
    if (one.length >= other.length) {
      inOne++;
    }
    if (other.length >= one.length) {
      inOther++;
    }
  }
  return mistakes + (one.length - inOne) + (other.length - inOther) <= 1;
}
const singular = (word: string) => word.replace(/s$/, '');

/** Words from the labels with their weight: what is printed on a piece says more than how worn it looks. */
const labelTexts = (item: Item): [string, number][] => {
  const labels = item.labels ?? {};
  const join = (words: string[] = []) => words.join(' ');
  return [
    [join(item.calls), 1],
    [join(labels.says?.map(print => print.text)), 1],
    [join(labels.logos), 1],
    [join(labels.shows), 0.95],
    [join(labels.shade), 0.95],
    [join(labels.kinds), 0.95],
    [join(labels.details), 0.9],
    [join(labels.surface), 0.85],
    [join(labels.wear), 0.85],
  ];
};
/** Everything written about a piece, with its weight. */
const textsAbout = (item: Item): [string | undefined, number][] => [
  [item.brand, 1],
  ...labelTexts(item),
  [item.name, 1],
  [(item.tags ?? []).join(' '), 1],
  [lookOf(item), 0.95],
  [item.notes, 0.9],
  [item.colour, 0.9],
  [(item.comp ?? []).map(part => part.fibre).join(' '), 0.8],
  [item.store, 0.7],
];
const known = new WeakMap<Item, { words: string[]; weight: number }[]>();
function wordsAbout(item: Item) {
  let all = known.get(item);
  if (!all) {
    all = textsAbout(item).map(([text, weight]) => ({ words: plainly(text ?? ''), weight }));
    known.set(item, all);
  }
  return all;
}

/** From 0, not at all, to 1. */
function wordFit(word: string, item: Item): number {
  if (looksLike(word, item)) {
    return 0.9;
  }
  const wanted = singular(word);
  const isIt = (other: string) =>
    singular(other) === wanted || (wanted.length > 3 && other.startsWith(wanted));
  let best = 0;
  for (const { words, weight } of wordsAbout(item)) {
    if (weight <= best) {
      continue;
    }
    if (words.some(isIt)) {
      best = weight;
    } else if (weight * 0.8 > best && words.some(other => isAlmost(singular(other), wanted))) {
      best = weight * 0.8;
    }
  }
  if (best || wanted.length <= 4) {
    return best;
  }
  // "uni qlo" written in one word, or the other way round
  return wordsAbout(item).some(({ words }) => words.join('').includes(wanted)) ? 0.7 : 0;
}

/** They used the name they gave it: "my concert shirt". A name that is only a kind, "my shirt", points at nothing. */
const isCalled = (item: Item, said: string[]) =>
  (item.calls ?? []).some(call => {
    const words = plainly(call);
    return words.some(word => !namesKind(word)) && words.every(word => said.includes(word));
  });

interface Hit {
  item: Item;
  /** 0 to 1 */
  score: number;
}
interface Found {
  hits: Hit[];
  /** one piece is meant, beyond doubt */
  sure: boolean;
  /** words that fit none of the hits */
  missed: string[];
}

/** What somebody said, sorted. */
interface Wanted {
  said: string[];
  /** Of several kinds the one that stands first in KIND_WORDS. */
  kind?: { says: Kinds; oftenMeans: GarmentType[] };
  tones: string[];
  isDark: boolean;
  isLight: boolean;
  /** Everything else, such as a brand or what is on it. */
  others: string[];
  /** The others without words like "old", which do not say which one. */
  telling: string[];
}
/** Not a plain look-up: "constructor" is in every object. */
const isTone = (word: string) => Object.hasOwn(TONE_WORDS, word);

function wantedIn(words: string): Wanted {
  let rest = padded(words);
  let kind: Wanted['kind'];
  for (const [known, says, oftenMeans = []] of KIND_WORDS) {
    rest = rest.replace(new RegExp(` (?:${known.source})(?= )`, 'g'), () => {
      kind ??= { says, oftenMeans };
      return ' ';
    });
  }
  const left = rest.trim().split(' ').filter(Boolean);
  const others = left.filter(word => !isTone(word) && word !== 'dark' && word !== 'light');
  return {
    said: plainly(words),
    kind,
    tones: left.filter(isTone),
    isDark: left.includes('dark'),
    isLight: left.includes('light'),
    others,
    telling: others.filter(word => !isWeak(word)),
  };
}

/** From here on a word counts as really standing on a piece, not only as similar to something. */
const CLEARLY = 0.85;
/** Less than this and it is not what they mean. */
const LEAST = 0.4;
const SURE = 0.75;
/** This much below the best one still counts as possible. */
const NEARLY_AS_GOOD = 0.12;
const MOST_HITS = 12;

/** What has been found so far for one piece: how much fits, of how much there was to fit. */
class Tally {
  got = 0;
  most = 0;
  add(weight: number, fit: number) {
    this.got += weight * fit;
    this.most += weight;
  }
  get score() {
    return this.most ? this.got / this.most : 0;
  }
}
function toneFit(word: string, item: Item) {
  const [says, maybe] = TONE_WORDS[word];
  const written = plainly(item.colour);
  if (written.includes(word)) {
    return 1;
  }
  const tone = toneOf(item.hex);
  if (written.some(part => part.split('-').includes(word)) || says.includes(tone)) {
    return 0.95;
  }
  return maybe.includes(tone) ? 0.5 : 0;
}
function addShade(tally: Tally, item: Item, { isDark, isLight, tones }: Wanted) {
  if (!isDark && !isLight) {
    return;
  }
  const { l } = hsl(item.hex);
  const fits = isDark ? l < 0.42 : l > 0.6;
  tally.add(tones.length ? 0.6 : 1.5, Number(fits));
}
/** How well one piece fits what they said. `isLoose`: they may call it by another kind. Null when it is of another kind altogether. */
function tallyFor(
  item: Item,
  wanted: Wanted,
  isLoose: boolean,
  isHome?: boolean,
): (Hit & { met: string[] }) | null {
  const tally = new Tally();
  const met: string[] = [];
  if (wanted.kind) {
    const { says, oftenMeans } = wanted.kind;
    if (isOneOf(says, item.type)) {
      tally.add(3, 1);
    } else if (oftenMeans.includes(item.type)) {
      tally.add(3, isLoose ? 0.95 : 0.55);
    } else {
      return null;
    }
  }
  addShade(tally, item, wanted);
  for (const word of wanted.tones) {
    const fit = toneFit(word, item);
    tally.add(2, fit);
    if (fit) {
      met.push(word);
    }
  }
  for (const word of wanted.others) {
    const fit = wordFit(word, item);
    if (fit) {
      met.push(word);
    }
    // "old" counts for a piece, never against it
    if (fit || !isWeak(word)) {
      tally.add(isWeak(word) ? 0.5 : 1.5, fit);
    }
  }
  if (isHome !== undefined) {
    tally.add(0.8, Number(isHome));
  }
  return { item, score: tally.score, met };
}

/** Two of the same thing: it does not matter which. */
const isSameThing = (one: Item, other: Item) =>
  one.type === other.type &&
  one.name === other.name &&
  one.colour === other.colour &&
  one.brand === other.brand &&
  one.size === other.size &&
  (one.look ?? '') === (other.look ?? '');
/** Between two that fit as well, the one that is worn more. */
const usage = (item: Item) => (item.status === 'away' ? -1e4 : 0) + (item.total || 0);

/** `home`: they said it is what they wear at home, which speaks for the clothes for there (the ids of the usual ones). */
export function find(words: string, items: Item[], { home }: { home?: string[] } = {}): Found {
  const wanted = wantedIn(words);
  const { said, kind, tones, telling } = wanted;
  if (!kind && !tones.length && !telling.length) {
    return { hits: [], sure: false, missed: [] };
  }
  const called = new Set(items.filter(item => isCalled(item, said)));
  const explains = (item: Item) =>
    called.has(item) ||
    (telling.length > 0 && telling.every(word => wordFit(word, item) >= CLEARLY));
  // people say shirt for a tee. That counts as right when the other words fit it, unless a real shirt fits them as well
  const hasExactFit = !!kind && items.some(item => isOneOf(kind.says, item.type) && explains(item));

  const possible: Hit[] = [];
  const met = new Set<string>();
  for (const item of items) {
    if (called.has(item)) {
      possible.push({ item, score: 1 });
      [...telling, ...tones].forEach(word => met.add(word));
      continue;
    }
    const isHome = home && (!!item.home || home.includes(item.id));
    const fit = tallyFor(item, wanted, !hasExactFit && explains(item), isHome);
    fit?.met.forEach(word => met.add(word));
    if (fit && fit.score >= LEAST) {
      possible.push({ item, score: fit.score });
    }
  }
  lowerUnexplained(possible, explains);
  possible.sort((one, other) => other.score - one.score || usage(other.item) - usage(one.item));
  const best = possible[0]?.score ?? 0;
  const hits = possible.filter(hit => hit.score >= best - NEARLY_AS_GOOD);
  const missed = [...telling, ...tones].filter(word => !met.has(word));
  const isOneThing = hits.every(hit => isSameThing(hit.item, hits[0].item));
  return {
    hits: hits.slice(0, MOST_HITS),
    sure: best >= SURE && !missed.length && isOneThing,
    missed,
  };
}
/** "The Google shirt": a shirt without Google on it is no equal of the tee that has it. */
function lowerUnexplained(hits: Hit[], explains: (item: Item) => boolean) {
  const unexplained = hits.filter(hit => !explains(hit.item));
  if (unexplained.length < hits.length) {
    for (const hit of unexplained) {
      hit.score -= 0.3;
    }
  }
}
