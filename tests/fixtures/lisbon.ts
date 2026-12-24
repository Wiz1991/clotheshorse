// A trip to Lisbon the way the model plans it: it looks first, saves the trip, then says something.
import type { Call, Say } from '../fakes/ai.ts';

/** What the model gives to save_trip. The merino top is worn again on the day after it was sweated in, which the rules do not allow. */
export const LISBON = {
  place: 'Lisbon',
  from: '2027-01-03',
  to: '2027-01-07',
  days: [
    {
      day: 2,
      what: 'Hiking',
      style: 'sporty',
      sweat: 'a lot',
      pieces: ['merino', 'hikers', 'trainers'],
    },
    { day: 3, what: 'Hiking', style: 'sporty', pieces: ['merino', 'hikers', 'trainers'] },
    { day: 4, what: 'Dinner', style: 'smartcasual' },
  ],
  hand_luggage: true,
};
export const LISBON_IN_WORDS =
  'Lisbon from the 3rd to the 7th, two days of hiking, one nice dinner, hand luggage only';
export const WORDS_ABOUT_LISBON = 'Jeans and jumper on most days, to save room.';

const LOOKS_FIRST: Say = {
  use: [
    { name: 'weather', input: { place: 'Lisbon', country: null, from: '2027-01-03', days: 5 } },
    {
      name: 'wardrobe',
      input: { date: '2027-01-03', style: null, temperature: 14, rain: false, trip: null },
    },
  ],
};

export function plansLisbon(call: Call): Say {
  if (call.results.length === 0) {
    return LOOKS_FIRST;
  }
  if (call.results.length === 2) {
    return { use: [{ name: 'save_trip', input: { id: null, ...LISBON } }] };
  }
  return { say: WORDS_ABOUT_LISBON };
}
