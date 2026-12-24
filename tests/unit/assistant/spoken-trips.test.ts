// Sentences about trips and events, read without a model.
import { describe, expect, it } from 'vitest';
import { spread } from '../../../shared/language/activities.ts';
import { daysOf, endOf } from '../../../shared/language/dates.ts';
import { meant } from '../../../shared/language/left-out.ts';
import { read } from '../../../shared/talk.ts';
import type { Item } from '../../../shared/types.ts';

const now = new Date(2026, 11, 22, 10).getTime();
const day = (t?: number) => (t === undefined ? undefined : new Date(t).toLocaleDateString('sv'));
const when = (s: string) => {
  const x = read(s, now);
  return [x.place, day(x.from), x.days];
};
describe('where and when', () => {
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
  ])('%s', (s, place, from, days) => {
    expect(when(s)).toEqual([place, from, days]);
  });
  it('an end in words, seen from the start', () => {
    const from = new Date(2027, 0, 3, 8).getTime();
    expect(endOf('Friday', from)).toBe(6);
    expect(endOf('the 8th', from)).toBe(6);
  });
  it('knows an event from a trip', () => {
    expect(read('Dinner in Soho on Friday at 8', now)).toMatchObject({
      trip: false,
      occ: 'smartcasual',
      clock: true,
    });
    expect(read('Work trip to Berlin on Monday for two days', now)).toMatchObject({
      trip: true,
      place: 'Berlin',
      days: 2,
    });
  });
});
describe('what happens', () => {
  const t = { from: new Date(2027, 0, 3, 8).getTime(), days: 5 };
  const plan = (s: string) => {
    const x = spread(read(s, now).doing, t);
    return [
      x.acts
        .map(a => ({ casual: 'e', sporty: 'a', smartcasual: 'd', smart: 's', street: 't' })[a])
        .join(''),
      Object.values(x.what).join(),
    ];
  };
  it('sport in the middle, dinner on the last evening there, named days first', () => {
    expect(plan('two days of hiking, one nice dinner')).toEqual(['eaade', 'Hiking,Hiking,Dinner']);
    expect(plan('hiking on day 4, a dinner')).toEqual(['eedae', 'Dinner,Hiking']);
    expect(plan('conference and a dinner on Tuesday')[0]).toBe('ddddd');
    expect(plan('day 2 is a wedding')[0]).toBe('eseee');
    expect(plan('Beach on day 2 and 3')[1]).toBe('Beach,Beach');
    expect(plan('day 3 beach')[1]).toBe('Beach');
    expect(plan('make day 2 a rest day')[1]).toBe('Free day');
  });
  it('says what does not fit', () => {
    expect(spread(read('hiking on day 9', now).doing, t).lost).toHaveLength(1);
    expect(daysOf([{ n: -1 }, { n: 1 }, { n: 8 }], t)).toEqual([0, 4]);
  });
});
describe('how', () => {
  it('sweat, washing, luggage, what stays at home', () => {
    expect(read("I'll sweat a lot on day 2", now).sweat).toEqual([{ much: 2, on: [{ n: 2 }] }]);
    expect(read('I might sweat a lot', now).sweat).toEqual([{ much: 2, on: undefined }]);
    expect(read("I won't sweat much", now).sweat).toEqual([{ much: 0, on: undefined }]);
    expect(read('day 2 will be sweaty', now).sweat[0]).toMatchObject({ much: 1 });
    expect(read('can wash on day 3', now).wash).toEqual([{ n: 3 }]);
    expect(read('there is a washing machine', now).wash).toBe('once');
    expect(read("can't do laundry there", now).wash).toBe('never');
    expect(read('only hand luggage', now).bag).toBe('hand');
    expect(read('carry-on only', now).bag).toBe('hand');
    expect(read('no boots or the blue jeans', now).not).toEqual(['boots', 'blue jeans']);
    expect(read('without the coat', now).not).toEqual(['coat']);
    expect(read('one day longer', now).longer).toBe(1);
    expect(read('2 days shorter', now).longer).toBe(-2);
    expect(read('it will be 25 degrees', now).temp).toBe(25);
    expect(read('delete it', now).drop).toBe(true);
    expect(read('another outfit', now).another).toBe(true);
  });
  it('finds the pieces that are meant, or nothing', () => {
    const items = [
      { id: 'a', type: 'jeans', name: 'Straight jeans', colour: 'Black', brand: '' },
      { id: 'b', type: 'jeans', name: 'Straight jeans', colour: 'Blue', brand: '' },
    ] as Item[];
    expect(meant('boots', items)).toEqual(['boot']);
    expect(meant('black jeans', items)).toEqual(['a']);
    expect(meant('tuba', items)).toEqual([]);
  });
  it('keeps what it did not understand', () => {
    for (const s of ['I hate the blue shirt', 'pack less please', 'something with more colour']) {
      expect(read(s, now).place, 'not looked up as a town').toBeUndefined();
    }
    expect(read('Lisbon from the 3rd to the 7th with my parents', now).rest).toEqual([
      'with my parents',
    ]);
    expect(read('Lisbon from the 3rd to the 7th, please pack for me', now).rest).toEqual([]);
  });
});
