// The pieces that several upper garments share: collars, ribbing, cuffs, pockets.
import { dropCorners } from './garment.ts';
import {
  drawBothSides,
  drawButton,
  drawLine,
  drawPatch,
  drawWhole,
  mirror,
  mix,
  type Point,
  RIB_FILL,
} from './paths.ts';
import type { UpperShape } from './upper-shape.ts';

/** A shirt collar: how deep its points hang, and how far apart they are. */
export function drawCollar(shape: UpperShape, depth: number, spread: number): string {
  const { top, neckHalf, isOpen, shades } = shape;
  const leaf: Point[] = [
    [neckHalf - 1.4, top + 2.2, 1],
    [isOpen ? neckHalf - 1.6 : 0.4, top - (isOpen ? 4 : 4.6), 1],
    [isOpen ? neckHalf + 1.5 : spread, top - depth, 1],
    [neckHalf + 2.4, top - 0.8, 1],
  ];
  return drawBothSides(drawPatch(leaf, shades.light, 0.42));
}

/** The ribbed band along the hem. */
export function drawHemRib(shape: UpperShape, height: number): string {
  const { hem, hemHalf, marks, shades, gapAt } = shape;
  const bodyHalf = hem < marks.hip - 3 ? shape.hipHalf : shape.waistHalf;
  const topHalf = mix(hemHalf, bodyHalf, 0.12);
  if (shape.isOpen) {
    const front: Point[] = [
      [gapAt(hem), hem - 0.3, 1],
      [hemHalf - 0.15, hem, 1],
      [topHalf, hem + height, 1],
      [gapAt(hem) - 0.2, hem + height - 0.3, 1],
    ];
    return drawBothSides(drawPatch(front, shades.dark, 0.2) + drawPatch(front, RIB_FILL, 0));
  }
  const band = drawWhole([
    [0, hem + height - 0.5],
    [topHalf, hem + height, 1],
    [hemHalf - 0.15, hem, 1],
    [0, hem - 0.5],
  ]);
  const edge: Point[] = [
    [-topHalf, hem + height],
    [0, hem + height - 0.5],
    [topHalf, hem + height],
  ];
  return `<path d="${band}" fill="${shades.dark}"/><path d="${band}" fill="${RIB_FILL}"/>${drawLine(edge, 0.3, 0.4)}`;
}

export function drawRibbedCuffs({ sleeves, shades }: UpperShape, depth: number): string {
  if (!sleeves) {
    return '';
  }
  const { outline, line } = sleeves.cuffAt(depth);
  return drawBothSides(
    drawPatch(outline, shades.dark, 0.15) +
      drawPatch(outline, RIB_FILL, 0) +
      drawLine(line, 0.3, 0.4),
  );
}

export const drawPlainCuffs = ({ sleeves }: UpperShape, depth: number): string =>
  sleeves ? drawBothSides(drawLine(sleeves.cuffAt(depth).line, 0.35, 0.42)) : '';

/** The band sewn round the neckline. */
export function drawNeckband({ neck, shades }: UpperShape, width: number): string {
  const line = dropCorners([...mirror(neck).reverse(), ...neck.slice(1)]);
  const lowerEdge = line.map(([x, y]): Point => [x * 1.05, y - width * 0.55]);
  return drawLine(line, width, 1, shades.dark) + drawLine(lowerEdge, 0.25, 0.38);
}

/** The strip with the buttons down the middle. */
export function drawPlacket(shape: UpperShape, from: number, to: number, spacing = 8.6): string {
  const edgeAt = (x: number, opacity: number) =>
    drawLine(
      [
        [x, from],
        [x, to],
      ],
      0.25,
      opacity,
    );
  let placket = edgeAt(1.5, 0.3) + edgeAt(-1.5, 0.22);
  for (let y = from - 1; y > to + 3; y -= spacing) {
    placket += drawButton(0, y, 0.55, shape.shades.button);
  }
  return placket;
}

/** Halfway between hem and chest, where the edge of an open front bends. */
export const findFrontBend = ({ hem, marks }: UpperShape) => mix(hem, marks.chest, 0.5);
