// What of the wardrobe is shown and in which order: search, kind, filters and sorting.
import {
  convert,
  DAY,
  hsl,
  info,
  SLOT_NAMES,
  slot,
  TYPES,
  where,
} from '../../../../shared/logic.ts';
import type { Item, Slot, State } from '../../../../shared/types.ts';
import { type Family, family } from '../../lib/colour.ts';
import { canCheckFit, findReference, judgeFit } from '../../lib/fitcheck/index.ts';
import { formatPrice } from '../../lib/price.ts';
import { cap, costPerWear, day, statusText, wornNote } from '../../lib/words.ts';
import { KIND_ORDER } from './kinds.ts';
import { isInLaundry } from './looks.ts';

export type StatusFilter = 'ready' | 'wash' | 'home' | 'away' | 'unworn' | 'nofit';
export type SortOrder = 'type' | 'new' | 'most' | 'least' | 'cost';
export interface ClothesView {
  query: string;
  /** Empty shows every kind. */
  kind: Slot | '';
  statuses: StatusFilter[];
  colours: Family[];
  sort: SortOrder;
}

export const FRESH_VIEW: ClothesView = {
  query: '',
  kind: '',
  statuses: [],
  colours: [],
  sort: 'type',
};
export const STATUS_FILTERS: [StatusFilter, string][] = [
  ['ready', 'Clean'],
  ['wash', 'Laundry'],
  ['home', 'At home'],
  ['away', 'Away'],
  ['unworn', 'Not worn in 6 months'],
  ['nofit', 'Does not fit'],
];
export const SORT_ORDERS: [SortOrder, string][] = [
  ['type', 'Kind'],
  ['new', 'Newest'],
  ['most', 'Most worn'],
  ['least', 'Least worn'],
  ['cost', 'Cost per wear'],
];

/** Puts it in the list, or takes it out when it is there. */
export const toggleIn = <T>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter(other => other !== value) : [...list, value];

const HALF_YEAR = 180 * DAY;
const GARMENT_TYPES = Object.keys(TYPES);

type Wardrobe = Pick<State, 'items' | 'now' | 'settings'>;
const placeOf = (item: Item, state: Wardrobe) => where(item, state.now, state.settings).k;

function isUnworn(item: Item, state: Wardrobe) {
  const lastSeen = item.last ?? item.bought ?? item.created;
  return !item.home && lastSeen < state.now - HALF_YEAR;
}

/** Being a little different from the best one is not worth a look. */
function isWrongSize(item: Item, state: Wardrobe) {
  if (!canCheckFit(item)) {
    return false;
  }
  const verdict = judgeFit(item, state.settings.body, findReference(state, item));
  return verdict.k === 'bad' || (verdict.k === 'warn' && verdict.by === 'body');
}

const STATUS_TESTS: Record<StatusFilter, (item: Item, state: Wardrobe) => boolean> = {
  ready: (item, state) => placeOf(item, state) === 'ready',
  wash: isInLaundry,
  home: item => !!item.home,
  away: (item, state) => placeOf(item, state) === 'away',
  unworn: isUnworn,
  nofit: isWrongSize,
};

/** Everything a piece can be found by. */
export function listSearchWords(item: Item): string {
  const code = item.code ?? '';
  return [
    item.name,
    item.brand,
    item.colour,
    family(item.hex),
    info(item).label,
    SLOT_NAMES[slot(item)],
    item.comp.map(part => part.fibre).join(' '),
    item.tags.join(' '),
    code,
    code.replace(/\W/g, ''),
    item.store ?? '',
    item.pattern === 'plain' ? '' : item.pattern,
    item.size,
  ]
    .join(' ')
    .toLowerCase();
}

/** `searchWords`: from `listSearchWords`, by id. The kind is not looked at here. */
export function filterClothes(
  state: Wardrobe,
  view: Pick<ClothesView, 'query' | 'statuses' | 'colours'>,
  searchWords: Map<string, string>,
): Item[] {
  const words = view.query.split(/\s+/).filter(Boolean);
  return state.items.filter(
    item =>
      words.every(word => searchWords.get(item.id)!.includes(word)) &&
      view.statuses.every(status => STATUS_TESTS[status](item, state)) &&
      (!view.colours.length || view.colours.includes(family(item.hex))),
  );
}

const roundToCents = (amount: number) => Math.round(amount * 100) / 100;

/** In one currency, so that the cheapest really comes first. */
function convertCostPerWear(item: Item, state: Pick<State, 'settings' | 'rates'>) {
  const cost = costPerWear(item);
  if (cost === undefined) {
    return Infinity;
  }
  const { currency } = state.settings;
  return convert(roundToCents(cost), item.currency ?? currency, currency, state.rates) ?? cost;
}

const compareKinds = (one: Item, other: Item) =>
  KIND_ORDER.indexOf(slot(one)) - KIND_ORDER.indexOf(slot(other)) ||
  GARMENT_TYPES.indexOf(one.type) - GARMENT_TYPES.indexOf(other.type) ||
  hsl(other.hex).l - hsl(one.hex).l ||
  one.created - other.created;

export function sortClothes(items: Item[], order: SortOrder, state: State): Item[] {
  if (order === 'type') {
    return [...items].sort(compareKinds);
  }
  const rank: Record<Exclude<SortOrder, 'type'>, (item: Item) => number> = {
    new: item => -item.created,
    most: item => -item.total,
    least: item => item.total,
    cost: item => convertCostPerWear(item, state),
  };
  const rankOf = rank[order];
  return [...items].sort(
    (one, other) => rankOf(one) - rankOf(other) || one.name.localeCompare(other.name),
  );
}

/** The line under a piece says what the list is sorted by. */
export function describeInList(item: Item, order: SortOrder, state: State): string {
  if (order === 'cost') {
    const cost = costPerWear(item);
    return cost === undefined
      ? ''
      : `${formatPrice(state, roundToCents(cost), item.currency)} per wear`;
  }
  if (order === 'new') {
    return cap(day(item.created));
  }
  // clean is the normal case and needs no word
  return placeOf(item, state) === 'ready'
    ? wornNote(item, state)
    : statusText(item, state.settings);
}
