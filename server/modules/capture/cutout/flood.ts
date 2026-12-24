// Finding the garment without the model: grow inwards from the photo's edges through similar colour. Good on a plain sheet or floor, poor on patterns.
import { blobs, fillOf, grow, shrink, sidesTouched, solid } from './shapes.ts';

export interface Flooded {
  /** 1 on the garment, 0 on the background */
  garment: Float32Array;
  ok: boolean;
  why?: string;
}

export function flood(lab: Float32Array, width: number, height: number): Flooded {
  const background = floodFromEdges(lab, width, height);
  const garment = withoutSpecks(background, width, height);
  const ok = looksLikeOneGarment(garment, width, height);
  return { garment, ok, ...(!ok && { why: 'Use a plain background' }) };
}

/** Some of the pixels in a narrow band along all four edges. */
function rimPixels(width: number, height: number) {
  const rim: number[] = [];
  const band = Math.max(3, Math.round(Math.min(width, height) * 0.025));
  for (let x = 0; x < width; x += 3) {
    for (let y = 0; y < band; y += 3) {
      rim.push(y * width + x, (height - 1 - y) * width + x);
    }
  }
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < band; x += 3) {
      rim.push(y * width + x, y * width + width - 1 - x);
    }
  }
  return rim;
}

/** The colour in the middle of the rim, and how far a pixel may be from it and from its neighbour. */
function measureRim(lab: Float32Array, width: number, height: number) {
  const rim = rimPixels(width, height);
  const middleOf = (channel: number) => {
    const values = rim.map(pixel => lab[pixel * 3 + channel]).sort((a, b) => a - b);
    return values[values.length >> 1];
  };
  const [L, a, b] = [middleOf(0), middleOf(1), middleOf(2)];
  const distance = (pixel: number) =>
    Math.hypot((lab[pixel * 3] - L) * 0.7, lab[pixel * 3 + 1] - a, lab[pixel * 3 + 2] - b);
  const distances = rim.map(distance).sort((one, other) => one - other);
  return {
    distance,
    tolerance: Math.min(24, Math.max(7, distances[(distances.length * 0.9) | 0] * 1.5)),
    step: Math.max(9, distances[distances.length >> 1] * 1.6),
  };
}

/** 1 on the background. Compared with the middle of the rim, but slow changes of light are followed by also comparing each pixel with the one before. */
function floodFromEdges(lab: Float32Array, width: number, height: number): Uint8Array {
  const { distance, tolerance, step } = measureRim(lab, width, height);
  const total = width * height;
  const background = new Uint8Array(total);
  const stack = new Int32Array(total);
  let waiting = 0;
  const start = (pixel: number) => {
    if (!background[pixel] && distance(pixel) < tolerance) {
      background[pixel] = 1;
      stack[waiting++] = pixel;
    }
  };
  const isSmallStep = (from: number, to: number) =>
    Math.hypot(
      lab[from * 3] - lab[to * 3],
      lab[from * 3 + 1] - lab[to * 3 + 1],
      lab[from * 3 + 2] - lab[to * 3 + 2],
    ) < step;
  for (let x = 0; x < width; x++) {
    start(x);
    start((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    start(y * width);
    start(y * width + width - 1);
  }
  while (waiting) {
    const from = stack[--waiting];
    const x = from % width;
    const left = x > 0 ? from - 1 : -1;
    const right = x < width - 1 ? from + 1 : -1;
    for (const to of [left, right, from - width, from + width]) {
      const isFresh = to >= 0 && to < total && !background[to];
      if (isFresh && distance(to) < tolerance && isSmallStep(from, to)) {
        background[to] = 1;
        stack[waiting++] = to;
      }
    }
  }
  return background;
}

/** Specks of noise in the background are not garment: open the shape a little before measuring it. */
function withoutSpecks(background: Uint8Array, width: number, height: number): Float32Array {
  const rest = background.map(isBackground => (isBackground ? 0 : 1));
  const reach = Math.max(1, Math.round(Math.min(width, height) / 400));
  const opened = grow(shrink(rest, width, height, reach), width, height, reach);
  const garment = new Float32Array(rest.length);
  for (let i = 0; i < garment.length; i++) {
    garment[i] = opened[i] & rest[i];
  }
  return garment;
}

function looksLikeOneGarment(garment: Float32Array, width: number, height: number): boolean {
  const { list } = blobs(solid(garment), width, height);
  const biggest = list.slice(1).sort((a, b) => b.n - a.n)[0];
  if (!biggest) {
    return false;
  }
  const share = biggest.n / (width * height);
  return (
    share > 0.05 &&
    share < 0.88 &&
    fillOf(biggest) > 0.28 &&
    sidesTouched(biggest, width, height) < 3
  );
}
