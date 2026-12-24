// The guided camera: where the outline stands, what is said about somebody beside it, and which of several pictures is kept.

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { photoFaults, photoProblems } from '../../../server/modules/pictures/try-on/body-photo.ts';
import { framePhoto } from '../../../server/modules/pictures/try-on/person-photo.ts';
import { FAULTS } from '../../../shared/pose.ts';
import type { Px } from '../../../web/src/lib/photo/index.ts';
import {
  cropToFrame,
  FAULT,
  FRAME,
  findLightHint,
  findPlaceHint,
  isTilted,
  type Kind,
  MAIN,
  measureDetail,
  POSES,
} from '../../../web/src/lib/pose/index.ts';
import { posed } from '../../fakes/drawn.ts';

type FigureOptions = Parameters<typeof posed>[1];
const BODY_POSES = ['front', 'threequarter', 'side', 'back'] as const;

/** What the live check sees: 214 by 320. */
async function liveView(photo: Buffer): Promise<Px> {
  const { data, info } = await sharp(photo)
    .resize(214, 320, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

const emptyRoom = () => posed(null);
const darkPhoto = async () =>
  sharp(await posed('front'))
    .modulate({ brightness: 0.15 })
    .jpeg()
    .toBuffer();

describe('the frame', () => {
  it.each([
    { device: 'phone', size: [1080, 1920], frame: { x: 0, y: 150, w: 1080, h: 1620 } },
    { device: 'tablet', size: [3024, 4032], frame: { x: 168, y: 0, w: 2688, h: 4032 } },
    { device: 'webcam', size: [1920, 1080], frame: { x: 600, y: 0, w: 720, h: 1080 } },
  ])('is the largest upright piece from the middle on a $device', ({ size, frame }) => {
    const [width, height] = size;

    expect(cropToFrame(width, height)).toEqual(frame);
  });

  it.each([
    [1080, 1920],
    [3024, 4032],
    [1280, 720],
    [641, 479],
    [1080, 1080],
  ])('stays inside a picture of %i by %i and keeps its shape', (width, height) => {
    const frame = cropToFrame(width, height);

    expect(frame.x).toBeGreaterThanOrEqual(0);
    expect(frame.x + frame.w).toBeLessThanOrEqual(width);
    expect(frame.y + frame.h).toBeLessThanOrEqual(height);
    expect(Math.abs(frame.w / frame.h - FRAME)).toBeLessThan(0.003);
  });
});

describe.each(BODY_POSES)('somebody who fills the outline: %s', pose => {
  it('passes the live check', async () => {
    const photo = await posed(pose);

    expect(findPlaceHint(await liveView(photo), pose)).toBe('fits');
  });

  it('passes the check of the server', async () => {
    const photo = await posed(pose);

    expect(await photoFaults(photo, pose)).toEqual([]);
  });

  it('is not trimmed by the try-on', async () => {
    const framed = await framePhoto(await posed(pose));

    const { width, height } = await sharp(framed.image).metadata();
    expect(framed.ratio).toBeCloseTo(FRAME);
    expect(width! / height!).toBeCloseTo(FRAME, 2);
  });
});

describe('a webcam lying on its side', () => {
  it('gives a photo that passes the check of the server', async () => {
    const wholePicture = await posed('front', { w: 1920, h: 1080 });
    const photo = await sharp(wholePicture)
      .extract({ left: 600, top: 0, width: 720, height: 1080 })
      .jpeg()
      .toBuffer();

    expect(await photoFaults(photo, 'front')).toEqual([]);
  });
});

describe('what is said while somebody stands there', () => {
  const hintFor = async (figure: FigureOptions, outline: Kind = 'front') =>
    findPlaceHint(await liveView(await posed('front', figure)), outline);

  it.each([
    { situation: 'too small', figure: { size: 0.62 }, hint: 'Come closer' },
    { situation: 'too large', figure: { size: 1.4, y: 40 }, hint: 'Step back' },
    {
      situation: 'on the left of the photo, which is their right',
      figure: { x: -38, size: 0.95 },
      hint: 'Move left',
    },
    {
      situation: 'on the right of the photo, which is their left',
      figure: { x: 38, size: 0.95 },
      hint: 'Move right',
    },
    { situation: 'head cut, room below the feet', figure: { y: -34 }, hint: 'Tilt up' },
    { situation: 'feet cut, room above', figure: { y: 30, size: 0.84 }, hint: 'Tilt down' },
    { situation: 'only a little off', figure: { x: 6, y: 3, size: 0.95 }, hint: 'fits' },
  ])('$situation: $hint', async ({ figure, hint }) => {
    expect(await hintFor(figure)).toBe(hint);
  });

  it('nobody there: Step in', async () => {
    expect(findPlaceHint(await liveView(await emptyRoom()), 'front')).toBe('Step in');
  });

  it('claims nothing about a face', async () => {
    expect(await hintFor({}, 'face')).toBeNull();
  });

  it('asks for more light only when it is dark', async () => {
    expect(findLightHint(await liveView(await darkPhoto()))).toBe('More light');
    expect(findLightHint(await liveView(await posed('front')))).toBeNull();
  });
});

describe('a room too lively to tell', () => {
  async function photoBehindStripes() {
    const stripes = Array.from(
      { length: 27 },
      (_, index) => `<rect x="${index * 40}" width="20" height="1620" fill="#203040"/>`,
    );
    const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1620">${stripes.join('')}</svg>`;
    return sharp(await posed('front'))
      .composite([{ input: Buffer.from(overlay) }])
      .jpeg()
      .toBuffer();
  }

  it('gets no hint and no fault', async () => {
    const photo = await photoBehindStripes();

    expect(findPlaceHint(await liveView(photo), 'front')).toBeNull();
    expect(await photoFaults(photo, 'front')).toEqual([]);
  });
});

describe('the finished photo', () => {
  it.each([
    { situation: 'the head is cut off', figure: { y: -40 }, fault: 'head' },
    { situation: 'the feet are cut off', figure: { y: 40 }, fault: 'feet' },
    { situation: 'the person is far away', figure: { size: 0.6 }, fault: 'far' },
  ])('has a fault when $situation', async ({ figure, fault }) => {
    const photo = await posed('front', figure);

    expect(await photoFaults(photo, 'front')).toEqual([fault]);
  });

  it('has a fault when nobody is in it', async () => {
    expect(await photoFaults(await emptyRoom(), 'front')).toEqual(['nobody']);
  });

  it('has a fault when it is dark, and says to stand by a window', async () => {
    const photo = await darkPhoto();

    expect(await photoFaults(photo, 'front')).toContain('dark');
    expect((await photoProblems(photo, 'front')).join()).toMatch(/window/);
  });
});

describe('the detail of a frame', () => {
  it('is highest in the one that moved least', async () => {
    const photo = await posed('front');
    const blurred = (sigma: number) => sharp(photo).blur(sigma).toBuffer();

    const still = measureDetail(await liveView(photo));
    const movedSlightly = measureDetail(await liveView(await blurred(5)));
    const smeared = measureDetail(await liveView(await blurred(12)));

    expect(still).toBeGreaterThan(movedSlightly);
    expect(movedSlightly).toBeGreaterThan(smeared);
  });
});

describe('how the phone is held', () => {
  it.each([
    { held: 'upright', beta: 90, gamma: 0 },
    { held: 'leaning back', beta: 72, gamma: 0 },
    { held: 'on its side', beta: 0, gamma: 90 },
  ])('is fine $held', ({ beta, gamma }) => {
    expect(isTilted(beta, gamma)).toBe(false);
  });

  it.each([
    { held: 'flat on the table', beta: 0, gamma: 0 },
    { held: 'too far back', beta: 50, gamma: 0 },
    { held: 'crooked', beta: 80, gamma: 60 },
  ])('is not fine $held', ({ beta, gamma }) => {
    expect(isTilted(beta, gamma)).toBe(true);
  });
});

describe('the words on the screen', () => {
  const countWords = (text: string) => text.split(' ').length;

  it.each(FAULTS)('are at most four for the fault "%s"', fault => {
    for (const text of FAULT[fault]) {
      expect(countWords(text)).toBeLessThanOrEqual(4);
    }
  });

  it('are at most three for what to do in a pose', () => {
    for (const pose of Object.values(POSES)) {
      expect(countWords(pose.say)).toBeLessThanOrEqual(3);
    }
  });

  it('come with the main poses, which are ones the try-on uses', () => {
    expect(MAIN).toEqual(['front', 'threequarter', 'face']);
  });
});
