import { lab } from '../../../../shared/clothes/lab.ts';
import { type Box, clamp, type Px } from './pixels.ts';

export interface Found {
  mask: Uint8Array;
  w: number;
  h: number;
  box: Box;
  share: number;
  /** colour of the background, as in `toLab` */
  bg: [number, number, number];
  /** how much of the rim is plain background */
  plain: number;
  /** how much of the rest is one other colour: high for a garment that runs out of the picture, low for clutter */
  same: number;
  sides: string[];
  centre: number;
  /** how much of its own box it fills; a ragged shape means the ground has the same colour */
  solid: number;
}
type LabColour = Found['bg'];

/** Neighbours further apart in colour than this are on two sides of an edge. */
const MAX_NEIGHBOUR_STEP = 9;
/** How many pixels in from the edge the garment has to reach to count as cut off there. */
const RIM_LINE = 2;

const ascending = (a: number, b: number) => a - b;

/** Grows inwards from the edges of the picture through similar colour. What is left in the middle is the garment. */
export function findGarment(picture: Px): Found {
  const { width, height } = picture;
  const colours = new LabPicture(picture);
  const { background, tolerance, plain, same } = readRim(colours);
  const isOutside = floodFromEdges(
    colours,
    index => colours.distanceTo(index, background) < tolerance,
  );
  const mask = keepLargestPieces(isOutside, width, height);
  const { area, middle, box, touching } = measureMask(mask, width, height);
  const [left, top, right, bottom] = box;
  return {
    mask,
    w: width,
    h: height,
    box,
    share: area / (width * height),
    solid: area / Math.max(1, (right - left) * (bottom - top)),
    bg: background,
    plain,
    same,
    sides: touching,
    centre: middle / Math.max(1, Math.floor(width * 0.2) * Math.floor(height * 0.2)),
  };
}

/** Every pixel as a Lab colour. */
class LabPicture {
  readonly width: number;
  readonly height: number;
  readonly values: Float32Array;

  constructor({ data, width, height }: Px) {
    this.width = width;
    this.height = height;
    this.values = new Float32Array(width * height * 3);
    for (let index = 0; index < width * height; index++) {
      const at = index * 4;
      this.values.set(lab(data[at], data[at + 1], data[at + 2]), index * 3);
    }
  }

  /** Lightness counts less than colour, because a sheet is never lit evenly. */
  distanceTo(index: number, [lightness, a, b]: LabColour): number {
    const at = index * 3;
    return Math.hypot(
      (this.values[at] - lightness) * 0.7,
      this.values[at + 1] - a,
      this.values[at + 2] - b,
    );
  }

  distanceBetween(first: number, second: number): number {
    const a = first * 3;
    const b = second * 3;
    return Math.hypot(
      this.values[a] - this.values[b],
      this.values[a + 1] - this.values[b + 1],
      this.values[a + 2] - this.values[b + 2],
    );
  }

  /** The middle value of each of the three numbers; 0 where there are no pixels. */
  findMedian(indexes: number[]): LabColour {
    const medianOf = (channel: number) => {
      const sorted = indexes.map(index => this.values[index * 3 + channel]).sort(ascending);
      return sorted[sorted.length >> 1] ?? 0;
    };
    return [medianOf(0), medianOf(1), medianOf(2)];
  }
}

/** What the rim of the picture says about the background. */
function readRim(colours: LabPicture) {
  const rim = listRim(colours.width, colours.height);
  const background = colours.findMedian(rim);
  const distances = rim.map(index => colours.distanceTo(index, background)).sort(ascending);
  const tolerance = clamp(distances[Math.floor(distances.length * 0.45)] * 2.6, 8, 18);
  const others = rim.filter(index => colours.distanceTo(index, background) >= tolerance);
  const otherColour = colours.findMedian(others);
  const alike = others.filter(index => colours.distanceTo(index, otherColour) < 14);
  return {
    background,
    tolerance,
    plain: distances.filter(distance => distance < tolerance).length / distances.length,
    same: others.length ? alike.length / others.length : 1,
  };
}

/** Every other pixel of a thin frame along the edges. */
function listRim(width: number, height: number): number[] {
  const depth = Math.max(2, Math.round(Math.min(width, height) * 0.025));
  const rim: number[] = [];
  for (let x = 0; x < width; x += 2) {
    for (let y = 0; y < depth; y += 2) {
      rim.push(y * width + x, (height - 1 - y) * width + x);
    }
  }
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < depth; x += 2) {
      rim.push(y * width + x, y * width + width - 1 - x);
    }
  }
  return rim;
}

/** Calls back for the pixels left, right, above and below. */
function visitNeighbours(
  index: number,
  width: number,
  count: number,
  visit: (neighbour: number) => void,
) {
  const x = index % width;
  if (x > 0) {
    visit(index - 1);
  }
  if (x < width - 1) {
    visit(index + 1);
  }
  if (index - width >= 0) {
    visit(index - width);
  }
  if (index + width < count) {
    visit(index + width);
  }
}

/** Marks everything that can be reached from the edges without crossing a step in colour. */
function floodFromEdges(colours: LabPicture, isLikeBackground: (index: number) => boolean) {
  const { width, height } = colours;
  const count = width * height;
  const reached = new Uint8Array(count);
  const queue: number[] = [];
  const add = (index: number) => {
    if (!reached[index] && isLikeBackground(index)) {
      reached[index] = 1;
      queue.push(index);
    }
  };
  for (let x = 0; x < width; x++) {
    add(x);
    add((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    add(y * width);
    add(y * width + width - 1);
  }
  while (queue.length) {
    const index = queue.pop()!;
    visitNeighbours(index, width, count, neighbour => {
      if (colours.distanceBetween(index, neighbour) < MAX_NEIGHBOUR_STEP) {
        add(neighbour);
      }
    });
  }
  return reached;
}

/** Keeps the largest solid piece, and others nearly as big: shoes and gloves come in twos. */
function keepLargestPieces(isOutside: Uint8Array, width: number, height: number): Uint8Array {
  const count = width * height;
  /** the number of the piece each pixel belongs to; 0 is none */
  const pieces = new Int32Array(count);
  const sizes = [0];
  for (let start = 0; start < count; start++) {
    if (isOutside[start] || pieces[start]) {
      continue;
    }
    const piece = sizes.length;
    const queue = [start];
    let size = 0;
    pieces[start] = piece;
    while (queue.length) {
      size++;
      visitNeighbours(queue.pop()!, width, count, neighbour => {
        if (!isOutside[neighbour] && !pieces[neighbour]) {
          pieces[neighbour] = piece;
          queue.push(neighbour);
        }
      });
    }
    sizes.push(size);
  }
  const largest = sizes.reduce((most, size) => Math.max(most, size), 0);
  return Uint8Array.from(pieces, piece => (piece && sizes[piece] > largest * 0.3 ? 1 : 0));
}

/** Where the garment is and which edges of the picture it touches. */
function measureMask(mask: Uint8Array, width: number, height: number) {
  const box: Box = [width, height, 0, 0];
  const onRim = { left: 0, right: 0, top: 0, bottom: 0 };
  let area = 0;
  let middle = 0;
  for (let index = 0; index < mask.length; index++) {
    if (!mask[index]) {
      continue;
    }
    const x = index % width;
    const y = Math.trunc(index / width);
    area++;
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
    onRim.left += Number(x === RIM_LINE);
    onRim.right += Number(x === width - 1 - RIM_LINE);
    onRim.top += Number(y === RIM_LINE);
    onRim.bottom += Number(y === height - 1 - RIM_LINE);
    if (x > width * 0.4 && x < width * 0.6 && y > height * 0.4 && y < height * 0.6) {
      middle++;
    }
  }
  const touching = [
    onRim.left > height * 0.025 && 'left',
    onRim.right > height * 0.025 && 'right',
    onRim.top > width * 0.025 && 'top',
    onRim.bottom > width * 0.025 && 'bottom',
  ].filter(side => side !== false);
  return { area, middle, box, touching };
}
