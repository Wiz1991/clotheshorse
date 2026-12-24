// What the app knows about single garments, what was worn, the person and what they want to buy, in the words the assistant works with.
import { CARE_RULES } from '../../../shared/care-rules.ts';
import { care, DAY, lookOf, OCC, slot, wearsAgain, where } from '../../../shared/logic.ts';
import { profileInWords } from '../../../shared/profile.ts';
import type { Item, State } from '../../../shared/types.ts';
import { describeItem, placeOf } from './garment-facts.ts';
import { clock, iso, short } from './turn.ts';

const MOST_DAYS_WORN = 40;
const nameOf = (state: State, id: string) =>
  state.items.find(item => item.id === id)?.name.slice(0, 60);
const namesOf = (state: State, ids: string[]) => ids.flatMap(id => nameOf(state, id) ?? []);
const moment = (time: number) => `${short(time)} ${clock(time)}`;

const describePurchase = (item: Item) => ({
  ...(item.store && { shop: item.store.slice(0, 60) }),
  ...(item.price !== undefined && { paid: `${item.price} ${item.currency ?? ''}`.trim() }),
  ...(item.bought && { bought: iso(item.bought) }),
});
const describeWear = (item: Item) => ({
  worn_in_all: item.total,
  worn_since_wash: item.wears,
  ...(item.last && { last_worn: iso(item.last) }),
});

/** Everything on file about one garment. */
export function describeWhole(state: State, item: Item) {
  const place = where(item, state.now, state.settings);
  const judged = state.advice?.pieces?.find(piece => piece.id === item.id);
  return {
    ...describeItem(item),
    look: lookOf(item).slice(0, 300),
    size: item.size || 'unknown',
    ...(judged && {
      a_stylist_said: { suits_them: judged.works, why: judged.text.slice(0, 300) },
    }),
    ...(item.fit && { measurements_and_fit: item.fit }),
    material: item.comp.map(({ pct, fibre }) => `${pct}% ${fibre}`).join(', ') || 'unknown',
    how_to_wash: { ...care(item), from_its_label: !!item.care },
    ...(item.careRules?.length && {
      its_label_also_says: item.careRules.map(rule => CARE_RULES[rule]),
    }),
    ...(item.origin && { made_in: item.origin.slice(0, 40) }),
    can_be_worn: wearsAgain(item),
    now: placeOf(state, item),
    ...(place.ready && { ready: moment(place.ready) }),
    ...describeWear(item),
    ...describePurchase(item),
  };
}

/** What was worn on each day, newest first. */
export function describeWorn(state: State, days: number, itemId?: string) {
  const since = state.now - days * DAY;
  const lines = state.log
    .filter(entry => entry.at >= since && (!itemId || entry.ids.includes(itemId)))
    .sort((a, b) => b.at - a.at);
  return {
    kept_for: '60 days',
    worn: lines.slice(0, MOST_DAYS_WORN).map(entry => ({
      date: short(entry.at),
      style: OCC[entry.occ].label,
      garments: namesOf(state, entry.ids),
      ...(entry.feel && { felt: entry.feel }),
      ...(entry.like && { liked: entry.like > 0 }),
    })),
  };
}

/** Sizes, measurements, and what suits and pleases them. */
export function describePerson(state: State) {
  const { settings } = state;
  const { refs, ...measurements } = settings.body;
  const kinds = Object.groupBy(
    state.items.filter(item => !item.home),
    item => slot(item),
  );
  return {
    sizes: settings.sizes,
    measurements_cm: measurements,
    pieces_that_fit_best: namesOf(state, Object.values(refs ?? {}).filter(Boolean) as string[]),
    style_profile: profileInWords(state) || 'nothing is known yet',
    usually_at_home: namesOf(state, settings.homeSet),
    wash_days: settings.washDays.map(day =>
      new Date(2023, 0, 1 + day).toLocaleDateString('en-GB', { weekday: 'long' }),
    ),
    ...(settings.budget && { budget: `${settings.budget} ${settings.currency}` }),
    owns: Object.fromEntries(Object.entries(kinds).map(([kind, items]) => [kind, items!.length])),
  };
}

/** Prices being watched and finds they saved. */
export const describeWanted = (state: State) => ({
  watching: state.watches.slice(0, 30).map(watch => ({
    title: watch.title.slice(0, 100),
    ...(watch.size && { size: watch.size }),
    ...(watch.price !== undefined && { price: `${watch.price} ${watch.currency ?? ''}`.trim() }),
    ...(watch.target !== undefined && { wanted_price: watch.target }),
    ...(watch.low !== undefined && { lowest_seen: watch.low }),
    ...(watch.inStock !== undefined && { in_stock: watch.inStock }),
  })),
  saved: state.deals
    .filter(deal => deal.state === 'saved')
    .slice(0, 20)
    .map(deal => ({
      title: deal.title.slice(0, 100),
      shop: deal.shop.slice(0, 60),
      price: `${deal.price} ${deal.currency}`,
    })),
});
