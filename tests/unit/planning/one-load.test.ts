// One load of the machine: how to wash it, what could go wrong, and when it is dry.
import { describe, expect, it } from 'vitest';
import { DAY, dryText, dryWhen, planLoad } from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { GarmentType, Item } from '../../../shared/types.ts';
import { onDay, THURSDAY, TUESDAY, WEDNESDAY } from '../../fixtures/clock.ts';
import { SAMPLE } from '../../fixtures/sample-clothes.ts';
import { aCareLabel, anItem } from '../../fixtures/wardrobe.ts';

const TUESDAY_MORNING = onDay(TUESDAY, 10);
const NEXT_WEEK = 7;
const sampleItems = sample(TUESDAY_MORNING).items;

const idsOf = (items: Item[]) => items.map(item => item.id);

describe('one load', () => {
  const aDarkPiece = (id: string, type: GarmentType, hex: string, details: Partial<Item> = {}) =>
    anItem({
      id,
      name: id,
      type,
      hex,
      colour: id,
      total: 9,
      care: aCareLabel({ tumble: true }),
      comp: [],
      ...details,
    });

  describe('with labels that differ', () => {
    const blackTee = aDarkPiece('black tee', 'tee', '#222222');
    const delicateChinos = aDarkPiece('delicate chinos', 'chinos', '#333333', {
      care: aCareLabel({ temp: 30, tumble: false }),
    });

    it('is washed at the coolest one, and says because of which piece', () => {
      const load = planLoad('dark', [blackTee, delicateChinos]);

      expect(load.temp).toBe(30);
      expect(load.because?.id).toBe('delicate chinos');
    });

    it('names what to keep out of the dryer, only when there is one', () => {
      const withoutDryer = planLoad('dark', [blackTee, delicateChinos]);
      const withDryer = planLoad('dark', [blackTee, delicateChinos], { dryer: true });

      expect(withoutDryer.hang).toEqual([]);
      expect(idsOf(withDryer.hang)).toEqual(['delicate chinos']);
    });
  });

  describe('with something that loses dye', () => {
    const indigoJeans = aDarkPiece('jeans', 'jeans', '#26365c');
    const newRedTee = aDarkPiece('red tee', 'tee', '#c01824', { total: 0 });
    const greyHoodie = aDarkPiece('grey hoodie', 'hoodie', '#b4b6ba');

    it('warns, and leaves out the smaller side', () => {
      const [risk] = planLoad('dark', [indigoJeans, newRedTee, greyHoodie]).risks;

      expect(risk.text).toMatch(/lose dye/);
      expect(idsOf(risk.out)).toEqual(['grey hoodie']);
    });

    it('leaves out the piece that loses dye when both sides are as large', () => {
      const [risk] = planLoad('dark', [indigoJeans, greyHoodie]).risks;

      expect(idsOf(risk.out)).toEqual(['jeans']);
    });

    it('has no risk when there is nothing pale', () => {
      expect(planLoad('dark', [indigoJeans]).risks).toEqual([]);
    });
  });

  it('says when a piece has no label and no fibre content', () => {
    const unknownTee: Item = {
      ...aDarkPiece('unknown tee', 'tee', '#222222', { care: undefined }),
      // older garments may have none at all, which the type does not allow for
      comp: undefined as unknown as Item['comp'],
    };

    expect(planLoad('dark', [unknownTee]).risks[0].text).toMatch(/No care label/);
  });
});

describe('when a wash is dry', () => {
  const inTheWash = (id: string): Item => ({
    ...sampleItems.find(item => item.id === id)!,
    status: 'washing',
    washAt: TUESDAY_MORNING,
    load: 'load',
  });
  const wetShirt = inTheWash(SAMPLE.blueShirt);
  const wetJeans = inTheWash(SAMPLE.indigoJeans);

  it.each([
    { words: 'this morning', at: onDay(TUESDAY, 11) },
    { words: 'this afternoon', at: onDay(TUESDAY, 14) },
    { words: 'tonight', at: onDay(TUESDAY, 23, 30) },
    { words: 'tomorrow morning', at: onDay(WEDNESDAY, 3, 57) },
    { words: 'tomorrow afternoon', at: onDay(WEDNESDAY, 13) },
    { words: 'Thu morning', at: onDay(THURSDAY, 3, 57) },
    { words: 'Thu evening', at: onDay(THURSDAY, 19) },
    { words: 'Wed 30 Dec morning', at: onDay(NEXT_WEEK + WEDNESDAY, 9) },
  ])('is said as people say it: $words', ({ at, words }) => {
    expect(dryWhen(at, TUESDAY_MORNING)).toBe(words);
  });

  it('is said without figures', () => {
    const shirtText = dryText([wetShirt], TUESDAY_MORNING);
    const loadText = dryText([wetShirt, wetJeans], TUESDAY_MORNING);

    expect(shirtText).toMatch(/^Dry [\w ]+$/);
    expect(shirtText).not.toMatch(/\d/);
    expect(loadText).not.toMatch(/\d/);
  });

  it('is one text for a load, the time of the last piece', () => {
    const loadText = dryText([wetShirt, wetJeans], TUESDAY_MORNING);

    expect(loadText.replace('All dry', 'Dry')).toBe(dryText([wetJeans], TUESDAY_MORNING));
  });

  it('is "All dry" only when some of the load is dry sooner', () => {
    const shirtText = dryText([wetShirt], TUESDAY_MORNING);
    const jeansText = dryText([wetJeans], TUESDAY_MORNING);
    const loadText = dryText([wetShirt, wetJeans], TUESDAY_MORNING);

    expect(loadText.startsWith('All dry')).toBe(shirtText !== jeansText);
    expect(dryText([wetShirt, wetShirt], TUESDAY_MORNING)).toBe(shirtText);
  });

  it('is now, once enough time has gone by', () => {
    expect(dryText([wetShirt], TUESDAY_MORNING + 5 * DAY)).toBe('Dry now');
  });

  it('is the day it comes back when it is at the cleaner', () => {
    const atTheCleaner: Item = { ...wetShirt, care: aCareLabel({ wash: 'dryclean' }) };

    expect(dryText([atTheCleaner], TUESDAY_MORNING)).toBe('Back Sat');
  });
});
