import { lightness, shadeColour } from '../art/colour.ts';
import type { DrawnGarment, GarmentInput } from './garment.ts';
import {
  cleanHex,
  drawBothSides,
  drawLine,
  drawPatch,
  drawPath,
  mirror,
  type Point,
} from './paths.ts';

interface Shoe {
  /** the middle of the right foot */
  x: number;
  colour: string;
  sole: string;
  dark: string;
  lace: string;
}

export function drawShoes({ item, marks, colour }: GarmentInput): DrawnGarment {
  const shoe: Shoe = {
    x: marks.legAt(marks.ankle).centre + 0.6,
    colour,
    sole: cleanHex(item.art?.sole, item.type === 'sneaker' ? '#f3f1ec' : '#221d1a'),
    dark: shadeColour(colour, -0.3),
    lace: cleanHex(item.art?.lace, lightness(colour) > 0.6 ? '#ffffff' : shadeColour(colour, 0.5)),
  };
  switch (item.type) {
    case 'heel':
      return drawHeel(shoe);
    case 'sandal':
      return drawSandal(shoe);
    case 'boot':
      return drawBoot(shoe);
    case 'loafer':
      return drawLoafer(shoe);
    default:
      return drawSneaker(shoe);
  }
}

const drawPair = (points: Point[]) => [drawPath(points), drawPath(mirror(points))];

function drawSole({ x, sole }: Shoe, height: number, extraWidth = 0): string {
  const outline: Point[] = [
    [x - 4.9 - extraWidth, height, 1],
    [x + 5.9 + extraWidth, height, 1],
    [x + 5.7 + extraWidth, 0, 1],
    [x - 4.7 - extraWidth, 0, 1],
  ];
  return drawPatch(outline, sole, 0.3);
}

/** Seen from the front the toe points at you, so it is drawn over the trouser hem. */
function drawToe({ x, colour }: Shoe, height: number, extraWidth = 0): string {
  const outline: Point[] = [
    [x - 4.6 - extraWidth, 0.9, 1],
    [x - 4.3 - extraWidth, height * 0.62],
    [x - 1.4, height],
    [x + 2.2, height],
    [x + 5.3 + extraWidth, height * 0.62],
    [x + 5.6 + extraWidth, 0.9, 1],
  ];
  return drawPatch(outline, colour, 0.4);
}

function drawHeel({ x }: Shoe): DrawnGarment {
  const outline: Point[] = [
    [x - 2.8, 6.6, 1],
    [x, 3.8],
    [x + 3, 6.6, 1],
    [x + 4.4, 4],
    [x + 3, 0.5],
    [x + 0.4, 0, 1],
    [x - 2.4, 0.7],
    [x - 3.6, 4],
  ];
  return { cloth: drawPair(outline), details: '', notes: {} };
}

function drawSandal(shoe: Shoe): DrawnGarment {
  const { x, colour } = shoe;
  const ankleStrap: Point[] = [
    [x - 3.9, 9.4, 1],
    [x + 0.4, 8.4],
    [x + 4.4, 9.4, 1],
    [x + 4.4, 8],
    [x + 0.4, 7],
    [x - 3.9, 8, 1],
  ];
  const toeStrap: Point[] = [
    [x - 4.2, 2.4],
    [x + 0.4, 4.8],
    [x + 5, 2.4],
  ];
  return {
    cloth: drawPair(ankleStrap),
    details: '',
    front: drawBothSides(drawSole(shoe, 1.2) + drawLine(toeStrap, 1.7, 1, colour)),
    notes: {},
  };
}

function drawBoot(shoe: Shoe): DrawnGarment {
  const { x, dark } = shoe;
  const outline: Point[] = [
    [x - 4.6, 17, 1],
    [x + 0.2, 16.4],
    [x + 4.6, 17, 1],
    [x + 4.6, 9],
    [x + 5.6, 4.6],
    [x + 5.7, 1.4, 1],
    [x - 4.7, 1.4, 1],
    [x - 4.6, 5],
    [x - 4.4, 10],
  ];
  const elasticFrom = (topX: number, bottomX: number): Point[] => [
    [topX, 16.6],
    [bottomX, 9.5],
  ];
  return {
    cloth: drawPair(outline),
    details: drawBothSides(
      drawLine(elasticFrom(x - 2.6, x - 2.4), 1.5, 0.5, dark) +
        drawLine(elasticFrom(x + 3, x + 3.2), 1.5, 0.5, dark),
    ),
    front: drawBothSides(drawToe(shoe, 5.8) + drawSole(shoe, 1.6)),
    notes: {},
  };
}

function drawLoafer(shoe: Shoe): DrawnGarment {
  const { x, dark } = shoe;
  const outline: Point[] = [
    [x - 3.6, 7.4, 1],
    [x + 0.4, 6],
    [x + 4.4, 7.4, 1],
    [x + 5.4, 4],
    [x + 5.6, 1.2, 1],
    [x - 4.6, 1.2, 1],
    [x - 4.5, 3.8],
  ];
  const strap: Point[] = [
    [x - 3.4, 3.7],
    [x + 0.5, 4.6],
    [x + 4.3, 3.7],
  ];
  return {
    cloth: drawPair(outline),
    details: '',
    front: drawBothSides(
      drawToe(shoe, 5.4) + drawLine(strap, 0.8, 0.7, dark) + drawSole(shoe, 1.3),
    ),
    notes: {},
  };
}

function drawSneaker(shoe: Shoe): DrawnGarment {
  const { x, lace } = shoe;
  const outline: Point[] = [
    [x - 3.6, 9, 1],
    [x + 0.3, 8],
    [x + 4.2, 9, 1],
    [x + 5.4, 5],
    [x + 5.7, 2, 1],
    [x - 4.8, 2, 1],
    [x - 4.7, 4.8],
  ];
  const laceAt = (y: number): Point[] => [
    [x - 1.8, y],
    [x + 2.4, y],
  ];
  const laces = [0, 1.5].map(
    down => drawLine(laceAt(7.4 - down), 0.7, 1, lace) + drawLine(laceAt(7 - down), 0.2, 0.3),
  );
  return {
    cloth: drawPair(outline),
    details: drawBothSides(laces.join('')),
    front: drawBothSides(drawToe(shoe, 5, 0.2) + drawSole(shoe, 2.3, 0.3)),
    notes: {},
  };
}
