// What makes each upper garment itself: its collar, pockets, buttons and ribbing.
import type { GarmentType } from '../../../../shared/types.ts';
import { shadeColour } from '../art/colour.ts';
import { drawQuiltedGilet, drawShell, drawTailored, drawZipJacket } from './outerwear-details.ts';
import {
  clamp,
  drawBothSides,
  drawButton,
  drawLine,
  drawPatch,
  drawWhole,
  mix,
  type Point,
  RIB_FILL,
  STITCHES,
} from './paths.ts';
import type { UpperDetails, UpperShape } from './upper-shape.ts';
import {
  drawCollar,
  drawHemRib,
  drawNeckband,
  drawPlacket,
  drawPlainCuffs,
  drawRibbedCuffs,
  findFrontBend,
} from './upper-trim.ts';

const DETAILS: Partial<Record<GarmentType, (shape: UpperShape) => UpperDetails>> = {
  tee: shape => ({ details: drawNeckband(shape, 2) + drawTeeEdges(shape) }),
  polo: shape => {
    const placket = drawPlacket(shape, shape.top - 5, shape.top - 17, 5);
    return { details: placket + drawCollar(shape, 8.5, 6.2) + drawTeeEdges(shape) };
  },
  shirt: drawShirt,
  roll: drawRollNeck,
  knit: shape => ({
    details: drawNeckband(shape, 2.4) + drawHemRib(shape, 6) + drawRibbedCuffs(shape, 6.5),
  }),
  cardigan: drawCardigan,
  hoodie: drawHoodie,
  overshirt: drawOvershirt,
  blazer: drawTailored,
  coat: drawTailored,
  jacket: drawZipJacket,
  gilet: drawQuiltedGilet,
  shell: drawShell,
  dress: drawDress,
  jumpsuit: shape => ({
    details:
      drawNeckband(shape, 1.4) +
      drawPlacket(shape, shape.neckline - 1, shape.marks.waist, 8) +
      drawPlainCuffs(shape, shape.isShortSleeved ? 2 : 5),
  }),
};

export const drawUpperDetails = (shape: UpperShape): UpperDetails =>
  DETAILS[shape.type]?.(shape) ?? { details: '' };

/** Stitched sleeves, or ribbed cuffs on long ones, and a stitched hem. */
function drawTeeEdges(shape: UpperShape): string {
  const { sleeves, hem, hemHalf } = shape;
  const sleeveEnds =
    shape.isShortSleeved && sleeves
      ? drawBothSides(drawLine(sleeves.cuffAt(2.2).line, 0.22, 0.5, '#000', STITCHES))
      : drawRibbedCuffs(shape, 4);
  const hemLine: Point[] = [
    [-hemHalf, hem + 2.2],
    [0, hem + 1.7],
    [hemHalf, hem + 2.2],
  ];
  return sleeveEnds + drawLine(hemLine, 0.22, 0.45, '#000', STITCHES);
}

function drawShirt(shape: UpperShape): UpperDetails {
  const { top, hem, marks, chestHalf, shades } = shape;
  const pocket: Point[] = [
    [5.4, marks.chest + 3, 1],
    [14, marks.chest + 3, 1],
    [14, marks.chest - 6.5, 1],
    [9.7, marks.chest - 8.2, 1],
    [5.4, marks.chest - 6.5, 1],
  ];
  const insideCloth = pocket.map(
    ([x, y, corner]): Point => [Math.min(x, chestHalf - 3), y, corner],
  );
  return {
    details:
      drawPlacket(shape, top - 7, hem + 1) +
      drawCollar(shape, 9.6, 7) +
      drawPatch(insideCloth, shadeColour(shades.base, 0.03), 0.26) +
      drawPlainCuffs(shape, 6),
  };
}

function drawRollNeck(shape: UpperShape): UpperDetails {
  const { top, neckHalf, marks, shades } = shape;
  const tube = drawWhole([
    [0, marks.chin - 0.3],
    [marks.neckHalf + 1, marks.chin - 0.1, 1],
    [marks.neckHalf + 1.5, mix(marks.chin, top, 0.5)],
    [neckHalf + 0.6, top - 0.4, 1],
    [0, top - 3.6],
  ]);
  const foldY = mix(marks.chin, top, 0.55);
  const fold: Point[] = [
    [-marks.neckHalf - 1.3, foldY],
    [0, foldY - 1.4],
    [marks.neckHalf + 1.3, foldY],
  ];
  return {
    details:
      `<path d="${tube}" fill="${shades.light}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/><path d="${tube}" fill="${RIB_FILL}"/>` +
      drawLine(fold, 0.3, 0.45) +
      drawHemRib(shape, 5) +
      drawRibbedCuffs(shape, 6),
  };
}

function drawCardigan(shape: UpperShape): UpperDetails {
  const { top, neckHalf, hem, marks, shades, gapAt } = shape;
  const edges = drawHemRib(shape, 6) + drawRibbedCuffs(shape, 6.5);
  if (shape.isOpen) {
    const bend = findFrontBend(shape);
    const front: Point[] = [
      [neckHalf - 1.2, top - 1],
      [neckHalf - 2.6, top - 7],
      [gapAt(marks.chest) + 1, marks.chest],
      [gapAt(bend) + 1, bend],
      [gapAt(hem) + 1, hem],
    ];
    return { details: drawBothSides(drawLine(front, 2, 1, shades.dark)) + edges };
  }
  let buttons = '';
  for (let y = shape.neckline - 3; y > hem + 3; y -= 8) {
    buttons += drawButton(0, y, 0.8, shades.button);
  }
  return { details: drawNeckband(shape, 2.2) + buttons + edges };
}

function drawHoodie(shape: UpperShape): UpperDetails {
  const { top, neckHalf, hem, marks, chestHalf, shades } = shape;
  const hood = drawWhole([
    [0, marks.chin + 5],
    [8.5, marks.chin + 3.5],
    [12.2, marks.chin - 2],
    [12, top - 1],
    [6, top - 5],
    [0, top - 6],
  ]);
  const hoodEdge: Point[] = [
    [neckHalf + 3.6, top + 1.2],
    [neckHalf - 0.6, top + 4],
    [3, top - 5.4],
    [0, top - 7.4, 1],
    [0, top - 9.8, 1],
    [6, top - 7],
  ];
  const cord = shadeColour(shades.base, 0.5);
  const leftCord: Point[] = [
    [-2.4, top - 8],
    [-3, top - 15],
    [-2.4, top - 23],
  ];
  const rightCord: Point[] = [
    [2.6, top - 8],
    [3.2, top - 14],
    [2.8, top - 20],
  ];
  const pouchY = clamp(marks.waist - 4, hem + 24, marks.waist + 6);
  const pouchHalf = Math.min(13, chestHalf - 4);
  const pouch: Point[] = [
    [-pouchHalf * 0.62, pouchY, 1],
    [pouchHalf * 0.62, pouchY, 1],
    [pouchHalf, pouchY - 11, 1],
    [pouchHalf, pouchY - 17, 1],
    [-pouchHalf, pouchY - 17, 1],
    [-pouchHalf, pouchY - 11, 1],
  ];
  return {
    back: `<path d="${hood}" fill="${shadeColour(shades.base, -0.2)}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/>`,
    details:
      drawBothSides(drawPatch(hoodEdge, shades.light, 0.34)) +
      drawLine(leftCord, 0.8, 1, cord) +
      drawLine(rightCord, 0.8, 1, cord) +
      drawPatch(pouch, shadeColour(shades.base, 0.02), 0.4) +
      drawHemRib(shape, 6) +
      drawRibbedCuffs(shape, 6.5),
  };
}

function drawOvershirt(shape: UpperShape): UpperDetails {
  const { top, neckHalf, hem, marks, isOpen, gapAt } = shape;
  const openEdge: Point[] = [
    [gapAt(hem) + 2.6, hem],
    [gapAt(marks.chest) + 2.6, marks.chest],
    [neckHalf - 0.6, top - 9],
  ];
  const front = isOpen
    ? drawBothSides(drawLine(openEdge, 0.25, 0.35))
    : drawPlacket(shape, top - 9, hem + 1, 11);
  return {
    details: drawCollar(shape, 10.5, 8) + front + drawPlainCuffs(shape, 5.5),
  };
}

function drawDress(shape: UpperShape): UpperDetails {
  const { waistHalf, hipHalf, hemHalf, hem, marks, sleeves } = shape;
  const waistSeam: Point[] = [
    [-waistHalf, marks.waist - 0.3],
    [0, marks.waist - 1.1],
    [waistHalf, marks.waist - 0.3],
  ];
  const pleatAt = (share: number): Point[] => [
    [waistHalf * share, marks.waist - 2],
    [hipHalf * share * 1.03, marks.hip],
    [hemHalf * share * 1.02, hem + 3],
  ];
  const pleats = [0.22, 0.55, 0.84]
    .map(share => drawBothSides(drawLine(pleatAt(share), 0.5, 0.15)))
    .join('');
  const hemLine: Point[] = [
    [-hemHalf, hem + 2],
    [0, hem + 1.5],
    [hemHalf, hem + 2],
  ];
  const shortSleeveEnds =
    shape.isShortSleeved && sleeves
      ? drawBothSides(drawLine(sleeves.cuffAt(1.6).line, 0.22, 0.45))
      : '';
  return {
    details:
      drawNeckband(shape, 1.1) +
      drawLine(waistSeam, 0.4, 0.45) +
      pleats +
      drawLine(hemLine, 0.22, 0.4, '#000', STITCHES) +
      (shape.isShortSleeved ? shortSleeveEnds : drawPlainCuffs(shape, 4)),
  };
}
