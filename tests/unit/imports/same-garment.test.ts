import { describe, expect, it } from 'vitest';
import { isSameGarment } from '../../../server/modules/imports/intake/order-line-job.ts';

describe('a page found for something that was ordered', () => {
  const JUMPER = { name: 'Merino crew neck jumper', type: 'knit' as const };

  it.each(['Leather belt', 'Slim fit jeans'])('is about another garment: %s', title => {
    expect(isSameGarment(JUMPER, title)).toBe(false);
  });

  it.each(['100% Merino Crew Neck Jumper', 'Merino polo shirt', 'Something unknown'])(
    'may be about it: %s',
    title => {
      expect(isSameGarment(JUMPER, title)).toBe(true);
    },
  );

  it('is believed when the order did not say what kind of garment it is', () => {
    expect(isSameGarment({ name: 'Basic' }, 'Leather belt')).toBe(true);
  });
});
