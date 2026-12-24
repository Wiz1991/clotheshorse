// Is this photo good enough? Measured from the pixels, never judged by a language model. Every answer comes with one thing to do about it.
import sharp, { type Sharp } from 'sharp';
import type { CheckResult, PhotoCheck } from '../../../shared/types.ts';
import { type Lab, labHex, palette, toLab } from './colour.ts';
import type { Found } from './cutout/work.ts';
import { locate } from './cutout.ts';
import { greyOf, say } from './photo-checks/check.ts';
import { checkFabric } from './photo-checks/fabric.ts';
import { checkFrame } from './photo-checks/frame.ts';
import {
  garmentArea,
  middleArea,
  type SmallCopy,
  seeGarment,
} from './photo-checks/garment-area.ts';
import { checkText, findText } from './photo-checks/label-text.ts';
import { checkCast, checkLight, measureLight } from './photo-checks/light.ts';
import { edgeWidth } from './photo-checks/sharpness.ts';

export type ShotKind = 'front' | 'back' | 'texture' | 'label';
interface OpenPhoto {
  /** a fresh pipeline on the pixels each time */
  picture: () => Sharp;
  width: number;
  height: number;
}
const LARGEST = 3000;
const SMALL = 900;
/** The size it will be shown at. */
const SHOWN = 1300;
const GREY: Lab = [50, 0, 0];

/** `find` and `patience`, in milliseconds, may be given by tests. */
export async function checkPhoto(
  file: Buffer,
  kind: ShotKind,
  find: (file: Buffer) => Promise<Found> = locate,
  patience = 1700,
): Promise<PhotoCheck> {
  const photo = await openPhoto(file);
  const small = await smallCopy(photo);
  const isWhole = kind === 'front' || kind === 'back';
  const found = isWhole ? await seeGarment(find(file), patience, small) : null;
  const area = found ? garmentArea(found, small) : middleArea(small, kind === 'label' ? 0.1 : 0.15);

  const light = measureLight(small, area);
  const sharpness = await measureSharpness(photo, small, found && area);
  const metrics: Record<string, number> = { ...light, ...sharpness };
  let results: CheckResult[] = [
    checkLight(light, kind === 'label'),
    ...checkSharpness(sharpness.edge),
  ];
  if (found) {
    const frame = checkFrame(found);
    const cast = checkCast(small.lab, area, found.paper);
    results.push(frame.result, ...(cast?.result ? [cast.result] : []));
    Object.assign(metrics, {
      share: found.share,
      cut: frame.cut,
      model: found.method === 'model' ? 1 : 0,
      ...(cast && { cast: cast.cast }),
    });
  }
  if (kind === 'texture') {
    const fabric = await checkFabric(photo.picture, photo.width, photo.height);
    results.push(fabric.result);
    Object.assign(metrics, fabric.metrics);
  }
  if (kind === 'label') {
    const text = await findText(photo.picture, photo.width, photo.height);
    results = checkText(text, results, light.bright);
    Object.assign(metrics, { letters: text.count, letter: text.height });
  }
  return {
    ok: results.every(result => result.state !== 'bad'),
    results: worstFirst(results),
    colour: labHex(palette(small.lab, i => !!area[i], 11, 1)[0]?.lab ?? GREY),
    metrics: rounded(metrics),
  };
}

async function openPhoto(file: Buffer): Promise<OpenPhoto> {
  const { data, info } = await sharp(file, { limitInputPixels: 80e6 })
    .rotate()
    .toColourspace('srgb')
    .removeAlpha()
    .resize({ width: LARGEST, height: LARGEST, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  return { picture: () => sharp(data, { raw: { width, height, channels: 3 } }), width, height };
}

const resized = (photo: OpenPhoto, longest: number) => {
  const scale = Math.min(1, longest / Math.max(photo.width, photo.height));
  const width = Math.round(photo.width * scale);
  const height = Math.round(photo.height * scale);
  return { picture: photo.picture().resize(width, height, { fit: 'fill' }), width, height };
};

async function smallCopy(photo: OpenPhoto): Promise<SmallCopy> {
  const { picture, width, height } = resized(photo, SMALL);
  const rgb = await picture.raw().toBuffer();
  return { rgb, lab: toLab(rgb, width * height), width, height };
}

/** Of a whole garment only the edges in it and just around it count: a blurred room behind it is no fault. */
async function measureSharpness(
  photo: OpenPhoto,
  { width, height }: SmallCopy,
  garment: Uint8Array | null,
) {
  const shown = await greyOf(resized(photo, SHOWN).picture);
  const isNearGarment = (on: Uint8Array) => (pixel: number) => {
    const x = Math.min(width - 1, (((pixel % shown.width) * width) / shown.width) | 0);
    const y = Math.min(height - 1, ((((pixel / shown.width) | 0) * height) / shown.height) | 0);
    return !!(
      on[y * width + x] ||
      on[Math.max(0, y - 6) * width + x] ||
      on[Math.min(height - 1, y + 6) * width + x] ||
      on[y * width + Math.max(0, x - 6)] ||
      on[y * width + Math.min(width - 1, x + 6)]
    );
  };
  const { width: edge, edges } = edgeWidth(shown, garment ? isNearGarment(garment) : undefined);
  return { edge, edges };
}

/** Nothing is said when there are too few edges to tell. */
function checkSharpness(edge: number): CheckResult[] {
  if (edge > 5.6) {
    return [say('sharp', 'bad', 'Blurry', 'Hold still, tap to focus')];
  }
  if (edge > 4.2) {
    return [say('sharp', 'warn', 'A little soft', 'Hold still')];
  }
  return edge ? [say('sharp', 'ok', 'Sharp')] : [];
}

const RANK: Record<CheckResult['state'], number> = { bad: 0, warn: 1, ok: 2 };
const worstFirst = (results: CheckResult[]) =>
  results.toSorted((a, b) => RANK[a.state] - RANK[b.state]);

const rounded = (metrics: Record<string, number>) =>
  Object.fromEntries(Object.entries(metrics).map(([name, value]) => [name, +value.toFixed(3)]));
