// Turning the model's square picture, to look at the same photo from another side.
import { MODEL_SIDE } from './model.ts';

const LAST = MODEL_SIDE - 1;

/** `quarters`: how many quarter turns to the right. `channels`: numbers per pixel. */
export function turnSquare<Pixels extends Uint8Array | Float32Array>(
  square: Pixels,
  channels: number,
  quarters: 1 | 2 | 3,
): Pixels {
  const turned = new (square.constructor as new (length: number) => Pixels)(square.length);
  for (let y = 0; y < MODEL_SIDE; y++) {
    for (let x = 0; x < MODEL_SIDE; x++) {
      let toX = y;
      let toY = LAST - x;
      if (quarters === 1) {
        toX = LAST - y;
        toY = x;
      } else if (quarters === 2) {
        toX = LAST - x;
        toY = LAST - y;
      }
      const from = (y * MODEL_SIDE + x) * channels;
      const to = (toY * MODEL_SIDE + toX) * channels;
      for (let channel = 0; channel < channels; channel++) {
        turned[to + channel] = square[from + channel];
      }
    }
  }
  return turned;
}
