// Two readings of one label: which one counts, and when the person is asked.
import { describe, expect, it } from 'vitest';
import type { LabelAnswer } from '../../../server/modules/capture/care-label/care-label.schema.ts';
import { parseLabel } from '../../../server/modules/capture/care-label/label-text.ts';
import { merge } from '../../../server/modules/capture/care-label/merge-readings.ts';
import { aLabelAnswer } from '../../fixtures/label.ts';

const cotton: LabelAnswer['parts'] = [{ part: 'shell', fibres: [{ fibre: 'cotton', pct: 100 }] }];

describe('two readings of the fibres', () => {
  it('does not offer a reading that adds up to too little against a whole one', () => {
    const label = merge(parseLabel('12% COTTON'), aLabelAnswer({ parts: cotton }));
    expect(label.item.comp).toEqual([{ fibre: 'cotton', pct: 100 }]);
    expect(label.either).toEqual([]);
    expect(label.notes).toContain('Check the fibres');
  });
  it('is sure when both say the same', () => {
    const label = merge(parseLabel('100% COTTON'), aLabelAnswer({ parts: cotton }));
    expect(label.unsure).not.toContain('comp');
  });
});

describe('the words of a label', () => {
  it('keeps the rules, the country and the product, without capitals', () => {
    const answer = aLabelAnswer({
      rules: ['inside-out', 'inside-out', 'like-colours'],
      origin: 'Portugal',
      product: 'FIELD OVERSHIRT',
      colour: 'MOSS GREEN',
    });
    expect(merge(null, answer).item).toMatchObject({
      careRules: ['inside-out', 'like-colours'],
      origin: 'Portugal',
      name: 'Field overshirt',
      colour: 'Moss green',
    });
  });
  it.each(['RN 54321', 'CA#12345', 'RN: 54321'])('%s is not a style number', code => {
    expect(merge(null, aLabelAnswer({ code })).item.code).toBeUndefined();
  });
});
