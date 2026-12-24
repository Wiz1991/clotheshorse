// The outline of everything worn on the upper body, worked out from its measurements.
import { slot } from '../../../../shared/logic.ts';
import type { GarmentType } from '../../../../shared/types.ts';
import type { Landmarks } from './body.ts';
import { type GarmentInput, isShortLimb, makeShades, type Shades, stretchTo } from './garment.ts';
import { clamp, mix, type Point } from './paths.ts';
import { findSeam, type Sleeves, shapeSleeves } from './sleeves.ts';

export interface UpperShape {
  type: GarmentType;
  marks: Landmarks;
  shades: Shades;
  isOpen: boolean;
  isBare: boolean;
  isShortSleeved: boolean;
  /** width of the chest against that of the body: 1 is skin-tight */
  looseness: number;
  chestHalf: number;
  waistHalf: number;
  hipHalf: number;
  hemHalf: number;
  /** height of the shoulder at the neck */
  top: number;
  armpit: number;
  hem: number;
  /** where the shoulder seam ends */
  seam: Point;
  neckHalf: number;
  /** height of the lowest point of the neckline */
  neckline: number;
  /** the right half of the neckline, from the middle outwards */
  neck: Point[];
  /** the right side, from the shoulder to the hem */
  side: Point[];
  sleeves: Sleeves | null;
  /** half the gap between the fronts of an open garment */
  gapAt: (y: number) => number;
}

/** The markup for what lies on the cloth, and for what is behind the body. */
export interface UpperDetails {
  details: string;
  back?: string;
}

/** How far the cloth stands off the body, more for what is worn on top. */
function findLayer(type: GarmentType): number {
  const worn = slot({ type });
  if (worn === 'outer') {
    return 1.3;
  }
  return worn === 'mid' ? 0.6 : 0;
}

// widths as a share of the chest
const WAIST_SHARE: Partial<Record<GarmentType, number>> = { blazer: 0.93, coat: 0.965 };
const HIP_SHARE: Partial<Record<GarmentType, number>> = { blazer: 0.98, coat: 1.02 };
const HEM_SHARE: Partial<Record<GarmentType, number>> = {
  jacket: 0.95,
  knit: 0.95,
  hoodie: 0.95,
  coat: 1.09,
};
const CUFF_HALVES: Partial<Record<GarmentType, number>> = {
  coat: 6.2,
  jacket: 6.2,
  shell: 6.2,
  blazer: 5.4,
  overshirt: 5,
  shirt: 4.5,
};
const NECK_DROPS: Partial<Record<GarmentType, number>> = {
  shirt: 6.5,
  polo: 6.5,
  overshirt: 8,
  dress: 9,
  jumpsuit: 14,
  roll: 2.4,
};
const V_NECKED: GarmentType[] = ['blazer', 'coat', 'cardigan', 'shirt', 'jumpsuit'];

export function shapeUpper(input: GarmentInput): UpperShape {
  const { fit, body, marks, isOpen } = input;
  const { type } = input.item;
  const layer = findLayer(type);
  const isBare = fit.sleeve < 4;
  const looseness = (fit.chest * 2) / body.chest;
  const chestHalf = marks.chestHalf * Math.max(0.985, looseness) + layer * 0.5;
  const top = marks.neck + 0.4 + layer * 0.4;
  const armpit = marks.armpit - 1.2 - layer - Math.max(0, looseness - 1) * 13;
  const hem = Math.max(1, type === 'jumpsuit' ? marks.waist - 2 : top - fit.length);
  const upperArm = marks.upperArm * (1 + (looseness - 1) * 0.55) + 1 + layer;
  const seam = findSeam({ marks, upperArm, layer }, findDrop(input, isBare));
  const widths = findWidths(input, chestHalf, hem);
  const neck = shapeNeck(type, marks, top);
  const armhole = { marks, seam, chestHalf, armpit, upperArm, layer };
  return {
    type,
    marks,
    shades: makeShades(input.colour),
    isOpen,
    isBare,
    isShortSleeved: isShortLimb(fit.sleeve),
    looseness,
    chestHalf,
    ...widths,
    top,
    armpit,
    hem,
    seam,
    ...neck,
    side: shapeSide({ type, marks, isBare, seam, chestHalf, armpit, hem, ...widths }),
    sleeves: isBare ? null : shapeSleeves(armhole, fit, CUFF_HALVES[type] ?? 4.1),
    gapAt: y => mix(3.4, 6.2, clamp((top - y) / Math.max(20, top - hem), 0, 1)),
  };
}

/** How far the shoulder seam hangs past the bone; below 0 it stops short of it. */
function findDrop({ item, fit, marks }: GarmentInput, isBare: boolean): number {
  const drop = fit.shoulder / 2 - marks.shoulderHalf;
  if (!isBare) {
    return drop;
  }
  return Math.min(drop, item.type === 'dress' ? -3.5 : 1);
}

function findWidths({ item, fit, body, marks }: GarmentInput, chestHalf: number, hem: number) {
  const { type } = item;
  /** Never narrower than the body under it. */
  const cover = (y: number, half: number) =>
    Math.max(half, marks.torsoAt(Math.max(y, marks.crotch)) + 0.35);

  const isOnePiece = type === 'dress' || type === 'jumpsuit';
  const waistHalf = cover(
    marks.waist,
    isOnePiece
      ? stretchTo(marks.waistHalf, fit.waist, body.waist)
      : chestHalf * (WAIST_SHARE[type] ?? 0.985),
  );
  const hipHalf = cover(
    marks.hip,
    type === 'dress'
      ? stretchTo(marks.hipHalf, fit.hip, body.hip)
      : chestHalf * (HIP_SHARE[type] ?? 0.985),
  );
  let hemHalf = cover(hem, chestHalf * (HEM_SHARE[type] ?? 1));
  if (type === 'jumpsuit') {
    hemHalf = waistHalf + 0.3;
  } else if (type === 'dress') {
    hemHalf = Math.max(hem > marks.hip ? hipHalf : fit.hem * 0.47, cover(hem, 0));
  }
  return { waistHalf, hipHalf, hemHalf };
}

type SideInput = Pick<
  UpperShape,
  | 'type'
  | 'marks'
  | 'isBare'
  | 'seam'
  | 'chestHalf'
  | 'waistHalf'
  | 'hipHalf'
  | 'hemHalf'
  | 'armpit'
  | 'hem'
>;
function shapeSide(shape: SideInput): Point[] {
  const { type, marks, seam, armpit, hem, hemHalf } = shape;
  const [seamX, seamY] = seam;
  const side: Point[] = [
    [seamX, seamY, 1],
    [seamX - (shape.isBare ? 1.4 : 2.1), mix(seamY, armpit, 0.55)],
    [shape.chestHalf, armpit, 1],
  ];
  if (hem < marks.waist - 3 || type === 'jumpsuit') {
    side.push([shape.waistHalf, marks.waist]);
  }
  if (hem < marks.hip - 3) {
    side.push([shape.hipHalf, marks.hip]);
  }
  side.push([hemHalf, hem + 1, type === 'dress' ? 1 : 0], [hemHalf - 0.15, hem, 1]);
  return side;
}

function shapeNeck(type: GarmentType, marks: Landmarks, top: number) {
  const drop = findNeckDrop(type, marks, top);
  const neckHalf = findNeckHalf(type, marks);
  const neckline = top - drop;
  const neck: Point[] = V_NECKED.includes(type)
    ? [
        [0, neckline, 1],
        [neckHalf * 0.74, top - drop * 0.4],
        [neckHalf, top, 1],
      ]
    : [
        [0, neckline],
        [neckHalf * 0.66, top - drop * 0.74],
        [neckHalf, top, 1],
      ];
  return { neck, neckHalf, neckline };
}

function findNeckDrop(type: GarmentType, marks: Landmarks, top: number): number {
  if (type === 'coat') {
    return top - (marks.waist + 8);
  }
  if (type === 'blazer' || type === 'cardigan') {
    return top - (marks.waist + 3);
  }
  return NECK_DROPS[type] ?? 5.2;
}

function findNeckHalf(type: GarmentType, marks: Landmarks): number {
  if (type === 'roll') {
    return marks.neckHalf + 0.8;
  }
  return type === 'dress' ? 9.5 : 7.9;
}
