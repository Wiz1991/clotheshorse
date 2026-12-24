import { shadeColour } from '../art/colour.ts';
import { type DrawnGarment, type GarmentInput, stretchTo } from './garment.ts';
import { drawBothSides, drawLine, drawWhole, mix, type Point, STITCHES } from './paths.ts';

export function drawSkirt({ fit, body, marks, colour }: GarmentInput): DrawnGarment {
  const top = marks.waist - 1;
  const hem = Math.max(1, top - fit.length);
  const waistHalf = stretchTo(marks.waistHalf, fit.waist, body.waist) + 0.35;
  const hipHalf = stretchTo(marks.hipHalf, fit.hip, body.hip) + 0.2;
  const narrowestHem = hem > marks.hip ? 0 : marks.torsoAt(marks.crotch) * 0.96;
  const hemHalf = Math.max(narrowestHem, fit.hem * 0.47);
  const upperHip = marks.torsoAt(mix(top, hem, 0.18)) + 0.2;

  const outline: Point[] = [
    [0, top - 0.8],
    [waistHalf, top, 1],
    [Math.max(mix(waistHalf, hipHalf, 0.72), upperHip), mix(top, marks.hip, 0.6)],
    [hipHalf, marks.hip],
    [hemHalf, hem + 0.6, 1],
    [hemHalf - 0.2, hem, 1],
    [0, hem - 0.9],
  ];
  const band = drawWhole([
    [0, top - 0.8],
    [waistHalf, top, 1],
    [mix(waistHalf, hipHalf, 0.12), top - 3.4, 1],
    [0, top - 4.2],
  ]);
  const pleatAt = (share: number): Point[] => [
    [waistHalf * share, top - 5],
    [hipHalf * share, marks.hip],
    [hemHalf * share * 1.02, hem + 2.6],
  ];
  const pleats = [0.2, 0.5, 0.8]
    .map(share => drawBothSides(drawLine(pleatAt(share), 0.55, 0.17)))
    .join('');
  const hemLine: Point[] = [
    [-hemHalf, hem + 2],
    [0, hem + 1.4],
    [hemHalf, hem + 2],
  ];
  return {
    cloth: [drawWhole(outline)],
    details: `${pleats}<path d="${band}" fill="${shadeColour(colour, 0.05)}" stroke="#000" stroke-opacity=".38" stroke-width=".3"/>${drawLine(hemLine, 0.24, 0.4, '#000', STITCHES)}`,
    notes: { Waist: [waistHalf, top - 1.5], Hips: [hipHalf, marks.hip] },
  };
}
