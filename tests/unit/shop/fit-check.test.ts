import { expect, test } from 'vitest';
import {
  among,
  around,
  bestSize,
  judge,
  question,
  readSizes,
} from '../../../web/src/lib/fitcheck.ts';

const body = { height: 180, chest: 98, waist: 82, hip: 99, shoulder: 45, arm: 64, inseam: 81 };
const tee = (chest: number, shoulder: number) => ({ chest, shoulder, length: 71 });
test('the size that fits wins, and the reason names what is wrong with the next one', () => {
  const b = bestSize(
    'tee',
    [
      { size: 'S', fit: tee(48, 42) },
      { size: 'M', fit: tee(54, 45.5) },
      { size: 'XL', fit: tee(63, 53) },
    ],
    body,
  )!;
  expect(b.at).toBe(1);
  expect(b.text).toMatch(/^M fits\. S is too tight at the chest\.$/);
});
test('when nothing fits it says so instead of picking the least bad one quietly', () => {
  const b = bestSize(
    'tee',
    [
      { size: 'XS', fit: tee(44, 38) },
      { size: 'S', fit: tee(47, 41) },
    ],
    body,
  )!;
  expect(b.at).toBe(1);
  expect(b.text).toMatch(/^None fits\. S is closest/);
});
test('between two sizes that both fit, the one closest to the best-fitting piece is taken', () => {
  const sizes = [
    { size: 'M', fit: tee(53, 45) },
    { size: 'L', fit: tee(56, 46.5) },
  ];
  expect(bestSize('tee', sizes, body, { fit: tee(56, 46) })!.at).toBe(1);
  expect(bestSize('tee', sizes, body, { fit: tee(53, 45) })!.at).toBe(0);
});
test('without body measurements the best-fitting piece decides, and without either it stays unknown', () => {
  expect(judge({ type: 'tee', fit: tee(54, 46) }, {}, { fit: tee(54, 45.5) })).toMatchObject({
    k: 'ok',
    by: 'ref',
  });
  expect(judge({ type: 'tee', fit: tee(59, 49) }, {}, { fit: tee(54, 45.5) }).k).toBe('bad');
  expect(judge({ type: 'tee', fit: tee(54, 46) }, {})).toMatchObject({ k: 'unknown', why: 'body' });
  expect(judge({ type: 'tee' }, body)).toMatchObject({ k: 'unknown', why: 'garment' });
  expect(bestSize('tee', [{ size: 'M' }], body)).toBeNull();
});
test('stretch leggings below body size are not called too tight', () => {
  expect(judge({ type: 'leggings', fit: { waist: 72, hip: 88, inseam: 74 } }, body).k).toBe('ok');
});
test('sizes are read the way people type them', () => {
  expect(readSizes('m, l')).toEqual(['M', 'L']);
  expect(readSizes('S M L')).toEqual(['S', 'M', 'L']);
  expect(readSizes('EU 48, EU 50')).toEqual(['EU 48', 'EU 50']);
  expect(readSizes('32/34 and 33/34')).toEqual(['32/34', '33/34']);
  expect(around('M')).toEqual(['S', 'M', 'L']);
  expect(around('32/34')).toEqual(['31/34', '32/34', '33/34']);
  expect(around('48')).toEqual(['46', '48', '50']);
  expect(around(undefined)).toEqual([]);
});
test('the question to the shop asks for the garment, not the body', () => {
  expect(question('jeans', ['32', '33'])).toMatch(
    /jeans measure laid flat in sizes 32 and 33.*inside leg.*not the body size/s,
  );
  expect(question('trousers', ['32'], 'Pleated wool trousers')).toMatch(
    /^Hello, could you tell me what the Pleated wool trousers measure laid flat in size 32\?.*inside leg/s,
  );
  expect(question('shirt', [], ' ')).toMatch(/what the shirt measures laid flat\?/);
});
test('of the sizes a shop sells, those around the usual one are looked at', () => {
  expect(among('M', ['XS', 'S', 'M', 'L', 'XL'])).toEqual(['S', 'M', 'L']);
  expect(among('32', ['30', '32', '34'])).toEqual(['32']);
  expect(among('48', ['EU 46', 'EU 48', 'EU 50', 'EU 52'])).toEqual(['EU 46', 'EU 48', 'EU 50']);
  expect(among('32/34', ['31', '32', '33', '36'])).toEqual(['31', '32', '33']);
  expect(among('M', ['30', '31', '32', '33', '34', '36', '38'])).toEqual([
    '31',
    '32',
    '33',
    '34',
    '36',
  ]);
  expect(among(undefined, ['One size'])).toEqual(['One size']);
  expect(among('M', [])).toEqual(['S', 'M', 'L']);
  expect(readSizes('One size')).toEqual(['One size']);
});

test('against a best-fitting shirt, a tee is not blamed for being shorter, but a wide one is', () => {
  const ref = { type: 'shirt' as const, fit: { chest: 54, shoulder: 46, length: 78, sleeve: 65 } };
  expect(
    judge({ type: 'tee', fit: { chest: 54.5, shoulder: 46, length: 70, sleeve: 20 } }, {}, ref),
  ).toMatchObject({ k: 'ok', by: 'ref' });
  expect(
    judge({ type: 'tee', fit: { chest: 59, shoulder: 46, length: 70 } }, {}, ref),
  ).toMatchObject({ k: 'bad', by: 'ref' });
  expect(
    judge({ type: 'shirt', fit: { chest: 54, shoulder: 46, length: 70, sleeve: 65 } }, {}, ref).k,
  ).toBe('bad');
});
