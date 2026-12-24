// What is said while somebody stands in front of the camera, and about the photo afterwards.
import { type Bounds, type Fault, standing } from '../../../../shared/pose.ts';
import type { Px } from '../photo/pixels.ts';
import { type Kind, POSES } from './outlines.ts';

export type Hint =
  | 'Step in'
  | 'Step back'
  | 'Come closer'
  | 'Move left'
  | 'Move right'
  | 'Tilt up'
  | 'Tilt down'
  | 'More light'
  | 'Less light'
  | 'Straighten phone';

/** Compare the person with the outline. `fits` is only said when somebody was really found inside it; null when nothing can be told, as in a lively room or for the face. Left and right are the person's own. */
export function findPlaceHint(picture: Px, kind: Kind): Hint | 'fits' | null {
  if (kind === 'face') {
    return null;
  }
  const seen = standing(picture.data, picture.width, picture.height);
  if (seen.k === 'nobody') {
    return 'Step in';
  }
  if (seen.k !== 'person') {
    return null;
  }
  return findHeightHint(picture, kind, seen.b) ?? findSideHint(picture, kind, seen.b);
}

function findHeightHint(picture: Px, kind: Kind, person: Bounds): Hint | null {
  const [, outlineTop, , outlineBottom] = POSES[kind].box;
  const top = person.y / picture.height;
  const bottom = (person.y + person.h) / picture.height;
  const relativeHeight = (bottom - top) / ((outlineBottom - outlineTop) / 300);
  const isCutAtTop = person.y <= 1;
  const isCutAtBottom = person.y + person.h >= picture.height - 1;

  if (isCutAtTop && !isCutAtBottom && bottom < 0.85) {
    return 'Tilt up';
  }
  if (isCutAtBottom && !isCutAtTop && top > 0.18) {
    return 'Tilt down';
  }
  if (isCutAtTop || isCutAtBottom || relativeHeight > 1.13) {
    return 'Step back';
  }
  return relativeHeight < 0.82 ? 'Come closer' : null;
}

function findSideHint(picture: Px, kind: Kind, person: Bounds): Hint | 'fits' | null {
  // too wide for one person: furniture is in it, so its middle says nothing
  if (person.w > person.h * 0.75) {
    return null;
  }
  const [outlineLeft, , outlineRight] = POSES[kind].box;
  const offset = (person.x + person.w / 2) / picture.width - (outlineLeft + outlineRight) / 400;
  if (offset < -0.09) {
    return 'Move left';
  }
  return offset > 0.09 ? 'Move right' : 'fits';
}

/** The same limits the server has for a finished photo. */
export function findLightHint({ data, width, height }: Px): 'More light' | 'Less light' | null {
  const count = width * height;
  let sum = 0;
  let dark = 0;
  let burnt = 0;
  for (let at = 0; at < count * 4; at += 4) {
    const brightness = 0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2];
    sum += brightness;
    if (brightness < 22) {
      dark++;
    }
    if (brightness > 252) {
      burnt++;
    }
  }
  if (sum / count < 52 || dark / count > 0.55) {
    return 'More light';
  }
  return burnt / count > 0.4 ? 'Less light' : null;
}

const RADIANS = Math.PI / 180;
/** Is the phone held crooked? From the angles of `deviceorientation`; any side may be up. Leaning back against something is fine up to 25 degrees. */
export function isTilted(beta: number, gamma: number): boolean {
  const x = Math.cos(beta * RADIANS) * Math.sin(gamma * RADIANS);
  const y = Math.sin(beta * RADIANS);
  const z = Math.cos(beta * RADIANS) * Math.cos(gamma * RADIANS);
  if (Math.abs(z) > Math.sin(25 * RADIANS)) {
    return true;
  }
  const angle = Math.atan2(x, y) / RADIANS;
  const offUpright = Math.abs(angle - Math.round(angle / 90) * 90);
  return offUpright > 6;
}

/** First what to do about it in front of the camera, then what it is called under a photo. */
export const FAULT: Record<Fault, [string, string]> = {
  small: ['Use a better camera', 'Too small'],
  upright: ['Hold phone upright', 'Not upright'],
  dark: ['More light', 'Too dark'],
  bright: ['Less light', 'Too bright'],
  blur: ['Stand still', 'Blurred'],
  nobody: ['Step in', 'Nobody found'],
  far: ['Come closer', 'Too far away'],
  head: ['Step back', 'Head cut off'],
  feet: ['Step back', 'Feet cut off'],
};
