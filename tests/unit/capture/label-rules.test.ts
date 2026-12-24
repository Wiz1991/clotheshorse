// What a care label prints beside its symbols: rules in words, the gentle cycle, where it was made.
import { describe, expect, it } from 'vitest';
import {
  careOf,
  originOf,
  rulesOf,
} from '../../../server/modules/capture/care-label/label-text.ts';

describe('washing rules in words', () => {
  it.each([
    ['WASH INSIDE OUT', ['inside-out']],
    ['Wash with like colours', ['like-colours']],
    ['WASH WITH SIMILAR COLORS', ['like-colours']],
    ['Laver avec des couleurs similaires', ['like-colours']],
    ['Auf links waschen', ['inside-out']],
    ['WASH SEPARATELY', ['alone']],
    ['DRY FLAT', ['dry-flat']],
    ['100% COTTON', []],
  ])('%s', (text, rules) => {
    expect(rulesOf(text)).toEqual(rules);
  });
});

describe('the gentle cycle', () => {
  it('is what "mild" stands for', () => {
    expect(careOf('Machine wash at 30° mild').care).toMatchObject({
      wash: 'machine',
      temp: 30,
      mild: true,
    });
  });
});

describe('where it was made', () => {
  it('is read from the label', () => {
    expect(originOf('MADE IN BANGLADESH')).toBe('Bangladesh');
  });
  it('stays open when the label does not say', () => {
    expect(originOf('100% COTTON')).toBeUndefined();
  });
});
