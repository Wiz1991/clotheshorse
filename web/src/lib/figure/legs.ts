// Trousers, shorts and leggings, and the lower half of a jumpsuit.
import type { GarmentType } from '../../../../shared/types.ts';
import type { Landmarks } from './body.ts';
import type { DrawnGarment, GarmentInput } from './garment.ts';
import { stretchTo } from './garment.ts';
import { drawLegDetails } from './leg-details.ts';
import { drawWhole, mix, type Point } from './paths.ts';

export interface LegShape {
  type: GarmentType;
  marks: Landmarks;
  colour: string;
  isShort: boolean;
  /** leggings: no pockets, no fly, no spare cloth */
  isTight: boolean;
  isTightAtHips: boolean;
  top: number;
  crotch: number;
  /** where the hem would hang, which may be below the floor */
  hangsTo: number;
  /** where the hem is drawn */
  hem: number;
  waistHalf: number;
  hipHalf: number;
  hemHalf: number;
  hemCentre: number;
  kneeHalf: number;
  kneeCentre: number;
}

export function drawLegs(input: GarmentInput): DrawnGarment {
  const shape = shapeLegs(input);
  const { waistHalf, hipHalf, hemHalf, hemCentre, hem, top, marks } = shape;
  return {
    cloth: [drawWhole(outlineLeg(shape))],
    details: drawLegDetails(shape),
    notes: {
      Waist: [waistHalf, top - 1.5],
      Hips: [hipHalf, marks.hip],
      Leg: [hemCentre + hemHalf, Math.max(2, hem)],
    },
  };
}

function shapeLegs({ item, fit, body, marks, colour }: GarmentInput): LegShape {
  const { type } = item;
  const isShort = fit.inseam < 40;
  const isTight = type === 'leggings';
  const crotch = marks.crotch - 0.8;
  const top =
    type === 'jumpsuit' ? marks.waist - 1.4 : Math.min(crotch + fit.rise - 3.5, marks.waist + 5);
  const hangsTo = crotch + 0.8 - fit.inseam + (isShort ? 0 : 2.2);
  const hem = Math.max(isShort ? 0.7 : 4.2, hangsTo);
  const hipHalf = stretchTo(marks.hipHalf, fit.hip, body.hip) + 0.2;

  const bodyAtHem = marks.legAt(hem);
  const bodyAtKnee = marks.legAt(marks.knee);
  const looseHem = isShort
    ? Math.max(bodyAtHem.half + 0.4, fit.hem * 0.345)
    : Math.max(bodyAtHem.half + 0.5, fit.hem * 0.4);
  const hemHalf = isTight ? bodyAtHem.half + 0.15 : looseHem;
  const kneeHalf = isTight
    ? bodyAtKnee.half + 0.15
    : Math.max(bodyAtKnee.half + 0.5, mix(hipHalf * 0.49, hemHalf, 0.62));
  return {
    type,
    marks,
    colour,
    isShort,
    isTight,
    isTightAtHips: fit.hip / body.hip < 1.01,
    top,
    crotch,
    hangsTo,
    hem,
    waistHalf: stretchTo(marks.torsoAt(top), fit.waist, body.waist) + 0.35,
    hipHalf,
    hemHalf,
    hemCentre: Math.max(bodyAtHem.centre, hemHalf + 0.5),
    kneeHalf,
    kneeCentre: Math.max(bodyAtKnee.centre, kneeHalf + 0.4),
  };
}

/** The right leg, from the middle of the waist down the outside and up the inside to the crotch. */
function outlineLeg(shape: LegShape): Point[] {
  const { marks, isShort, top, crotch, hem, waistHalf, hipHalf } = shape;
  const { hemHalf, hemCentre, kneeHalf, kneeCentre } = shape;
  const seatY = marks.hip + 8;
  const outerKnee: Point = [kneeCentre + kneeHalf, marks.knee];
  const innerKnee: Point = [kneeCentre - kneeHalf, marks.knee];
  return [
    [0, top - 0.9],
    [waistHalf, top, 1],
    [Math.max(mix(waistHalf, hipHalf, 0.66), marks.torsoAt(seatY) + 0.2), seatY],
    [hipHalf, marks.hip],
    [hipHalf - 0.1, crotch - 3],
    ...(isShort ? [] : [outerKnee]),
    [hemCentre + hemHalf, hem + (isShort ? 0.1 : 0.9), isShort ? 1 : 0],
    [hemCentre + hemHalf - 0.1, hem, 1],
    [hemCentre, hem - 0.4],
    [hemCentre - hemHalf + 0.1, hem, 1],
    ...(isShort ? [] : [innerKnee]),
    [0.7, crotch - (isShort ? 3 : 8)],
    [0, crotch, 1],
  ];
}
