// The colour and pattern of a garment from its cut-out. The maths behind it is in colour-space.ts.
import sharp from 'sharp';
import type { Pattern } from '../../../shared/types.ts';
import { colourName } from './colour-names.ts';
import {
  clothDist,
  deltaE,
  type Lab,
  labHex,
  palette,
  type Swatch,
  toLab,
} from './colour-space.ts';
import { type Cloth, findPattern } from './pattern.ts';

export { colourName } from './colour-names.ts';
export {
  clothDist,
  deltaE,
  hexLab,
  type Lab,
  LIGHT,
  labHex,
  palette,
  type Swatch,
  toLab,
} from './colour-space.ts';

export interface GarmentColour {
  hex: string;
  name: string;
  second?: { hex: string; name: string; share: number };
  pattern?: Pattern;
  metrics: Record<string, number>;
}

const WIDTH = 400;

/** From a cut-out with a transparent background. */
export async function garmentColour(cutout: Buffer): Promise<GarmentColour> {
  const { data, info } = await sharp(cutout)
    .ensureAlpha()
    .resize({ width: WIDTH })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cloth: Cloth = {
    lab: toLab(data, WIDTH * info.height, 4),
    solid: insideOutline(data, WIDTH, info.height),
    width: WIDTH,
    height: info.height,
  };
  const swatches = palette(cloth.lab, pixel => !!cloth.solid[pixel], 11, 6);
  if (!swatches.length) {
    return { hex: '#8a8d94', name: 'grey', metrics: {} };
  }
  const main = inTheLight(cloth, swatches[0]);
  const second = swatches
    .slice(1)
    .map(swatch => ({ share: swatch.share, lab: inTheLight(cloth, swatch) }))
    .find(other => other.share > 0.12 && deltaE(other.lab, main) > 14);
  const { pattern, metrics } = findPattern(cloth, swatches);
  return {
    hex: labHex(main),
    name: colourName(main),
    ...(second && {
      second: { hex: labHex(second.lab), name: colourName(second.lab), share: second.share },
    }),
    ...(pattern && { pattern }),
    metrics,
  };
}

/** Marks the pixels a few steps inside the outline: edges carry shadow and mixed colour. */
function insideOutline(rgba: Buffer, width: number, height: number) {
  const margin = 4;
  const isOpaque = (pixel: number) => rgba[pixel * 4 + 3] > 250;
  const solid = new Uint8Array(width * height);
  for (let y = margin; y < height - margin; y++) {
    for (let x = margin; x < width - margin; x++) {
      const i = y * width + x;
      if (
        isOpaque(i) &&
        isOpaque(i - margin) &&
        isOpaque(i + margin) &&
        isOpaque(i - margin * width) &&
        isOpaque(i + margin * width)
      ) {
        solid[i] = 1;
      }
    }
  }
  return solid;
}

/** Cloth looks like its lit parts, not its folds: take a brightness a little above the middle. */
function inTheLight({ lab, solid }: Cloth, swatch: Swatch): Lab {
  const brightness: number[] = [];
  for (let i = 0; i < solid.length; i += 2) {
    if (solid[i] && clothDist(lab, swatch.lab, i * 3) < 11) {
      brightness.push(lab[i * 3]);
    }
  }
  brightness.sort((a, b) => a - b);
  const [middle, a, b] = swatch.lab;
  return [brightness[(brightness.length * 0.62) | 0] ?? middle, a, b];
}
