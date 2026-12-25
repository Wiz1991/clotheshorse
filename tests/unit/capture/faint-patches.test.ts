import { expect, it } from 'vitest';
import { fillFaintPatches } from '../../../server/modules/capture/cutout/garment-pieces.ts';

const SIDE = 20;

/** Cloth from 3 to 16 on a clear ground, with one patch of 3 by 3 in it that lets this much through. */
function clothWithPatch(cover: number) {
  const alpha = new Float32Array(SIDE * SIDE);
  for (let y = 3; y < 17; y++) {
    alpha.fill(1, y * SIDE + 3, y * SIDE + 17);
  }
  for (let y = 8; y < 11; y++) {
    alpha.fill(cover, y * SIDE + 8, y * SIDE + 11);
  }
  return alpha;
}
const MIDDLE = 9 * SIDE + 9;

it('takes a white print that looks half like background for cloth', () => {
  const alpha = clothWithPatch(0.8);

  fillFaintPatches(alpha, SIDE, SIDE);

  expect(alpha[MIDDLE]).toBe(1);
});

it('leaves a real gap open', () => {
  const alpha = clothWithPatch(0);

  fillFaintPatches(alpha, SIDE, SIDE);

  expect(alpha[MIDDLE]).toBe(0);
});

it('leaves the ground around the garment clear', () => {
  const alpha = clothWithPatch(0.8);

  fillFaintPatches(alpha, SIDE, SIDE);

  expect(alpha[0]).toBe(0);
});
