// What changed in a try-on that should not have: the face, the room, the height. The clothes are meant to differ.
import sharp from 'sharp';
import type { BodyPhoto } from '../../../../shared/types.ts';
import { clothDeltaE } from '../../capture/colour-space.ts';
import type { Check } from '../fidelity.ts';
import { checkFace } from './face-check.ts';
import {
  colourAt,
  findPerson,
  type Person,
  type SmallPicture,
  smallPicture,
} from './small-picture.ts';

interface DriftOptions {
  hat?: boolean;
  kind?: BodyPhoto['kind'];
}
const HEIGHT = 480;

/** Compares the result with the photo it was made from. */
export async function drift(
  photo: Buffer,
  result: Buffer,
  { hat, kind }: DriftOptions = {},
): Promise<Check[]> {
  const before = await smallPicture(photo, HEIGHT);
  const after = await toSameSize(result, before);
  const personBefore = findPerson(before);
  const personAfter = findPerson(after);
  return [
    kind !== 'back' && checkFace(before, after, personBefore, !!hat),
    checkBackground(before, after, personBefore, personAfter),
    personBefore && personAfter && checkBody(before.height, personBefore, personAfter),
  ].filter(check => !!check);
}

/** Nearly the same shape is stretched, another shape is cut to it. */
async function toSameSize(result: Buffer, { width, height }: SmallPicture): Promise<SmallPicture> {
  const meta = await sharp(result).metadata();
  const difference = Math.log(meta.width! / meta.height! / (width / height));
  if (Math.abs(difference) < 0.1) {
    return smallPicture(result, height, width);
  }
  const data = await sharp(result)
    .resize({ width, height, fit: 'cover', position: 'centre' })
    .ensureAlpha()
    .raw()
    .toBuffer();
  return { data, width, height };
}

/* ---------- the room ---------- */
const NEIGHBOURS = [
  [0, 0],
  [-2, 0],
  [2, 0],
  [0, -2],
  [0, 2],
];
const FEWEST_PLACES = 60;

/** Everything well away from the person, before and after. Null when that is too little to say. */
function checkBackground(
  before: SmallPicture,
  after: SmallPicture,
  personBefore: Person | null,
  personAfter: Person | null,
): Check | null {
  const { width, height } = before;
  const margin = Math.round(height * 0.035);
  const isClearOf = (person: Person | null, x: number, y: number) =>
    !person ||
    x < person.box.x - margin ||
    x > person.box.x + person.box.w + margin ||
    y < person.box.y - margin;
  const isBackground = (x: number, y: number) =>
    personBefore
      ? isClearOf(personBefore, x, y) && isClearOf(personAfter, x, y)
      : x <= width * 0.14 || x >= width * 0.86;
  let places = 0;
  let changed = 0;
  for (let y = 2; y < height - 2; y += 3) {
    for (let x = 2; x < width - 2; x += 3) {
      if (isBackground(x, y)) {
        places++;
        if (nearestColour(before, after, x, y) > 7) {
          changed++;
        }
      }
    }
  }
  if (places <= FEWEST_PLACES) {
    return null;
  }
  const share = changed / places;
  if (share < 0.12) {
    return { name: 'Background', ok: true };
  }
  const note =
    share > 0.5 ? 'The room and light were replaced.' : 'Part of the background changed.';
  return { name: 'Background', ok: false, note };
}

/** How far the colour of a place is from the closest one around the same place afterwards. */
function nearestColour(before: SmallPicture, after: SmallPicture, x: number, y: number) {
  const { width, height } = before;
  const colour = colourAt(before, x, y);
  let nearest = 99;
  for (const [moveX, moveY] of NEIGHBOURS) {
    const toX = Math.max(0, Math.min(width - 1, x + moveX));
    const toY = Math.max(0, Math.min(height - 1, y + moveY));
    nearest = Math.min(nearest, clothDeltaE(colour, colourAt(after, toX, toY)));
  }
  return nearest;
}

/* ---------- the body ---------- */
function checkBody(pictureHeight: number, { box: before }: Person, { box: after }: Person): Check {
  const growth = Math.log(after.h / before.h);
  const feetMoved = Math.abs(after.y + after.h - before.y - before.h) / pictureHeight;
  if (Math.abs(growth) >= 0.05) {
    const note = `You look ${growth > 0 ? 'taller' : 'shorter'} than in your photo.`;
    return { name: 'Body', ok: false, note };
  }
  if (feetMoved >= 0.04) {
    const note = 'You stand in another place than in your photo.';
    return { name: 'Body', ok: false, note };
  }
  return { name: 'Body', ok: true };
}
