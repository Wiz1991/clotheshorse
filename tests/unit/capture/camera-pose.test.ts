// The guided camera: where the outline stands, what is said about somebody beside it, and which of several pictures is kept.

import sharp from 'sharp';
import { expect, test } from 'vitest';
import { framePhoto, photoFaults, photoProblems } from '../../../server/modules/pictures/try-on.ts';
import { FAULTS } from '../../../shared/pose.ts';
import type { Px } from '../../../web/src/lib/photo.ts';
import {
  cropTo,
  detail,
  FAULT,
  FRAME,
  type Kind,
  light,
  MAIN,
  POSES,
  place,
  tilted,
} from '../../../web/src/lib/pose.ts';
import { posed } from '../../fakes/drawn.ts';

const BODY = ['front', 'threequarter', 'side', 'back'] as const;
/** What the live check sees: 214 by 320. */
const seen = async (b: Buffer): Promise<Px> => {
  const { data, info } = await sharp(b)
    .resize(214, 320, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};

test('the frame is the largest upright piece from the middle, for phones, tablets and webcams', () => {
  expect(cropTo(1080, 1920)).toEqual({ x: 0, y: 150, w: 1080, h: 1620 });
  expect(cropTo(3024, 4032)).toEqual({ x: 168, y: 0, w: 2688, h: 4032 });
  expect(cropTo(1920, 1080)).toEqual({ x: 600, y: 0, w: 720, h: 1080 });
  for (const [w, h] of [
    [1080, 1920],
    [3024, 4032],
    [1280, 720],
    [641, 479],
    [1080, 1080],
  ]) {
    const r = cropTo(w, h);
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.w).toBeLessThanOrEqual(w);
    expect(r.y + r.h).toBeLessThanOrEqual(h);
    expect(Math.abs(r.w / r.h - FRAME)).toBeLessThan(0.003);
  }
});

test('whoever fills an outline passes the check of the server, and the try-on trims nothing', async () => {
  for (const k of BODY) {
    const b = await posed(k);
    expect(await photoFaults(b, k), k).toEqual([]);
    expect(place(await seen(b), k), k).toBe('fits');
    const f = await framePhoto(b);
    const m = await sharp(f.image).metadata();
    expect(f.ratio, k).toBeCloseTo(FRAME);
    expect(m.width! / m.height!, k).toBeCloseTo(FRAME, 2);
  }
  expect(
    await photoFaults(
      await posed('front', { w: 1920, h: 1080 }).then(b =>
        sharp(b).extract({ left: 600, top: 0, width: 720, height: 1080 }).jpeg().toBuffer(),
      ),
      'front',
    ),
    'a webcam lying on its side',
  ).toEqual([]);
});

test('beside the outline it says what to do, from the side of the person', async () => {
  const say = async (o: Parameters<typeof posed>[1], k: Kind = 'front') =>
    place(await seen(await posed('front', o)), k);
  expect(await say({ size: 0.62 })).toBe('Come closer');
  expect(await say({ size: 1.4, y: 40 })).toBe('Step back');
  expect(await say({ x: -38, size: 0.95 }), 'the left of the photo is their right').toBe(
    'Move left',
  );
  expect(await say({ x: 38, size: 0.95 })).toBe('Move right');
  expect(await say({ y: -34 }), 'head cut, room below the feet').toBe('Tilt up');
  expect(await say({ y: 30, size: 0.84 }), 'feet cut, room above').toBe('Tilt down');
  expect(await say({ x: 6, y: 3, size: 0.95 }), 'a little off is fine').toBe('fits');
  expect(place(await seen(await posed(null)), 'front')).toBe('Step in');
  expect(await say({}, 'face'), 'nothing is claimed about a face').toBeNull();
});

test('in a room too lively to tell, nothing is claimed', async () => {
  const stripes = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1620">${Array.from({ length: 27 }, (_, i) => `<rect x="${i * 40}" width="20" height="1620" fill="#203040"/>`).join('')}</svg>`;
  const b = await sharp(await posed('front'))
    .composite([{ input: Buffer.from(stripes) }])
    .jpeg()
    .toBuffer();
  expect(place(await seen(b), 'front')).toBeNull();
  expect(await photoFaults(b, 'front')).toEqual([]);
});

test('cut-off heads and feet, darkness and an empty room are found in the finished photo', async () => {
  const f = async (o: Parameters<typeof posed>[1]) => photoFaults(await posed('front', o), 'front');
  expect(await f({ y: -40 })).toEqual(['head']);
  expect(await f({ y: 40 })).toEqual(['feet']);
  expect(await f({ size: 0.6 })).toEqual(['far']);
  expect(await photoFaults(await posed(null), 'front')).toEqual(['nobody']);
  const dark = await sharp(await posed('front'))
    .modulate({ brightness: 0.15 })
    .jpeg()
    .toBuffer();
  expect(await photoFaults(dark, 'front')).toContain('dark');
  expect(light(await seen(dark))).toBe('More light');
  expect(light(await seen(await posed('front')))).toBeNull();
  expect((await photoProblems(dark, 'front')).join()).toMatch(/window/);
});

test('the frame that moved least has the most detail', async () => {
  const sharpOne = await seen(await posed('front'));
  const slight = await seen(
    await sharp(await posed('front'))
      .blur(5)
      .toBuffer(),
  );
  const smear = await seen(
    await sharp(await posed('front'))
      .blur(12)
      .toBuffer(),
  );
  const all = [smear, sharpOne, slight].map(detail);
  expect(all.indexOf(Math.max(...all))).toBe(1);
  expect(all[2]).toBeGreaterThan(all[0]);
});

test('a leaning phone is fine, a crooked or lying one is not', () => {
  expect(tilted(90, 0)).toBe(false);
  expect(tilted(72, 0), 'leaning back').toBe(false);
  expect(tilted(0, 90), 'on its side').toBe(false);
  expect(tilted(0, 0), 'flat on the table').toBe(true);
  expect(tilted(50, 0), 'too far back').toBe(true);
  expect(tilted(80, 60), 'crooked').toBe(true);
});

test('every fault has words of at most four, and the main poses are ones the try-on uses', () => {
  for (const f of FAULTS) {
    for (const w of FAULT[f]) {
      expect(w.split(' ').length).toBeLessThanOrEqual(4);
    }
  }
  expect(MAIN).toEqual(['front', 'threequarter', 'face']);
  for (const p of Object.values(POSES)) {
    expect(p.say.split(' ').length).toBeLessThanOrEqual(3);
  }
});
