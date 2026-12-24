// Pyjamas: a piped jacket over trousers.
import type { Fold, Kit, Layer, Panel } from '../layer.ts';
import { drawTwice, mirrorPath } from '../paths.ts';
import {
  drawButtons,
  drawFill,
  drawLabel,
  drawLine,
  drawPatch,
  inkEdge,
  ROUND_ENDS,
} from '../strokes.ts';
import {
  type Cut,
  LONG_SLEEVED,
  layLeavesOver,
  makeSleevedPanels,
  shapeSleeve,
  shapeTorso,
} from './cuts.ts';
import { followHems, type LegCut, makeLegPanels } from './legs.ts';

const PYJAMA_LEG_FOLDS: Fold[] = [
  [142, 350, 146, 400, 150, 446, 14],
  [256, 350, 256, 400, 252, 446, 14],
  [122, 410, 150, 424, 180, 418, 4],
  [280, 418, 252, 426, 222, 408, 4],
];
const PYJAMA_TOP_FOLDS: Fold[] = [
  [146, 130, 138, 220, 150, 330, 18],
  [262, 140, 254, 230, 258, 330, 16],
  [102, 158, 126, 180, 138, 236, 5],
  [298, 156, 276, 178, 262, 226, 5],
  [90, 90, 64, 160, 58, 240, 13],
  [310, 90, 336, 164, 342, 244, 13],
  [82, 200, 68, 220, 48, 228, 4],
  [318, 194, 334, 214, 352, 220, 4],
  [320, 222, 336, 238, 352, 256, 4],
];
/** The back of the collar and the inside of the jacket. */
const drawPyjamaNeck = (kit: Kit) =>
  drawFill('M168 27Q200 21 232 27L238 80L200 156L162 80Z', kit.tone(-0.12), 1, inkEdge(kit, 0.6)) +
  drawFill('M166 42Q200 54 234 42L238 80L200 156L162 80Z', kit.tone(-0.32), 1, inkEdge(kit, 0.4)) +
  drawLabel(200, 56);

const PYJAMA_LEGS: LegCut = {
  waistHalf: 68,
  top: 250,
  hipHalf: 80,
  crotch: 330,
  outer: 113,
  inner: 187,
  hem: 450,
};
const PYJAMA_JACKET: Cut = {
  ...LONG_SLEEVED,
  neckHalf: 34,
  neckY: 40,
  shoulderX: 110,
  shoulderY: 61,
  armpitX: 97,
  armpitY: 150,
  hemX: 98,
  hemY: 336,
  hemMiddleY: 342,
};
const PYJAMA_BUTTONS = [
  [200, 164],
  [200, 207],
  [200, 250],
  [200, 293],
];
export function drawPyjamas(kit: Kit): Layer[] {
  const piping = kit.lightness > 0.55 ? kit.tone(-0.5) : kit.tone(0.75);
  const leaf =
    'M170 27C162 27 158 33 155 40C148 54 142 66 139 80L158 88L149 99C162 122 182 140 199.5 152C190 120 177 78 170 27Z';
  const edgeLine = 'M155 40C148 54 142 66 139 80L158 88L149 99C162 122 182 140 199.5 152';
  const leaves: Panel[] = [
    { path: leaf, turn: 12, tone: 0.04, flat: true },
    { path: mirrorPath(leaf), turn: -12, tone: 0.04, flat: true },
  ];
  const placketAndPocket = drawPatch(
    kit,
    'M193.5 146L206.5 146L206.5 342L193.5 342ZM232 168L274 168L274 210L232 210Z',
  );
  const panels = [
    ...makeSleevedPanels(
      shapeTorso(PYJAMA_JACKET, 'M200 150C188 116 176 76 166 40'),
      shapeSleeve(PYJAMA_JACKET, { outer: [33, 314], inner: [71, 324] }),
    ),
    ...layLeavesOver(leaves, placketAndPocket),
  ];
  return [
    {
      panels: makeLegPanels(PYJAMA_LEGS, 0),
      folds: PYJAMA_LEG_FOLDS,
      bands: drawLine(followHems(PYJAMA_LEGS, 13), piping, 1.8),
    },
    {
      behind: drawPyjamaNeck(kit),
      panels,
      folds: PYJAMA_TOP_FOLDS,
      over:
        drawLine(
          drawTwice(edgeLine + 'M33 300Q52 308 72 311') + 'M232 177L274 177M206.5 150L206.5 341',
          piping,
          1.8,
          1,
          ROUND_ENDS,
        ) + drawButtons(kit, PYJAMA_BUTTONS, 3.8, kit.lightness > 0.4 ? '#f3efe6' : kit.tone(0.5)),
    },
  ];
}
