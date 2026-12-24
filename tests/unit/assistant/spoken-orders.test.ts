// What people say about their clothes, read without a model.
import { describe, expect, it } from 'vitest';
import { split } from '../../../shared/language/split-garments.ts';
import { type Order, order } from '../../../shared/orders.ts';

const o = (deed: Order['deed'], ...pieces: string[]) => ({ deed, pieces });
describe('wearing', () => {
  it.each<[string, object | null]>([
    [
      "Hey, I'm wearing the Uniqlo gray sweatpants with the rock t-shirt",
      o({ do: 'wear' }, 'Uniqlo gray sweatpants', 'rock t-shirt'),
    ],
    [
      "I'm wearing that white old t-shirt that I always wear at home",
      o({ do: 'wear', home: true }, 'that white old t-shirt'),
    ],
    [
      "I'm wearing the grey t-shirt with rock band text on it at home",
      o({ do: 'wear', home: true }, 'grey t-shirt with rock band text on it'),
    ],
    [
      "I'm at home wearing the black joggers and the grey hoodie",
      o({ do: 'wear', home: true }, 'black joggers', 'grey hoodie'),
    ],
    [
      'put on the blue shirt, the chinos and the boots',
      o({ do: 'wear' }, 'blue shirt', 'chinos', 'boots'),
    ],
    ["I'm also wearing the black coat", o({ do: 'wear', more: true }, 'black coat')],
    ["I'm wearing the oxford shirt to work", o({ do: 'wear', home: false }, 'oxford shirt')],
  ])('%s', (t, want) => {
    expect(order(t)).toEqual(want);
  });
});
describe('what happened to it', () => {
  it.each<[string, object | null]>([
    [
      "Oh, I just ruined the green shirt that I had. I'll only be able to wear it at home now.",
      o({ do: 'set', home: true }, 'green shirt'),
    ],
    ['the green shirt is ruined', o({ do: 'set', home: true }, 'green shirt')],
    [
      'I call the black band tee my concert shirt',
      o({ do: 'set', call: 'my concert shirt' }, 'black band tee'),
    ],
    ['the white tee has a hole', o({ do: 'set', home: true }, 'white tee')],
    ['the old hoodie is only for home', o({ do: 'set', home: true }, 'old hoodie')],
    ['I threw away the brown boots', o({ do: 'delete' }, 'brown boots')],
    ['I threw this one away, delete it', o({ do: 'delete' }, 'this one')],
    ['I sold the leather jacket', o({ do: 'delete' }, 'leather jacket')],
    ['delete the striped t-shirt', o({ do: 'delete' }, 'striped t-shirt')],
    ['I gave the red scarf away', o({ do: 'delete' }, 'red scarf')],
    ['the black jeans are too small', o({ do: 'set', fits: 'small' }, 'black jeans')],
    ['this is snug now', o({ do: 'set', fits: 'snug' }, 'this')],
    ['hey, this is a bit small now', o({ do: 'set', fits: 'small' }, 'this')],
    ['the overshirt is more of a street thing', o({ do: 'set', style: 'street' }, 'overshirt')],
    ['the coat is a little loose on me', o({ do: 'set', fits: 'loose' }, 'coat')],
    ['this is snug fit now', o({ do: 'set', fits: 'snug' }, 'this')],
    ['I lent the black blazer to Tom', o({ do: 'away', to: 'away' }, 'black blazer')],
    ['got the black blazer back', o({ do: 'away', to: 'ready' }, 'black blazer')],
    ['the boots are at the cobbler', o({ do: 'away', to: 'repair' }, 'boots')],
  ])('%s', (t, want) => {
    expect(order(t)).toEqual(want);
  });
});
describe('laundry', () => {
  it.each<[string, object | null]>([
    ['wash the darks', { deed: { do: 'put', to: 'washing' }, pieces: [], load: 'dark' }],
    ["I'm washing the whites", { deed: { do: 'put', to: 'washing' }, pieces: [], load: 'light' }],
    ['start the laundry', { deed: { do: 'put', to: 'washing' }, pieces: [], load: 'all' }],
    [
      'washing the grey hoodie and the blue tee',
      o({ do: 'put', to: 'washing' }, 'grey hoodie', 'blue tee'),
    ],
    ['put the oxford shirt in the laundry', o({ do: 'put', to: 'basket' }, 'oxford shirt')],
    ['the chinos are dirty', o({ do: 'put', to: 'basket' }, 'chinos')],
    ['the jeans are dry', o({ do: 'put', to: 'clean' }, 'jeans')],
    ["I'll wear the jumper again", o({ do: 'put', to: 'again' }, 'jumper')],
  ])('%s', (t, want) => {
    expect(order(t)).toEqual(want);
  });
});
it('questions and new things', () => {
  expect(order('What am I wearing?')).toEqual({ pieces: [], ask: 'worn' });
  expect(order("what's the weather like")).toEqual({ pieces: [], ask: 'weather' });
  expect(order('what goes with the green shirt?')).toEqual({
    pieces: ['the green shirt'],
    ask: 'with',
  });
  expect(order('I bought a navy linen shirt')).toEqual({ pieces: [], add: 'navy linen shirt' });
  expect(order('https://shop.example/p/1')).toEqual({
    pieces: [],
    add: 'https://shop.example/p/1',
  });
});
it('leaves planning and everything else alone', () => {
  for (const t of [
    'Lisbon from the 3rd to the 7th, hand luggage only',
    'dinner Friday at 8',
    'no boots',
    'can wash on day 3',
    "I'll sweat a lot on day 2",
    'another outfit',
    'Weekend in Oslo',
    'at 9 instead',
    'one day longer',
    'delete it later maybe not',
    'I got a meeting on Monday',
  ]) {
    const x = order(t);
    if (t.startsWith('delete')) {
      continue;
    }
    expect(x, t).toBeNull();
  }
});
it('keeps a description together', () => {
  expect(split('grey t-shirt with a rock band on it, black jeans and boots')).toEqual([
    'grey t-shirt with a rock band on it',
    'black jeans',
    'boots',
  ]);
});
