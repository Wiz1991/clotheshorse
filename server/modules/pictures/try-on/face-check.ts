// Is it still the same face, in the same skin?
import { clothDeltaE, type Lab } from '../../capture/colour-space.ts';
import type { Check } from '../fidelity.ts';
import { colourAt, type Person, type SmallPicture } from './small-picture.ts';

interface Head {
  /** middle, from the left */
  centre: number;
  top: number;
  width: number;
  height: number;
}
const SAME_FACE = 0.82;
const OTHER_FACE = 0.55;
const OTHER_SKIN = 4.5;

export function checkFace(
  before: SmallPicture,
  after: SmallPicture,
  person: Person | null,
  hasHat: boolean,
): Check {
  const head = findHead(before, person);
  const underHat = hasHat ? Math.round(head.height * 0.4) : 0;
  const alike = likeness(before, after, {
    left: Math.round(head.centre - head.width / 2),
    top: head.top + underHat,
    width: head.width,
    height: head.height - underHat,
  });
  const skinBefore = skinTone(before, head);
  const skinAfter = skinTone(after, head);
  const hasOtherSkin = clothDeltaE(skinBefore, skinAfter) > OTHER_SKIN;
  if (alike >= SAME_FACE && !hasOtherSkin) {
    return { name: 'Face', ok: true };
  }
  if (alike < OTHER_FACE) {
    const note = 'The face is not yours any more. Do not judge the look by it.';
    return { name: 'Face', ok: false, note };
  }
  const note = hasOtherSkin
    ? `Your skin came out ${describeTone(skinAfter[0] - skinBefore[0])}.`
    : 'The face changed a little.';
  return { name: 'Face', ok: false, note };
}

function describeTone(lighter: number) {
  if (Math.abs(lighter) < 3) {
    return 'in another tone';
  }
  return lighter > 0 ? 'lighter' : 'darker';
}

/** From the person when there is one, else where a head usually is. */
function findHead({ width, height }: SmallPicture, person: Person | null): Head {
  const top = person?.box.y ?? Math.round(height * 0.06);
  const bodyHeight = person?.box.h ?? Math.round(height * 0.86);
  const headHeight = Math.round(bodyHeight * 0.135);
  let sum = 0;
  let count = 0;
  for (let y = top; person && y < top + headHeight; y++) {
    for (let x = 0; x < width; x++) {
      if (person.mask[y * width + x]) {
        sum += x;
        count++;
      }
    }
  }
  return {
    centre: count ? sum / count : width / 2,
    top,
    width: Math.round(headHeight * 0.72),
    height: headHeight,
  };
}

/** The middle of the face, away from hair and wall: some models lighten skin. */
function skinTone(picture: SmallPicture, { centre, top, width, height }: Head): Lab {
  const sums = [0, 0, 0];
  let count = 0;
  for (let y = top + Math.round(height * 0.45); y < top + height * 0.85; y++) {
    for (let x = Math.round(centre - width * 0.25); x < centre + width * 0.25; x++) {
      colourAt(picture, x, y).forEach((value, channel) => {
        sums[channel] += value;
      });
      count++;
    }
  }
  return sums.map(sum => sum / (count || 1)) as Lab;
}

interface Patch {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** A patch may have moved by this many pixels. */
const SLACK = 3;

/** How alike a patch is in both pictures, whatever its brightness: 1 is the same. */
function likeness(before: SmallPicture, after: SmallPicture, patch: Patch) {
  let best = -1;
  for (let moveY = -SLACK; moveY <= SLACK; moveY++) {
    for (let moveX = -SLACK; moveX <= SLACK; moveX++) {
      const alike = correlation(before, after, patch, moveX, moveY);
      // not Math.max: an even patch has no correlation, and that is not a number
      if (alike > best) {
        best = alike;
      }
    }
  }
  return best;
}

/** -1 as well when too much of the patch lies outside the picture. */
function correlation(
  before: SmallPicture,
  after: SmallPicture,
  { left, top, width, height }: Patch,
  moveX: number,
  moveY: number,
) {
  let count = 0;
  let sumBefore = 0;
  let sumAfter = 0;
  let squaresBefore = 0;
  let squaresAfter = 0;
  let products = 0;
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) {
      if (!isIn(before, x, y) || !isIn(after, x + moveX, y + moveY)) {
        continue;
      }
      const one = greyAt(before, x, y);
      const other = greyAt(after, x + moveX, y + moveY);
      count++;
      sumBefore += one;
      sumAfter += other;
      squaresBefore += one * one;
      squaresAfter += other * other;
      products += one * other;
    }
  }
  if (count < width * height * 0.6) {
    return -1;
  }
  const shared = products - (sumBefore * sumAfter) / count;
  const spreadBefore = squaresBefore - (sumBefore * sumBefore) / count;
  const spreadAfter = squaresAfter - (sumAfter * sumAfter) / count;
  return shared / Math.sqrt(spreadBefore * spreadAfter || 1);
}

const isIn = ({ width, height }: SmallPicture, x: number, y: number) =>
  x >= 0 && y >= 0 && x < width && y < height;

function greyAt({ data, width }: SmallPicture, x: number, y: number) {
  const i = (y * width + x) * 4;
  return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
}
