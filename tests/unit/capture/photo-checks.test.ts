// Photo checks on drawn scenes: what must be refused, what must not, and that the advice stays short.

import sharp from 'sharp';
import { expect, test } from 'vitest';
import type { Found } from '../../../server/modules/capture/cutout/work.ts';
import { checkPhoto, type ShotKind } from '../../../server/modules/capture/photo-checks.ts';

const W = 900;
const H = 1100;
/** A tee on a floor. `dy` moves it out of the picture; the mask follows, as the real finder would. */
const TEE =
  'M300 250 L400 220 Q450 260 500 220 L600 250 L720 400 L640 470 L600 420 L600 850 L300 850 L300 420 L260 470 L180 400 Z';
const grain = (seed: number, amp: number) => {
  let s = seed;
  const b = Buffer.alloc(W * H * 3);
  for (let i = 0; i < b.length; i += 3) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    b[i] = b[i + 1] = b[i + 2] = 128 + (s / 0x7fffffff - 0.5) * amp;
  }
  return sharp(b, { raw: { width: W, height: H, channels: 3 } })
    .png()
    .toBuffer();
};
async function scene(
  o: { cloth?: string; floor?: string; dy?: number; blur?: number; light?: number } = {},
) {
  const at = `transform="translate(0 ${o.dy ?? 0})"`;
  const svg = (fill: string, bg: string, extra = '') =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${bg}"/><path d="${TEE}" ${at} fill="${fill}"/>${extra}</svg>`,
    );
  let im = sharp(
    await sharp(
      svg(
        o.cloth ?? '#3a5a8c',
        o.floor ?? '#d9d4cb',
        `<g ${at} stroke="#0006" stroke-width="2" fill="none"><path d="M450 260V850M300 420V850M600 420V850M300 835H600"/></g>`,
      ),
    )
      .composite([{ input: await grain(7, 26), blend: 'soft-light' }])
      .png()
      .toBuffer(),
  );
  if (o.blur) {
    im = sharp(await im.blur(o.blur).png().toBuffer());
  }
  if (o.light) {
    im = sharp(await im.linear(o.light, 0).png().toBuffer());
  }
  const mask = Uint8Array.from(
    await sharp(svg('#fff', '#000')).greyscale().toColourspace('b-w').raw().toBuffer(),
    v => (v > 128 ? 1 : 0),
  );
  const find = async (): Promise<Found> => ({
    mask,
    width: W,
    height: H,
    share: mask.reduce((a, b) => a + b, 0) / mask.length,
    confident: true,
    method: 'model',
  });
  return { photo: await im.jpeg({ quality: 92 }).toBuffer(), find };
}
/** Cloth that fills the picture: threads over and under. */
const cloth = () => {
  const b = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const over = (((x / 9) | 0) + ((y / 9) | 0)) % 2;
      const t = over ? Math.sin(((y % 9) / 9) * Math.PI) : Math.sin(((x % 9) / 9) * Math.PI);
      const v = 70 + 110 * t;
      const i = (y * W + x) * 3;
      b[i] = v * 0.6;
      b[i + 1] = v * 0.75;
      b[i + 2] = v;
    }
  }
  return sharp(b, { raw: { width: W, height: H, channels: 3 } })
    .jpeg({ quality: 92 })
    .toBuffer();
};
const run = async (o: Parameters<typeof scene>[0], kind: ShotKind = 'front') => {
  const s = await scene(o);
  const r = await checkPhoto(s.photo, kind, s.find);
  return {
    ...r,
    by: Object.fromEntries(r.results.map(x => [x.id, x.state])),
    said: r.results.map(x => x.label),
  };
};

test('a good photo passes, and so does black cloth in good light', async () => {
  expect((await run({})).ok).toBe(true);
  const black = await run({ cloth: '#17171a' });
  expect(black.by).toMatchObject({ light: 'ok', frame: 'ok' });
  expect(black.by.sharp).not.toBe('bad');
});
test('blur, darkness and a garment out of the picture are refused, each with its own advice', async () => {
  const blur = await run({ blur: 4.5 });
  const dark = await run({ light: 0.12 });
  const cut = await run({ dy: 420 });
  expect(blur.by.sharp).toBe('bad');
  expect(blur.by.light).toBe('ok');
  expect(dark.by.light).toBe('bad');
  expect(cut.by.frame).toBe('bad');
  expect([blur.ok, dark.ok, cut.ok]).toEqual([false, false, false]);
});
test('a whole garment is not a fabric close-up; cloth that fills the picture is', async () => {
  const far = await run({}, 'texture');
  expect(far.ok).toBe(false);
  expect(far.said).toContain('Too far away');
  const near = await checkPhoto(await cloth(), 'texture');
  expect(near.results.find(x => x.id === 'weave')).toEqual({
    id: 'weave',
    state: 'ok',
    label: 'Weave is clear',
  });
});
test('a label photo without text is refused', async () => {
  const r = await run({}, 'label');
  expect(r.ok).toBe(false);
  expect(r.said).toContain('No text found');
});
test('everything said is at most six words and has no full stop', async () => {
  for (const [o, kind] of [
    [{}, 'front'],
    [{ blur: 4.5 }, 'front'],
    [{ blur: 2, light: 0.4 }, 'front'],
    [{ dy: 420, floor: '#ffd58a' }, 'front'],
    [{ light: 0.12 }, 'texture'],
    [{}, 'label'],
  ] as const) {
    for (const x of (await run(o, kind)).results) {
      for (const t of [x.label, x.tip ?? '']) {
        expect(t.split(' ').length, t).toBeLessThanOrEqual(6);
        expect(t).not.toMatch(/[.!]$/);
      }
    }
  }
});
