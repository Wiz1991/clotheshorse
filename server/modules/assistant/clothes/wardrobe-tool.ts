// The tool a model plans outfits with: every garment with what matters for wearing it.
import { z } from 'zod';
import {
  answer,
  availFor,
  ctxOf,
  dressy,
  forOcc,
  isWool,
  OCC,
  SLOTS,
  slot,
  warmth,
  wearsAgain,
  where,
} from '../../../../shared/logic.ts';
import type { Item, Occasion, State, Trip } from '../../../../shared/types.ts';
import { describeItem } from '../garment-facts.ts';
import { at, make, nil, short, state, style, type Turn, text, usable } from '../turn.ts';

const Question = z.object({
  date: nil(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).describe('When it is worn, YYYY-MM-DD'),
  style: nil(style),
  temperature: nil(z.number()).describe('What a day outside feels like, °C'),
  rain: nil(z.boolean()),
  trip: nil(text(60)).describe('Id of the trip it is for'),
});
type Question = z.output<typeof Question>;
type AvailabilityOf = ReturnType<typeof availFor>;

export const wardrobeTool = (turn: Turn) =>
  make(
    turn,
    'All clothes of the person that can be worn outside, with what they are made of, how warm and dressy they are, whether they are clean on a date and how long one can be worn before a wash. For planning outfits. With a style and a temperature also outfits that go well together.',
    Question,
    question => {
      turn.step('Checking the wardrobe');
      const now = state(turn);
      const time = question.date ? usable(at(question.date, '10:00'), now.now, 'date') : now.now;
      const trip = now.trips.find(one => one.id === question.trip);
      const availabilityOf = availFor(now, time, trip?.id);
      const outdoor = now.items.filter(item => !item.home && slot(item) !== 'base');
      const place = (item: Item) => SLOTS.indexOf(slot(item));
      return {
        pieces: [...outdoor]
          .sort((one, other) => place(one) - place(other))
          .slice(0, 200)
          .map(item => ({
            ...describeForWearing(item),
            state: trip?.state === 'away' ? stateAway(item) : stateThen(item, now, availabilityOf),
          })),
        ...(question.style && {
          suits_this_style: outdoor
            .filter(item => suits(item, question.style!))
            .map(item => item.id),
          good_outfits: goodOutfits(now, question, question.style, time, availabilityOf),
        }),
        scale: 'warmth: 1 is a T-shirt, 6 a winter coat. dressy: 1 is for the sofa, 5 is black tie',
      };
    },
  );

const describeForWearing = (item: Item) => ({
  ...describeItem(item),
  ...(item.comp.length && {
    material: item.comp
      .slice(0, 3)
      .map(({ pct, fibre }) => `${pct}% ${fibre.slice(0, 20)}`)
      .join(', '),
  }),
  warmth: Math.round(warmth(item) * 10),
  dressy: Math.round(dressy(item) * 10) / 10,
  can_be_worn: wearsAgain(item),
  ...(isWool(item) && { wool: true }),
  ...(item.rain && { for_rain: true }),
  ...(item.sport && { for_sport: true }),
});

/** On a trip only what is in the suitcase counts. */
const stateAway = (item: Item) => (item.status === 'packed' ? 'in the suitcase' : 'at home');
function stateThen(item: Item, now: State, availabilityOf: AvailabilityOf): string {
  const available = availabilityOf(item);
  const place = where(item, now.now, now.settings).k;
  if (available.k === 'yes') {
    return place === 'ready' ? 'ready' : 'clean by then';
  }
  if (available.k === 'wash') {
    return `needs a wash by ${short(available.by!)}`;
  }
  return place === 'away' ? 'not at home' : 'not clean by then';
}

const suits = (item: Item, occasion: Occasion) =>
  forOcc(item, occasion) && Math.abs(dressy(item) - OCC[occasion].f) <= 1.3;
function goodOutfits(
  now: State,
  { temperature, rain }: Question,
  occasion: Occasion,
  time: number,
  availabilityOf: AvailabilityOf,
): string[][] {
  const weather = temperature == null ? undefined : { temp: temperature, rain: !!rain };
  const { ready, wash } = answer(now.items, ctxOf(now, occasion, time, weather), {
    n: 5,
    avail: availabilityOf,
  });
  const outfits = ready.length ? ready : [wash?.outfit ?? []].flat();
  return outfits.map(outfit => outfit.ids);
}
