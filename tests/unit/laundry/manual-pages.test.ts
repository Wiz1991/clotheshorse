// Finds the pages of a manual that speak about a question, without a model.
import { describe, expect, it } from 'vitest';
import { findPages } from '../../../server/modules/laundry/manual-pages.ts';

const MANUAL = [
  'Contents. Safety, programmes, cleaning, faults.',
  'Safety. Keep children away. Water and detergent can be hot.',
  'Programmes. Cottons, Easy Care, Delicates, Wool. Water use of every programme.',
  'Cleaning the drain pump. Open the flap, let the water out and clean the filter.',
  'Faults. E18: the drain pump is blocked. Clean the pump. E17: no water comes in.',
];
const pagesFor = (question: string) => findPages(MANUAL, question).map(found => found.page);

describe('Finding pages in a manual', () => {
  it('puts the page with an error code first', () => {
    expect(pagesFor('what does E18 mean')[0]).toBe(5);
  });

  it('meets "filters" and "cleaning" with "filter" and "clean"', () => {
    expect(pagesFor('cleaning the filters')[0]).toBe(4);
  });

  it('counts rare words more than words that stand everywhere', () => {
    expect(pagesFor('water wool')[0]).toBe(3);
  });

  it('gives three pages at most', () => {
    expect(pagesFor('water clean programme pump safety')).toHaveLength(3);
  });

  it('gives nothing when no page speaks about it', () => {
    expect(pagesFor('bluetooth speaker')).toEqual([]);
  });
});
