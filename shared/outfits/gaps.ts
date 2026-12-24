// What to buy next: which new piece makes the most good outfits with what is already owned.
import { dressy, slot } from '../clothes/kinds.ts';
import { judge, type Verdict, whyNotes } from '../stylist/judge.ts';
import { person } from '../stylist/person.ts';
import { tailored } from '../stylist/tailored.ts';
import { sameColour } from '../stylist/tones.ts';
import type { Item, Occasion, State, Weather } from '../types.ts';
import { candidatesFor, forEachCombination } from './candidates.ts';
import { outfits } from './choose.ts';
import { type Ctx, styleWanted } from './context.ts';
import { type Scored, upper } from './outfit.ts';
import { score } from './score.ts';

export const SCENES: ({ id: string; label: string; occ: Occasion } & Weather)[] = [
  { id: 'cold-work', label: 'Cold office day', occ: 'smartcasual', temp: 5, rain: false },
  { id: 'wet-smart', label: 'Wet evening out', occ: 'smartcasual', temp: 7, rain: true },
  { id: 'street', label: 'Street, winter', occ: 'street', temp: 7, rain: false },
  { id: 'casual', label: 'Casual weekend', occ: 'casual', temp: 8, rain: false },
  { id: 'spring', label: 'Mild spring day', occ: 'casual', temp: 16, rain: false },
  { id: 'summer', label: 'Warm dinner', occ: 'smartcasual', temp: 23, rain: false },
  { id: 'formal', label: 'Smart event', occ: 'smart', temp: 14, rain: false },
];
type Scene = (typeof SCENES)[number];
const GOOD = 9.1;
const TOO_WARM_FOR_LAYERS = 21;

/** Good looks for one situation: which visible top, layer below and bottom. Coat and shoes decide whether a look works, but do not make it a different look. `must`: only those with this piece in it. */
function goodLooks(items: Item[], scene: Scene, must?: Item): Set<string> {
  const looks = new Set<string>();
  const context: Ctx = { ...scene, now: Date.now() };
  const isWarm = scene.temp >= TOO_WARM_FOR_LAYERS;
  const place = must && slot(must);
  const isTooWarm = isWarm && (place === 'mid' || place === 'outer');
  if (must && (isTooWarm || Math.abs(dressy(must) - styleWanted(context).f) > 2)) {
    return looks;
  }
  const rested = items.map(item => ({ ...item, last: 0 }));
  const candidates = candidatesFor(rested, context, () => true, {});
  if (must && place) {
    candidates[place] = [must];
  }
  const { top, bottom, full, shoes, mid, outer } = candidates;
  const withoutMid = place === 'mid' ? [] : [null];
  forEachCombination(
    {
      separates: [place === 'full' ? [] : top, bottom],
      fulls: place === 'top' || place === 'bottom' ? [] : full,
      shoes,
      mids: isWarm ? [null] : [...withoutMid, ...mid],
      outers: isWarm || !outer.length ? [null] : outer,
    },
    outfit => {
      const seen = [upper(outfit)?.id, outfit.top?.id, outfit.bottom?.id].join('|');
      if (!looks.has(seen) && score(outfit, context) >= GOOD) {
        looks.add(seen);
      }
    },
  );
  return looks;
}

export const similar = (one: Item, other: Item) =>
  one.type === other.type &&
  sameColour(one.hex, other.hex) &&
  Math.abs(dressy(one) - dressy(other)) < 0.5;

export interface Idea {
  item: Item;
  key: string;
  /** looks that become good and were not before */
  total: number;
  /** the same, by situation */
  per: Record<string, number>;
  value: number;
  best: Scene;
  with: Scored | null;
  /** why it suits this person, best reason first */
  why: string[];
}
interface Wardrobe {
  own: Item[];
  /** `n`: how many good looks there are already. */
  scenes: (Scene & { n: number })[];
  /** The same looks, for each scene. */
  looks: Set<string>[];
}
const ADVICE_WEIGHT = 1.5;
const isAdvice = (item: Item) => item.id.startsWith('advice-');

function ideaOf(item: Item, verdict: Verdict, { own, scenes, looks }: Wardrobe): Idea {
  const gains = scenes.map((scene, index) => {
    const added = [...goodLooks(own, scene, item)].filter(seen => !looks[index].has(seen)).length;
    // a new look counts more where there are few
    return { scene, added, worth: added / (4 + scene.n) };
  });
  const best = [...gains].sort((one, other) => other.worth - one.worth)[0].scene;
  return {
    item,
    key: item.id,
    total: gains.reduce((sum, { added }) => sum + added, 0),
    per: Object.fromEntries(gains.map(({ scene, added }) => [scene.id, added])),
    value:
      gains.reduce((sum, { worth }) => sum + worth, 0) *
      Math.max(0.15, 1 + verdict.v * 0.8) *
      (isAdvice(item) ? ADVICE_WEIGHT : 1),
    best,
    with: null,
    why: whyNotes(verdict),
  };
}
const SHOWN_WITH_OUTFIT = 8;
/** What to buy next: only what suits this person, scored by how many new good outfits it makes with what is already owned, weighted to thin spots. */
export function gaps(state: Pick<State, 'items' | 'settings'>, candidates: Item[]) {
  const own = state.items.filter(item => !item.home && !item.sport && item.status !== 'away');
  const looks = SCENES.map(scene => goodLooks(own, scene));
  const scenes = SCENES.map((scene, index) => ({ ...scene, n: looks[index].size }));
  const who = person(state.items, state.settings);
  const ideas = candidates
    .map(item => (isAdvice(item) ? item : tailored(item, who)))
    .filter(item => !own.some(mine => similar(mine, item)))
    .map(item => ({ item, verdict: judge(item, who) }))
    .filter(({ verdict }) => !verdict.no)
    .map(({ item, verdict }) => ideaOf(item, verdict, { own, scenes, looks }))
    .filter(idea => idea.total > 0)
    .sort((one, other) => other.value - one.value);
  for (const idea of ideas.slice(0, SHOWN_WITH_OUTFIT)) {
    const { item, best } = idea;
    const context = { ...best, now: Date.now(), person: who };
    idea.with = outfits([...own, item], context, { n: 1, lock: { [slot(item)]: item } })[0] ?? null;
  }
  return { scenes, ideas };
}

const isForSummer = (item: Item) =>
  item.texture === 'linen' || ['sandal', 'shorts', 'swimwear'].includes(item.type);
const isForWinter = (item: Item) =>
  ['coat', 'boot', 'beanie', 'scarf', 'gloves', 'roll'].includes(item.type) ||
  (item.comp.some(part => part.fibre === 'wool') && slot(item) !== 'bottom');
/** 1 for linen in the cold and wool coats in the heat: worth buying, but after everything that can be worn now. feels: how the coming days feel, in °C. */
export function offSeason(item: Item, feels?: number) {
  if (feels === undefined) {
    return 0;
  }
  if (feels < 14) {
    return Number(isForSummer(item));
  }
  return Number(feels > 21 && isForWinter(item));
}
