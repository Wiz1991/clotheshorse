// Where the garment is in a photo: one look with the model, two more when something is odd, then one garment kept. Without the model a plain flood fill does it.
import sharp from 'sharp';
import { type Lab, toLab } from '../colour.ts';
import { type Flooded, flood } from './flood.ts';
import { fillPinholes, keepOneGarment } from './garment-pieces.ts';
import { type Infer, MODEL_SIDE } from './model.ts';
import { strayPaper } from './paper.ts';
import { turnSquare } from './quarter-turns.ts';
import { type Look, settle } from './settle-looks.ts';
import { blobs, countOn, overlap, resample, sidesTouched, solid } from './shapes.ts';
import { hasSheetInside } from './sheet-between.ts';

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
export interface FirstLook {
  look: Look;
  /** milliseconds */
  took: number;
}

interface SmallCopy {
  lab: Float32Array;
  width: number;
  height: number;
}
type Shape = Pick<FoundGarment, 'garment' | 'confident' | 'method' | 'why'>;

/** Looking three times is only worth it when one look is quick. */
const SLOW = 6000;

/** The photo stands upright. `quick` stops after one look; that look can be handed in again later as `first`. */
export async function findGarment(
  photo: Photo,
  infer: Infer | null,
  quick = false,
  first?: FirstLook,
): Promise<FoundGarment & { first?: FirstLook }> {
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
    first ??= await lookOnce(infer, square, small);
    shape = await lookWithModel(infer, square, small, plain, first, quick);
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
    ...(first && { first }),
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

async function lookOnce(infer: Infer, square: Buffer, small: SmallCopy): Promise<FirstLook> {
  const started = performance.now();
  const look = toSmallCopy(await infer(square), small);
  return { look, took: performance.now() - started };
}

async function lookWithModel(
  infer: Infer,
  square: Buffer,
  small: SmallCopy,
  plain: Flooded,
  { look, took }: FirstLook,
  quick: boolean,
): Promise<Shape> {
  const isOdd = !quick && looksOdd(look, small, plain);
  if (!isOdd || took >= SLOW) {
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
