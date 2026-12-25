import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../../server/core/store.ts';
import { sizeFor, whatToLookFor } from '../../../server/modules/shop/finds/what-to-look-for.ts';
import { similar } from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { SavedLook } from '../../../shared/types.ts';
import { anItem, NOW } from '../../fixtures/wardrobe.ts';

const settings = DEFAULT_SETTINGS;
const wardrobe = () => sample(NOW).items;

describe('the size to ask for', () => {
  it('is the one this person owns most of', () => {
    expect(sizeFor(wardrobe(), {}, { type: 'boot' })).toBe('43');
  });
  it('is the one they set, when they set one', () => {
    expect(sizeFor(wardrobe(), { shoes: '44' }, { type: 'boot' })).toBe('44');
  });
});

describe('what to look for', () => {
  it('never asks for more than four things', () => {
    const items = wardrobe().map(item => ({ ...item, tags: ['replace'] }));

    expect(whatToLookFor(items, settings)).toHaveLength(4);
  });
  it('starts with what the person marked, in the size they have', () => {
    const items = wardrobe().map(item =>
      item.id === 's1' ? { ...item, tags: ['replace'] } : item,
    );

    const [first] = whatToLookFor(items, settings);

    expect(first).toMatchObject({ size: 'M', replaces: 's1' });
    expect(first.why).toMatch(/^To replace your/);
  });
  it('does not call another copy a replacement', () => {
    const items = wardrobe().map(item =>
      item.id === 's1' ? { ...item, tags: ['buy again'] } : item,
    );

    const [again] = whatToLookFor(items, settings, { only: 'again-s1' });

    expect(again.why).toMatch(/^Another one like your/);
  });
  it('looks for one piece of a saved look, by its kind and colour alone', () => {
    const jeans = {
      type: 'jeans',
      colour: 'Ecru',
      hex: '#e4dcc8',
      pattern: 'plain',
      cut: 'wide',
    } as const;
    const looks: SavedLook[] = [{ id: '12', style: 'casual', about: '', pieces: [jeans] }];

    const wants = whatToLookFor(wardrobe(), settings, { only: 'look-12-jeans', looks });

    expect(wants).toMatchObject([
      { item: { type: 'jeans', name: 'Wide jeans', colour: 'Ecru' }, size: expect.any(String) },
    ]);
    expect(whatToLookFor(wardrobe(), settings, { only: 'look-12-coat', looks })).toEqual([]);
  });
  it('says which own pieces an idea goes with', () => {
    const items = wardrobe();

    const [first] = whatToLookFor(items, settings);

    expect(first.why).toMatch(/^Goes with your .+\.$/);
    expect(first.with.length).toBeGreaterThan(1);
    expect(first.with.every(id => items.some(item => item.id === id))).toBe(true);
  });
  it('looks for the piece worn most in another colour that is worn a lot', () => {
    const favourite = anItem({
      type: 'overshirt',
      name: 'Sherpa overshirt',
      colour: 'Olive',
      hex: '#4b4f3a',
      texture: 'fleece',
      total: 40,
    });
    const jeans = anItem({
      type: 'jeans',
      name: 'Jeans',
      colour: 'Navy',
      hex: '#26304f',
      texture: 'denim',
      total: 30,
    });

    const more = whatToLookFor([favourite, jeans], settings).find(want => /most/.test(want.why));

    expect(more?.item).toMatchObject({ type: 'overshirt', colour: 'Navy', texture: 'fleece' });
    expect(similar(more!.item, favourite)).toBe(false);
  });
  it('looks for one idea only when asked to', () => {
    const items = wardrobe();
    const idea = whatToLookFor(items, settings).find(want => want.gap)!;

    expect(whatToLookFor(items, settings, { only: idea.gap }).map(want => want.gap)).toEqual([
      idea.gap,
    ]);
    expect(whatToLookFor(items, settings, { only: 'nothing' })).toEqual([]);
  });
  it('gives the reason of the stylist first for something the stylist advised', () => {
    const items = wardrobe();
    const advised = {
      ...items.find(item => item.id === 's7')!,
      id: 'advice-1',
      name: 'Wool overshirt',
      colour: 'Burgundy',
      hex: '#642331',
      type: 'overshirt' as const,
      photos: {},
      tags: [],
    };
    const advice = { at: NOW, ideas: [advised], why: { 'advice-1': 'Burgundy lifts your eyes' } };

    const [want] = whatToLookFor(items, settings, { only: 'advice-1', advice });

    expect(want.reasons[0]).toBe('Burgundy lifts your eyes');
  });
});
