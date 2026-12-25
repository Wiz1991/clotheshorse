// What is believed of a care label that a model has read, and what the person has to check.
import { describe, expect, it } from 'vitest';
import type { LabelAnswer } from '../../../server/modules/capture/care-label/care-label.schema.ts';
import { checkLabel } from '../../../server/modules/capture/care-label/check-label.ts';
import { aLabelAnswer } from '../../fixtures/label.ts';

const read = (details: Partial<LabelAnswer>) => checkLabel(aLabelAnswer(details));
const part = (name: LabelAnswer['parts'][0]['part'], fibre: string, pct: number) => ({
  part: name,
  fibres: [{ fibre, pct }],
});

describe('the fibres of a label', () => {
  it('are those of the main fabric, and the other parts are told', () => {
    const { item, notes } = read({
      parts: [part('lining', 'Viscose', 100), part('shell', 'Wool', 100)],
    });

    expect(item.comp).toEqual([{ fibre: 'wool', pct: 100 }]);
    expect(notes).toEqual(['Check the fibres', 'Lining: 100% viscose']);
  });

  it('are always to be checked, and it is said when they do not add up', () => {
    expect(read({ parts: [part('shell', 'wool', 100)] }).unsure).toEqual(['comp']);
    expect(read({ parts: [part('shell', 'wool', 90)] }).notes).toEqual(['Fibres add up to 90%']);
  });
});

describe('the washing on a label', () => {
  it.each([30, 40, 60, 95])('keeps %i degrees', temp => {
    const { item, unsure } = read({ wash: 'machine', temp });

    expect(item.care).toMatchObject({ wash: 'machine', temp });
    expect(unsure).toEqual([]);
  });

  it.each<[string, Partial<LabelAnswer>]>([
    ['a temperature no label has', { wash: 'machine', temp: 45 }],
    ['none at all', { wash: 'machine' }],
    ['60 degrees by hand', { wash: 'hand', temp: 60 }],
    ['60 degrees for wool', { wash: 'machine', bars: 2, temp: 60 }],
  ])('leaves out %s and asks', (_, details) => {
    const { item, unsure, notes } = read(details);

    expect(item.care!.temp).toBeUndefined();
    expect(unsure).toEqual(['care']);
    expect(notes).toEqual(['Check the washing temperature on the label']);
  });

  it('follows the lines under the tub', () => {
    const care = (bars: LabelAnswer['bars']) =>
      read({ wash: 'machine', temp: 30, bars }).item.care!;

    expect(care(0)).toMatchObject({ wash: 'machine', mild: false });
    expect(care(1)).toMatchObject({ wash: 'machine', mild: true });
    expect(care(2)).toMatchObject({ wash: 'wool' });
    expect(care(null).mild).toBeUndefined();
  });

  it('takes the careful side for what could not be read', () => {
    expect(read({ wash: 'machine', temp: 30 }).item.care).toMatchObject({
      tumble: false,
      iron: 1,
      bleach: false,
    });
    expect(read({ wash: 'machine', temp: 30, tumble: true }).item.care!.heat).toBeUndefined();
    expect(read({ wash: 'machine', temp: 30, dots: 2 }).item.care!.heat).toBeUndefined();
  });
});

describe('the words of a label', () => {
  it('are kept without capitals, and each rule once', () => {
    const { item } = read({
      rules: ['inside-out', 'inside-out', 'like-colours'],
      origin: 'Portugal',
      product: 'FIELD OVERSHIRT',
      colour: 'MOSS GREEN',
    });

    expect(item).toEqual({
      careRules: ['inside-out', 'like-colours'],
      origin: 'Portugal',
      name: 'Field overshirt',
      colour: 'Moss green',
    });
  });

  it.each(['RN 54321', 'CA#12345', 'RN: 54321'])('%s is not a style number', code => {
    expect(read({ code }).item.code).toBeUndefined();
  });
});
