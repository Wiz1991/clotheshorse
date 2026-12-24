// Height and build, from measurements.
import type { Body, Build, Settings } from '../types.ts';

export interface Shape {
  tall?: 'short' | 'average' | 'tall';
  build?: Build;
  legs?: 'short' | 'average' | 'long';
  line?: 'v' | 'straight' | 'hourglass' | 'hips';
}
/** Below the first is short, above the second is tall, in cm. */
const AVERAGE_HEIGHT: Record<Settings['dept'], [number, number]> = {
  women: [160, 173],
  men: [171, 186],
  any: [165, 181],
};
function tallness(height: number, dept: Settings['dept']): Shape['tall'] {
  const [lowest, highest] = AVERAGE_HEIGHT[dept] ?? AVERAGE_HEIGHT.any;
  if (height < lowest) {
    return 'short';
  }
  return height > highest ? 'tall' : 'average';
}
function legLength(height: number, inseam: number): Shape['legs'] {
  const share = inseam / height;
  if (share < 0.435) {
    return 'short';
  }
  return share > 0.487 ? 'long' : 'average';
}
function buildOf(height: number, waist: number, chest?: number): Build {
  const share = waist / height;
  if (share > 0.57) {
    return 'full';
  }
  if (share > 0.505) {
    return 'broad';
  }
  if (chest && chest - waist >= 20 && chest / height > 0.545) {
    return 'athletic';
  }
  return share < 0.435 ? 'slim' : 'average';
}
function lineOf(chest: number, waist: number, hip: number): Shape['line'] {
  const widerAbove = chest - hip;
  if (Math.min(chest, hip) - waist >= 20 && Math.abs(widerAbove) < 8) {
    return 'hourglass';
  }
  if (widerAbove >= 4 && chest - waist >= 16) {
    return 'v';
  }
  return widerAbove <= -8 ? 'hips' : 'straight';
}

/** Only what the numbers clearly say. Anything near the middle is called average. */
export function shapeOf({ body, look, dept }: Pick<Settings, 'body' | 'look' | 'dept'>): Shape {
  const { height, inseam, waist, chest, hip }: Body = body ?? {};
  const shape: Shape = {};
  if (height) {
    shape.tall = tallness(height, dept);
  }
  if (height && inseam) {
    shape.legs = legLength(height, inseam);
  }
  if (height && waist) {
    shape.build = buildOf(height, waist, chest);
  }
  if (chest && waist && hip) {
    shape.line = lineOf(chest, waist, hip);
  }
  // measurements say more than a photo, and the person more than both
  const isOnlyFromPhoto = look?.src?.build === 'photo';
  if (look?.build && !(shape.build && isOnlyFromPhoto)) {
    shape.build = look.build;
  }
  return shape;
}
