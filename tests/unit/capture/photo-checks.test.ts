// Photo checks on drawn scenes: what must be refused, what must not, and that the advice stays short.

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import type { Found } from '../../../server/modules/capture/cutout/work.ts';
import { checkPhoto, type ShotKind } from '../../../server/modules/capture/photo-checks.ts';

const WIDTH = 900;
const HEIGHT = 1100;
/** A tee on a floor. */
const TEE =
  'M300 250 L400 220 Q450 260 500 220 L600 250 L720 400 L640 470 L600 420 L600 850 L300 850 L300 420 L260 470 L180 400 Z';
const SEAMS = 'M450 260V850M300 420V850M600 420V850M300 835H600';

interface Scene {
  cloth?: string;
  floor?: string;
  /** Moves the tee out of the picture. The mask follows, as the real finder would. */
  down?: number;
  blur?: number;
  light?: number;
}

async function photograph(scene: Scene = {}) {
  const { cloth = '#3a5a8c', floor = '#d9d4cb', down = 0, blur, light } = scene;
  const at = `transform="translate(0 ${down})"`;
  const drawTee = (fill: string, ground: string, extra = '') =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}"><rect width="100%" height="100%" fill="${ground}"/><path d="${TEE}" ${at} fill="${fill}"/>${extra}</svg>`,
    );
  const seams = `<g ${at} stroke="#0006" stroke-width="2" fill="none"><path d="${SEAMS}"/></g>`;
  // each step is finished before the next, because sharp has an order of its own
  let picture = await sharp(drawTee(cloth, floor, seams))
    .composite([{ input: await grain(7, 26), blend: 'soft-light' }])
    .png()
    .toBuffer();
  if (blur) {
    picture = await sharp(picture).blur(blur).png().toBuffer();
  }
  if (light) {
    picture = await sharp(picture).linear(light, 0).png().toBuffer();
  }
  const mask = Uint8Array.from(
    await sharp(drawTee('#fff', '#000')).greyscale().toColourspace('b-w').raw().toBuffer(),
    value => (value > 128 ? 1 : 0),
  );
  const find = async (): Promise<Found> => ({
    mask,
    width: WIDTH,
    height: HEIGHT,
    share: mask.reduce((sum, value) => sum + value, 0) / mask.length,
    confident: true,
    method: 'model',
  });
  return { photo: await sharp(picture).jpeg({ quality: 92 }).toBuffer(), find };
}

function grain(seed: number, strength: number) {
  let random = seed;
  const pixels = Buffer.alloc(WIDTH * HEIGHT * 3);
  for (let i = 0; i < pixels.length; i += 3) {
    random = (random * 1103515245 + 12345) & 0x7fffffff;
    pixels.fill(128 + (random / 0x7fffffff - 0.5) * strength, i, i + 3);
  }
  return sharp(pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } })
    .png()
    .toBuffer();
}

/** Cloth that fills the picture: threads over and under. */
function clothUpClose() {
  const THREAD = 9;
  const pixels = Buffer.alloc(WIDTH * HEIGHT * 3);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const isOver = (Math.floor(x / THREAD) + Math.floor(y / THREAD)) % 2 === 1;
      const across = isOver ? y : x;
      const light = 70 + 110 * Math.sin(((across % THREAD) / THREAD) * Math.PI);
      const i = (y * WIDTH + x) * 3;
      pixels[i] = light * 0.6;
      pixels[i + 1] = light * 0.75;
      pixels[i + 2] = light;
    }
  }
  return sharp(pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } })
    .jpeg({ quality: 92 })
    .toBuffer();
}

async function check(scene: Scene, kind: ShotKind = 'front') {
  const { photo, find } = await photograph(scene);
  const { ok, results } = await checkPhoto(photo, kind, find);
  return {
    ok,
    results,
    states: Object.fromEntries(results.map(result => [result.id, result.state])),
    labels: results.map(result => result.label),
  };
}

describe('a photo of the whole garment', () => {
  it('passes when it is good', async () => {
    expect((await check({})).ok).toBe(true);
  });

  it('is not called dark or blurred because the cloth is black', async () => {
    const { states } = await check({ cloth: '#17171a' });

    expect(states).toMatchObject({ light: 'ok', frame: 'ok' });
    expect(states.sharp).not.toBe('bad');
  });

  it('is refused for blur, and the light is not blamed', async () => {
    const { ok, states } = await check({ blur: 4.5 });

    expect(ok).toBe(false);
    expect(states).toMatchObject({ sharp: 'bad', light: 'ok' });
  });

  it('is refused when it is dark', async () => {
    const { ok, states } = await check({ light: 0.12 });

    expect(ok).toBe(false);
    expect(states.light).toBe('bad');
  });

  it('is refused when the garment is not all in the picture', async () => {
    const { ok, states } = await check({ down: 420 });

    expect(ok).toBe(false);
    expect(states.frame).toBe('bad');
  });
});

describe('a photo of the fabric', () => {
  it('is refused when it shows a whole garment', async () => {
    const { ok, labels } = await check({}, 'texture');

    expect(ok).toBe(false);
    expect(labels).toContain('Too far away');
  });

  it('passes when cloth fills the picture', async () => {
    const { results } = await checkPhoto(await clothUpClose(), 'texture');

    expect(results.find(result => result.id === 'weave')).toEqual({
      id: 'weave',
      state: 'ok',
      label: 'Weave is clear',
    });
  });
});

describe('a photo of the label', () => {
  it('is refused when there is no text on it', async () => {
    const { ok, labels } = await check({}, 'label');

    expect(ok).toBe(false);
    expect(labels).toContain('No text found');
  });
});

describe('the advice', () => {
  it.each<[Scene, ShotKind]>([
    [{}, 'front'],
    [{ blur: 4.5 }, 'front'],
    [{ blur: 2, light: 0.4 }, 'front'],
    [{ down: 420, floor: '#ffd58a' }, 'front'],
    [{ light: 0.12 }, 'texture'],
    [{}, 'label'],
  ])('has at most six words and no full stop: %j as %s', async (scene, kind) => {
    const { results } = await check(scene, kind);

    for (const sentence of results.flatMap(({ label, tip }) => [label, tip ?? ''])) {
      expect(sentence.split(' ').length, sentence).toBeLessThanOrEqual(6);
      expect(sentence).not.toMatch(/[.!]$/);
    }
  });
});
