// Where the garment is in a photo: one look with the model, two more when something is odd, then one garment kept. Without the model a plain flood fill does it.
import sharp from 'sharp';
import { type Lab, palette, toLab } from '../colour.ts';
import { type Flooded, flood } from './flood.ts';
import { fillPinholes, keepOneGarment } from './garment-pieces.ts';
import { type Infer, MODEL_SIDE } from './model.ts';
import { strayPaper } from './paper.ts';
import { type Look, nearestDistance, settle } from './settle-looks.ts';
import {
  type Blobs,
  blobs,
  countOn,
  grow,
  overlap,
  resample,
  sidesTouched,
  solid,
} from './shapes.ts';

// Is there cloth in the mask that looks like the background, where the outline runs through plain cloth instead of along an edge? Such as a red sheet between two trouser legs.

const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Grey sleeves on a grey floor look the same, so this is only a reason to look again. */
function hasSheetInside(
  garment: Float32Array,
  lab: Float32Array,
  width: number,
  height: number,
): boolean {
  const on = solid(garment);
  const size = Math.min(width, height);
  const near = grow(on, width, height, Math.round(size * 0.012));
  const ground = palette(lab, i => !near[i], 12, 8).filter(colour => colour.share > 0.07);
  if (!ground.length) {
    return false;
  }
  const likeGround = new Uint8Array(on.length);
  let alike = 0;
  let area = 0;
  for (let i = 0; i < on.length; i++) {
    if (on[i]) {
      area++;
      if (nearestDistance(lab, i, ground) < 13) {
        likeGround[i] = 1;
        alike++;
      }
    }
  }
  if (alike < area * 0.004) {
    return false;
  }
  const patches = blobs(likeGround, width, height);
  const gap = Math.max(4, Math.round(size * 0.008));
  const { tries, hits } = countSoftOutline(patches, on, lab, width, height, gap);
  return patches.list.some(
    (patch, k) => k > 0 && patch.n > area * 0.003 && tries[k] >= 12 && hits[k] / tries[k] >= 0.5,
  );
}

/** For each patch: at how many places the outline passes it, and at how many of them the colour is the same on both sides. */
function countSoftOutline(
  { id, list }: Blobs,
  on: Uint8Array,
  lab: Float32Array,
  width: number,
  height: number,
  gap: number,
) {
  const hits = list.map(() => 0);
  const tries = list.map(() => 0);
  for (let y = gap; y < height - gap; y++) {
    for (let x = gap; x < width - gap; x++) {
      const pixel = y * width + x;
      if (!on[pixel]) {
        continue;
      }
      for (const [dx, dy] of SIDES) {
        const outwards = dy * width + dx;
        if (on[pixel + outwards]) {
          continue;
        }
        const inside = pixel - outwards * (gap >> 1);
        const outside = pixel + outwards * gap;
        const patch = id[inside] || id[pixel];
        if (!patch || on[outside]) {
          continue;
        }
        tries[patch]++;
        const difference = Math.hypot(
          lab[inside * 3] - lab[outside * 3],
          lab[inside * 3 + 1] - lab[outside * 3 + 1],
          lab[inside * 3 + 2] - lab[outside * 3 + 2],
        );
        if (difference < 9) {
          hits[patch]++;
        }
      }
    }
  }
  return { tries, hits };
}

// Turning the model's square picture, to look at the same photo from another side.

const LAST = MODEL_SIDE - 1;

/** `quarters`: how many quarter turns to the right. `channels`: numbers per pixel. */
function turnSquare<Pixels extends Uint8Array | Float32Array>(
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

/** What cutout() throws when no garment can be told from the background. */
export const EMPTY = 'No garment found';

export interface Photo {
  rgb: Buffer;
  width: number;
  height: number;
}
/** What is said about a garment beside its shape. */
export interface Finding {
  share: number;
  confident: boolean;
  method: 'model' | 'plain';
  why?: string;
  /** a white or grey sheet lying beside it */
  paper?: Lab;
}
export interface FoundGarment extends Finding {
  /** how likely each pixel is garment, 0 to 1, on a small copy of the photo */
  garment: Float32Array;
  width: number;
  height: number;
}
interface SmallCopy {
  lab: Float32Array;
  width: number;
  height: number;
}
type Shape = Pick<FoundGarment, 'garment' | 'confident' | 'method' | 'why'>;

/** Looking three times is only worth it when one look takes less than this. */
const SLOW = 6000;

/** The photo stands upright. */
export async function findGarment(photo: Photo, infer: Infer | null): Promise<FoundGarment> {
  const small = await smallCopy(photo);
  const { lab, width, height } = small;
  const plain = flood(lab, width, height);
  let shape: Shape = {
    garment: plain.garment,
    confident: plain.ok,
    method: 'plain',
    why: plain.why,
  };
  if (infer) {
    const square = await modelSquare(photo);
    shape = await lookWithModel(infer, square, small, plain);
  }
  const { garment, method } = shape;
  const { main, paper: marked, hasOthers } = keepOneGarment(garment, lab, width, height);
  const share = fillPinholes(garment, width, height) / garment.length;
  const { confident, why } = judge(
    { ...shape, ...(hasOthers && { confident: false, why: 'Photograph one garment only' }) },
    share,
    main ? sidesTouched(main, width, height) : 4,
  );
  const paper = marked ?? (confident ? strayPaper(lab, garment, width, height) : undefined);
  return {
    garment,
    width,
    height,
    share,
    confident,
    method,
    ...(why && { why }),
    ...(paper && { paper }),
  };
}

const rawPhoto = ({ rgb, width, height }: Photo) =>
  sharp(rgb, { raw: { width, height, channels: 3 } });

async function smallCopy(photo: Photo): Promise<SmallCopy> {
  const scale = Math.min(1, MODEL_SIDE / Math.max(photo.width, photo.height));
  const width = Math.round(photo.width * scale);
  const height = Math.round(photo.height * scale);
  const rgb = await rawPhoto(photo).resize(width, height, { fit: 'fill' }).raw().toBuffer();
  return { lab: toLab(rgb, width * height), width, height };
}
const modelSquare = (photo: Photo) =>
  rawPhoto(photo).resize(MODEL_SIDE, MODEL_SIDE, { fit: 'fill' }).raw().toBuffer();

const toSmallCopy = (square: Float32Array, { width, height }: SmallCopy) =>
  resample(square, MODEL_SIDE, MODEL_SIDE, width, height);

async function lookWithModel(
  infer: Infer,
  square: Buffer,
  small: SmallCopy,
  plain: Flooded,
): Promise<Shape> {
  const started = performance.now();
  const look = toSmallCopy(await infer(square), small);
  const isSlow = performance.now() - started >= SLOW;
  if (isSlow || !looksOdd(look, small, plain)) {
    return { garment: Float32Array.from(look), confident: true, method: 'model' };
  }
  // turned one way, looked at, and turned back
  const upsideDown = turnSquare(await infer(turnSquare(square, 3, 2)), 1, 2);
  const onItsSide = turnSquare(await infer(turnSquare(square, 3, 1)), 1, 3);
  return combineLooks(
    [look, toSmallCopy(upsideDown, small), toSmallCopy(onItsSide, small)],
    small,
    plain,
  );
}

/** Too small, at the edge, blurred, in pieces, with a sheet inside it, or unlike what the plain way found. */
function looksOdd(look: Look, { lab, width, height }: SmallCopy, plain: Flooded): boolean {
  const shape = solid(look);
  const area = countOn(shape);
  if (area < width * height * 0.02) {
    return true;
  }
  let atEdge = 0;
  for (let x = 0; x < width; x++) {
    atEdge += shape[x] + shape[(height - 1) * width + x];
  }
  for (let y = 0; y < height; y++) {
    atEdge += shape[y * width] + shape[y * width + width - 1];
  }
  let doubtful = 0;
  for (const likelihood of look) {
    if (likelihood > 0.1 && likelihood < 0.9) {
      doubtful++;
    }
  }
  if (atEdge > (width + height) * 0.03 || doubtful > area * 0.035) {
    return true;
  }
  const [, ...pieces] = blobs(shape, width, height).list;
  return (
    pieces.filter(piece => piece.n > area * 0.04).length > 1 ||
    hasSheetInside(look, lab, width, height) ||
    (plain.ok && overlap(shape, solid(plain.garment)) < 0.93)
  );
}

function combineLooks(looks: Look[], { lab, width, height }: SmallCopy, plain: Flooded): Shape {
  const shapes = looks.map(solid);
  const pairs = [
    [0, 1],
    [0, 2],
    [1, 2],
  ]
    .map(([a, b]) => ({ a, b, alike: overlap(shapes[a], shapes[b]) }))
    .sort((one, other) => other.alike - one.alike);
  const [closest, second, third] = pairs;
  const isOneLost = Math.max(second.alike, third.alike) < 0.5;
  if (isOneLost && closest.alike < 0.6 && plain.ok) {
    return {
      garment: plain.garment,
      confident: false,
      method: 'plain',
      why: 'Use a plain background',
    };
  }
  const agreeing = isOneLost ? [looks[closest.a], looks[closest.b]] : looks;
  return {
    garment: settle(agreeing, lab, width, height),
    method: 'model',
    ...(closest.alike < 0.9
      ? { confident: false, why: 'Use a plain background' }
      : { confident: true }),
  };
}

/** Whether what was found can be a whole garment. */
function judge({ confident, why }: Shape, share: number, sides: number) {
  if (share < 0.02 || share > 0.95) {
    return { confident: false, why: EMPTY };
  }
  if (sides > 2) {
    return { confident: false, why: why ?? 'Step back, show it all' };
  }
  return { confident, why };
}
