// Trousers, shorts and leggings, and the lower half of a jumpsuit.
import type { GarmentType } from '../../../../shared/types.ts';
import { shadeColour } from '../art/colour.ts';
import type { Landmarks } from './body.ts';
import type { DrawnGarment, GarmentInput } from './garment.ts';
import { stretchTo } from './garment.ts';
import {
  drawBothSides,
  drawButton,
  drawLine,
  drawPatch,
  drawWhole,
  mix,
  type Point,
  RIB_FILL,
} from './paths.ts';

// What lies on the cloth of trousers: waistband, pockets, creases and folds.

/** Stitching on trousers is a little finer than elsewhere. */
const FINE_STITCHES = '1 .6';

const drawLegDetails = (shape: LegShape): string =>
  [
    drawWaistband(shape),
    shape.isTight ? '' : drawCentreSeam(shape),
    drawFastening(shape),
    drawPockets(shape),
    shape.type === 'trousers' && !shape.isShort ? drawPressedCrease(shape) : '',
    drawHem(shape),
    shape.isTight ? '' : drawCrotchFold(shape),
    drawStackedCloth(shape),
    shape.isTightAtHips && !shape.isTight ? drawPulledHips(shape) : '',
  ].join('');

/** Jeans are stitched in orange, everything else in its own shade. */
const findThread = ({ type }: LegShape) =>
  type === 'jeans' ? { thread: '#d29a5c', opacity: 0.9 } : { thread: '#000', opacity: 0.3 };

function drawWaistband({ type, colour, top, waistHalf, hipHalf, isTight }: LegShape): string {
  if (type === 'jumpsuit') {
    return '';
  }
  const isRibbed = type === 'sweats';
  const band = drawWhole([
    [0, top - 0.9],
    [waistHalf, top, 1],
    [mix(waistHalf, hipHalf, 0.14), top - 3.8, 1],
    [0, top - 4.7],
  ]);
  const fill = shadeColour(colour, isRibbed || isTight ? -0.12 : 0.05);
  const ribbing = isRibbed ? `<path d="${band}" fill="${RIB_FILL}"/>` : '';
  return `<path d="${band}" fill="${fill}" stroke="#000" stroke-opacity=".38" stroke-width=".3"/>${ribbing}`;
}

function drawCentreSeam({ top, crotch }: LegShape): string {
  const seam: Point[] = [
    [0, top - 4.7],
    [0, crotch],
  ];
  return drawLine(seam, 0.4, 0.45);
}

function drawFastening(shape: LegShape): string {
  const { type } = shape;
  if (type === 'sweats' || type === 'shorts') {
    return drawCord(shape);
  }
  return shape.isTight || type === 'jumpsuit' ? '' : drawFly(shape);
}

function drawCord({ colour, top }: LegShape): string {
  const cord = shadeColour(colour, 0.5);
  const left: Point[] = [
    [-0.8, top - 3],
    [-1.6, top - 9],
    [-1, top - 14],
  ];
  const right: Point[] = [
    [0.8, top - 3],
    [1.8, top - 8],
    [1.3, top - 12],
  ];
  return drawLine(left, 0.7, 1, cord) + drawLine(right, 0.7, 1, cord);
}

/** Belt loops, a button and the stitching of the fly. */
function drawFly(shape: LegShape): string {
  const { type, colour, top, waistHalf, crotch } = shape;
  const { thread, opacity } = findThread(shape);
  const isJeans = type === 'jeans';
  const loopAt = (x: number): Point[] => [
    [x - 0.5, top + 0.3, 1],
    [x + 0.5, top + 0.3, 1],
    [x + 0.5, top - 4.6, 1],
    [x - 0.5, top - 4.6, 1],
  ];
  const loops = [waistHalf * 0.46, waistHalf * 0.86]
    .map(x => drawPatch(loopAt(x), shadeColour(colour, -0.04), 0.4))
    .join('');
  const stitching: Point[] = [
    [2.8, top - 5],
    [2.9, top - 14],
    [0, crotch + 3],
  ];
  return (
    drawBothSides(loops) +
    drawButton(0, top - 2.7, 0.8, isJeans ? '#b9824a' : shadeColour(colour, -0.4)) +
    drawLine(stitching, 0.24, opacity, thread, isJeans ? FINE_STITCHES : '')
  );
}

function drawPockets(shape: LegShape): string {
  const { type, top, waistHalf, hipHalf, isTight } = shape;
  if (isTight) {
    return '';
  }
  if (type !== 'jeans') {
    const slant: Point[] = [
      [waistHalf * 0.68, top - 4],
      [mix(waistHalf, hipHalf, 0.7), top - 15],
    ];
    return drawBothSides(drawLine(slant, 0.4, 0.4));
  }
  const { thread, opacity } = findThread(shape);
  const curve: Point[] = [
    [waistHalf * 0.52, top - 4.4],
    [waistHalf * 0.66, top - 9],
    [mix(waistHalf, hipHalf, 0.6), top - 10.5],
  ];
  const stitching: Point[] = [
    [waistHalf * 0.46, top - 4.6],
    [waistHalf * 0.62, top - 9.8],
    [mix(waistHalf, hipHalf, 0.62), top - 11.5],
  ];
  return drawBothSides(
    drawLine(curve, 0.3, 0.5) + drawLine(stitching, 0.24, opacity, thread, FINE_STITCHES),
  );
}

/** A lit line with a dark one beside it, down the front of each leg. */
function drawPressedCrease({ marks, top, waistHalf, kneeCentre, hemCentre, hem }: LegShape) {
  const lit: Point[] = [
    [waistHalf * 0.54, top - 5],
    [kneeCentre + 0.4, marks.knee],
    [hemCentre + 0.2, hem + 0.6],
  ];
  const dark: Point[] = [
    [waistHalf * 0.54 + 0.7, top - 5],
    [kneeCentre + 1, marks.knee],
    [hemCentre + 0.8, hem + 0.6],
  ];
  return drawBothSides(drawLine(lit, 0.8, 0.2, '#fff') + drawLine(dark, 0.35, 0.3));
}

/** Ribbed cuffs on sweatpants, a stitched hem on the rest. */
function drawHem(shape: LegShape): string {
  const { type, colour, hem, hemHalf, hemCentre, kneeHalf } = shape;
  if (type === 'sweats') {
    const cuffHalf = mix(hemHalf, kneeHalf, 0.1);
    const cuff: Point[] = [
      [hemCentre - cuffHalf, hem + 5.5, 1],
      [hemCentre + cuffHalf, hem + 5.5, 1],
      [hemCentre + hemHalf - 0.1, hem, 1],
      [hemCentre, hem - 0.4],
      [hemCentre - hemHalf + 0.1, hem, 1],
    ];
    return drawBothSides(
      drawPatch(cuff, shadeColour(colour, -0.14), 0.3) + drawPatch(cuff, RIB_FILL, 0),
    );
  }
  if (shape.isTight) {
    return '';
  }
  const { thread, opacity } = findThread(shape);
  const stitching: Point[] = [
    [hemCentre - hemHalf, hem + 2.4],
    [hemCentre, hem + 2],
    [hemCentre + hemHalf, hem + 2.4],
  ];
  return drawBothSides(drawLine(stitching, 0.24, opacity, thread, FINE_STITCHES));
}

function drawCrotchFold({ hipHalf, crotch }: LegShape): string {
  const fold: Point[] = [
    [0.8, crotch - 1],
    [hipHalf * 0.26, crotch - 0.2],
    [hipHalf * 0.48, crotch + 2.6],
  ];
  return drawBothSides(drawLine(fold, 0.5, 0.17));
}

/** Cloth stacks on the shoe when the legs are too long. */
function drawStackedCloth({ hem, hangsTo, hemCentre, hemHalf }: LegShape): string {
  const folds = Math.min(5, (hem - hangsTo - 2.2) / 1.3);
  let markup = '';
  for (let index = 0; index < folds; index++) {
    const up = index * 2.8;
    const fold: Point[] = [
      [hemCentre - hemHalf, hem + 4 + up],
      [hemCentre - 1, hem + 5.2 + up],
      [hemCentre + hemHalf, hem + 3.6 + up],
    ];
    markup += drawBothSides(drawLine(fold, 0.55, 0.28));
  }
  return markup;
}

function drawPulledHips({ hipHalf, crotch, marks }: LegShape): string {
  const lineAt = (up: number): Point[] => [
    [0.6, crotch + 5 + up],
    [hipHalf * 0.5, crotch + 7.4 + up],
    [hipHalf * 0.95, marks.hip + 3 + up],
  ];
  return [0, 4].map(up => drawBothSides(drawLine(lineAt(up), 0.4, 0.26))).join('');
}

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
