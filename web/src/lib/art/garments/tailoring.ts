// Blazers and coats: notched lapels, buttons and pocket flaps.
import type { Fold, Kit, Layer, Panel } from '../layer.ts';
import { drawTwice, format, mirrorPath, WIDTH } from '../paths.ts';
import { drawButtons, drawFill, drawLabel, drawPatch, inkEdge } from '../strokes.ts';
import { ARM_FOLDS, type Cut, LONG_SLEEVED, layLeavesOver, shapeSleeve } from './cuts.ts';

/** What makes one tailored garment differ from another. */
interface Tailoring {
  cut: Cut;
  sleeve: string;
  /** where the lapels meet */
  meetY: number;
  buttonRows: number[];
  /** how far the fronts swing apart below the buttons; 0 for a coat */
  opening: number;
  flapY: number;
}

/** Height of the notch between collar and lapel. */
const findNotch = (cut: Cut) => cut.neckY + 46;
const findDarkButton = (kit: Kit) => kit.tone(kit.lightness < 0.25 ? -0.5 : -0.55);

/** The left front, from the neck round the armhole and the hem to the centre. */
function shapeFront({ cut, meetY, opening }: Tailoring): string {
  const { neckY, shoulderX, shoulderY, armpitX, armpitY, hemX, hemY, hemMiddleY } = cut;
  const neckX = 200 - cut.neckHalf;
  const shoulder = `Q${(neckX + shoulderX) / 2} ${(neckY + shoulderY) / 2 - 1.5} ${shoulderX} ${shoulderY}`;
  const armhole = `C${shoulderX + 6} ${shoulderY + 34} ${armpitX + 13} ${armpitY - 44} ${armpitX} ${armpitY}`;
  const side = `C${armpitX + 6} ${armpitY + 80} ${hemX + 6} ${hemY - 110} ${hemX} ${hemY}`;
  const hem = `Q${hemX + 40} ${hemMiddleY} ${opening ? 158 : 198} ${hemMiddleY}`;
  const frontEdge = opening
    ? `C184 ${hemMiddleY} 196 ${hemMiddleY - opening} 201 ${meetY + 60}`
    : `L201 ${hemMiddleY}`;
  const lapelLine = `L201 ${meetY}C190 ${meetY - 70} 176 ${neckY + 60} ${neckX} ${neckY}Z`;
  return `M${neckX} ${neckY}${shoulder}${armhole}${side}${hem}${frontEdge}${lapelLine}`;
}

function shapeCollarLeaf(cut: Cut): string {
  const { neckY } = cut;
  const neckX = 200 - cut.neckHalf;
  const notchY = findNotch(cut);
  const outside = `C${neckX - 7} ${neckY - 11} ${neckX - 10} ${neckY - 3} ${neckX - 13} ${neckY + 4}C${neckX - 20} ${neckY + 17} ${neckX - 25} ${notchY - 10} ${neckX - 29} ${notchY + 8}`;
  const inside = `C${neckX + 5} ${notchY - 20} ${neckX + 1} ${neckY + 8} ${neckX + 1} ${neckY - 11}`;
  return `M${neckX + 1} ${neckY - 11}${outside}L${neckX - 15} ${notchY + 21}L${neckX + 10} ${notchY - 2}${inside}Z`;
}

function shapeLapel({ cut, meetY }: Tailoring): string {
  const neckX = 200 - cut.neckHalf;
  const notchY = findNotch(cut);
  const outside = `C${neckX - 30} ${notchY + 74} ${neckX - 4} ${meetY - 44} 199 ${meetY + 3}`;
  const inside = `C189 ${meetY - 60} 180 ${notchY + 60} ${neckX + 10} ${notchY - 2}`;
  return `M${neckX + 10} ${notchY - 2}L${neckX - 15} ${notchY + 21}L${neckX - 42} ${notchY + 26}${outside}${inside}Z`;
}

/** The lining and the back of the collar, seen through the neck and between the fronts. */
function drawInside(kit: Kit, { cut, meetY, opening }: Tailoring): string {
  const { neckY, hemMiddleY } = cut;
  const left = 200 - cut.neckHalf;
  const right = WIDTH - left;
  const notchY = findNotch(cut);
  const backEdge = `M${left} ${neckY - 11}Q200 ${neckY - 17} ${right} ${neckY - 11}`;
  const betweenFronts = drawFill(
    `M150 ${meetY}L250 ${meetY}L256 ${hemMiddleY - 5}Q200 ${hemMiddleY - 1} 144 ${hemMiddleY - 5}Z`,
    kit.tone(kit.lightness < 0.2 ? -0.35 : -0.42),
    1,
    inkEdge(kit),
  );
  const lining = drawFill(
    `${backEdge}L${right + 6} ${notchY}L200 ${meetY + 8}L${left - 6} ${notchY}Z`,
    kit.tone(kit.lightness < 0.1 ? 0.09 : -0.3),
    1,
    inkEdge(kit, 0.6),
  );
  const backOfCollar = drawFill(
    `${backEdge}L${right + 2} ${neckY + 4}Q200 ${neckY + 16} ${left - 2} ${neckY + 4}Z`,
    kit.tone(-0.12),
    1,
    inkEdge(kit, 0.5),
  );
  return (
    (opening ? betweenFronts : '') + lining + backOfCollar + drawLabel(200, neckY + 21, 24, 12)
  );
}

/** The breast pocket and the two flaps. */
function drawPockets(kit: Kit, { cut, flapY }: Tailoring): string {
  const { hemX } = cut;
  const notchY = findNotch(cut);
  const breastPocket = `M241 ${notchY + 78}L284 ${notchY + 70}L285 ${notchY + 79}L242 ${notchY + 87}Z`;
  const flap = `M${hemX + 24} ${flapY}L${hemX + 80} ${flapY + 3}L${hemX + 80} ${flapY + 19}Q${hemX + 52} ${flapY + 21} ${hemX + 23} ${flapY + 17}Z`;
  return drawPatch(kit, breastPocket) + drawPatch(kit, drawTwice(flap), 0.02, 0.7);
}

function makeTailoredFolds({ cut, meetY }: Tailoring): Fold[] {
  const { neckHalf, shoulderY, armpitY, hemMiddleY } = cut;
  const notchY = findNotch(cut);
  const left = 206 - neckHalf;
  const right = 194 + neckHalf;
  // the shoulders lie higher or lower than on other tops, and the arm folds go with them
  const stretch = (y: number) => y * (shoulderY / 200 + 0.6);
  const armFolds = ARM_FOLDS.map(
    ([startX, startY, bendX, bendY, endX, endY, width]): Fold => [
      startX,
      stretch(startY),
      bendX,
      stretch(bendY),
      endX,
      stretch(endY),
      width,
    ],
  );
  return [
    [142, 230, 134, 320, 146, hemMiddleY - 10, 18],
    [264, 230, 256, 330, 262, hemMiddleY - 10, 18],
    [178, meetY + 10, 184, meetY + 44, 176, meetY + 90, 6],
    [226, meetY + 16, 218, meetY + 44, 224, meetY + 84, 5],
    ...armFolds,
    [left, notchY + 34, left + 12, notchY + 80, 194, meetY - 10, 5],
    [right, notchY + 34, right - 12, notchY + 80, 206, meetY - 10, 5],
    [100, armpitY + 8, 124, armpitY + 34, 136, armpitY + 90, 5],
    [300, armpitY + 8, 280, armpitY + 30, 266, armpitY + 76, 5],
  ];
}

/** Notched-lapel tailoring. */
function drawTailored(kit: Kit, tailoring: Tailoring) {
  const { cut, sleeve, buttonRows, opening, flapY } = tailoring;
  const front = shapeFront(tailoring);
  const lapel = shapeLapel(tailoring);
  const collarLeaf = shapeCollarLeaf(cut);
  const lapels: Panel[] = [
    { path: lapel, turn: 14, tone: 0.04, flat: true },
    { path: mirrorPath(lapel), turn: -14, tone: 0.04, flat: true },
  ];
  const dartX = cut.hemX + 52;
  const dart = `M${dartX - 2} ${cut.armpitY + 16}C${dartX + 2} ${flapY - 60} ${dartX} ${flapY - 20} ${dartX} ${flapY}`;
  const buttonX = opening ? 202 : 206;
  return {
    behind: drawInside(kit, tailoring),
    panels: [
      { path: front, middle: 150 },
      { path: mirrorPath(front), middle: 250 },
      { path: sleeve, turn: 11 },
      { path: mirrorPath(sleeve), turn: -11 },
      ...layLeavesOver(lapels, drawPockets(kit, tailoring)),
      { path: collarLeaf, turn: 30, flat: true },
      { path: mirrorPath(collarLeaf), turn: -30, flat: true },
    ],
    folds: makeTailoredFolds(tailoring),
    seams: drawTwice(dart),
    over: drawButtons(
      kit,
      buttonRows.map(y => [buttonX, y]),
      opening ? 5 : 6,
      findDarkButton(kit),
    ),
  };
}

export function drawBlazer(kit: Kit): Layer {
  const cut: Cut = {
    ...LONG_SLEEVED,
    neckHalf: 34,
    neckY: 54,
    shoulderX: 107,
    shoulderY: 78,
    armpitX: 92,
    armpitY: 178,
    hemX: 88,
    hemY: 416,
    hemMiddleY: 430,
  };
  const blazer = drawTailored(kit, {
    cut,
    sleeve: shapeSleeve(cut, { outer: [25, 394], inner: [69, 406], fullness: 2 }),
    meetY: 252,
    buttonRows: [268, 318],
    opening: 40,
    flapY: 326,
  });
  return { ...blazer, over: blazer.over + drawCuffButtons(kit) };
}

const drawCuffButtons = (kit: Kit) =>
  [392, 381, 370]
    .flatMap(y => {
      const inset = (392 - y) * 0.08;
      return [60 + inset, 340 - inset].map(
        x =>
          `<circle cx='${format(x)}' cy='${y}' r='2.7' fill='${findDarkButton(kit)}' stroke='#00000080' stroke-width='.7'/>`,
      );
    })
    .join('');

export function drawCoat(kit: Kit): Layer {
  const cut: Cut = {
    ...LONG_SLEEVED,
    neckHalf: 33,
    neckY: 40,
    shoulderX: 107,
    shoulderY: 63,
    armpitX: 92,
    armpitY: 164,
    hemX: 80,
    hemY: 446,
    hemMiddleY: 453,
  };
  return drawTailored(kit, {
    cut,
    sleeve: shapeSleeve(cut, { outer: [26, 350], inner: [72, 362], fullness: 3 }),
    meetY: 212,
    buttonRows: [230, 284, 338],
    opening: 0,
    flapY: 300,
  });
}
