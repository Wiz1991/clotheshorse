// What to wear and what to buy, chosen for one person.
import { describe, expect, it } from 'vitest';
import { forYou, gaps, outfits, slot } from '../../../shared/logic.ts';
import { ideasFor } from '../../../shared/sample.ts';
import { cutOf, toneOf, whyNotes } from '../../../shared/stylist.ts';
import type { Look } from '../../../shared/types.ts';
import {
  aPerson,
  aProfile,
  FULL_BODY,
  type Profile,
  SAMPLE_CLOTHES,
  SLIM_BODY,
} from '../../fixtures/profile.ts';
import { someSettings } from '../../fixtures/state.ts';
import { anItem, NOW } from '../../fixtures/wardrobe.ts';

/** What the shop page would suggest to this person, best first. */
const ideasOf = (profile: Profile) => {
  const { items, settings } = aProfile(profile);
  return gaps({ items, settings }, ideasFor({ items, settings })).ideas;
};

describe('what to buy', () => {
  it('leaves out a colour that nothing in the wardrobe points to', () => {
    const whiteJeans = anItem({
      type: 'jeans',
      name: 'White jeans',
      colour: 'White',
      hex: '#f7f7f5',
      texture: 'denim',
      art: { type: 'jeans', color: '#f7f7f5', cut: 'straight' },
      comp: [],
    });
    const settings = someSettings({ dept: 'men' });

    expect(gaps({ items: SAMPLE_CLOTHES, settings }, [whiteJeans]).ideas).toEqual([]);
  });

  it('leaves out for good what the person never wants', () => {
    const rules: Look['rules'] = [
      { id: 'a', say: 'never', type: 'overshirt', at: 1 },
      { id: 'b', say: 'never', slot: 'mid', tone: 'navy', at: 1 },
    ];

    const suggested = ideasOf({ look: { rules } }).map(idea => idea.item);

    expect(suggested.length).toBeGreaterThan(3);
    expect(suggested.some(item => item.type === 'overshirt')).toBe(false);
    expect(suggested.some(item => slot(item) === 'mid' && toneOf(item.hex) === 'navy')).toBe(false);
  });

  describe('for two different people', () => {
    const forYoungAndSlim = ideasOf({
      look: { eyes: '#5f83a6', skin: '#f3e7db', hair: '#c9a873', born: 2002, seems: 'younger' },
      body: SLIM_BODY,
    }).slice(0, 6);
    const forOlderAndFull = ideasOf({
      look: { eyes: '#3b2418', skin: '#825c43', hair: '#1d1a19', born: 1980 },
      body: { ...FULL_BODY, height: 168 },
    }).slice(0, 6);

    it('is not the same', () => {
      const describeAll = (suggested: typeof forYoungAndSlim) =>
        suggested.map(({ item }) => `${item.type} ${toneOf(item.hex)} ${cutOf(item) ?? ''}`);

      expect(describeAll(forYoungAndSlim)).not.toEqual(describeAll(forOlderAndFull));
    });

    it('comes with reasons about them, not about their wardrobe', () => {
      const reasons = [...forYoungAndSlim, ...forOlderAndFull].flatMap(idea => idea.why);

      expect(reasons.filter(reason => /You (wear|own)/.test(reason))).toEqual([]);
      expect(forYoungAndSlim.filter(idea => idea.why.length).length).toBeGreaterThan(2);
    });

    it('has no gilet for the young one', () => {
      expect(forYoungAndSlim.map(idea => idea.item.type)).not.toContain('gilet');
    });
  });
});

describe('what to wear', () => {
  const COLD_AND_DRY = { occ: 'casual' as const, now: NOW, temp: 9, rain: false };

  describe('for somebody with a profile', () => {
    const person = aPerson({
      look: { eyes: '#3b2418', skin: '#825c43', hair: '#1d1a19' },
      body: SLIM_BODY,
    });
    const forAnybody = outfits(SAMPLE_CLOTHES, COLD_AND_DRY, { n: 5 });
    const forThem = outfits(SAMPLE_CLOTHES, { ...COLD_AND_DRY, person }, { n: 5 });

    it('comes in another order', () => {
      const idsOf = (chosen: typeof forThem) => chosen.map(outfit => outfit.ids.join());

      expect(idsOf(forThem)).not.toEqual(idsOf(forAnybody));
    });

    it('is still complete', () => {
      expect(forThem.length).toBeGreaterThan(0);
      for (const { o: outfit } of forThem) {
        expect(outfit.top && outfit.bottom && outfit.shoes).toBeTruthy();
      }
    });

    it('still suits the weather and the occasion', () => {
      for (const { o: outfit } of forThem) {
        const [same] = outfits(SAMPLE_CLOTHES, COLD_AND_DRY, { n: 1, lock: outfit });
        expect(forAnybody[0].score - same.score).toBeLessThan(2.2);
      }
    });
  });

  it('comes with the reason why it works on them, and with none without a profile', () => {
    const person = aPerson({
      look: { eyes: '#5f83a6', skin: '#f3e7db', hair: '#c9a873' },
      body: SLIM_BODY,
    });
    const [{ o: best }] = outfits(SAMPLE_CLOTHES, { ...COLD_AND_DRY, person }, { n: 1 });

    expect(forYou(best, { ...COLD_AND_DRY, person })).toMatch(
      /eyes|skin|build|leg|shoulders|liked/,
    );
    expect(forYou(best, COLD_AND_DRY)).toBeUndefined();
    expect(forYou(best, { ...COLD_AND_DRY, person: aPerson() })).toBeUndefined();
  });

  it('does not change for an empty profile', () => {
    const question = { ...COLD_AND_DRY, occ: 'smartcasual' as const };

    const forAnybody = outfits(SAMPLE_CLOTHES, question, { n: 5 });
    const forEmptyProfile = outfits(SAMPLE_CLOTHES, { ...question, person: aPerson() }, { n: 5 });

    expect(forEmptyProfile.map(outfit => outfit.ids)).toEqual(forAnybody.map(outfit => outfit.ids));
  });

  it('has no reasons when there is nothing to say', () => {
    expect(whyNotes({ v: 0, notes: [] })).toEqual([]);
  });
});
