// Sentences about trips and events, read without a model.
import { describe, expect, it } from 'vitest';
import { spread } from '../../../shared/language/activities.ts';
import { daysOf, endOf } from '../../../shared/language/dates.ts';
import { meant } from '../../../shared/language/left-out.ts';
import { read } from '../../../shared/talk.ts';
import { anItem, NOW } from '../../fixtures/wardrobe.ts';

const readToday = (sentence: string) => read(sentence, NOW);
/** Sunday 3 January, five days. */
const TRIP = { from: new Date(2027, 0, 3, 8).getTime(), days: 5 };

describe('where and when', () => {
  const dateOf = (time?: number) =>
    time === undefined ? undefined : new Date(time).toLocaleDateString('sv');

  it.each<[string, string | undefined, string | undefined, number | undefined]>([
    ['Lisbon from the 3rd to the 7th', 'Lisbon', '2027-01-03', 5],
    ['3-7 January in New York', 'New York', '2027-01-03', 5],
    ['Jan 3 to Jan 7, Oslo', 'Oslo', '2027-01-03', 5],
    ["I'm doing a trip from London to Lisbon, 28 December to 2 January", 'Lisbon', '2026-12-28', 6],
    ['Friday to Monday in Madeira', 'Madeira', '2026-12-25', 4],
    ['Lisbon tomorrow until Sunday', 'Lisbon', '2026-12-23', 5],
    ['Rome next weekend', 'Rome', '2027-01-02', 2],
    ['Rome this weekend', 'Rome', '2026-12-26', 2],
    ['three nights in Paris from 5 January', 'Paris', '2027-01-05', 4],
    ['Berlin on Monday, until Wednesday', 'Berlin', '2026-12-28', 3],
    ['Tokyo in March, 3rd to 7th', 'Tokyo', '2027-03-03', 5],
    ['trip to Berlin for a week', 'Berlin', undefined, 7],
    ['Lisbon', 'Lisbon', undefined, undefined],
    ['trip to Berlin on Monday', 'Berlin', '2026-12-28', undefined],
    ['Barcelona 12/01 to 15/01', 'Barcelona', '2027-01-12', 4],
    ['Paris 2027-01-05 to 2027-01-08', 'Paris', '2027-01-05', 4],
    ['Lisbon 3.-7. January', 'Lisbon', '2027-01-03', 5],
    ['I need to pack for Rome, 4 days, starting Friday', 'Rome', '2026-12-25', 4],
    ['visiting my parents in Leeds from Thursday to Sunday', 'Leeds', '2026-12-24', 4],
    ['lisbon 3 to 7 january', 'lisbon', '2027-01-03', 5],
  ])('%s', (sentence, place, from, days) => {
    const said = readToday(sentence);

    expect([said.place, dateOf(said.from), said.days]).toEqual([place, from, days]);
  });

  it.each(['Friday', 'the 8th'])('counts the days until "%s" from the start of the trip', end => {
    expect(endOf(end, TRIP.from)).toBe(6);
  });

  it('knows an event from a trip', () => {
    const event = readToday('Dinner in Soho on Friday at 8');
    const trip = readToday('Work trip to Berlin on Monday for two days');

    expect(event).toMatchObject({ trip: false, occ: 'smartcasual', clock: true });
    expect(trip).toMatchObject({ trip: true, place: 'Berlin', days: 2 });
  });
});

describe('what happens on which day', () => {
  const spreadOverTrip = (sentence: string) => spread(readToday(sentence).doing, TRIP);
  const stylesOf = (sentence: string) => spreadOverTrip(sentence).acts;
  const activitiesOf = (sentence: string) => Object.values(spreadOverTrip(sentence).what);

  it('puts sport in the middle, and dinner on the last evening there', () => {
    const sentence = 'two days of hiking, one nice dinner';

    expect(stylesOf(sentence)).toEqual(['casual', 'sporty', 'sporty', 'smartcasual', 'casual']);
    expect(activitiesOf(sentence)).toEqual(['Hiking', 'Hiking', 'Dinner']);
  });

  it('gives a named day away first', () => {
    const sentence = 'hiking on day 4, a dinner';

    expect(stylesOf(sentence)).toEqual(['casual', 'casual', 'smartcasual', 'sporty', 'casual']);
    expect(activitiesOf(sentence)).toEqual(['Dinner', 'Hiking']);
  });

  it('dresses for a conference on every day', () => {
    expect(stylesOf('conference and a dinner on Tuesday')).toEqual(Array(5).fill('smartcasual'));
  });

  it('dresses up only on the day of a wedding', () => {
    expect(stylesOf('day 2 is a wedding')).toEqual([
      'casual',
      'smart',
      'casual',
      'casual',
      'casual',
    ]);
  });

  it.each([
    ['Beach on day 2 and 3', ['Beach', 'Beach']],
    ['day 3 beach', ['Beach']],
    ['make day 2 a rest day', ['Free day']],
  ])('%s', (sentence, activities) => {
    expect(activitiesOf(sentence)).toEqual(activities);
  });

  it('says what does not fit into the trip', () => {
    expect(spreadOverTrip('hiking on day 9').lost).toHaveLength(1);
  });

  it('counts from the end too, and drops days after the trip', () => {
    expect(daysOf([{ n: -1 }, { n: 1 }, { n: 8 }], TRIP)).toEqual([0, 4]);
  });
});

describe('how somebody travels', () => {
  it.each([
    ["I'll sweat a lot on day 2", [{ much: 2, on: [{ n: 2 }] }]],
    ['I might sweat a lot', [{ much: 2, on: undefined }]],
    ["I won't sweat much", [{ much: 0, on: undefined }]],
  ])('hears how much they sweat: %s', (sentence, sweat) => {
    expect(readToday(sentence).sweat).toEqual(sweat);
  });

  it('takes a sweaty day for a little sweat', () => {
    expect(readToday('day 2 will be sweaty').sweat[0]).toMatchObject({ much: 1 });
  });

  it.each([
    ['can wash on day 3', [{ n: 3 }]],
    ['there is a washing machine', 'once'],
    ["can't do laundry there", 'never'],
  ])('hears when they can wash: %s', (sentence, wash) => {
    expect(readToday(sentence).wash).toEqual(wash);
  });

  it.each(['only hand luggage', 'carry-on only'])('hears the luggage: %s', sentence => {
    expect(readToday(sentence).bag).toBe('hand');
  });

  it.each([
    ['no boots or the blue jeans', ['boots', 'blue jeans']],
    ['without the coat', ['coat']],
  ])('hears what stays at home: %s', (sentence, leftOut) => {
    expect(readToday(sentence).not).toEqual(leftOut);
  });

  it.each([
    ['one day longer', 1],
    ['2 days shorter', -2],
  ])('hears a change of the length: %s', (sentence, days) => {
    expect(readToday(sentence).longer).toBe(days);
  });

  it('hears the temperature', () => {
    expect(readToday('it will be 25 degrees').temp).toBe(25);
  });

  it('hears that the trip can go, or that they want another outfit', () => {
    expect(readToday('delete it').drop).toBe(true);
    expect(readToday('another outfit').another).toBe(true);
  });
});

describe('the pieces that stay at home', () => {
  const jeans = [
    anItem({ id: 'black', type: 'jeans', name: 'Straight jeans', colour: 'Black' }),
    anItem({ id: 'blue', type: 'jeans', name: 'Straight jeans', colour: 'Blue' }),
  ];

  it.each([
    ['a whole kind', 'boots', ['boot']],
    ['one piece', 'black jeans', ['black']],
    ['nothing, when there is no such thing', 'tuba', []],
  ])('can be %s', (_, words, expected) => {
    expect(meant(words, jeans)).toEqual(expected);
  });
});

describe('what it did not understand', () => {
  it.each(['I hate the blue shirt', 'pack less please', 'something with more colour'])(
    'is not looked up as a town: %s',
    sentence => {
      expect(readToday(sentence).place).toBeUndefined();
    },
  );

  it('is kept', () => {
    const said = readToday('Lisbon from the 3rd to the 7th with my parents');

    expect(said.rest).toEqual(['with my parents']);
  });

  it('does not include polite words', () => {
    const said = readToday('Lisbon from the 3rd to the 7th, please pack for me');

    expect(said.rest).toEqual([]);
  });
});
