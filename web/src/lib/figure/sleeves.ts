import type { Landmarks } from './body.ts';
import { isShortLimb } from './garment.ts';
import { clamp, drawPath, mirror, mix, type Point } from './paths.ts';
import type { FullFit } from './typical-fit.ts';

/** The part of an upper garment that its sleeves are joined to. */
export interface Armhole {
  marks: Landmarks;
  seam: Point;
  chestHalf: number;
  armpit: number;
  /** half the width of the sleeve at the top */
  upperArm: number;
  /** how far the cloth stands off, more for what is worn on top */
  layer: number;
}
export interface Sleeves {
  length: number;
  /** half the width at the wrist */
  endHalf: number;
  paths: string[];
  cuffAt: (depth: number) => { outline: Point[]; line: Point[] };
}

/** Where a shoulder seam lands: on the bone, inside it, or down the arm along its curve. */
export function findSeam(
  { marks, upperArm, layer }: Pick<Armhole, 'marks' | 'upperArm' | 'layer'>,
  drop: number,
  furtherDown = 0,
): Point {
  const boneY = marks.shoulder + 0.9 + layer * 0.5;
  if (drop < 0 && !furtherDown) {
    return [marks.shoulderHalf + drop, boneY - drop * 0.28];
  }
  const [endX, endY] = marks.armAt(9, upperArm + 0.3);
  const boneX = marks.shoulderHalf;
  const bendX = mix(boneX, endX, 0.8);
  const bendY = boneY - 0.8;
  const share = clamp(mix(Math.max(0, drop) / 11, 1, furtherDown), 0, 1);
  return [
    mix(mix(boneX, bendX, share), mix(bendX, endX, share), share),
    mix(mix(boneY, bendY, share), mix(bendY, endY, share), share),
  ];
}

export function shapeSleeves(armhole: Armhole, fit: FullFit, cuffHalf: number): Sleeves {
  const { marks, seam, chestHalf, armpit, upperArm } = armhole;
  const { armAt } = marks;
  const [seamX, seamY] = seam;
  const drop = fit.shoulder / 2 - marks.shoulderHalf;
  const length = fit.sleeve + Math.max(-3, drop);
  const isShort = isShortLimb(fit.sleeve);
  const middleHalf = isShort ? upperArm : mix(upperArm, cuffHalf, 0.55);
  const endHalf = isShort ? upperArm * 1.02 : cuffHalf;
  const outline: Point[] = [
    [seamX - 5, seamY - 0.4],
    [seamX, seamY],
    ...(drop < 0 ? [findSeam(armhole, 0)] : []),
    findSeam(armhole, drop, 0.5),
    armAt(Math.min(9, length * 0.5), upperArm + 0.3),
    armAt(length * 0.55, middleHalf + 0.2),
    armAt(length, endHalf, 1),
    armAt(length + 0.5, 0),
    armAt(length, -endHalf, 1),
    armAt(length * 0.6, -middleHalf),
    [chestHalf + 0.4, armpit - 2.5],
    [chestHalf - 4, armpit + 6],
  ];
  const cuffAt = (depth: number) => {
    const top = length - depth;
    const half = mix(endHalf, middleHalf, depth / Math.max(10, length * 0.45));
    return {
      outline: [
        armAt(top, half + 0.1, 1),
        armAt(length, endHalf, 1),
        armAt(length + 0.5, 0),
        armAt(length, -endHalf, 1),
        armAt(top, -half - 0.1, 1),
      ],
      line: [armAt(top, half), armAt(top + 0.4, 0), armAt(top, -half)],
    };
  };
  return { length, endHalf, paths: [drawPath(outline), drawPath(mirror(outline))], cuffAt };
}
