import { shadeColour } from '../art/colour.ts';
import {
  clamp,
  drawBothSides,
  drawButton,
  drawLine,
  drawPatch,
  drawWhole,
  mix,
  type Point,
} from './paths.ts';
import type { UpperDetails, UpperShape } from './upper-shape.ts';
import { drawHemRib, drawPlainCuffs, drawRibbedCuffs, findFrontBend } from './upper-trim.ts';

/** The height at which hands find the pockets. */
const findPocketY = ({ marks, hem }: UpperShape) => clamp(marks.hip + 8, hem + 9, marks.waist - 6);

/* ---------- blazer and coat ---------- */
export function drawTailored(shape: UpperShape): UpperDetails {
  const { hem, top, marks, chestHalf, isOpen } = shape;
  /** where the lapels meet */
  const lapelEnd = isOpen ? hem + (top - hem) * 0.5 : shape.neckline;
  const frontEdge: Point[] = [
    [0.2, lapelEnd],
    [0.5, hem + 8],
    [3.4, hem + 0.4],
  ];
  const breastPocket: Point[] = [
    [chestHalf * 0.42, marks.chest + 1.6],
    [chestHalf * 0.42 + 7, marks.chest + 2.4],
  ];
  return {
    details:
      drawLapels(shape, lapelEnd) +
      drawFrontButtons(shape, lapelEnd) +
      (isOpen ? '' : drawLine(frontEdge, 0.35, 0.5)) +
      drawFlapPockets(shape) +
      (shape.type === 'blazer' ? drawLine(breastPocket, 0.7, 0.4) : '') +
      drawPlainCuffs(shape, 1.2),
  };
}

function drawLapels(shape: UpperShape, end: number): string {
  const { top, neckHalf, marks, isOpen, shades, gapAt } = shape;
  const width = shape.type === 'coat' ? 10.5 : 9;
  const notch = mix(top, end, 0.34);
  const lapel: Point[] = [
    [neckHalf - 1, top + 1.6, 1],
    [neckHalf + 2.8, top - 0.2, 1],
    [neckHalf + 3.4, notch + 3.4, 1],
    [width * 0.72, notch + 1.8, 1],
    [width + 1.4, notch - 0.6, 1],
    [(isOpen ? gapAt(end) : 0) + 0.3, end, 1],
    isOpen ? [gapAt(marks.chest) - 0.6, mix(top, end, 0.4)] : [neckHalf * 0.5, notch],
  ];
  const notchLine: Point[] = [
    [width * 0.72, notch + 1.8],
    [neckHalf - 1, notch + 5],
  ];
  return drawBothSides(drawPatch(lapel, shades.light, 0.5) + drawLine(notchLine, 0.3, 0.5));
}

function drawFrontButtons(shape: UpperShape, lapelEnd: number): string {
  const { hem, shades, gapAt } = shape;
  if (shape.isOpen) {
    return [0, 12, 24]
      .map(down => lapelEnd - 2 - down)
      .filter(y => y > hem + 6)
      .map(y => drawButton(gapAt(y) + 2.4, y, 1, shades.button))
      .join('');
  }
  const spacing = shape.type === 'coat' ? [0, 11, 22] : [0, 10];
  return spacing.map(down => drawButton(1.2, lapelEnd - 1.6 - down, 0.9, shades.button)).join('');
}

function drawFlapPockets(shape: UpperShape): string {
  const y = findPocketY(shape);
  const x = shape.chestHalf * 0.5;
  const flap: Point[] = [
    [x, y + 6, 1],
    [x + 11, y + 6.6, 1],
    [x + 11, y + 3, 1],
    [x, y + 2.4, 1],
  ];
  const insideCloth = flap.map(
    ([flapX, flapY, corner]): Point => [Math.min(flapX, shape.hipHalf - 1.6), flapY, corner],
  );
  return drawBothSides(drawPatch(insideCloth, shape.shades.dark, 0.45));
}

/* ---------- jacket, gilet and shell ---------- */
export const drawZipJacket = (shape: UpperShape): UpperDetails => ({
  details:
    drawZipFront(shape, 3.4, shape.shades.dark) + drawHemRib(shape, 5) + drawRibbedCuffs(shape, 5),
});

export function drawQuiltedGilet(shape: UpperShape): UpperDetails {
  const { armpit, hem, chestHalf, waistHalf, isOpen, gapAt } = shape;
  let quilting = '';
  for (let y = armpit; y > hem + 4; y -= 7.5) {
    const seam: Point[] = [
      [isOpen ? gapAt(y) : 0, y - 0.8],
      [chestHalf * 0.5, y - 1.6],
      [Math.max(waistHalf, chestHalf) * 0.985, y],
    ];
    quilting += drawBothSides(drawLine(seam, 0.4, 0.34));
  }
  return { details: drawZipFront(shape, 3.4, shape.shades.light) + quilting };
}

export function drawShell(shape: UpperShape): UpperDetails {
  const { top, neckHalf, marks, shades, isOpen, gapAt } = shape;
  const [seamX, seamY] = shape.seam;
  const hood = drawWhole([
    [0, marks.chin + 4.5],
    [9, marks.chin + 3],
    [12.6, marks.chin - 3],
    [12.4, top - 1],
    [6, top - 5],
    [0, top - 6],
  ]);
  const yoke: Point[] = [
    [seamX - 1, seamY - 2],
    [neckHalf + 1, top - 12],
    [isOpen ? gapAt(marks.chest) : 0, marks.chest + 3],
  ];
  return {
    back: `<path d="${hood}" fill="${shadeColour(shades.base, -0.22)}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/>`,
    details:
      drawZipFront(shape, 4.6, shades.light) +
      drawPlainCuffs(shape, 4) +
      drawBothSides(drawLine(yoke, 0.3, 0.3)),
  };
}

/** A stand-up collar, the zip or the two edges of it, and slanted pockets. */
function drawZipFront(shape: UpperShape, collarHeight: number, collarColour: string): string {
  const { top, neckHalf, chestHalf, isOpen } = shape;
  const collar: Point[] = [
    [neckHalf - 0.8, top + collarHeight, 1],
    [neckHalf + 1.6, top + 1.4],
    [neckHalf + 2.4, top - 1.6, 1],
    [isOpen ? neckHalf - 2.2 : 0.1, top - 7.4, 1],
    [isOpen ? neckHalf - 3 : 0.1, top - 3.4, 1],
  ];
  const pocketY = findPocketY(shape);
  const pocket: Point[] = [
    [chestHalf * 0.55, pocketY + 9],
    [chestHalf * 0.84, pocketY - 1],
  ];
  return (
    drawBothSides(drawPatch(collar, collarColour, 0.4)) +
    drawZip(shape) +
    drawBothSides(drawLine(pocket, 0.8, 0.5))
  );
}

function drawZip(shape: UpperShape): string {
  const { top, neckHalf, hem, marks, shades, gapAt } = shape;
  if (!shape.isOpen) {
    const closed: Point[] = [
      [0, top - 6],
      [0, hem],
    ];
    return drawLine(closed, 0.8, 0.7, shadeColour(shades.base, -0.5));
  }
  const bend = findFrontBend(shape);
  const edge: Point[] = [
    [neckHalf - 2.5, top - 7],
    [gapAt(marks.chest), marks.chest],
    [gapAt(bend), bend],
    [gapAt(hem), hem],
  ];
  return drawBothSides(drawLine(edge, 0.7, 0.75, shadeColour(shades.base, -0.45)));
}
