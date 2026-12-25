// The comparison of a made picture with the real garment or person, on drawn clothes and people.
import sharp, { type Sharp } from 'sharp';
import { describe, expect, it } from 'vitest';
import { clothDeltaE, deltaE, type Lab } from '../../../server/modules/capture/colour-space.ts';
import { matchColour } from '../../../server/modules/pictures/cloth-colour.ts';
import { plainCut } from '../../../server/modules/pictures/fidelity/plain-ground.ts';
import { alike } from '../../../server/modules/pictures/fidelity/words.ts';
import { type Check, compare, type Known } from '../../../server/modules/pictures/fidelity.ts';
import { printReader } from '../../../server/modules/pictures/print-reader.ts';
import { photoProblems } from '../../../server/modules/pictures/try-on/body-photo.ts';
import { drift } from '../../../server/modules/pictures/try-on/drift.ts';
import { hemAt } from '../../../server/modules/pictures/try-on/fit-words.ts';
import { framePhoto } from '../../../server/modules/pictures/try-on/person-photo.ts';
import type { GarmentType } from '../../../shared/types.ts';
import { figure, type Look, shirt } from '../../fakes/drawn.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

const failedOf = (checks: Check[]) => checks.filter(check => !check.ok).map(check => check.name);

describe('the distance of two colours', () => {
  it.each<[Lab, Lab, number]>([
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
  ])('matches the published CIEDE2000 example %j and %j', (one, other, distance) => {
    expect(deltaE(one, other)).toBeCloseTo(distance, 3);
  });
});

describe('a made picture and the garment on a home photo', () => {
  /** A home photo has shade, creases, grain and a slight tilt. A made picture is smooth and straight. */
  const compareLooks = async (real: Look, made: Look, pattern: Known['pattern'] = 'plain') =>
    compare(
      await shirt({ noise: 9, shade: 0.12, turn: 5, creases: 0.3, ...real }),
      await shirt({ noise: 4, shade: 0.03, ...made }),
      { type: 'tee', pattern },
    );

  it.each<[string, Look, Look, Known['pattern']?]>([
    ['plain', {}, {}],
    ['nearly white', { fill: '#e9e7e0' }, { fill: '#efeee9' }],
    ['nearly black', { fill: '#1b1b1e' }, { fill: '#1c1c20' }],
    ['striped', { stripes: 14 }, { stripes: 14 }, 'stripe'],
    ['with a pocket', { pocket: true }, { pocket: true }],
    ['with buttons', { buttons: 7 }, { buttons: 7 }],
    ['tilted', { turn: 14 }, {}],
    ['on grey', { fill: '#e4e2da' }, { fill: '#e4e2da', ground: '#c9c9c6' }],
  ])('pass when it is the same garment: %s', async (_, real, made, pattern) => {
    const verdict = await compareLooks(real, made, pattern);

    expect(failedOf(verdict.checks)).toEqual([]);
    expect(verdict.score).toBeGreaterThan(0.95);
  });

  it.each<[string, Look, Look, string, RegExp, Known['pattern']?]>([
    ['another colour', {}, { fill: '#5a2f6e' }, 'Colour', /colour/],
    ['too dark', {}, { fill: '#17181b' }, 'Colour', /darker/],
    ['too narrow', {}, { w: 0.82 }, 'Shape', /narrower/],
    ['an invented pocket', {}, { pocket: true }, 'Details', /does not have/],
    ['a lost pocket', { pocket: true }, {}, 'Details', /missing/],
    ['a lost print', { print: 'NORTH' }, {}, 'Details', /missing/],
    ['fewer stripes', { stripes: 14 }, { stripes: 11 }, 'Stripes', /14 .*became 11/, 'stripe'],
    ['no stripes', { stripes: 14 }, {}, 'Stripes', /gone/, 'stripe'],
    [
      'fewer vertical stripes',
      { stripes: 22, vertical: true },
      { stripes: 18, vertical: true },
      'Stripes',
      /22 vertical/,
      'stripe',
    ],
    ['fewer buttons', { buttons: 7 }, { buttons: 5 }, 'Buttons', /7 buttons became 5/],
    ['smoother cloth', { noise: 28 }, { noise: 0 }, 'Cloth', /smoother/],
  ])('fail and say what differs: %s', async (_, real, made, name, note, pattern) => {
    const verdict = await compareLooks(real, made, pattern);

    expect(failedOf(verdict.checks)).toContain(name);
    expect(verdict.checks.find(check => check.name === name)!.note).toMatch(note);
    expect(verdict.score).toBeLessThan(0.75);
  });
});

describe('the words of a print', () => {
  const textCheck = (checks: Check[]) => checks.find(check => check.name === 'Text');

  it('are compared when something can read them', async () => {
    const real = await shirt({ print: 'NORTH' });
    const made = await shirt({ print: 'NORHT' });
    const readings = [['NORTH']];

    const verdict = await compare(real, made, {
      type: 'tee',
      read: async () => readings.shift() ?? ['NORHT'],
    });

    expect(textCheck(verdict.checks)).toMatchObject({ ok: false });
    expect(verdict.score).toBeLessThan(0.4);
  });

  it('are the same in small letters and capitals', () => {
    expect(alike('North', 'NORTH')).toBe(1);
  });

  it('are read from the picture itself, and plain or striped cloth is not taken for words', async context => {
    const read = await printReader();
    if (!read) {
      return context.skip();
    }
    const real = await shirt({ print: 'NORTH', creases: 0.3, noise: 8, shade: 0.1 });
    const textOnMade = async (print: string) => {
      const made = await shirt({ print, noise: 4 });
      return textCheck((await compare(real, made, { type: 'tee', read })).checks);
    };

    expect(await textOnMade('NORTH')).toMatchObject({ ok: true });
    expect(await textOnMade('NORHT')).toMatchObject({
      ok: false,
      note: expect.stringMatching(/NORTH/),
    });
    for (const look of [
      { noise: 12, creases: 0.35 },
      { stripes: 14, noise: 8 },
      { pocket: true, noise: 9 },
    ]) {
      expect(await read(await shirt(look), true)).toEqual([]);
    }
  }, 40_000);
});

describe('correcting the colour of a made picture', () => {
  it('brings a mild cast back to the real colour', async () => {
    const real = await shirt({ noise: 5 });
    const warm = await shirt({ fill: '#47587a' });

    const corrected = await matchColour(real, warm);

    expect(corrected).not.toBeNull();
    const before = await compare(real, warm, { type: 'tee' });
    const after = await compare(real, corrected!.image, { type: 'tee' });
    expect(failedOf(after.checks)).toEqual([]);
    expect(after.score).toBeGreaterThanOrEqual(before.score);
  });

  it('leaves a different colour alone', async () => {
    const real = await shirt({ noise: 5 });
    const red = await shirt({ fill: '#8a2030' });

    expect(await matchColour(real, red)).toBeNull();
  });
});

describe('the simple cut-out', () => {
  it('finds a garment on plain ground', async () => {
    const picture = await shirt({ ground: '#f0f0ee', shade: 0.05 });

    const cut = await sharp(await plainCut(picture))
      .raw()
      .toBuffer({ resolveWithObject: true });

    const opacityAt = (x: number, y: number) => cut.data[(y * cut.info.width + x) * 4 + 3];
    expect([cut.info.width, cut.info.height]).toEqual([1000, 1200]);
    expect(opacityAt(0, 0)).toBe(0);
    expect(opacityAt(500, 600)).toBe(255);
  });
});

describe('a photo of the person', () => {
  const jpeg = (picture: Sharp) => picture.jpeg().toBuffer();

  it('has no problems when it is good', async () => {
    expect(await photoProblems(await figure(), 'front')).toEqual([]);
  });

  it.each<[string, (good: Buffer) => Sharp, RegExp]>([
    ['too dark', good => sharp(good).modulate({ brightness: 0.15 }), /dark/],
    ['not sharp', good => sharp(good).blur(14), /sharp/],
    ['too small', good => sharp(good).resize(300), /small/],
    ['not upright', good => sharp(good).resize(1600, 900, { fit: 'cover' }), /upright/],
    [
      'taken from far away',
      good =>
        sharp(good)
          .resize(450, 800)
          .extend({ top: 700, left: 200, right: 200, background: '#d9d6cf' }),
      /far away/,
    ],
  ])('is refused when it is %s', async (_, spoil, problem) => {
    const spoilt = await jpeg(spoil(await figure()));

    expect((await photoProblems(spoilt, 'front')).join()).toMatch(problem);
  });

  it('is trimmed at the sides only', async () => {
    const framed = await framePhoto(await figure());

    const { width, height } = await sharp(framed.image).metadata();
    expect(framed.ratio).toBeCloseTo(9 / 16);
    expect(height).toBe(1600);
    expect(width / height).toBeCloseTo(9 / 16, 2);
  });
});

describe('a try-on compared with the photo of the person', () => {
  type Person = Parameters<typeof figure>[0];
  const failedWhen = async (person: Person) =>
    failedOf(await drift(await figure(), await figure(person)));

  it('passes when only the clothes changed', async () => {
    expect(await failedWhen({ top: '#7a2230', legs: '#c9b48a' })).toEqual([]);
  });

  it('names another face', async () => {
    expect(await failedWhen({ top: '#7a2230', face: 'b' })).toContain('Face');
  });

  it('names only the face when the skin is another', async () => {
    expect(await failedWhen({ top: '#7a2230', skin: '#e3bfa4' })).toEqual(['Face']);
  });

  it('names another room', async () => {
    expect(await failedWhen({ top: '#7a2230', wall: '#7f9db5' })).toContain('Background');
  });

  it('names another height', async () => {
    const person = await figure();
    const squashed = await sharp(person).resize(900, 1400, { fit: 'fill' }).toBuffer();
    const shorter = await sharp(squashed)
      .extend({ top: 200, background: '#d9d6cf' })
      .jpeg()
      .toBuffer();

    expect(failedOf(await drift(person, shorter))).toContain('Body');
  });
});

describe('where a hem ends', () => {
  const ofLength = (type: GarmentType, length: number) => anItem({ type, fit: { length } });

  it.each<[GarmentType, number, RegExp]>([
    ['coat', 105, /knee|thigh/],
    ['tee', 70, /hips|thigh/],
    ['tee', 48, /hips|waist/],
  ])('is put into words: a %s of %i cm', (type, length, words) => {
    expect(hemAt(ofLength(type, length), { height: 180 })).toMatch(words);
  });

  it('is not said without the height of the person', () => {
    expect(hemAt(ofLength('tee', 70), {})).toBeNull();
  });
});
