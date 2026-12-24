// Jackets that zip or button up.
import type { Fold, Kit, Layer } from '../layer.ts';
import { closeHalf, drawTwice, WIDTH } from '../paths.ts';
import { drawButtons, drawFill, drawLine, drawPatch, drawZip } from '../strokes.ts';
import {
  type Cut,
  LONG_SLEEVED,
  LONG_SLEEVED_FOLDS,
  layLeavesOver,
  makeSleevedPanels,
  shapeSleeve,
  shapeTorso,
} from './cuts.ts';
import { drawHoodInside, HOOD } from './hood.ts';
import {
  CUFF_STITCHES,
  drawButtonCuffs,
  drawCollar,
  drawCrewNeck,
  drawRibbedEnds,
  followHem,
} from './trim.ts';

export function drawJacket(kit: Kit): Layer {
  if (kit.weave === 'denim') {
    return drawTruckerJacket(kit);
  }
  const cut = {
    ...LONG_SLEEVED,
    neckHalf: 41,
    neckY: 56,
    frontY: 101,
    hemX: 105,
    hemY: 402,
    hemMiddleY: 408,
    armpitX: 93,
  };
  const ends = drawRibbedEnds(kit, cut, 28);
  const welt = 'M128 338L160 288L168 293L137 343Z';
  const neck = drawCrewNeck(kit, cut, 18, 0.02);
  return {
    ...neck,
    ...ends,
    panels: makeSleevedPanels(
      shapeTorso(cut),
      shapeSleeve(cut, { outer: [26, 398], inner: [70, 409], fullness: 5 }),
    ),
    folds: LONG_SLEEVED_FOLDS,
    trim: drawPatch(kit, drawTwice(welt), 0.05, 0.7) + neck.trim,
    seams: ends.seams + 'M193 104L193 380M207 104L207 380',
    stitches: drawTwice('M171 290L140 341'),
    over: drawZip(kit, 200, 93, 408, 114),
  };
}

const TRUCKER: Cut = {
  ...LONG_SLEEVED,
  neckHalf: 37,
  frontY: 88,
  neckY: 53,
  hemX: 101,
  hemY: 404,
  hemMiddleY: 410,
  armpitX: 93,
};
const TRUCKER_BUTTONS = [
  [200, 97],
  [200, 150],
  [200, 205],
  [200, 260],
  [200, 315],
  [200, 366],
  [200, 396],
  [148, 183],
  [252, 183],
  [62, 397],
  [338, 397],
];
function drawTruckerJacket(kit: Kit): Layer {
  const collar = drawCollar(kit, { tipY: 118, tipX: 147 });
  const flap = 'M124 164L172 164L172 178L148 192L124 178Z';
  const hemBand = followHem(TRUCKER, 13);
  const sewnOn =
    drawPatch(kit, 'M190 84L210 84L210 410L190 410Z', 0.04) +
    drawLine(hemBand, kit.ink, 27.5, 0.5) +
    drawLine(hemBand, kit.tone(0.03), 26) +
    drawLine(hemBand, `url(#${kit.id}t)`, 26) +
    drawPatch(kit, drawTwice(flap), 0.06, 0.7);
  const panels = [
    ...makeSleevedPanels(
      shapeTorso(TRUCKER),
      shapeSleeve(TRUCKER, { outer: [25, 396], inner: [69, 407], fullness: 4 }),
    ),
    ...layLeavesOver(collar.leaves, sewnOn),
  ];
  return {
    behind: collar.behind,
    panels,
    folds: LONG_SLEEVED_FOLDS,
    thread: '#c88c4e',
    bands: drawButtonCuffs(kit),
    seams: drawTwice('M116 160L190 160M128 184L150 384M166 184L178 384'),
    stitches:
      collar.stitches +
      drawTwice(
        'M116 163L190 163M131 184L153 384M163 184L175 384M127 167L127 177L148 188L169 177L169 167M193 102L193 384',
      ) +
      CUFF_STITCHES +
      followHem(TRUCKER, 23) +
      followHem(TRUCKER, 4),
    over: drawButtons(kit, TRUCKER_BUTTONS, 4.2, '#b98a52'),
  };
}

const HOOD_FOLDS: Fold[] = [
  [154, 40, 146, 66, 168, 100, 7],
  [248, 40, 254, 68, 232, 102, 7],
  [170, 22, 200, 12, 232, 24, 6],
];
export function drawShell(kit: Kit): Layer[] {
  const cut = {
    ...LONG_SLEEVED,
    neckHalf: 44,
    neckY: 63,
    frontY: 110,
    shoulderX: 107,
    shoulderY: 83,
    hemX: 88,
    hemY: 436,
    hemMiddleY: 443,
  };
  const pocketTone = kit.lightness < 0.25 ? 0.1 : -0.14;
  const pocket = 'M122 352L154 296L163 301L132 357Z';
  const tab = 'M42 388L76 395L75 407L41 402Z';
  const ends = 'M168 106C166 122 170 134 168 150M232 106C234 120 229 132 232 146';
  const drawEyelet = (x: number) =>
    `<circle cx='${x}' cy='106' r='3' fill='#8d8a84' stroke='#00000066'/>`;
  return [
    {
      panels: makeSleevedPanels(
        shapeTorso(cut),
        shapeSleeve(cut, { outer: [24, 400], inner: [71, 412], fullness: 5 }),
      ),
      folds: LONG_SLEEVED_FOLDS,
      trim:
        drawPatch(kit, 'M190 106L210 106L210 443L190 443Z', 0.04) +
        drawPatch(kit, drawTwice(pocket), pocketTone, 0.7),
      bands: drawPatch(kit, drawTwice(tab), -pocketTone * 0.7, 0.7),
      seams: drawTwice('M22 384Q50 394 78 396M113 130Q156 144 190 142'),
      stitches: followHem(cut, 12),
      over: drawZip(kit, 200, 112, 442, 136, kit.tone(kit.lightness < 0.4 ? 0.3 : -0.35)),
    },
    {
      panels: [{ path: HOOD, turn: false }],
      trim: drawHoodInside(kit, kit.lightness < 0.2 ? 0.1 : -0.42),
      folds: HOOD_FOLDS,
      seams: drawTwice('M196 118C168 102 148 78 152 44'),
      over:
        drawLine(ends, kit.tone(kit.lightness < 0.4 ? 0.35 : -0.45), 2.6) +
        `<path d='M165 146h6v9h-6zM229 142h6v9h-6z' fill='#24252a'/>` +
        drawEyelet(168) +
        drawEyelet(232),
    },
  ];
}

const COLLAR_FOLDS: Fold[] = [
  [158, 60, 176, 80, 196, 84, 7],
  [242, 60, 224, 80, 204, 84, 7],
  [160, 40, 180, 48, 197, 48, 6],
  [204, 48, 222, 48, 242, 40, 6],
];
/** Heights of the quilting seams, down to the hem. */
const QUILT_ROWS = [150, 196, 242, 288, 334, 380, 424];
const QUILT_SEAMS = QUILT_ROWS.slice(0, -1);
/** The left side bulges between two seams: how far out, and where it comes back in. */
const BULGES: [outX: number, inX: number][] = [
  [82, 92],
  [80, 91],
  [80, 91],
  [80, 91],
  [81, 92],
  [84, 96],
];

/** Light on a padded row, left and right of the zip. */
const makePuff = (y: number, edge: number): Fold[] => [
  [edge, y, 146, y + 8, 194, y + 4, 9],
  [206, y + 4, 254, y + 8, WIDTH - edge, y, 9],
];
/** A small crease where the cloth is gathered into a seam. */
const makePucker = (x: number, y: number): Fold => [x, y + 3, x + 2, y + 9, x + 1, y + 17, 2.5];

const makeQuiltFolds = (): Fold[] => [
  ...makePuff(112, 126),
  ...QUILT_SEAMS.flatMap((y, index) => [
    ...makePuff(y + 21, 90),
    makePucker(118 + ((index * 13) % 50), y),
    makePucker(168 - ((index * 7) % 30), y),
    makePucker(232 + ((index * 11) % 40), y),
    makePucker(290 - ((index * 5) % 20), y),
  ]),
];

/** The first seam is shorter, because the armholes cut into it. */
const drawQuiltSeam = (y: number, index: number) => {
  const [left, right] = index === 0 ? [104, 296] : [91, 309];
  return `M${left} ${y}Q150 ${y + 7} 194 ${y + 6}M206 ${y + 6}Q250 ${y + 7} ${right} ${y}`;
};

export function drawGilet(kit: Kit): Layer[] {
  const side = QUILT_ROWS.slice(1)
    .map((y, index) => `Q${BULGES[index][0]} ${y - 24} ${BULGES[index][1]} ${y}`)
    .join('');
  const body = closeHalf(
    `M200 100C180 96 160 80 156 60Q136 68 120 76C128 110 122 134 104 150${side}Q148 431 200 431`,
  );
  const collar =
    'M156 68C153 50 155 38 162 31Q200 22 238 31C245 38 247 50 244 68C236 90 218 102 200 104C182 102 164 90 156 68Z';
  return [
    {
      panels: [{ path: body }],
      folds: makeQuiltFolds(),
      seams: QUILT_SEAMS.map(drawQuiltSeam).join('') + drawTwice('M124 78C132 110 127 136 109 152'),
      over: drawZip(kit, 200, 100, 430),
    },
    {
      panels: [{ path: collar }],
      bands: drawFill('M165 33Q200 41 235 33Q200 24 165 33Z', kit.ink, 0.75),
      folds: COLLAR_FOLDS,
      seams: 'M156 58Q176 74 196 76M244 58Q224 74 204 76',
      over: drawZip(kit, 200, 38, 103, 46),
    },
  ];
}
