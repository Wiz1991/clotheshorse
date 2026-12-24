import { describe, expect, it } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { readChart, sizeChart } from '../../../server/modules/imports/size-chart.ts';

const JUMPER_CHART = `Product measurements (cm)
Size\tS\tM\tL
Body length back\t67\t70\t73
Shoulder width\t44\t46\t48
Body width\t52\t55\t58
Sleeve length (centre back)\t82\t85\t88`;

describe('a chart of the garment', () => {
  it('is read with the sizes across the top', () => {
    const chart = readChart(JUMPER_CHART, 'knit', 'M');

    expect(chart).toMatchObject({
      kind: 'garment',
      // a sleeve measured from the middle of the back is 85 less half the shoulders
      fit: { chest: 55, shoulder: 46, length: 70, sleeve: 62 },
    });
  });

  it('is read with the sizes down the side, and turned from inches into centimetres', () => {
    const chart = readChart(
      `Garment measurements in inches
Size | Waist | Front rise | Inseam | Leg opening | Thigh
30 | 31 | 10 1/2 | 32 | 7.5 | 11
32 | 33 | 11 | 32 | 7 3/4 | 11.5`,
      'jeans',
      '32/32',
    );

    expect(chart.fit).toEqual({ waist: 83.8, rise: 27.9, inseam: 81.3, hem: 19.7 });
    expect(chart.note).toContain('inches');
  });

  it('is read when it was copied with single spaces', () => {
    const chart = readChart(
      `Product dimensions
Size S M L
Length 68 70 72
Chest width 50 53 56`,
      'tee',
      'L',
    );

    expect(chart.fit).toEqual({ length: 72, chest: 56 });
  });

  it('is recognised as inches without saying so, because no chest measures 21 cm', () => {
    const chart = readChart('Size  Pit to pit  Length\nM  21  28\nL  22  29', 'tee', 'M');

    expect(chart.fit).toEqual({ chest: 53.3, length: 71.1 });
  });

  it('gives the way round for a waist that was measured flat', () => {
    const chart = readChart(
      'Item measurements cm\nSize | Waist (flat) | Inseam\n32 | 42 | 81',
      'chinos',
      '32',
    );

    expect(chart.fit).toEqual({ waist: 84, inseam: 81 });
  });

  it('gives half for a chest that was measured round', () => {
    const chart = readChart(
      'Garment measurements\nSize | Chest circumference | Length\nM | 112 cm | 74 cm',
      'shirt',
      'M',
    );

    expect(chart.fit).toEqual({ chest: 56, length: 74 });
  });

  it('says so when the size is not in it', () => {
    const chart = readChart(JUMPER_CHART, 'knit', 'XXL');

    expect(chart).toMatchObject({ kind: 'none', note: 'The chart has no size XXL.' });
  });

  it('is not used for shoes', () => {
    expect(readChart(JUMPER_CHART, 'boot', '43').fit).toEqual({});
  });
});

describe('a chart about bodies', () => {
  it.each([
    ['its heading says so', 'Body measurements\nSize | Chest | Waist\nM | 96-101 | 81-86'],
    ['it only has girths', 'Size | Chest | Waist | Hips\nM | 98 | 84 | 100'],
    ['it gives ranges, in German', 'Größe | Brust | Taille\nM | 94–102 | 82–90'],
  ])('gives no measurements and explains why, when %s', (_, text) => {
    const chart = readChart(text, 'shirt', 'M');

    expect(chart).toMatchObject({ kind: 'body', fit: {} });
    expect(chart.note).toContain('body');
  });

  it('is passed over when the page has one of the garment beside it', () => {
    const page = `<h2>Size guide</h2>
      <div><p>Body measurements</p><table>
        <tr><th>Size</th><th>Chest</th><th>Waist</th></tr>
        <tr><td>M</td><td>96-101</td><td>80-85</td></tr>
      </table></div>
      <div><p>Garment measurements, laid flat (cm / in)</p><table>
        <tr><th></th><th>S</th><th>M</th></tr>
        <tr><th>Chest</th><td>52 cm / 20.5 in</td><td>54 cm / 21.3 in</td></tr>
        <tr><th>Length</th><td>70 cm / 27.6 in</td><td>72 cm / 28.3 in</td></tr>
      </table></div>`;

    const chart = readChart(page, 'shirt', 'M', true);

    expect(chart).toMatchObject({ kind: 'garment', fit: { chest: 54, length: 72 } });
  });
});

describe('text without a table', () => {
  const ONE_SIZE = 'Measured flat, size M: chest 54 cm, length 71 cm';

  it('gives the measurements of the one size it describes', () => {
    expect(readChart(ONE_SIZE, 'tee', 'M').fit).toEqual({ chest: 54, length: 71 });
  });

  it('names its size when another one was asked for', () => {
    expect(readChart(ONE_SIZE, 'tee', 'L').note).toContain('size M');
  });

  it('gives nothing when it is about something else', () => {
    expect(readChart('Free delivery in 3 days', 'tee', 'M').kind).toBe('none');
  });

  it('stays unread without a key when the rules cannot read it', async () => {
    const withoutKey = { secrets: { has: () => false } } as unknown as Dresser;

    const chart = await sizeChart(withoutKey, 'the chest is about fifty', 'tee', 'M');

    expect(chart.kind).toBe('none');
  });
});
