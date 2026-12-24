// Everything worn on the upper body, dresses included.
import type { DrawnGarment, GarmentInput } from './garment.ts';
import { drawBothSides, drawLine, drawPath, drawWhole, mirror, mix, type Point } from './paths.ts';
import type { Sleeves } from './sleeves.ts';
import { drawUpperDetails } from './upper-details.ts';
import { shapeUpper, type UpperShape } from './upper-shape.ts';
import { findFrontBend } from './upper-trim.ts';

export function drawUpper(input: GarmentInput): DrawnGarment {
  const shape = shapeUpper(input);
  const { sleeves, marks, seam } = shape;
  const { back, details } = drawUpperDetails(shape);
  const [sleeveEndX, sleeveEndY] = sleeves ? marks.armAt(sleeves.length, 0) : seam;
  return {
    back,
    cloth: [...(sleeves?.paths ?? []), ...drawBody(shape)],
    details:
      drawArmholes(shape) +
      details +
      drawHang(shape) +
      (sleeves && !shape.isShortSleeved ? drawSleeveFolds(sleeves, shape) : ''),
    notes: {
      Chest: [shape.chestHalf, marks.chest],
      Shoulders: [seam[0], seam[1]],
      Sleeves: [sleeveEndX, sleeveEndY],
      ...(shape.type === 'dress' && {
        Waist: [shape.waistHalf, marks.waist],
        Hips: [shape.hipHalf, marks.hip],
      }),
    },
  };
}

/** One piece when closed, two fronts when open. */
function drawBody(shape: UpperShape): string[] {
  const { neckHalf, top, neck, side, hem, marks, gapAt } = shape;
  if (!shape.isOpen) {
    return [drawWhole([...neck, ...side, [0, hem - 0.5]])];
  }
  const bend = findFrontBend(shape);
  const front: Point[] = [
    [neckHalf, top, 1],
    ...side,
    [gapAt(hem), hem - 0.3, 1],
    [gapAt(bend), bend],
    [gapAt(marks.chest), marks.chest],
    [neckHalf - 2.6, top - 7],
  ];
  return [drawPath(front), drawPath(mirror(front))];
}

function drawArmholes({ isBare, seam, armpit, chestHalf }: UpperShape): string {
  if (isBare) {
    return '';
  }
  const [seamX, seamY] = seam;
  const armhole: Point[] = [
    [seamX, seamY],
    [seamX - 2.1, mix(seamY, armpit, 0.55)],
    [chestHalf, armpit],
  ];
  return drawBothSides(drawLine(armhole, 0.4, 0.32));
}

/** How it hangs: pulled lines when tight, soft folds when there is cloth to spare. */
function drawHang(shape: UpperShape): string {
  const { type, looseness, chestHalf, armpit, marks } = shape;
  // a roll neck is meant to be tight
  if (looseness < 1.025 && type !== 'roll') {
    return drawPulledLines(shape);
  }
  if (type === 'dress' || type === 'gilet') {
    return '';
  }
  const underArm: Point[] = [
    [chestHalf - 0.6, armpit - 1],
    [chestHalf * 0.72, armpit - 9],
    [chestHalf * 0.7, armpit - 15],
  ];
  const atWaist: Point[] = [
    [chestHalf * 0.92, marks.waist + 5],
    [chestHalf * 0.74, marks.waist - 1],
    [chestHalf * 0.7, marks.waist - 7],
  ];
  const reachesWaist = Math.max(shape.hem, marks.crotch - 1) < marks.waist;
  const hasRoom = looseness > 1.13 && reachesWaist;
  return (
    drawBothSides(drawLine(underArm, 0.7, 0.08)) +
    (hasRoom ? drawBothSides(drawLine(atWaist, 0.9, 0.13)) : '')
  );
}

function drawPulledLines({ chestHalf, marks }: UpperShape): string {
  const lineAt = (down: number): Point[] => [
    [chestHalf * 0.96, marks.chest + 3 - down],
    [chestHalf * 0.62, marks.chest + 1.8 - down],
    [chestHalf * 0.3, marks.chest + 2.4 - down],
  ];
  return [0, 4.5, 9].map(down => drawBothSides(drawLine(lineAt(down), 0.4, 0.28))).join('');
}

/** A crease at the elbow, and cloth that bunches up when the sleeve is too long. */
function drawSleeveFolds({ length, endHalf }: Sleeves, { marks }: UpperShape): string {
  const { armAt } = marks;
  const elbow = [
    armAt(length * 0.49, -endHalf),
    armAt(length * 0.515, -endHalf * 0.3),
    armAt(length * 0.5, endHalf * 0.4),
  ];
  let folds = drawBothSides(drawLine(elbow, 0.5, 0.15));
  const surplus = length - marks.armLength;
  if (surplus <= 2.5) {
    return folds;
  }
  for (let index = 0; index < Math.min(4, surplus / 1.6); index++) {
    const up = index * 2.6;
    const fold = [
      armAt(length - 7 - up, endHalf + 0.6),
      armAt(length - 6 - up, 0),
      armAt(length - 7.4 - up, -endHalf - 0.4),
    ];
    folds += drawBothSides(drawLine(fold, 0.5, 0.26));
  }
  return folds;
}
