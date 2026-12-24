// Low shoes, drawn from above. Only the left one is drawn, the other is its mirror image.
import { cleanColour, shadeColour } from '../colour.ts';
import type { Fold, Kit, Layer } from '../layer.ts';
import { format, mapPoints, movePath, round } from '../paths.ts';
import { drawFill, drawGloss, drawLine, drawPatch, inkEdge, ROUND_ENDS } from '../strokes.ts';

const FOOT =
  'M122 66C82 66 55 108 52 164C50 214 66 252 67 300C67 346 64 392 82 410C96 423 134 423 148 408C164 390 161 346 163 300C165 252 181 220 180 172C178 112 162 66 122 66Z';
/** The outline of a foot, made smaller around its middle for everything that lies inside it. */
const shapeFoot = (widthScale = 1, lengthScale = 1, down = 0) =>
  mapPoints(
    FOOT,
    (x, y) =>
      `${round(116 + (+x - 116) * widthScale)} ${round(242 + down + (+y - 242) * lengthScale)}`,
  );

const SNEAKER_FOLDS: Fold[] = [
  [74, 136, 82, 100, 112, 84, 9],
  [158, 150, 164, 190, 152, 230, 8],
  [74, 200, 74, 240, 80, 280, 7],
  [154, 300, 156, 340, 152, 376, 7],
];
const PUNCHES = [
  [118, 98],
  [106, 104],
  [130, 104],
  [96, 113],
  [118, 111],
  [140, 113],
  [106, 118],
  [130, 118],
  [118, 125],
]
  .map(([x, y]) => `M${x} ${y}h.1`)
  .join('');
/** The air holes in the toe. */
const drawPunches = (kit: Kit) =>
  `<path d='${PUNCHES}' stroke='#000000${kit.lightness < 0.3 ? 99 : '4d'}' stroke-width='3.4' stroke-linecap='round'/>`;

const LACE_ROWS = [172, 190, 208, 226, 244, 260]
  .map(
    (y, index) =>
      `M${format(93 - index * 0.8)} ${y + 3}Q118 ${y - 5} ${format(143 + index * 0.6)} ${y + 3}`,
  )
  .join('');
const LACE_BOW =
  'M112 258C96 250 84 262 90 278M120 258C138 248 152 260 146 276M110 260C104 282 100 296 104 312M124 260C130 280 134 292 130 308';
const drawLaces = (colour: string) =>
  drawLine(LACE_ROWS, '#000', 7.5, 0.2, `transform='translate(1 2.5)' ${ROUND_ENDS}`) +
  drawLine(LACE_ROWS, colour, 6.4, 1, ROUND_ENDS) +
  drawLine(LACE_BOW, '#000', 4.4, 0.22, `transform='translate(1 2)' ${ROUND_ENDS}`) +
  drawLine(LACE_BOW, colour, 3.6, 1, ROUND_ENDS);

/** Heel piece, lace panel, tongue and the opening for the foot. */
const drawSneakerParts = (kit: Kit, accent: string) =>
  drawFill(
    'M78 392C82 372 92 384 115 387C138 384 148 372 152 392C150 408 136 413 115 413C96 413 82 408 78 392Z',
    accent,
    1,
    inkEdge(kit, 0.3),
  ) +
  drawPatch(
    kit,
    'M88 168C94 156 104 151 118 151C132 151 142 156 147 168C152 210 152 250 150 286L138 276C130 268 100 268 92 276L80 286C80 250 82 210 88 168Z',
    0.03,
    0.6,
  ) +
  drawFill(
    'M103 164Q118 158 133 164L136 296Q115 308 96 296Z',
    kit.tone(-0.08),
    1,
    inkEdge(kit, 0.45),
  ) +
  drawFill(
    'M114 268C92 268 84 296 85 330C86 366 94 386 115 386C136 386 144 366 145 330C146 296 137 268 114 268Z',
    kit.tone(-0.55),
    1,
    inkEdge(kit, 0.8),
  ) +
  drawFill(
    'M114 282C98 282 93 304 94 332C95 360 100 376 115 376C130 376 135 360 136 332C137 304 131 282 114 282Z',
    shadeColour(accent, -0.1),
    0.9,
  ) +
  drawFill(
    'M94 268Q116 258 137 268L136 302Q115 312 96 302Z',
    kit.tone(0.05),
    1,
    inkEdge(kit, 0.5),
  ) +
  drawFill('M104 274h23v16h-23z', accent, 0.9);

export function drawSneaker(kit: Kit): Layer {
  const sole = cleanColour(kit.art.sole, '#f3f1ec');
  const accent = cleanColour(kit.art.accent, kit.tone(kit.lightness < 0.3 ? 0.16 : -0.14));
  const lace = cleanColour(kit.art.lace, kit.lightness < 0.3 ? '#ece9e2' : '#fbfaf7');
  return {
    twin: true,
    ground: shapeFoot(),
    behind:
      drawFill(shapeFoot(), sole, 1, `stroke='#00000066'`) +
      drawLine(shapeFoot(0.94, 0.972, 1), '#000', 1, 0.16),
    panels: [{ path: shapeFoot(0.86, 0.935, 2) }],
    trim: drawSneakerParts(kit, accent),
    folds: SNEAKER_FOLDS,
    seams: 'M60 180C78 160 92 142 118 142C146 142 158 156 174 182',
    stitches:
      'M92 172C98 160 106 156 118 156C130 156 139 160 143 172M64 184C82 163 94 146 118 146C143 146 155 160 170 185',
    over:
      drawPunches(kit) + drawLaces(lace) + drawGloss(kit, 'M78 128C86 104 100 92 116 88', 7, 1.2),
  };
}

const LOAFER_FOLDS: Fold[] = [
  [72, 130, 82, 102, 112, 86, 9],
  [162, 140, 168, 170, 160, 196, 7],
  [76, 250, 78, 300, 80, 360, 6],
  [156, 250, 154, 300, 154, 360, 6],
];
/** The opening with its insole, the tongue and the strap with a slot. */
const drawLoaferParts = (kit: Kit) =>
  drawFill(
    'M115 238C94 238 86 262 84 300C82 350 88 392 115 392C142 392 148 350 147 300C145 262 137 238 115 238Z',
    kit.tone(-0.6),
    1,
    inkEdge(kit, 0.9),
  ) +
  drawFill(
    'M115 252C100 252 95 276 93 304C91 346 96 382 115 382C134 382 139 346 138 304C136 276 130 252 115 252Z',
    '#a9825a',
  ) +
  drawLine('M97 296C96 340 100 376 115 378', '#000', 5, 0.14) +
  drawFill('M108 346h15v9h-15z', '#fff', 0.35) +
  drawPatch(
    kit,
    'M88 222Q117 208 146 222C150 246 146 262 138 272Q116 262 93 272C86 262 84 246 88 222Z',
    0.02,
    0.8,
  ) +
  drawPatch(kit, 'M62 196Q116 172 172 196L170 232Q116 208 64 232Z', 0.06, 0.9) +
  drawFill(
    'M100 194Q117 190 134 194L130 200Q134 206 130 212Q117 208 104 212Q100 206 104 200Z',
    kit.tone(-0.6),
  );

export function drawLoafer(kit: Kit): Layer {
  const apron = 'M76 188C74 146 88 113 118 112C148 113 160 146 157 188';
  return {
    twin: true,
    ground: shapeFoot(0.95, 0.985),
    behind: drawFill(
      shapeFoot(0.95, 0.985),
      cleanColour(kit.art.sole, '#1c1917'),
      1,
      `stroke='#00000080'`,
    ),
    panels: [{ path: shapeFoot(0.9, 0.955, 1) }],
    trim: drawLoaferParts(kit),
    folds: LOAFER_FOLDS,
    seams: apron,
    stitches:
      'M80 188C78 150 91 118 118 117C145 118 156 150 152 188M66 201Q116 178 168 201M67 226Q116 203 167 226',
    over:
      drawLine(movePath(apron, 0, -1.6), '#fff', 1.4, kit.highlight * 0.6) +
      drawGloss(kit, 'M74 130C82 106 98 92 116 88', 6, 1.8) +
      drawGloss(kit, 'M100 136Q116 127 132 136', 8, 1.1) +
      drawGloss(kit, 'M72 280C73 310 74 340 76 366', 3.5, 1.2),
  };
}

const INSOLE_FOLDS: Fold[] = [[90, 280, 88, 330, 96, 396, 12]];
const STRAP_FOLDS: Fold[] = [
  [68, 156, 116, 136, 166, 154, 5],
  [74, 230, 116, 212, 160, 228, 5],
];
const STRAP_HOLES = [84, 94, 104]
  .map(x => {
    const drop = (x - 82) * 0.3;
    return `M${x} ${format(166.5 - drop)}h.1M${x + 6} ${format(238.5 - drop)}h.1`;
  })
  .join('');
export function drawSandal(kit: Kit): Layer[] {
  const strap = (y: number, inset: number) =>
    `M${50 + inset} ${y + 16}Q116 ${y - 26} ${183 - inset} ${y + 10}Q${185 - inset} ${y + 30} ${182 - inset} ${y + 50}Q116 ${y + 14} ${52 + inset} ${y + 56}Q${48 + inset} ${y + 36} ${50 + inset} ${y + 16}Z`;
  const buckle = (x: number, y: number) =>
    `<path d='M${x} ${y}h15v19h-15z' fill='none' stroke='#8f8468' stroke-width='4.2'/><path d='M${x} ${y}h15v19h-15zM${x + 1} ${y + 9.5}h17' fill='none' stroke='#cfc4a4' stroke-width='2.6'/>`;
  return [
    {
      twin: true,
      panels: [
        { path: shapeFoot(), fill: '#7d6040', turn: false, flat: true },
        { path: shapeFoot(0.93, 0.965), fill: '#b79468', turn: false },
      ],
      trim:
        drawLine(
          'M66 236C70 300 70 360 84 392M88 112C104 100 128 98 144 112',
          '#6d5030',
          7,
          0.18,
          ROUND_ENDS,
        ) +
        drawLine('M84 124Q116 104 150 124', '#6d5030', 6, 0.16, ROUND_ENDS) +
        drawLine(
          'M66 146Q116 114 168 140M72 218Q116 188 160 208M72 270Q116 240 160 260',
          '#000',
          9,
          0.14,
          ROUND_ENDS,
        ),
      folds: INSOLE_FOLDS,
    },
    {
      twin: true,
      panels: [{ path: strap(142, 0) }, { path: strap(214, 7) }],
      folds: STRAP_FOLDS,
      stitches:
        'M52 155Q116 121 181 148M53 193Q116 155 181 187M60 227Q116 194 175 220M60 265Q116 228 174 259',
      over:
        buckle(60, 158) +
        buckle(66, 230) +
        `<path d='${STRAP_HOLES}' stroke='#00000099' stroke-width='3.4' stroke-linecap='round'/><path d='M102 352h28v14h-28z' fill='none' stroke='#6d503099' stroke-width='1.2'/>`,
    },
  ];
}
