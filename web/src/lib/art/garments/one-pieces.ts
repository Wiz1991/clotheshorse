// Skirts, dresses and jumpsuits.
import type { Fold, Kit, Layer } from '../layer.ts';
import { closeHalf, drawTwice, mirrorPath, movePath } from '../paths.ts';
import { drawButtons, drawLabel, drawPatch } from '../strokes.ts';
import {
  type Cut,
  LONG_SLEEVED,
  layLeavesOver,
  makeSleevedPanels,
  shapeShortSleeve,
  shapeTorso,
} from './cuts.ts';
import { followHems, makeGathers, makeLegPanels, shapeWaistband } from './legs.ts';
import { drawCollar, drawNeckband } from './trim.ts';

/** Folds that fan out from the waist. */
const makePleats = (top: number, hemY: number, hemX: number, places: [number, number][]): Fold[] =>
  places.map(([x, width]) => {
    const side = (x - 200) / 100;
    return [
      200 + side * 48,
      top + (Math.abs(x - 190) % 13),
      200 + side * 70,
      (top + hemY) / 2,
      200 + side * (200 - hemX) * 0.92,
      hemY,
      width,
    ];
  });

const PLEATS: [number, number][] = [
  [118, 14],
  [160, 13],
  [206, 14],
  [250, 13],
  [290, 13],
  [138, 6],
  [183, 5],
  [230, 6],
  [270, 5],
];

const SLIM_SKIRT_FOLDS: Fold[] = [
  [130, 110, 124, 240, 134, 410, 16],
  [262, 110, 268, 240, 260, 410, 16],
  [116, 150, 150, 168, 176, 196, 5],
  [284, 154, 254, 172, 230, 200, 5],
];

/** How far out the hem starts, for each cut. */
type HemPlaces = Record<'slim' | 'straight' | 'wide', number>;
const findHemX = ({ art }: Kit, places: HemPlaces) =>
  art.cut === 'slim' || art.cut === 'wide' ? places[art.cut] : places.straight;

export function drawSkirt(kit: Kit): Layer[] {
  const isSlim = kit.art.cut === 'slim';
  const hemX = findHemX(kit, { slim: 108, straight: 78, wide: 54 });
  const hemY = 420;
  const band = shapeWaistband(kit, { waistHalf: 66, top: 66 }, 18);
  const wave = isSlim ? 0 : 7;
  const hem = (up: number) =>
    `M${hemX} ${hemY - 8 - up}Q${hemX + 26} ${hemY + wave - up} ${hemX + 48} ${hemY + 2 - up}Q${hemX + 74} ${hemY - 4 + wave * 2 - up} 200 ${hemY + 8 - up}`;
  return [
    {
      behind: band.behind + drawLabel(200, 62, 22, 9),
      panels: [
        {
          path: closeHalf(
            `M200 74Q167 74 134 66C126 106 112 136 108 172C${hemX + 20} 256 ${hemX + 8} 346 ${hem(0).slice(1)}`,
          ),
          middle: 200,
        },
      ],
      seams: 'M263 92L269 146',
      stitches: drawTwice(hem(12)),
      folds: isSlim ? SLIM_SKIRT_FOLDS : makePleats(94, hemY - 4, hemX, PLEATS),
    },
    { flush: true, panels: [{ path: band.outline, tone: 0.03 }] },
  ];
}

const BODICE_FOLDS: Fold[] = [
  [124, 138, 146, 156, 160, 188, 5],
  [276, 138, 254, 158, 238, 188, 5],
  [150, 76, 146, 120, 160, 180, 12],
  [254, 76, 250, 120, 240, 180, 12],
  [94, 78, 84, 100, 88, 130, 6],
  [306, 78, 318, 102, 314, 130, 6],
];
export function drawDress(kit: Kit): Layer {
  const hemX = findHemX(kit, { slim: 114, straight: 82, wide: 64 });
  const hemY = 442;
  const hem = (up: number) =>
    `M${hemX} ${hemY - 8 - up}Q${hemX + 26} ${hemY + 4 - up} ${hemX + 50} ${hemY - up}Q${hemX + 78} ${hemY + 8 - up} 200 ${hemY + 6 - up}`;
  const sleeve =
    'M123 48C104 56 84 80 68 118Q86 134 108 140Q113 135 117 128C127 100 127 78 123 48Z';
  const body = closeHalf(
    `M200 100C190 82 170 60 163 36Q142 40 122 48C127 80 128 100 116 128C120 154 129 170 134 188C122 224 ${hemX + 14} 344 ${hem(0).slice(1)}`,
  );
  const neck = drawNeckband(kit, {
    front: 'M163 38C170 60 190 82 200 100C210 82 230 60 237 38',
    left: 163,
    neckY: 38,
    width: 7,
    tone: 0.02,
    pitch: 2.8,
  });
  return {
    ...neck,
    panels: [
      { path: body, middle: 200 },
      { path: sleeve, turn: 26 },
      { path: mirrorPath(sleeve), turn: -26 },
    ],
    seams: 'M132 188Q200 200 268 188' + drawTwice('M150 190L152 152'),
    stitches: drawTwice('M68 111Q88 127 112 133' + hem(8)),
    folds: [...makePleats(200, hemY - 6, hemX, PLEATS), ...BODICE_FOLDS],
  };
}

const JUMPSUIT_LEG_FOLDS: Fold[] = [
  [140, 270, 144, 350, 148, 438, 15],
  [262, 270, 260, 350, 254, 438, 15],
  [196, 260, 174, 254, 146, 236, 5],
  [204, 260, 228, 256, 254, 238, 5],
  [193, 274, 176, 296, 160, 330, 4],
  [208, 276, 224, 300, 238, 326, 4],
  [184, 336, 158, 350, 124, 352, 4],
  [217, 342, 246, 354, 278, 350, 4],
];
const JUMPSUIT_TOP_FOLDS: Fold[] = [
  [124, 124, 146, 146, 152, 190, 6],
  [276, 122, 256, 148, 246, 190, 6],
  [96, 80, 90, 100, 96, 128, 5],
  [304, 80, 312, 100, 306, 128, 5],
];
const drawBuckle = (kit: Kit) => {
  const frame = `<path d='M187 191h26v22h-26z' fill='none'`;
  const colour = kit.tone(kit.lightness < 0.3 ? 0.4 : -0.45);
  return `${frame} stroke='#00000066' stroke-width='4.5'/>${frame} stroke='${colour}' stroke-width='3'/>`;
};

const JUMPSUIT: Cut = {
  ...LONG_SLEEVED,
  neckHalf: 30,
  neckY: 34,
  frontY: 68,
  shoulderX: 127,
  shoulderY: 48,
  armpitX: 121,
  armpitY: 116,
  hemX: 128,
  hemY: 202,
  hemMiddleY: 208,
};
const JUMPSUIT_BUTTONS = [
  [200, 76],
  [200, 100],
  [200, 124],
  [200, 148],
  [200, 172],
];
export function drawJumpsuit(kit: Kit): Layer[] {
  const legs = {
    waistHalf: 72,
    top: 192,
    hipHalf: 83,
    crotch: 262,
    outer: kit.art.cut === 'slim' ? 130 : 108,
    inner: 185,
    hem: 448,
  };
  const sleeve = shapeShortSleeve(JUMPSUIT, { outer: [74, 116], inner: [108, 138] });
  const collar = drawCollar(kit, { top: 24, neckHalf: 22, tipY: 80, tipX: 158, meetY: 66 });
  const pocket = 'M136 214L123 252';
  const pouch = 'M142 100L176 100L176 128L159 134L142 128Z';
  const belt = 'M126 188Q200 199 274 188L275 207Q200 218 125 207Z';
  const placketAndPouches = drawPatch(kit, `M193 64L207 64L207 208L193 208Z${drawTwice(pouch)}`);
  const panels = [
    ...makeSleevedPanels(shapeTorso(JUMPSUIT), sleeve, 24),
    ...layLeavesOver(collar.leaves, placketAndPouches),
    { path: belt, turn: 90, tone: 0.06, flat: true } as const,
  ];
  return [
    {
      panels: makeLegPanels(legs, 6),
      seams: `M200 214L200 262` + drawTwice(pocket),
      stitches: drawTwice(movePath(pocket, 4, 1)) + followHems(legs, 9),
      folds: [
        ...JUMPSUIT_LEG_FOLDS,
        // only the two in the middle, the pockets are where the others would be
        ...makeGathers({ ...legs, top: 186 }, 24).slice(2, 4),
      ],
    },
    {
      behind: collar.behind,
      panels,
      folds: JUMPSUIT_TOP_FOLDS,
      seams: drawTwice('M78 108Q94 122 113 130'),
      stitches: collar.stitches + drawTwice('M142 107L176 107'),
      over:
        drawBuckle(kit) +
        drawButtons(kit, JUMPSUIT_BUTTONS, 3, kit.tone(kit.lightness < 0.25 ? 0.3 : -0.5)),
    },
  ];
}
