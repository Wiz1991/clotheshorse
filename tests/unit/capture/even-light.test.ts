import { describe, expect, it } from 'vitest';
import { evenOut, findLight } from '../../../server/modules/capture/even-light.ts';

const SIZE = 200;
type Shade = (x: number) => number;

/** A square garment on a table. A shade says how bright a place is, from left (0) to right (1). */
function aPhoto({ garment, table }: { garment: Shade; table: Shade }) {
  const rgb = new Uint8Array(SIZE * SIZE * 3);
  const inside = new Uint8Array(SIZE * SIZE);
  const outside = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    const isGarment = x > 50 && x < 150 && y > 50 && y < 150;
    inside[i] = Number(isGarment);
    outside[i] = Number(x < 45 || x > 155 || y < 45 || y > 155);
    const [colour, shade] = isGarment ? [[60, 90, 140], garment] : [[170, 160, 150], table];
    colour.forEach((value, channel) => {
      rgb[i * 3 + channel] = Math.round(value * shade(x / SIZE));
    });
  }
  return { rgb, inside, outside };
}
const lampOnTheRight: Shade = x => 0.8 + 0.4 * x;
const even: Shade = () => 1;

/** How much brighter the garment is on its right than on its left. */
const slopeOf = (rgb: Uint8Array) =>
  rgb[(100 * SIZE + 145) * 3 + 2] / rgb[(100 * SIZE + 55) * 3 + 2];

describe('taking a lamp out of a photo', () => {
  it('evens out a garment that is brighter towards the lamp, as its table is', () => {
    const { rgb, inside, outside } = aPhoto({ garment: lampOnTheRight, table: lampOnTheRight });
    const before = slopeOf(rgb);

    const light = findLight(rgb, SIZE, SIZE, inside, outside);
    evenOut(rgb, SIZE, SIZE, light!, (x, y) => [x / SIZE, y / SIZE]);

    expect(before).toBeGreaterThan(1.15);
    expect(slopeOf(rgb)).toBeCloseTo(1, 1);
  });

  it('keeps a garment that fades by design on an evenly lit table', () => {
    const { rgb, inside, outside } = aPhoto({ garment: lampOnTheRight, table: even });

    expect(findLight(rgb, SIZE, SIZE, inside, outside)).toBeNull();
  });

  it('keeps an even garment on a table that has a slope of its own', () => {
    const { rgb, inside, outside } = aPhoto({ garment: even, table: lampOnTheRight });

    expect(findLight(rgb, SIZE, SIZE, inside, outside)).toBeNull();
  });
});
