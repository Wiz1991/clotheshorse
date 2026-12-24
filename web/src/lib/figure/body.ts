import type { Body } from '../../../../shared/types.ts';
import { clamp, drawWhole, mix, type Point } from './paths.ts';

export type Department = 'men' | 'women' | 'any';
export type FullBody = Required<Omit<Body, 'refs'>>;

const STANDARD_BODIES: Record<Department, FullBody> = {
  women: { height: 166, chest: 91, waist: 75, hip: 100, shoulder: 39, arm: 57.5, inseam: 76 },
  men: { height: 178, chest: 98, waist: 84, hip: 99, shoulder: 45, arm: 63, inseam: 81 },
  any: { height: 172, chest: 95, waist: 80, hip: 100, shoulder: 42, arm: 60, inseam: 78 },
};

/** Fill in what has not been measured, in proportion to what has. */
export function completeBody(body: Body = {}, department: Department = 'any'): FullBody {
  const standard = STANDARD_BODIES[department] ?? STANDARD_BODIES.any;
  const girths = (['chest', 'waist', 'hip'] as const)
    .filter(key => body[key])
    .map(key => body[key]! / standard[key]);
  const girth = girths.length ? girths.reduce((sum, share) => sum + share, 0) / girths.length : 1;
  const height = (body.height ?? standard.height) / standard.height;
  return {
    height: body.height ?? standard.height,
    chest: body.chest ?? Math.round(standard.chest * girth),
    waist: body.waist ?? Math.round(standard.waist * girth),
    hip: body.hip ?? Math.round(standard.hip * girth),
    shoulder: body.shoulder ?? standard.shoulder * height * (1 + (girth - 1) * 0.4),
    arm: body.arm ?? standard.arm * height,
    inseam: body.inseam ?? standard.inseam * height,
  };
}

/** Where the parts of the body are on the drawing: heights from the floor, and half widths from the middle. */
export interface Landmarks {
  height: number;
  crotch: number;
  shoulder: number;
  neck: number;
  chin: number;
  armpit: number;
  chest: number;
  waist: number;
  hip: number;
  knee: number;
  calf: number;
  ankle: number;
  chestHalf: number;
  waistHalf: number;
  hipHalf: number;
  neckHalf: number;
  shoulderHalf: number;
  armLength: number;
  upperArm: number;
  elbow: number;
  wrist: number;
  /** Half the width of the torso, seen from the front, at a height. */
  torsoAt: (y: number) => number;
  /** Centre and half width of one leg at a height. */
  legAt: (y: number) => LegSection;
  /** A point along the arm: distance from the shoulder, and how far to the outside. */
  armAt: (distance: number, outwards?: number, corner?: 0 | 1) => Point;
}
interface LegSection {
  centre: number;
  half: number;
}

export function findLandmarks(body: FullBody): Landmarks {
  const { height, inseam: crotch } = body;
  const shoulder = Math.max(height * 0.818, crotch + 42);
  const upTorso = (share: number) => mix(crotch, shoulder, share);
  const marks = {
    height,
    crotch,
    shoulder,
    neck: shoulder + height * 0.024,
    chin: height * 0.872,
    armpit: upTorso(0.8),
    chest: upTorso(0.73),
    waist: upTorso(0.475),
    hip: upTorso(0.11),
    knee: height * 0.283,
    calf: height * 0.2,
    ankle: height * 0.046,
    chestHalf: body.chest * 0.163,
    waistHalf: body.waist * 0.171,
    hipHalf: body.hip * 0.176,
    neckHalf: clamp(body.chest * 0.061, 5, 7.6),
    shoulderHalf: body.shoulder / 2,
    armLength: body.arm,
    upperArm: body.chest * 0.05,
    elbow: body.chest * 0.042,
    wrist: Math.min(3.3, body.chest * 0.029),
  };
  return {
    ...marks,
    torsoAt: makeTorso(marks),
    legAt: makeLeg(marks, body.hip),
    armAt: makeArm(marks),
  };
}
type Measures = Omit<Landmarks, 'torsoAt' | 'legAt' | 'armAt'>;

function makeTorso(marks: Measures): Landmarks['torsoAt'] {
  const sections: [half: number, y: number][] = [
    [marks.chestHalf * 0.98, marks.armpit],
    [marks.chestHalf, marks.chest],
    [marks.waistHalf, marks.waist],
    [marks.hipHalf, marks.hip],
    [marks.hipHalf * 0.985, marks.crotch],
  ];
  return y => {
    if (y >= sections[0][1]) {
      return sections[0][0];
    }
    const lower = sections.findIndex(([, sectionY]) => y >= sectionY);
    if (lower < 0) {
      return sections[4][0];
    }
    const [upperHalf, upperY] = sections[lower - 1];
    const [lowerHalf, lowerY] = sections[lower];
    const share = (upperY - y) / (upperY - lowerY);
    return mix(upperHalf, lowerHalf, share * share * (3 - 2 * share)); // eased, so the waist is round
  };
}

function makeLeg(marks: Measures, hipGirth: number): Landmarks['legAt'] {
  const scale = (hipGirth / 99) ** 0.6;
  const sections: (LegSection & { y: number })[] = [
    { centre: marks.hipHalf * 0.5, half: marks.hipHalf * 0.475, y: marks.crotch - 3 },
    { centre: 9.2 * scale, half: 6 * scale, y: marks.knee + 5 },
    { centre: 9.3 * scale, half: 5.4 * scale, y: marks.knee - 3 },
    { centre: 9.8 * scale, half: 5.8 * scale, y: marks.calf },
    { centre: 10 * scale, half: 3.6, y: marks.ankle },
  ];
  return y => {
    if (y >= sections[0].y) {
      return sections[0];
    }
    const at = sections.findIndex(section => y >= section.y);
    if (at < 0) {
      return sections[4];
    }
    const upper = sections[at - 1];
    const lower = sections[at];
    const share = (upper.y - y) / (upper.y - lower.y);
    return {
      centre: mix(upper.centre, lower.centre, share),
      half: mix(upper.half, lower.half, share),
    };
  };
}

/** The arm hangs a little away from the body: just far enough to clear the chest and the hips. */
function makeArm(marks: Measures): Landmarks['armAt'] {
  const { armLength, elbow, wrist } = marks;
  const jointX = marks.shoulderHalf - 4;
  const jointY = marks.shoulder - 1;
  const clearOfChest = (marks.chestHalf + 1.2 + elbow - jointX) / (0.42 * armLength);
  const clearOfHips = (marks.hipHalf + 3 + wrist - jointX) / armLength;
  const angle = Math.asin(clamp(Math.max(clearOfChest, clearOfHips), 0.15, 0.45));
  return (distance, outwards = 0, corner) => [
    jointX + Math.sin(angle) * distance + Math.cos(angle) * outwards,
    jointY - Math.cos(angle) * distance + Math.sin(angle) * outwards,
    corner,
  ];
}

/** The right half of the body below the chin, from the neck over the arm and down the leg to the crotch. */
export function outlineBody(marks: Landmarks): Point[] {
  return [...outlineNeckAndArm(marks), ...outlineTorsoAndLeg(marks)];
}
/** How many points at the start of `outlineBody` belong to the neck. */
export const NECK_POINTS = 3;

function outlineNeckAndArm(marks: Landmarks): Point[] {
  const { armLength, upperArm, elbow, wrist, neckHalf, armAt } = marks;
  return [
    [0, marks.chin + 3],
    [neckHalf * 0.94, marks.chin + 2.5],
    [neckHalf * 0.96, marks.neck + 2],
    [neckHalf * 1.9, marks.shoulder + 2.6],
    [marks.shoulderHalf - 3, marks.shoulder + 0.5],
    armAt(6, upperArm - 0.2),
    armAt(armLength * 0.28, upperArm),
    armAt(armLength * 0.52, elbow),
    armAt(armLength * 0.68, elbow),
    armAt(armLength - 1, wrist),
    armAt(armLength + 5, 3.9),
    armAt(armLength + 11, 3.3),
    armAt(armLength + 17.5, 1.2),
    armAt(armLength + 18, -0.8),
    armAt(armLength + 12, -2.6),
    armAt(armLength + 8, -4.4),
    armAt(armLength + 3, -3.4),
    armAt(armLength - 1, -wrist),
    armAt(armLength * 0.7, -elbow * 0.98),
    armAt(armLength * 0.46, -elbow),
  ];
}

function outlineTorsoAndLeg(marks: Landmarks): Point[] {
  const aboveWaist = (marks.chest + marks.waist) / 2;
  const belowWaist = (marks.hip + marks.waist) / 2;
  const thighY = marks.crotch - 14;
  const thigh = marks.legAt(thighY);
  const knee = marks.legAt(marks.knee);
  const calf = marks.legAt(marks.calf);
  const ankle = marks.legAt(marks.ankle);
  return [
    [marks.chestHalf + 0.5, marks.armpit - 1, 1],
    [marks.chestHalf, marks.chest - 1],
    [marks.torsoAt(aboveWaist), aboveWaist],
    [marks.waistHalf, marks.waist],
    [marks.torsoAt(belowWaist) + 0.3, belowWaist],
    [marks.hipHalf, marks.hip],
    [thigh.centre + thigh.half + 0.8, thighY],
    [knee.centre + knee.half, marks.knee],
    [calf.centre + calf.half, marks.calf],
    [ankle.centre + ankle.half, marks.ankle + 2],
    [ankle.centre + 5.4, 2.4],
    [ankle.centre + 5.2, 0.2],
    [ankle.centre - 2.6, 0.2],
    [ankle.centre - 3.4, 2.6],
    [ankle.centre - ankle.half, marks.ankle + 2],
    [calf.centre - calf.half * 0.95, marks.calf],
    [knee.centre - knee.half, marks.knee],
    [thigh.centre - thigh.half, thighY],
    [0.5, marks.crotch - 3],
    [0, marks.crotch, 1],
  ];
}

export function drawHead({ chin, height }: Landmarks): string {
  const headHeight = height - chin;
  const half = height * 0.0425;
  return drawWhole([
    [0, height],
    [half * 0.72, height - headHeight * 0.1],
    [half, height - headHeight * 0.42],
    [half * 0.86, chin + headHeight * 0.26],
    [half * 0.42, chin + headHeight * 0.03],
    [0, chin],
  ]);
}
