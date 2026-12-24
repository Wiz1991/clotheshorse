// What people say about their clothes, read without a model.
import { describe, expect, it } from 'vitest';
import { split } from '../../../shared/language/split-garments.ts';
import { type Order, order } from '../../../shared/orders.ts';

const doing = (deed: Order['deed'], ...pieces: string[]) => ({ deed, pieces });

describe('wearing', () => {
  it.each<[string, Order]>([
    [
      "Hey, I'm wearing the Uniqlo gray sweatpants with the rock t-shirt",
      doing({ do: 'wear' }, 'Uniqlo gray sweatpants', 'rock t-shirt'),
    ],
    [
      "I'm wearing that white old t-shirt that I always wear at home",
      doing({ do: 'wear', home: true }, 'that white old t-shirt'),
    ],
    [
      "I'm wearing the grey t-shirt with rock band text on it at home",
      doing({ do: 'wear', home: true }, 'grey t-shirt with rock band text on it'),
    ],
    [
      "I'm at home wearing the black joggers and the grey hoodie",
      doing({ do: 'wear', home: true }, 'black joggers', 'grey hoodie'),
    ],
    [
      'put on the blue shirt, the chinos and the boots',
      doing({ do: 'wear' }, 'blue shirt', 'chinos', 'boots'),
    ],
    ["I'm also wearing the black coat", doing({ do: 'wear', more: true }, 'black coat')],
    ["I'm wearing the oxford shirt to work", doing({ do: 'wear', home: false }, 'oxford shirt')],
  ])('%s', (sentence, understood) => {
    expect(order(sentence)).toEqual(understood);
  });
});

describe('what happened to it', () => {
  it.each<[string, Order]>([
    [
      "Oh, I just ruined the green shirt that I had. I'll only be able to wear it at home now.",
      doing({ do: 'set', home: true }, 'green shirt'),
    ],
    ['the green shirt is ruined', doing({ do: 'set', home: true }, 'green shirt')],
    [
      'I call the black band tee my concert shirt',
      doing({ do: 'set', call: 'my concert shirt' }, 'black band tee'),
    ],
    ['the white tee has a hole', doing({ do: 'set', home: true }, 'white tee')],
    ['the old hoodie is only for home', doing({ do: 'set', home: true }, 'old hoodie')],
    ['I threw away the brown boots', doing({ do: 'delete' }, 'brown boots')],
    ['I threw this one away, delete it', doing({ do: 'delete' }, 'this one')],
    ['I sold the leather jacket', doing({ do: 'delete' }, 'leather jacket')],
    ['delete the striped t-shirt', doing({ do: 'delete' }, 'striped t-shirt')],
    ['I gave the red scarf away', doing({ do: 'delete' }, 'red scarf')],
    ['the black jeans are too small', doing({ do: 'set', fits: 'small' }, 'black jeans')],
    ['this is snug now', doing({ do: 'set', fits: 'snug' }, 'this')],
    ['hey, this is a bit small now', doing({ do: 'set', fits: 'small' }, 'this')],
    ['the overshirt is more of a street thing', doing({ do: 'set', style: 'street' }, 'overshirt')],
    ['the coat is a little loose on me', doing({ do: 'set', fits: 'loose' }, 'coat')],
    ['this is snug fit now', doing({ do: 'set', fits: 'snug' }, 'this')],
    ['I lent the black blazer to Tom', doing({ do: 'away', to: 'away' }, 'black blazer')],
    ['got the black blazer back', doing({ do: 'away', to: 'ready' }, 'black blazer')],
    ['the boots are at the cobbler', doing({ do: 'away', to: 'repair' }, 'boots')],
  ])('%s', (sentence, understood) => {
    expect(order(sentence)).toEqual(understood);
  });
});

describe('laundry', () => {
  it.each<[string, Order]>([
    ['wash the darks', { deed: { do: 'put', to: 'washing' }, pieces: [], load: 'dark' }],
    ["I'm washing the whites", { deed: { do: 'put', to: 'washing' }, pieces: [], load: 'light' }],
    ['start the laundry', { deed: { do: 'put', to: 'washing' }, pieces: [], load: 'all' }],
    [
      'washing the grey hoodie and the blue tee',
      doing({ do: 'put', to: 'washing' }, 'grey hoodie', 'blue tee'),
    ],
    ['put the oxford shirt in the laundry', doing({ do: 'put', to: 'basket' }, 'oxford shirt')],
    ['the chinos are dirty', doing({ do: 'put', to: 'basket' }, 'chinos')],
    ['the jeans are dry', doing({ do: 'put', to: 'clean' }, 'jeans')],
    ["I'll wear the jumper again", doing({ do: 'put', to: 'again' }, 'jumper')],
  ])('%s', (sentence, understood) => {
    expect(order(sentence)).toEqual(understood);
  });
});

describe('questions', () => {
  it.each<[string, Order]>([
    ['What am I wearing?', { pieces: [], ask: 'worn' }],
    ["what's the weather like", { pieces: [], ask: 'weather' }],
    ['what goes with the green shirt?', { pieces: ['the green shirt'], ask: 'with' }],
  ])('%s', (sentence, understood) => {
    expect(order(sentence)).toEqual(understood);
  });
});

describe('something new', () => {
  it.each([
    ['I bought a navy linen shirt', 'navy linen shirt'],
    ['https://shop.example/p/1', 'https://shop.example/p/1'],
  ])('%s', (sentence, add) => {
    expect(order(sentence)).toEqual({ pieces: [], add });
  });
});

describe('what is not about clothes', () => {
  it.each([
    'Lisbon from the 3rd to the 7th, hand luggage only',
    'dinner Friday at 8',
    'no boots',
    'can wash on day 3',
    "I'll sweat a lot on day 2",
    'another outfit',
    'Weekend in Oslo',
    'at 9 instead',
    'one day longer',
    'I got a meeting on Monday',
  ])('is left alone: %s', sentence => {
    expect(order(sentence)).toBeNull();
  });
});

describe('several garments in one sentence', () => {
  it('keep their descriptions together', () => {
    const garments = split('grey t-shirt with a rock band on it, black jeans and boots');

    expect(garments).toEqual(['grey t-shirt with a rock band on it', 'black jeans', 'boots']);
  });
});
