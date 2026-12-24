// Swimming trunks, and a swimsuit for the slim cut.
import type { Fold, Kit, Layer } from '../layer.ts';
import { closeHalf, drawTwice, movePath } from '../paths.ts';
import { drawFill, inkEdge } from '../strokes.ts';
import { drawDrawcord, followHems, makeElasticWaist, makeGathers, makeLegPanels } from './legs.ts';

const TRUNKS_FOLDS: Fold[] = [
  [122, 200, 116, 270, 128, 320, 16],
  [280, 200, 280, 270, 270, 320, 16],
  [196, 240, 170, 234, 140, 214, 5],
  [204, 241, 232, 236, 262, 218, 5],
  [193, 256, 176, 270, 152, 300, 5],
  [208, 258, 226, 278, 248, 296, 4],
];
export function drawSwimwear(kit: Kit): Layer | Layer[] {
  if (kit.art.cut === 'slim') {
    return drawSwimsuit(kit);
  }
  const cut = {
    waistHalf: 84,
    top: 118,
    hipHalf: 102,
    crotch: 244,
    outer: 84,
    inner: 190,
    hem: 326,
  };
  const waist = makeElasticWaist(
    kit,
    cut,
    24,
    drawDrawcord(kit, cut.top + 20, 52, '#f3f0e8') +
      `<path d='M183 ${cut.top + 66}h4.5v8h-4.5zM212 ${cut.top + 60}h4.5v8h-4.5z' fill='#b4b2ab' stroke='#00000066' stroke-width='.7'/>`,
  );
  const left = 200 - cut.waistHalf;
  const pocket = `M${left + 22} ${cut.top + 28}L${209 - cut.hipHalf} ${cut.top + 86}`;
  return [
    {
      behind: waist.behind,
      panels: makeLegPanels(cut),
      seams: `M200 ${cut.top + 33}L200 ${cut.crotch}` + drawTwice(pocket),
      stitches:
        drawTwice(movePath(pocket, 4, 1.5) + `M${cut.outer + 12} 296L${cut.outer + 8} 326`) +
        followHems(cut, 9),
      folds: [...TRUNKS_FOLDS, ...makeGathers(cut, 26)],
    },
    waist.layer,
  ];
}

const SWIMSUIT_FOLDS: Fold[] = [
  [140, 180, 152, 236, 142, 306, 15],
  [256, 180, 246, 236, 258, 306, 15],
  [200, 180, 192, 270, 204, 390, 14],
  [128, 236, 156, 246, 182, 232, 4],
  [272, 238, 246, 250, 220, 238, 4],
  [118, 162, 142, 180, 156, 206, 5],
  [282, 162, 260, 182, 246, 204, 5],
];
function drawSwimsuit(kit: Kit): Layer {
  return {
    behind: drawFill(
      'M148 60C166 110 234 110 252 60L262 176L138 176Z',
      kit.tone(-0.4),
      1,
      inkEdge(kit),
    ),
    panels: [
      {
        path: closeHalf(
          'M200 164C174 160 154 124 149 60Q140 57 132 60C132 106 126 132 110 158C116 196 128 222 126 248C122 282 108 306 98 326C134 336 168 366 184 404Q192 410 200 410',
        ),
        middle: 200,
      },
    ],
    stitches: drawTwice(
      'M145 60C150 134 174 164 200 169M136 60C136 110 130 136 115 160M100 330C138 340 172 370 188 408',
    ),
    folds: SWIMSUIT_FOLDS,
  };
}
