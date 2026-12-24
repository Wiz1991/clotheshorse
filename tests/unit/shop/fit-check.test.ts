// Which size to take, and what to ask a shop that does not say how large a garment is.
import { describe, expect, it } from 'vitest';
import {
  chooseSize,
  judgeFit,
  listNeighbours,
  parseSizes,
  pickSizes,
  writeQuestion,
} from '../../../web/src/lib/fitcheck/index.ts';

const BODY = { height: 180, chest: 98, waist: 82, hip: 99, shoulder: 45, arm: 64, inseam: 81 };
const NO_BODY = {};

const teeMeasuring = (chest: number, shoulder: number) => ({ chest, shoulder, length: 71 });

describe('the best size', () => {
  it('is the one that fits, and the reason names what is wrong with the next one', () => {
    const sizes = [
      { size: 'S', fit: teeMeasuring(48, 42) },
      { size: 'M', fit: teeMeasuring(54, 45.5) },
      { size: 'XL', fit: teeMeasuring(63, 53) },
    ];

    const best = chooseSize('tee', sizes, BODY)!;

    expect(sizes[best.at].size).toBe('M');
    expect(best.text).toMatch(/^M fits\. S is too tight at the chest\.$/);
  });

  it('is only called the closest when nothing fits', () => {
    const sizes = [
      { size: 'XS', fit: teeMeasuring(44, 38) },
      { size: 'S', fit: teeMeasuring(47, 41) },
    ];

    const best = chooseSize('tee', sizes, BODY)!;

    expect(sizes[best.at].size).toBe('S');
    expect(best.text).toMatch(/^None fits\. S is closest/);
  });

  it.each([
    { size: 'L', bestFitting: teeMeasuring(56, 46) },
    { size: 'M', bestFitting: teeMeasuring(53, 45) },
  ])('is $size of two that fit when that is closest to the best-fitting piece', expected => {
    const sizes = [
      { size: 'M', fit: teeMeasuring(53, 45) },
      { size: 'L', fit: teeMeasuring(56, 46.5) },
    ];

    const best = chooseSize('tee', sizes, BODY, { fit: expected.bestFitting })!;

    expect(sizes[best.at].size).toBe(expected.size);
  });

  it('is not guessed when the shop gives no measurements', () => {
    expect(chooseSize('tee', [{ size: 'M' }], BODY)).toBeNull();
  });
});

describe('judging one garment', () => {
  it('goes by the best-fitting piece when there are no body measurements', () => {
    const bestFitting = { fit: teeMeasuring(54, 45.5) };

    const alike = judgeFit({ type: 'tee', fit: teeMeasuring(54, 46) }, NO_BODY, bestFitting);
    const muchWider = judgeFit({ type: 'tee', fit: teeMeasuring(59, 49) }, NO_BODY, bestFitting);

    expect(alike).toMatchObject({ k: 'ok', by: 'ref' });
    expect(muchWider.k).toBe('bad');
  });

  it('stays unknown without a body and without a best-fitting piece', () => {
    expect(judgeFit({ type: 'tee', fit: teeMeasuring(54, 46) }, NO_BODY)).toMatchObject({
      k: 'unknown',
      why: 'body',
    });
  });

  it('stays unknown when the garment was not measured', () => {
    expect(judgeFit({ type: 'tee' }, BODY)).toMatchObject({ k: 'unknown', why: 'garment' });
  });

  it('does not call stretch leggings below body size too tight', () => {
    const leggings = { type: 'leggings' as const, fit: { waist: 72, hip: 88, inseam: 74 } };

    expect(judgeFit(leggings, BODY).k).toBe('ok');
  });

  describe('against a best-fitting shirt', () => {
    const bestShirt = {
      type: 'shirt' as const,
      fit: { chest: 54, shoulder: 46, length: 78, sleeve: 65 },
    };

    it('does not blame a tee for being shorter', () => {
      const tee = {
        type: 'tee' as const,
        fit: { chest: 54.5, shoulder: 46, length: 70, sleeve: 20 },
      };

      expect(judgeFit(tee, NO_BODY, bestShirt)).toMatchObject({ k: 'ok', by: 'ref' });
    });

    it('does blame a tee for being wide', () => {
      const wideTee = { type: 'tee' as const, fit: { chest: 59, shoulder: 46, length: 70 } };

      expect(judgeFit(wideTee, NO_BODY, bestShirt)).toMatchObject({ k: 'bad', by: 'ref' });
    });

    it('does blame another shirt for being shorter', () => {
      const shortShirt = {
        type: 'shirt' as const,
        fit: { chest: 54, shoulder: 46, length: 70, sleeve: 65 },
      };

      expect(judgeFit(shortShirt, NO_BODY, bestShirt).k).toBe('bad');
    });
  });
});

describe('sizes as people type them', () => {
  it.each([
    ['m, l', ['M', 'L']],
    ['S M L', ['S', 'M', 'L']],
    ['EU 48, EU 50', ['EU 48', 'EU 50']],
    ['32/34 and 33/34', ['32/34', '33/34']],
    ['One size', ['One size']],
  ])('"%s" is read as %j', (typed, sizes) => {
    expect(parseSizes(typed)).toEqual(sizes);
  });
});

describe('the sizes around the usual one', () => {
  it.each([
    ['M', ['S', 'M', 'L']],
    ['32/34', ['31/34', '32/34', '33/34']],
    ['48', ['46', '48', '50']],
    [undefined, []],
  ])('for %s are %j', (usual, sizes) => {
    expect(listNeighbours(usual)).toEqual(sizes);
  });
});

describe('the sizes to look at out of those a shop sells', () => {
  it.each([
    { usual: 'M', sold: ['XS', 'S', 'M', 'L', 'XL'], expected: ['S', 'M', 'L'] },
    { usual: '32', sold: ['30', '32', '34'], expected: ['32'] },
    {
      usual: '48',
      sold: ['EU 46', 'EU 48', 'EU 50', 'EU 52'],
      expected: ['EU 46', 'EU 48', 'EU 50'],
    },
    { usual: '32/34', sold: ['31', '32', '33', '36'], expected: ['31', '32', '33'] },
    {
      usual: 'M',
      sold: ['30', '31', '32', '33', '34', '36', '38'],
      expected: ['31', '32', '33', '34', '36'],
    },
    { usual: undefined, sold: ['One size'], expected: ['One size'] },
    { usual: 'M', sold: [], expected: ['S', 'M', 'L'] },
  ])('are $expected of $sold when $usual is usual', ({ usual, sold, expected }) => {
    expect(pickSizes(usual, sold)).toEqual(expected);
  });
});

describe('the question to a shop', () => {
  it('asks for the garment laid flat, not for the body size', () => {
    expect(writeQuestion('jeans', ['32', '33'])).toMatch(
      /jeans measure laid flat in sizes 32 and 33.*inside leg.*not the body size/s,
    );
  });

  it('uses the name of the garment when there is one', () => {
    expect(writeQuestion('trousers', ['32'], 'Pleated wool trousers')).toMatch(
      /^Hello, could you tell me what the Pleated wool trousers measure laid flat in size 32\?.*inside leg/s,
    );
  });

  it('uses the kind of garment for an empty name, and names no size when none is known', () => {
    expect(writeQuestion('shirt', [], ' ')).toMatch(/what the shirt measures laid flat\?/);
  });
});
