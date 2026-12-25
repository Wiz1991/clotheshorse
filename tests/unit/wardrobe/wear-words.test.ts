import { expect, it } from 'vitest';
import { describeWear } from '../../../web/src/features/wardrobe/looks.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

it('counts since the last wash, until the next one has started', () => {
  const jeans = anItem({ type: 'jeans', total: 38, wears: 5 });
  expect(describeWear(jeans)).toBe('Worn 38 times, 5 since washing');
  expect(describeWear({ ...jeans, status: 'washing' })).toBe('Worn 38 times');
});
