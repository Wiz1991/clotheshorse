// The close-up of the cloth: does cloth fill the picture, and can its weave be seen?
import type { Sharp } from 'sharp';
import type { CheckResult } from '../../../../shared/types.ts';
import { toLab } from '../colour.ts';
import { boxBlur } from '../cutout/shapes.ts';
import { ascending, type GreyPicture, greyOf, quantile, say } from './check.ts';

const LARGEST = 1100;
const TILE = 32;

export async function checkFabric(
  picture: () => Sharp,
  width: number,
  height: number,
): Promise<{ result: CheckResult; metrics: { weave: number; rim: number; uneven: number } }> {
  const side = Math.min(width, height, LARGEST);
  const middle = {
    left: (width - side) >> 1,
    top: (height - side) >> 1,
    width: side,
    height: side,
  };
  const strength = weave(await greyOf(picture().extract(middle)));
  const { rim, uneven } = await rimAndMiddle(picture());
  const isWholeGarment = rim > 0.5 || uneven > 15;
  return {
    result: isWholeGarment
      ? say('weave', 'bad', 'Too far away', 'Fill the picture with fabric')
      : sayWeave(strength),
    metrics: { weave: strength, rim, uneven },
  };
}

function sayWeave(strength: number) {
  if (strength < 1.1) {
    return say('weave', 'bad', 'Weave not visible', 'Move closer');
  }
  if (strength < 2) {
    return say('weave', 'warn', 'Weave is faint', 'Move closer');
  }
  return say('weave', 'ok', 'Weave is clear');
}

/** Fine structure of cloth against its own brightness. Grain is left out: it disappears when neighbouring pixels are averaged, a weave does not. */
function weave({ grey, width, height }: GreyPicture): number {
  const blurTwice = (radius: number) =>
    boxBlur(boxBlur(grey, width, height, radius), width, height, radius);
  const fine = blurTwice(1);
  const coarse = blurTwice(5);
  const strengths: number[] = [];
  for (let top = 0; top + TILE <= height; top += TILE) {
    for (let left = 0; left + TILE <= width; left += TILE) {
      let squares = 0;
      let brightness = 0;
      for (let y = top; y < top + TILE; y++) {
        for (let x = left; x < left + TILE; x++) {
          const pixel = y * width + x;
          const detail = fine[pixel] - coarse[pixel];
          squares += detail * detail;
          brightness += grey[pixel];
        }
      }
      const pixels = TILE * TILE;
      strengths.push((Math.sqrt(squares / pixels) / (brightness / pixels + 18)) * 100);
    }
  }
  return quantile(strengths.sort(ascending), 0.5);
}

/** How much of the rim of the picture is unlike its middle, 0 to 1, and how uneven the middle is. One cloth close by has the same colour all over; a whole garment has floor around it. */
async function rimAndMiddle(picture: Sharp): Promise<{ rim: number; uneven: number }> {
  const SIDE = 12;
  const pixels = await picture.resize(SIDE, SIDE, { fit: 'fill' }).raw().toBuffer();
  const lab = toLab(pixels, SIDE * SIDE);
  const rim: number[][] = [];
  const middle: number[][] = [];
  for (let i = 0; i < SIDE * SIDE; i++) {
    const x = i % SIDE;
    const y = (i / SIDE) | 0;
    const fromEdge = Math.min(x, y, SIDE - 1 - x, SIDE - 1 - y);
    const colour = [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]];
    if (fromEdge === 0) {
      rim.push(colour);
    } else if (fromEdge > 2) {
      middle.push(colour);
    }
  }
  const [L, a, b] = [0, 1, 2].map(channel =>
    quantile(middle.map(colour => colour[channel]).sort(ascending), 0.5),
  );
  const distance = (colour: number[]) =>
    Math.hypot((colour[0] - L) * 0.6, colour[1] - a, colour[2] - b);
  return {
    rim: rim.filter(colour => distance(colour) > 12).length / rim.length,
    uneven: quantile(middle.map(distance).sort(ascending), 0.8),
  };
}
