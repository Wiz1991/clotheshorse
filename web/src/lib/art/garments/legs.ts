// Everything with legs: their outline, their folds and what is at the waist.
import type { Fold, Kit, Layer, Panel } from '../layer.ts';
import { drawTwice, format, mirrorPath, movePath, WIDTH } from '../paths.ts';
import { drawFill, drawLine, drawRibbing, inkEdge, ROUND_ENDS } from '../strokes.ts';

export interface LegCut {
  waistHalf: number;
  /** height of the waist */
  top: number;
  hipHalf: number;
  crotch: number;
  /** the two corners of the left hem */
  outer: number;
  inner: number;
  hem: number;
}
const CUTS: Record<string, LegCut> = {
  straight: { waistHalf: 80, top: 36, hipHalf: 99, crotch: 162, outer: 104, inner: 180, hem: 446 },
  slim: { waistHalf: 77, top: 36, hipHalf: 92, crotch: 158, outer: 121, inner: 178, hem: 448 },
  wide: { waistHalf: 78, top: 36, hipHalf: 105, crotch: 170, outer: 74, inner: 183, hem: 446 },
};
export const findLegCut = (kit: Kit): LegCut => CUTS[kit.art.cut ?? 'straight'] ?? CUTS.straight;

export const findHemMiddle = ({ outer, inner }: LegCut) => (outer + inner) / 2;

/** How deep the waistband dips in front. */
const DIP = 8;

/** One trouser leg from the centre front seam outwards. */
function shapeLeg(cut: LegCut, dip: number): string {
  const { waistHalf, top, crotch, outer, inner, hem } = cut;
  const waistX = 200 - waistHalf;
  const hipX = 200 - cut.hipHalf;
  const legLength = hem - crotch;
  const lean = ((hipX - outer) / legLength) * 0.55;
  const waist = `M200 ${top + dip}Q${200 - waistHalf * 0.5} ${top + dip} ${waistX} ${top}`;
  const hip = `C${waistX - 5} ${top + 34} ${format(hipX + 52 * lean)} ${crotch - 62} ${hipX} ${crotch - 10}`;
  const outside = `C${format(hipX - legLength * 0.2 * lean)} ${format(crotch + legLength * 0.17)} ${format(outer + (hipX - outer) * 0.3)} ${format(crotch + legLength * 0.57)} ${outer} ${hem}`;
  const hemLine = `Q${(outer + inner) / 2} ${hem + 8} ${inner} ${hem + 1}`;
  const inside = `C${inner + 5} ${format(crotch + legLength * 0.64)} 191 ${format(crotch + legLength * 0.3)} 197 ${crotch + 8}`;
  return `${waist}${hip}${outside}${hemLine}${inside}Q198 ${crotch} 200 ${crotch - 1}Z`;
}

export function makeLegPanels(cut: LegCut, dip = DIP): Panel[] {
  const path = shapeLeg(cut, dip);
  const middle = findHemMiddle(cut);
  return [
    { path, turn: 2, middle },
    { path: mirrorPath(path), turn: -2, middle: WIDTH - middle },
  ];
}

/** Long soft light down each leg. */
export function makeLegLight(cut: LegCut): Fold[] {
  const middle = findHemMiddle(cut);
  const hipX = 200 - cut.hipHalf;
  const kneeY = findKnee(cut);
  const { crotch, hem } = cut;
  return [
    [hipX + 36, crotch + 14, middle - 4, kneeY, middle - 6, hem - 12, 16],
    [364 - hipX, crotch + 14, 402 - middle, kneeY, 404 - middle, hem - 12, 16],
  ];
}

/** Creases running out from the crotch. */
export const makeCrotchFolds = ({ crotch }: LegCut): Fold[] => [
  [196, crotch - 4, 172, crotch - 12, 142, crotch - 36, 5],
  [204, crotch - 2, 230, crotch - 6, 262, crotch - 26, 5],
  [194, crotch + 12, 176, crotch + 26, 154, crotch + 62, 5],
  [207, crotch + 14, 222, crotch + 34, 240, crotch + 58, 4],
];

/** Breaks at knee and hem. */
function makeBreaks(cut: LegCut): Fold[] {
  const middle = findHemMiddle(cut);
  const kneeY = findKnee(cut);
  const { outer, inner, hem } = cut;
  return [
    [inner - 1, kneeY - 16, middle + 4, kneeY + 4, outer + 12, kneeY + 8, 4],
    [outer + 8, kneeY + 28, middle - 6, kneeY + 32, inner - 20, kneeY + 16, 3],
    [401 - inner, kneeY - 6, 398 - middle, kneeY + 10, 392 - outer, kneeY + 6, 4],
    [392 - outer, kneeY + 34, 404 - middle, kneeY + 34, 418 - inner, kneeY + 22, 3],
    [outer + 8, hem - 36, middle, hem - 18, inner - 10, hem - 24, 3.5],
    [390 - outer, hem - 24, 400 - middle, hem - 18, 408 - inner, hem - 34, 3.5],
  ];
}

const findKnee = ({ crotch, hem }: LegCut) => crotch + (hem - crotch) * 0.52;

export const makeLegFolds = (cut: LegCut): Fold[] => [
  ...makeLegLight(cut),
  ...makeCrotchFolds(cut),
  ...makeBreaks(cut),
];

export interface Waistband {
  /** the back of the band, which shows behind the dip of the front */
  behind: string;
  outline: string;
  /** a line along the middle of the band */
  middle: string;
  /** its lower edge */
  lowerEdge: string;
}
/** Waistband, following the dip of the front. It is lit as a layer of its own. */
export function shapeWaistband(
  kit: Kit,
  { waistHalf, top }: Pick<LegCut, 'waistHalf' | 'top'>,
  height: number,
  dip = DIP,
): Waistband {
  const left = 200 - waistHalf;
  const right = WIDTH - left;
  const bend = waistHalf * 0.5;
  const widening = height * 0.12;
  const lowY = top + height;
  const dipY = lowY + dip;
  const upperEdge = `M${left} ${top}Q${200 - bend} ${top + dip} 200 ${top + dip}Q${200 + bend} ${top + dip} ${right} ${top}`;
  const lowLeft = `${format(left - widening)} ${lowY}`;
  const lowRight = `${format(right + widening)} ${lowY}`;
  return {
    behind: drawFill(
      `${upperEdge}Q200 ${top - 11} ${left} ${top}Z`,
      kit.tone(kit.lightness < 0.2 ? -0.35 : -0.3),
      1,
      inkEdge(kit, 0.7),
    ),
    outline: `${upperEdge}L${lowRight}Q${200 + bend} ${dipY} 200 ${dipY}Q${200 - bend} ${dipY} ${lowLeft}Z`,
    middle: movePath(upperEdge, 0, height / 2),
    lowerEdge: `M${lowLeft}Q${200 - bend} ${dipY} 200 ${dipY}Q${200 + bend} ${dipY} ${lowRight}`,
  };
}

/** Two belt loops near the sides and two in front. */
export const placeBeltLoops = ({ waistHalf }: LegCut) => [
  212 - waistHalf,
  200 - waistHalf * 0.42,
  200 + waistHalf * 0.42,
  188 + waistHalf,
];

export const drawBeltLoops = (
  kit: Kit,
  { waistHalf, top }: LegCut,
  height: number,
  places: number[],
) =>
  places
    .map(x => {
      const fromMiddle = (x - 200) / waistHalf;
      const loopY = top + 5 - 8 * fromMiddle * fromMiddle;
      return `<path d='M${format(x - 3.5)} ${format(loopY)}h7v${height + 7}h-7z' fill='${kit.tone(0.07)}' ${inkEdge(kit, 0.6)}/>`;
    })
    .join('');

/** The stitching round both hems. */
export const followHems = (cut: LegCut, up: number) => {
  const y = cut.hem - up;
  return drawTwice(
    `M${cut.outer - 4} ${y}Q${findHemMiddle(cut)} ${y + 8} ${cut.inner + 3} ${y + 1}`,
  );
};

export const shapeFly = (y: number, length: number) =>
  `M214 ${y}C215 ${y + length * 0.55} 212 ${y + length * 0.82} 201 ${y + length}`;

export function drawDrawcord(kit: Kit, y: number, length = 44, colour = findCordColour(kit)) {
  const cord = `M193 ${y}C188 ${y + 16} 191 ${y + 30} 185 ${y + length}M207 ${y}C213 ${y + 14} 208 ${y + 26} 214 ${y + length - 6}`;
  const drawEyelet = (x: number) =>
    `<circle cx='${x}' cy='${y}' r='3' fill='#8d8a84' stroke='#00000066'/>`;
  return (
    drawLine(cord, '#000', 4, 0.25, `transform='translate(1.5 2)' ${ROUND_ENDS}`) +
    drawLine(cord, colour, 3.2, 1, ROUND_ENDS) +
    drawEyelet(193) +
    drawEyelet(207)
  );
}
const findCordColour = (kit: Kit) => (kit.lightness > 0.7 ? kit.tone(-0.16) : kit.tone(0.6));

/** Elastic waist: the band is gathered, so it is ribbed. */
export function makeElasticWaist(
  kit: Kit,
  cut: LegCut,
  height: number,
  cord: string,
): { behind: string; layer: Layer } {
  const band = shapeWaistband(kit, cut, height);
  return {
    behind: band.behind,
    layer: {
      flush: true,
      panels: [{ path: band.outline, turn: false }],
      bands:
        drawRibbing(kit, band.middle, height + 12, 0.02, 5) +
        drawLine(band.middle, kit.ink, 1, 0.35),
      over: cord,
    },
  };
}

/** Small folds that spread from an elastic waist. */
export const makeGathers = ({ waistHalf, top }: LegCut, height: number): Fold[] =>
  [0, 1, 2, 3, 4, 5].map(index => {
    const x = 214 - waistHalf + (index * (waistHalf * 2 - 28)) / 5;
    const y = top + height;
    return [x, y + 6, x + 1, y + 22, x + (index - 2.5) * 3, y + 44, 3.5];
  });
