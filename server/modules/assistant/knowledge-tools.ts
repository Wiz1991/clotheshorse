// Looks things up for an answer: a garment, the laundry, the machine and its manual, what was worn, the person, what they want. Nothing here changes anything.

import { z } from 'zod';
import { CARE_RULES } from '../../../shared/care-rules.ts';
import { care, DAY, lookOf, OCC, slot, wearsAgain, where } from '../../../shared/logic.ts';
import { profileInWords } from '../../../shared/profile.ts';
import { clock, dayKey } from '../../../shared/time.ts';
import { type Item, type State } from '../../../shared/types.ts';
import { Fail } from '../../core/store.ts';
import { askManual } from '../laundry/manual-pages.ts';
import { describeItem, placeOf } from './garment-facts.ts';
import { describeLaundry, describeMachine } from './laundry-facts.ts';
import { type Kit, make, nil, short, state, type Turn, text } from './turn.ts';

// What the app knows about single garments, what was worn, the person and what they want to buy, in the words the assistant works with.

const MOST_DAYS_WORN = 40;
const nameOf = (state: State, id: string) =>
  state.items.find(item => item.id === id)?.name.slice(0, 60);
const namesOf = (state: State, ids: string[]) => ids.flatMap(id => nameOf(state, id) ?? []);
const moment = (time: number) => `${short(time)} ${clock(time)}`;

const describePurchase = (item: Item) => ({
  ...(item.store && { shop: item.store.slice(0, 60) }),
  ...(item.price !== undefined && { paid: `${item.price} ${item.currency ?? ''}`.trim() }),
  ...(item.bought && { bought: dayKey(item.bought) }),
});
const describeWear = (item: Item) => ({
  worn_in_all: item.total,
  worn_since_wash: item.wears,
  ...(item.last && { last_worn: dayKey(item.last) }),
});

/** Everything on file about one garment. */
function describeWhole(state: State, item: Item) {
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
function describeWorn(state: State, days: number, itemId?: string) {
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
function describePerson(state: State) {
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
const describeWanted = (state: State) => ({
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

const WhichMachine = nil(z.enum(['machine', 'dryer'])).describe(
  'machine: the washing machine, and what is meant when they do not say',
);
const MISSING = {
  none: 'There is no manual on file. They choose the model on the Laundry page.',
  pictures: 'The manual is a scan without words, so it cannot be searched.',
  nothing: 'No page speaks about that. Try other words, in the language of the manual too.',
};

const garmentDetails = (turn: Turn) =>
  make(
    turn,
    'Everything on file about garments whose ids you know: material, care, size and fit, price, where it is, when it was worn.',
    z.object({ ids: z.array(text(60)).min(1).max(8) }),
    ({ ids }) => {
      const now = state(turn);
      const items = now.items.filter(item => ids.includes(item.id));
      if (!items.length) {
        throw new Fail(404, 'not_found', 'That is not in the wardrobe.');
      }
      return { garments: items.map(item => describeWhole(now, item)) };
    },
  );

const machineManual = (turn: Turn) =>
  make(
    turn,
    'Look something up in the manual of their own machine: an error code, a symbol, the drawer, cleaning the filter, a programme. Answers with the pages that speak about it. Tell them the page number.',
    z.object({
      question: text(200).describe('The words that stand on the page: "E18 drain pump filter"'),
      which: WhichMachine,
    }),
    async ({ question, which }) => {
      turn.step('Reading the manual');
      const answer = await askManual(turn.r, question, which ?? 'machine');
      return 'missing' in answer ? { error: MISSING[answer.missing] } : answer;
    },
  );

export const knowledgeKit: Kit = turn => ({
  garment_details: garmentDetails(turn),
  laundry: make(
    turn,
    'The laundry: the loads that wait and what is in each, what to select on the machine and how to dry it, what is running, and what has to be washed by when.',
    z.object({}),
    () => {
      turn.step('Checking the laundry');
      return describeLaundry(state(turn));
    },
  ),
  machine: make(
    turn,
    'Their own washing machine or dryer: every programme with temperatures, spin, load and time, the drawer and the warnings from the manual.',
    z.object({ which: WhichMachine }),
    ({ which }) => describeMachine(state(turn), which ?? 'machine'),
  ),
  machine_manual: machineManual(turn),
  worn_before: make(
    turn,
    'What was worn on which day, up to 60 days back. With an id only the days of that garment.',
    z.object({ days: z.number().int().min(1).max(60), garment: nil(text(60)) }),
    ({ days, garment }) => describeWorn(state(turn), days, garment ?? undefined),
  ),
  about_me: make(
    turn,
    'The person: their style profile (what they like and never wear, build, colouring, what suits them), sizes, measurements, home clothes and wash days.',
    z.object({}),
    () => describePerson(state(turn)),
  ),
  wanted: make(
    turn,
    'What they want to buy: prices being watched and saved finds.',
    z.object({}),
    () => describeWanted(state(turn)),
  ),
});
