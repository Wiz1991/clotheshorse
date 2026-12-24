// The body and sleeves that most tops share, worked out from a few points of their left half.
import type { Fold, Panel } from '../layer.ts';
import { closeHalf, format, mirrorPath, WIDTH } from '../paths.ts';

export interface Cut {
  /** half the width of the neck */
  neckHalf: number;
  /** height of the shoulder at the neck */
  neckY: number;
  /** the front neckline */
  frontY: number;
  shoulderX: number;
  shoulderY: number;
  armpitX: number;
  armpitY: number;
  hemX: number;
  hemY: number;
  /** the hem hangs a little lower in the middle */
  hemMiddleY: number;
}
export const TEE: Cut = {
  neckHalf: 40,
  neckY: 62,
  frontY: 100,
  shoulderX: 102,
  shoulderY: 85,
  armpitX: 87,
  armpitY: 184,
  hemX: 88,
  hemY: 420,
  hemMiddleY: 427,
};
export const LONG_SLEEVED: Cut = {
  neckHalf: 40,
  neckY: 56,
  frontY: 96,
  shoulderX: 107,
  shoulderY: 79,
  armpitX: 95,
  armpitY: 180,
  hemX: 95,
  hemY: 418,
  hemMiddleY: 426,
};

/** The body of a top. `neckline` and `hem` replace the round neck and the plain hem. */
export function shapeTorso(cut: Cut, neckline = shapeRoundNeck(cut), hem = shapeHem(cut)): string {
  const { neckHalf, neckY, shoulderX, shoulderY, armpitX, armpitY, hemX, hemY } = cut;
  const sideLength = hemY - armpitY;
  const shoulder = `Q${(200 - neckHalf + shoulderX) / 2} ${(neckY + shoulderY) / 2 - 1.5} ${shoulderX} ${shoulderY}`;
  const armhole = `C${shoulderX + 6} ${shoulderY + 34} ${armpitX + 13} ${armpitY - 44} ${armpitX} ${armpitY}`;
  const side = `C${armpitX + 5} ${format(armpitY + sideLength * 0.3)} ${hemX + 4} ${format(armpitY + sideLength * 0.62)} ${hemX} ${hemY}`;
  return closeHalf(neckline + shoulder + armhole + side + hem);
}

const shapeRoundNeck = ({ neckHalf, neckY, frontY }: Cut) =>
  `M200 ${frontY}C${200 - neckHalf * 0.55} ${frontY} ${200 - neckHalf} ${neckY + (frontY - neckY) * 0.6} ${200 - neckHalf} ${neckY}`;

const shapeHem = ({ hemX, hemMiddleY }: Cut) =>
  `Q${(hemX + 200) / 2} ${hemMiddleY} 200 ${hemMiddleY}`;

/** The two corners of a cuff. */
interface CuffCorners {
  outer: [x: number, y: number];
  inner: [x: number, y: number];
  /** how far the sleeve puffs out */
  fullness?: number;
}

const closeIntoArmhole = ({ armpitX, armpitY, shoulderX, shoulderY }: Cut) =>
  `C${armpitX + 13} ${armpitY - 44} ${shoulderX + 6} ${shoulderY + 34} ${shoulderX + 1} ${shoulderY - 0.5}Z`;

/** Long sleeve hanging beside the body. */
export function shapeSleeve(cut: Cut, corners: Partial<CuffCorners> = {}): string {
  const { shoulderX, shoulderY, armpitX, armpitY } = cut;
  const { outer = [26, 398], inner = [68, 408], fullness = 0 } = corners;
  const [outerX, outerY] = outer;
  const [innerX, innerY] = inner;
  const upper = `C${shoulderX - 19} ${shoulderY + 10} ${armpitX - 32 - fullness} ${armpitY - 62} ${armpitX - 44 - fullness} ${armpitY + 16}`;
  const lower = `C${armpitX - 55 - fullness} ${armpitY + 88} ${outerX + 6 - fullness} ${outerY - 78} ${outerX} ${outerY}`;
  const cuff = `Q${(outerX + innerX) / 2 - 1} ${outerY + 9} ${innerX} ${innerY}`;
  const inside = `C${innerX + 8} ${innerY - 84} ${armpitX - 3} ${armpitY + 74} ${armpitX} ${armpitY}`;
  return `M${shoulderX + 1} ${shoulderY - 0.5}${upper}${lower}${cuff}${inside}${closeIntoArmhole(cut)}`;
}

export function shapeShortSleeve(cut: Cut, corners: Partial<CuffCorners> = {}): string {
  const { shoulderX, shoulderY, armpitX, armpitY } = cut;
  const { outer = [27, 182], inner = [76, 214] } = corners;
  const [outerX, outerY] = outer;
  const [innerX, innerY] = inner;
  const upper = `C${shoulderX - 20} ${shoulderY + 10} ${outerX + 26} ${outerY - 50} ${outerX} ${outerY}`;
  const cuff = `Q${(outerX + innerX) / 2 - 3} ${(outerY + innerY) / 2 + 6} ${innerX} ${innerY}`;
  const inside = `Q${armpitX - 4} ${innerY - 14} ${armpitX} ${armpitY}`;
  return `M${shoulderX + 1} ${shoulderY - 0.5}${upper}${cuff}${inside}${closeIntoArmhole(cut)}`;
}

/** Body, left sleeve and right sleeve, in this order. */
export const makeSleevedPanels = (body: string, sleeve: string, lean = 11): Panel[] => [
  { path: body, middle: 200 },
  { path: sleeve, turn: lean, middle: 58 },
  { path: mirrorPath(sleeve), turn: -lean, middle: WIDTH - 58 },
];

/** Collar leaves lie over whatever is sewn to the front, so the first of them brings it along. */
export const layLeavesOver = ([first, ...others]: Panel[], under: string): Panel[] => [
  { ...first, under },
  ...others,
];

export const BODY_FOLDS: Fold[] = [
  [146, 120, 136, 250, 158, 410, 22],
  [262, 140, 250, 280, 264, 420, 20],
  [206, 210, 196, 320, 214, 424, 15],
  [98, 194, 122, 224, 132, 292, 5],
  [302, 190, 282, 214, 262, 264, 5],
  [303, 212, 292, 246, 288, 316, 4],
  [150, 356, 145, 392, 152, 424, 4],
];
export const ARM_FOLDS: Fold[] = [
  [88, 112, 60, 190, 54, 300, 13],
  [312, 112, 336, 200, 344, 310, 13],
  [80, 236, 66, 262, 44, 270, 4],
  [76, 264, 60, 278, 40, 306, 4.5],
  [320, 226, 334, 254, 357, 262, 4],
  [323, 258, 340, 276, 358, 298, 4.5],
  [92, 200, 80, 224, 70, 262, 4],
  [308, 198, 320, 220, 328, 252, 4],
];
export const LONG_SLEEVED_FOLDS = [...BODY_FOLDS, ...ARM_FOLDS];
