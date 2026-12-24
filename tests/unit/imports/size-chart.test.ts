import { expect, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { readChart, sizeChart } from '../../../server/modules/imports/size-chart.ts';

const uniqlo = `Product measurements (cm)\nSize\tS\tM\tL\nBody length back\t67\t70\t73\nShoulder width\t44\t46\t48\nBody width\t52\t55\t58\nSleeve length (centre back)\t82\t85\t88`;
test('garment chart with sizes across the top', () => {
  const c = readChart(uniqlo, 'knit', 'M');
  expect(c).toMatchObject({
    kind: 'garment',
    fit: { chest: 55, shoulder: 46, length: 70, sleeve: 62 },
  });
});
test('garment chart in inches with sizes down the side, trousers', () => {
  const c = readChart(
    'Garment measurements in inches\nSize | Waist | Front rise | Inseam | Leg opening | Thigh\n30 | 31 | 10 1/2 | 32 | 7.5 | 11\n32 | 33 | 11 | 32 | 7 3/4 | 11.5',
    'jeans',
    '32/32',
  );
  expect(c.fit).toEqual({ waist: 83.8, rise: 27.9, inseam: 81.3, hem: 19.7 });
  expect(c.note).toContain('inches');
});
test('inches are recognised without being named', () =>
  expect(readChart('Size  Pit to pit  Length\nM  21  28\nL  22  29', 'tee', 'M').fit).toEqual({
    chest: 53.3,
    length: 71.1,
  }));
test('a waist laid flat is doubled and a chest measured round is halved', () => {
  expect(
    readChart('Item measurements cm\nSize | Waist (flat) | Inseam\n32 | 42 | 81', 'chinos', '32')
      .fit,
  ).toEqual({ waist: 84, inseam: 81 });
  expect(
    readChart(
      'Garment measurements\nSize | Chest circumference | Length\nM | 112 cm | 74 cm',
      'shirt',
      'M',
    ).fit,
  ).toEqual({ chest: 56, length: 74 });
});
test('a chart about bodies gives no measurements and says so', () => {
  for (const t of [
    'Body measurements\nSize | Chest | Waist\nM | 96-101 | 81-86',
    'Size | Chest | Waist | Hips\nM | 98 | 84 | 100',
    'Größe | Brust | Taille\nM | 94–102 | 82–90',
  ]) {
    const c = readChart(t, 'shirt', 'M');
    expect(c, t).toMatchObject({ kind: 'body', fit: {} });
    expect(c.note).toContain('body');
  }
});
test('HTML: the garment table is chosen over the body table beside it', () => {
  const h =
    '<h2>Size guide</h2><div><p>Body measurements</p><table><tr><th>Size</th><th>Chest</th><th>Waist</th></tr><tr><td>M</td><td>96-101</td><td>80-85</td></tr></table></div><div><p>Garment measurements, laid flat (cm / in)</p><table><tr><th></th><th>S</th><th>M</th></tr><tr><th>Chest</th><td>52 cm / 20.5 in</td><td>54 cm / 21.3 in</td></tr><tr><th>Length</th><td>70 cm / 27.6 in</td><td>72 cm / 28.3 in</td></tr></table></div>';
  expect(readChart(h, 'shirt', 'M', true)).toMatchObject({
    kind: 'garment',
    fit: { chest: 54, length: 72 },
  });
});
test('a size that is not in the chart, words for one size, and shoes', () => {
  expect(readChart(uniqlo, 'knit', 'XXL')).toMatchObject({
    kind: 'none',
    note: 'The chart has no size XXL.',
  });
  expect(readChart('Measured flat, size M: chest 54 cm, length 71 cm', 'tee', 'M').fit).toEqual({
    chest: 54,
    length: 71,
  });
  expect(readChart('Measured flat, size M: chest 54 cm, length 71 cm', 'tee', 'L').note).toContain(
    'size M',
  );
  expect(readChart(uniqlo, 'boot', '43').fit).toEqual({});
  expect(readChart('Free delivery in 3 days', 'tee', 'M').kind).toBe('none');
});
test('a table copied with single spaces', () =>
  expect(
    readChart('Product dimensions\nSize S M L\nLength 68 70 72\nChest width 50 53 56', 'tee', 'L')
      .fit,
  ).toEqual({ length: 72, chest: 56 }));
test('without a key messy text stays unread', async () => {
  const r = { secrets: { has: () => false } } as unknown as Dresser;
  expect((await sizeChart(r, 'the chest is about fifty', 'tee', 'M')).kind).toBe('none');
});
