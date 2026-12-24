// Tops worn against the skin or as a middle layer.
import type { Fold, Kit, Layer, Panel } from '../layer.ts';
import { drawTwice, mirrorPath } from '../paths.ts';
import { drawButtons, drawFill, drawLine, drawPatch, drawRibbing, ROUND_ENDS } from '../strokes.ts';
import {
  BODY_FOLDS,
  LONG_SLEEVED,
  LONG_SLEEVED_FOLDS,
  layLeavesOver,
  makeSleevedPanels,
  shapeShortSleeve,
  shapeSleeve,
  shapeTorso,
  TEE,
} from './cuts.ts';
import { drawHoodInside, HOOD } from './hood.ts';
import {
  CUFF_STITCHES,
  drawButtonCuffs,
  drawCollar,
  drawCrewNeck,
  drawNeckband,
  drawRibbedEnds,
  followHem,
} from './trim.ts';

const SHORT_SLEEVED_FOLDS: Fold[] = [
  ...BODY_FOLDS,
  [76, 112, 62, 146, 60, 188, 8],
  [324, 112, 340, 150, 342, 188, 8],
  [94, 178, 78, 186, 66, 204, 4],
  [306, 176, 322, 182, 336, 198, 4],
];

/** A little lighter than dark cloth, darker than any other, so buttons can be seen. */
const findContrast = (kit: Kit, lighter: number, darker: number) =>
  kit.tone(kit.lightness < 0.2 ? lighter : -darker);

export function drawTee(kit: Kit): Layer {
  const cut = TEE;
  return {
    ...drawCrewNeck(kit, cut, 10, 0.02, 2.8),
    panels: makeSleevedPanels(shapeTorso(cut), shapeShortSleeve(cut), 28),
    folds: SHORT_SLEEVED_FOLDS,
    stitches: drawTwice('M27 173Q50 193 82 205') + followHem(cut, 9) + followHem(cut, 6.5),
  };
}

export function drawPolo(kit: Kit): Layer {
  const cut = { ...TEE, neckHalf: 38, frontY: 92, neckY: 58 };
  const collar = drawCollar(kit, { top: 46, neckHalf: 30, tipY: 106, tipX: 151, meetY: 90 });
  const cuffs = 'M22 177Q50 199 84 208';
  const placket = drawPatch(kit, 'M191 92L209 92L209 170L191 170Z');
  const leaves = collar.leaves.map((leaf): Panel => ({ ...leaf, turn: false }));
  return {
    behind: collar.behind,
    panels: [
      ...makeSleevedPanels(shapeTorso(cut), shapeShortSleeve(cut), 28),
      ...layLeavesOver(leaves, placket),
    ],
    folds: SHORT_SLEEVED_FOLDS,
    bands: drawRibbing(kit, drawTwice(cuffs), 13),
    seams: drawTwice('M26 168Q54 190 86 200M91 394L88 420'),
    stitches: 'M193 165L207 165' + followHem(cut, 8),
    over: drawButtons(
      kit,
      [
        [200, 108],
        [200, 132],
        [200, 156],
      ],
      3.1,
      kit.lightness > 0.6 ? '#f4f1ea' : findContrast(kit, 0.35, 0.35),
    ),
  };
}

export function drawJumper(kit: Kit): Layer {
  const cut = { ...LONG_SLEEVED, hemX: 102, armpitX: 94 };
  const neck = drawCrewNeck(kit, cut, 14);
  const ends = drawRibbedEnds(kit, cut, 25);
  return {
    ...neck,
    ...ends,
    panels: makeSleevedPanels(
      shapeTorso(cut),
      shapeSleeve(cut, { outer: [28, 398], inner: [69, 409], fullness: 2 }),
    ),
    folds: LONG_SLEEVED_FOLDS,
  };
}

const TUBE_FOLDS: Fold[] = [
  [170, 32, 164, 50, 174, 74, 6],
  [226, 30, 232, 52, 222, 78, 6],
  [164, 62, 200, 86, 236, 62, 4],
];
export function drawRollNeck(kit: Kit): Layer[] {
  const cut = { ...LONG_SLEEVED, hemX: 101, neckHalf: 38, frontY: 84 };
  const tube =
    'M160 66C157 48 158 34 163 25Q200 17 237 25C242 34 243 48 240 66Q222 88 200 88Q178 88 160 66Z';
  return [
    {
      ...drawRibbedEnds(kit, cut, 24),
      panels: makeSleevedPanels(
        shapeTorso(cut),
        shapeSleeve(cut, { outer: [28, 398], inner: [69, 409] }),
      ),
      folds: LONG_SLEEVED_FOLDS,
    },
    {
      panels: [{ path: tube, turn: false }],
      bands:
        drawRibbing(kit, 'M150 46Q200 62 250 46', 92, 0.02, 5) +
        drawFill('M166 25Q200 33 234 25Q200 18 166 25Z', kit.ink, 0.6),
      folds: TUBE_FOLDS,
    },
  ];
}

export function drawCardigan(kit: Kit): Layer {
  const cut = { ...LONG_SLEEVED, hemX: 100 };
  const ends = drawRibbedEnds(kit, cut, 24);
  const leftBand = 'M160 58C163 110 184 164 194 206L194 425.5';
  const ring = drawNeckband(kit, {
    front: `M160 61C163 110 184 164 200 210C216 164 237 110 240 61`,
    left: 160,
    neckY: 61,
    width: 14,
    tone: -0.03,
    pitch: 4,
  });
  const pocket = 'M112 322Q140 327 166 326L166 394L112 390Z';
  return {
    ...ends,
    behind: ring.behind,
    panels: makeSleevedPanels(
      shapeTorso(cut, 'M200 206C188 166 164 116 160 56'),
      shapeSleeve(cut, { outer: [28, 398], inner: [69, 409], fullness: 2 }),
    ),
    folds: LONG_SLEEVED_FOLDS,
    trim:
      drawPatch(kit, drawTwice(pocket)) +
      [mirrorPath(leftBand), leftBand]
        .map(path => drawLine(path, kit.ink, 16.5, 0.55) + drawRibbing(kit, path, 15, -0.02, 4))
        .join(''),
    seams: ends.seams + drawTwice('M112 332Q140 337 166 336'),
    over: drawButtons(
      kit,
      [222, 262, 302, 342, 382, 414].map(y => [195, y]),
      4.6,
      kit.lightness > 0.5 ? kit.tone(-0.5) : findContrast(kit, 0.22, 0.4),
    ),
  };
}

/** Mother-of-pearl on light cloth, dark buttons on black. */
function findShirtButtonColour(kit: Kit): string {
  if (kit.lightness > 0.45) {
    return '#f6f3ec';
  }
  return kit.lightness < 0.15 ? kit.tone(0.2) : '#e4dfd4';
}

export function drawShirt(kit: Kit): Layer {
  const cut = { ...LONG_SLEEVED, neckHalf: 37, frontY: 88, neckY: 53, hemY: 398, hemMiddleY: 438 };
  const collar = drawCollar(kit);
  const placketAndPocket = drawPatch(
    kit,
    'M191.5 84L208.5 84L208.5 438L191.5 438ZM240 176L282 176L282 217L261 226L240 217Z',
  );
  const curvedHem = 'C100 404 112 414 134 426Q160 438 200 438';
  const panels = [
    ...makeSleevedPanels(shapeTorso(cut, undefined, curvedHem), shapeSleeve(cut)),
    ...layLeavesOver(collar.leaves, placketAndPocket),
  ];
  return {
    behind: collar.behind,
    panels,
    folds: LONG_SLEEVED_FOLDS,
    bands: drawButtonCuffs(kit),
    seams: drawTwice('M113 98Q140 94 158 84'),
    stitches:
      collar.stitches +
      'M194.5 100L194.5 438M205.5 100L205.5 438M240 182L282 182' +
      CUFF_STITCHES +
      'M99 394C116 412 148 432 200 432C252 432 284 412 301 394',
    over: drawButtons(
      kit,
      [[200, 95], ...[126, 170, 214, 258, 302, 346, 390].map(y => [200, y]), [62, 398], [338, 398]],
      3.2,
      findShirtButtonColour(kit),
    ),
  };
}

export function drawOvershirt(kit: Kit): Layer {
  const cut = {
    ...LONG_SLEEVED,
    neckHalf: 37,
    frontY: 88,
    neckY: 53,
    hemX: 92,
    hemY: 420,
    hemMiddleY: 427,
    shoulderX: 108,
  };
  const collar = drawCollar(kit, { tipY: 120, tipX: 146 });
  const pocket = 'M122 176L170 176L170 228L146 237L122 228Z';
  const flap = 'M120 168L172 168L172 186L146 197L120 186Z';
  const placketAndPockets =
    drawPatch(kit, `M190 84L210 84L210 427L190 427Z${drawTwice(pocket)}`) +
    drawPatch(kit, drawTwice(flap), 0.06, 0.65);
  const panels = [
    ...makeSleevedPanels(
      shapeTorso(cut),
      shapeSleeve(cut, { outer: [25, 398], inner: [69, 409], fullness: 3 }),
    ),
    ...layLeavesOver(collar.leaves, placketAndPockets),
  ];
  return {
    behind: collar.behind,
    panels,
    folds: LONG_SLEEVED_FOLDS,
    bands: drawButtonCuffs(kit),
    stitches:
      collar.stitches +
      drawTwice('M123 171L123 184L146 193.5L169 184L169 171M193.5 100L193.5 427') +
      CUFF_STITCHES +
      followHem(cut, 9),
    over: drawButtons(
      kit,
      [
        [200, 97],
        ...[138, 187, 236, 285, 334, 383].map(y => [200, y]),
        [146, 188],
        [254, 188],
        [62, 398],
        [338, 398],
      ],
      4.4,
      kit.tone(kit.lightness < 0.25 ? -0.55 : -0.62),
    ),
  };
}

const POUCH_FOLDS: Fold[] = [
  [152, 312, 160, 340, 156, 378, 5],
  [250, 312, 242, 340, 248, 376, 5],
];
const HOOD_FOLDS: Fold[] = [
  [154, 40, 146, 66, 168, 100, 6],
  [248, 40, 254, 68, 232, 102, 6],
];
export function drawHoodie(kit: Kit): Layer[] {
  const cut = { ...LONG_SLEEVED, neckHalf: 46, neckY: 64, frontY: 118, shoulderY: 85 };
  const ends = drawRibbedEnds(kit, cut, 26);
  const cords = 'M185 112C181 138 187 158 182 188M215 112C220 136 213 154 218 178';
  const pouch = 'M150 304Q200 299 250 304L280 372Q279 388 264 392L136 392Q121 388 120 372Z';
  const drawEyelet = (x: number) =>
    `<circle cx='${x}' cy='111' r='3.4' fill='#8d8a84' stroke='#00000066'/>`;
  return [
    {
      ...ends,
      panels: makeSleevedPanels(
        shapeTorso(cut),
        shapeSleeve(cut, { outer: [26, 398], inner: [70, 409], fullness: 4 }),
      ),
      folds: [...LONG_SLEEVED_FOLDS, ...POUCH_FOLDS],
      trim: drawPatch(kit, pouch, 0.02),
      stitches: 'M155 308L126 372M245 308L274 372M152 309Q200 304 248 309' + followHem(cut, 29),
    },
    {
      panels: [{ path: HOOD, turn: 4 }],
      trim: drawHoodInside(kit, kit.lightness < 0.2 ? -0.5 : -0.38),
      folds: HOOD_FOLDS,
      stitches: 'M197 114C170 98 151 76 155 46M203 114C230 98 249 76 245 46',
      over:
        drawLine(cords, '#000', 4, 0.22, `transform='translate(1.5 2)' ${ROUND_ENDS}`) +
        drawLine(
          cords,
          kit.lightness > 0.7 ? kit.tone(-0.12) : kit.tone(0.55),
          3.4,
          1,
          ROUND_ENDS,
        ) +
        drawLine('M182.5 180L181.8 189M217.5 170L218.2 179', kit.tone(-0.4), 4) +
        drawEyelet(185) +
        drawEyelet(215),
    },
  ];
}
