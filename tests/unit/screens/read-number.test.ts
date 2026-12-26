// What people type or paste into a field for a price or a measurement.
import { expect, test } from 'vitest';
import { readNumber } from '../../../web/src/lib/read-number.ts';

test.each([
  ['12', 12],
  ['12,5', 12.5],
  ['12.5', 12.5],
  ['12.', 12],
  ['.5', 0.5],
  ['1,299.00', 1299],
  ['1.299,00 zł', 1299],
  ['1 299,99', 1299.99],
  ['€1,299,000', 1_299_000],
  ['£39.90', 39.9],
  ['-3', undefined],
  ['', undefined],
  ['abc', undefined],
])('%s is %s', (text, number) => {
  expect(readNumber(text)).toBe(number);
});
