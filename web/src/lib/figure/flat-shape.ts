// The outline of a garment laid flat, in centimetres with y going down from its top edge, and where each measurement is taken.
import { slot } from '../../../../shared/logic.ts';
import type { GarmentType } from '../../../../shared/types.ts';
import type { FlatKey } from './flat-parts.ts';
import { drawWhole, mix, type Point } from './paths.ts';
import type { FullFit } from './typical-fit.ts';

type Dimensions = Partial<Record<FlatKey, [from: Point, to: Point]>>;
export interface FlatShape {
  path: string;
  height: number;
  half: number;
  dimensions: Dimensions;
}

export function shapeFlatGarment(type: GarmentType, fit: FullFit): FlatShape {
  if (type === 'skirt') {
    return shapeSkirt(fit);
  }
  if (slot({ type }) === 'bottom') {
    return shapeTrousers(fit);
  }
  const upper = shapeUpperPart(fit);
  if (type === 'jumpsuit') {
    return shapeJumpsuit(fit, upper);
  }
  return type === 'dress' ? shapeDress(fit, upper) : shapeTop(type, fit, upper);
}

/** A measurement straight across the garment. */
const across = (half: number, y: number): [Point, Point] => [
  [-half, y],
  [half, y],
];

function shapeSkirt(fit: FullFit): FlatShape {
  const waistHalf = fit.waist / 4;
  const hipHalf = fit.hip / 4;
  const hemHalf = fit.hem / 2;
  return {
    path: drawWhole([
      [0, 1],
      [waistHalf, 0, 1],
      [hipHalf, 20],
      [hemHalf, fit.length, 1],
      [0, fit.length + 1.4],
    ]),
    height: fit.length,
    half: Math.max(hemHalf, hipHalf),
    dimensions: {
      waist: across(waistHalf, 0),
      hip: across(hipHalf, 20),
      length: [
        [0, 0],
        [0, fit.length],
      ],
      hem: across(hemHalf, fit.length),
    },
  };
}

function shapeTrousers(fit: FullFit): FlatShape {
  const legs = shapeLegPart(fit, 0);
  return {
    path: drawWhole([[0, 1], ...legs.outline]),
    height: fit.rise + fit.inseam,
    half: Math.max(fit.hip / 4, fit.hem + 4),
    dimensions: legs.dimensions,
  };
}

/** The right half from the waist down. */
function shapeLegPart(fit: FullFit, waistY: number) {
  const waistHalf = fit.waist / 4;
  const hipHalf = fit.hip / 4;
  const crotch = waistY + fit.rise;
  const end = crotch + fit.inseam;
  const innerX = 1.2 + hipHalf * 0.12;
  const outerX = innerX + fit.hem;
  const knee: Point = [mix(hipHalf, outerX, 0.55), crotch + fit.inseam * 0.45];
  const outline: Point[] = [
    [waistHalf, waistY, 1],
    [hipHalf - 0.3, crotch - 12],
    [hipHalf, crotch - 3],
    ...(fit.inseam > 40 ? [knee] : []),
    [outerX, end, 1],
    [innerX, end, 1],
    [0, crotch, 1],
  ];
  const dimensions: Dimensions = {
    waist: across(waistHalf, waistY),
    hip: across(hipHalf, crotch - 7),
    rise: [
      [0, waistY],
      [0, crotch],
    ],
    inseam: [
      [0, crotch],
      [innerX, end],
    ],
    hem: [
      [innerX, end],
      [outerX, end],
    ],
  };
  return { outline, dimensions };
}

interface UpperPart {
  /** from the middle of the neck over the sleeve to the armpit */
  outline: Point[];
  dimensions: Dimensions;
  /** how far the sleeve reaches */
  reach: number;
  chestHalf: number;
}

const SHOULDER_Y = 4.5;

function shapeUpperPart(fit: FullFit): UpperPart {
  const shoulderHalf = fit.shoulder / 2;
  const chestHalf = fit.chest / 2;
  const armpit = 22 + chestHalf * 0.12;
  const isLong = fit.sleeve > 40;
  const hasSleeve = fit.sleeve > 4;
  const angle = isLong ? 0.4 : 0.95;
  const cuff = isLong ? 5.5 : 9;
  const endX = shoulderHalf + Math.sin(angle) * fit.sleeve;
  const endY = SHOULDER_Y + Math.cos(angle) * fit.sleeve;
  const sleeve: Point[] = [
    [endX + Math.cos(angle) * cuff * 0.35, endY - Math.sin(angle) * cuff * 0.35, 1],
    [endX - Math.cos(angle) * cuff * 1.65, endY + Math.sin(angle) * cuff * 1.65, 1],
  ];
  const bareArmhole: Point = [shoulderHalf - 3, mix(SHOULDER_Y, armpit, 0.6)];
  const dimensions: Dimensions = {
    chest: across(chestHalf, armpit),
    shoulder: across(shoulderHalf, SHOULDER_Y),
  };
  if (hasSleeve) {
    dimensions.sleeve = [
      [shoulderHalf, SHOULDER_Y],
      [endX, endY],
    ];
  }
  return {
    outline: [
      [0, 8],
      [5.5, 5.4],
      [8, 0, 1],
      [shoulderHalf, SHOULDER_Y, 1],
      ...(hasSleeve ? sleeve : [bareArmhole]),
      [chestHalf, armpit, 1],
    ],
    dimensions,
    reach: endX + 3,
    chestHalf,
  };
}

function shapeJumpsuit(fit: FullFit, upper: UpperPart): FlatShape {
  const waistY = 44;
  const legs = shapeLegPart(fit, waistY);
  const { rise: _notMeasured, ...legDimensions } = legs.dimensions;
  return {
    path: drawWhole([...upper.outline, ...legs.outline]),
    height: waistY + fit.rise + fit.inseam,
    half: Math.max(upper.reach, fit.hem + 4),
    dimensions: { ...upper.dimensions, ...legDimensions },
  };
}

/** Beside the neck, straight down to the hem. */
const lengthOf = (fit: FullFit): [Point, Point] => [
  [8, 0],
  [8, fit.length],
];

function shapeDress(fit: FullFit, upper: UpperPart): FlatShape {
  const waistHalf = fit.waist / 4;
  const hipHalf = fit.hip / 4;
  const hemHalf = Math.max(fit.hem / 2, hipHalf);
  const hips: Point = [hipHalf, 63];
  return {
    path: drawWhole([
      ...upper.outline,
      [waistHalf, 42],
      ...(fit.length > 66 ? [hips] : []),
      [hemHalf, fit.length, 1],
      [0, fit.length + 1.4],
    ]),
    height: fit.length,
    half: Math.max(upper.reach, hemHalf),
    dimensions: {
      ...upper.dimensions,
      length: lengthOf(fit),
      waist: across(waistHalf, 42),
      hip: across(hipHalf, 63),
      hem: across(hemHalf, fit.length),
    },
  };
}

function shapeTop(type: GarmentType, fit: FullFit, upper: UpperPart): FlatShape {
  const { chestHalf } = upper;
  return {
    path: drawWhole([
      ...upper.outline,
      [chestHalf - (type === 'blazer' ? 1.5 : 0), 44],
      [chestHalf, fit.length, 1],
      [0, fit.length + 0.8],
    ]),
    height: fit.length,
    half: Math.max(upper.reach, chestHalf),
    dimensions: { ...upper.dimensions, length: lengthOf(fit) },
  };
}
