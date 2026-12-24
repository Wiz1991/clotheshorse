// Things for the head, the hands and the waist, and a bag.
import type { Fold, Kit, Layer } from '../layer.ts';
import { drawTwice, format, movePath, repeat } from '../paths.ts';
import {
  drawBlurred,
  drawFill,
  drawGloss,
  drawLine,
  drawPatch,
  drawRibbing,
  inkEdge,
  ROUND_ENDS,
} from '../strokes.ts';

const CROWN_FOLDS: Fold[] = [
  [132, 150, 118, 210, 120, 270, 14],
  [268, 130, 286, 200, 280, 270, 14],
  [150, 116, 200, 104, 250, 116, 12],
  [96, 262, 200, 244, 304, 262, 8],
];
const BRIM_FOLDS: Fold[] = [
  [90, 288, 200, 266, 310, 288, 7],
  [96, 352, 200, 374, 304, 352, 7],
];
/** Ribs that run together at the top, seven on each side of the middle one. */
const BEANIE_RIBS = repeat(15, index => {
  const step = index - 7;
  return `M${format(200 + step * 14.6)} 290C${200 + step * 15} 200 ${200 + step * 9} 124 ${format(200 + step * 2.5)} 96`;
});
export function drawBeanie(kit: Kit): Layer[] {
  const isFine = ['rib', 'jersey', 'knit'].includes(kit.weave);
  return [
    {
      panels: [{ path: 'M94 292C88 170 130 92 200 92C270 92 312 170 306 292Z', turn: false }],
      bands: isFine
        ? drawLine(BEANIE_RIBS, kit.ink, 4.6, kit.shadow * 0.7) +
          drawLine(movePath(BEANIE_RIBS, -3.6, 0), '#fff', 3.2, kit.highlight * 0.36)
        : '',
      folds: CROWN_FOLDS,
    },
    {
      panels: [
        {
          path: 'M84 276Q200 254 316 276C322 280 326 320 321 362Q200 386 79 362C74 320 78 280 84 276Z',
          turn: false,
        },
      ],
      bands: drawRibbing(kit, 'M66 320Q200 311 334 320', 116, 0.03, 8.8),
      folds: BRIM_FOLDS,
    },
  ];
}

const CAP_FOLDS: Fold[] = [
  [140, 150, 120, 210, 126, 262, 16],
  [258, 130, 280, 196, 276, 256, 15],
  [186, 116, 178, 180, 188, 240, 13],
];
const PEAK_FOLDS: Fold[] = [
  [96, 286, 200, 236, 304, 286, 14],
  [90, 336, 200, 292, 310, 336, 8],
  [82, 300, 80, 318, 84, 334, 7],
];
export function drawCap(kit: Kit): Layer[] {
  const curve = (y: number, half: number, rise: number) =>
    `M${200 - half} ${y}Q200 ${y - rise} ${200 + half} ${y}`;
  return [
    {
      panels: [{ path: 'M88 280C78 176 124 100 200 100C276 100 322 176 312 280Q200 236 88 280Z' }],
      seams: 'M200 102L200 246M196 101C146 122 124 182 122 262M204 101C254 122 276 182 278 262',
      stitches: 'M194 102L194 246M206 102L206 246',
      folds: CAP_FOLDS,
      over: `<ellipse cx='200' cy='100' rx='9' ry='4.5' fill='${kit.tone(0.06)}' ${inkEdge(kit, 0.7)}/><path d='M158 154h.1M242 154h.1M126 204h.1M274 204h.1' stroke='${kit.tone(0.14)}' stroke-width='8' stroke-linecap='round'/><path d='M158 154h.1M242 154h.1M126 204h.1M274 204h.1' stroke='${kit.tone(-0.6)}' stroke-width='4.6' stroke-linecap='round'/>`,
    },
    {
      panels: [
        {
          path: 'M84 272Q200 218 316 272C342 300 342 330 326 346Q200 302 74 346C58 330 58 300 84 272Z',
        },
      ],
      stitches: [282, 294, 306, 318, 330].map((y, index) => curve(y, 150, 58 - index * 3)).join(''),
      folds: PEAK_FOLDS,
    },
  ];
}

const BACK_END_FOLDS: Fold[] = [
  [262, 74, 254, 220, 268, 392, 17],
  [234, 176, 262, 194, 292, 190, 5],
  [232, 296, 260, 314, 294, 306, 5],
];
const FRONT_END_FOLDS: Fold[] = [
  [132, 70, 124, 200, 138, 376, 18],
  [190, 64, 202, 210, 186, 376, 18],
  [108, 78, 150, 62, 222, 70, 8],
  [106, 158, 140, 180, 176, 184, 5],
  [226, 244, 190, 268, 150, 270, 5],
];
/** Threads that hang a little askew, no two alike. */
const makeFringe = (kit: Kit, left: number, right: number, y: number, length: number) => {
  const count = 13;
  return repeat(count, index => {
    const x = left + ((right - left) * (index + 0.5)) / count;
    const swing = (kit.random() - 0.5) * 5;
    return `M${Math.round(x)} ${y}Q${Math.round(x + swing)} ${y + length * 0.5} ${format(x + swing * 0.6)} ${Math.round(y + length - kit.random() * 4)}`;
  });
};
export function drawScarf(kit: Kit): Layer[] {
  const drawTassels = (path: string) =>
    drawLine(movePath(path, 2, 4), '#000', 5, 0.16) +
    drawLine(path, kit.tone(-0.3), 5.6, 1, ROUND_ENDS) +
    drawLine(path, kit.tone(0.05), 3.6, 1, ROUND_ENDS) +
    (kit.art.color2 ? drawLine(path, kit.secondColour, 3.6, 0.35, ROUND_ENDS) : '');
  return [
    {
      behind: drawTassels(makeFringe(kit, 196, 296, 398, 34)),
      panels: [
        {
          path: 'M170 58Q236 42 282 54Q292 60 291 76C297 180 290 290 298 400Q246 408 194 402C188 290 186 170 170 58Z',
          turn: 2,
          middle: 240,
        },
      ],
      folds: BACK_END_FOLDS,
    },
    {
      behind: drawTassels(makeFringe(kit, 110, 224, 379, 36)),
      panels: [
        {
          path: 'M103 76Q104 60 116 56Q170 42 214 50Q226 52 227 66C234 170 222 280 226 380Q166 390 108 382C112 270 98 170 103 76Z',
          turn: -1,
          middle: 166,
        },
      ],
      stitches: 'M106 375Q166 383 230 373',
      folds: FRONT_END_FOLDS,
    },
  ];
}

const GLOVE_FOLDS: Fold[] = [
  [40, 176, 46, 206, 50, 232, 5],
  [68, 120, 70, 156, 74, 204, 5],
  [100, 106, 102, 150, 102, 200, 5],
  [138, 124, 134, 156, 130, 204, 5],
  [64, 250, 64, 310, 72, 400, 13],
  [120, 240, 122, 300, 116, 400, 12],
  [178, 212, 162, 236, 148, 268, 5],
  [134, 324, 110, 338, 84, 336, 4],
  [56, 330, 72, 346, 96, 350, 4],
];
export function drawGloves(kit: Kit): Layer {
  const isKnitted = !['leather', 'satin'].includes(kit.weave);
  const band = 'M50 392Q94 401 138 392';
  return {
    twin: true,
    panels: [
      {
        path: 'M56 420C57 384 56 352 52 324C44 292 38 262 36 236C34 202 30 180 27 160C26 142 47 138 52 154C56 174 60 192 64 210C63 174 60 144 59 120C59 100 84 98 86 118C88 142 89 170 90 204C91 164 91 132 92 104C93 84 117 84 118 104C118 132 118 168 117 206C120 174 124 146 128 124C131 106 153 109 152 128C150 158 147 200 145 238C151 226 160 210 170 202C184 193 197 206 188 221C173 245 161 284 142 314C135 334 131 380 131 420Q94 428 56 420Z',
      },
    ],
    bands: isKnitted ? drawRibbing(kit, band, 60) : '',
    seams:
      'M64 210Q68 220 66 230M90 204Q91 216 90 226M117 206Q115 218 116 228' +
      (isKnitted ? 'M46 362Q94 371 142 362' : ''),
    stitches: isKnitted ? '' : 'M50 408Q94 416 138 408M72 244L76 300M91 240L92 300M111 244L108 300',
    folds: GLOVE_FOLDS,
    shine:
      kit.weave === 'leather'
        ? drawGloss(kit, 'M50 240C54 280 62 310 66 340M74 124L78 190M104 110L105 180', 4, 1.2)
        : '',
  };
}

const BELT_FOLDS: Fold[] = [
  [70, 276, 130, 340, 210, 342, 14],
  [340, 284, 300, 334, 244, 346, 11],
];
export function drawBelt(kit: Kit): Layer {
  const frame = 'M169 306h60q5 0 5 5v52q0 5 -5 5h-60q-5 0 -5 -5v-52q0 -5 5 -5z';
  return {
    ground: 'M46 232C50 106 350 106 354 232L354 262C346 150 54 150 46 262Z',
    behind:
      drawFill(
        'M46 232C50 106 350 106 354 232L354 262C346 150 54 150 46 262Z',
        kit.tone(kit.lightness < 0.2 ? 0.12 : -0.36),
        1,
        inkEdge(kit, 0.8),
      ) + drawLine('M52 222C70 118 330 118 348 222', '#000', 6, 0.16),
    panels: [
      {
        path: 'M46 230C46 342 354 342 354 230C357 240 357 260 354 274C350 386 50 386 46 274C43 260 43 240 46 230Z',
      },
    ],
    trim: drawPatch(kit, 'M262 310Q258 332 262 356L250 358Q246 334 250 312Z', -0.1, 0.9),
    folds: BELT_FOLDS,
    stitches: 'M46 240C54 348 346 348 354 240M46 268C56 372 344 372 354 268',
    shine: drawGloss(kit, 'M62 276C82 318 120 334 160 342', 8, 1.3),
    over:
      `<g fill='none'><path d='${frame}M167 337h64' stroke='#00000059' stroke-width='9' transform='translate(1.5 3)'/><path d='${frame}M167 337h64' stroke='#8f8976' stroke-width='8.5'/><path d='${frame}M167 336h64' stroke='#c9c2ae' stroke-width='5.5'/></g><path d='M168 305h62' stroke='#ffffffcc' stroke-width='1.6'/>` +
      [
        [280, 330],
        [298, 322],
        [315, 311],
      ]
        .map(([x, y]) => `<ellipse cx='${x}' cy='${y}' rx='2.6' ry='3.2' fill='#000000b2'/>`)
        .join(''),
  };
}

const BAG_FOLDS: Fold[] = [
  [104, 230, 92, 310, 100, 416, 18],
  [300, 230, 306, 320, 296, 416, 18],
  [200, 220, 190, 300, 204, 416, 16],
  [146, 240, 170, 262, 176, 310, 6],
  [254, 240, 230, 264, 226, 304, 6],
  [70, 350, 90, 370, 94, 416, 5],
  [330, 346, 312, 370, 308, 416, 5],
];
export function drawBag(kit: Kit): Layer {
  const handle = 'M138 196C136 60 264 60 262 196';
  const tab = 'M122 188L154 186L154 238L122 238Z';
  const drawCord = (path: string, tone: number) =>
    drawLine(path, kit.ink, 12.5, 0.7) +
    drawLine(path, kit.tone(tone), 11) +
    drawLine(movePath(path, -1.5, -1.5), '#fff', 2.5, kit.highlight * 0.5);
  return {
    behind:
      drawBlurred(kit, 's', movePath(handle, 5, 2), '#000', 11, 0.3) +
      drawCord(movePath(handle, 0, -13), -0.22) +
      drawFill('M82 190Q200 168 318 190L318 200L82 200Z', kit.tone(-0.5), 1, inkEdge(kit)),
    panels: [
      {
        path: 'M80 190Q78 184 86 184Q200 178 314 184Q322 184 320 190C327 262 334 338 338 412Q338 428 324 428L76 428Q62 428 62 412C66 338 73 262 80 190Z',
      },
    ],
    seams: 'M60 356Q200 364 340 356M60 212Q200 204 340 212',
    stitches: 'M60 361Q200 369 340 361M60 191Q200 184 340 191M60 208Q200 200 340 208',
    folds: BAG_FOLDS,
    over:
      drawPatch(kit, drawTwice(tab), 0.04, 0.7) +
      drawCord(handle, 0.04) +
      drawLine(
        drawTwice('M126 198L126 234L150 234L150 197'),
        kit.lightness < 0.3 ? kit.tone(0.4) : kit.ink,
        1.1,
        0.5,
        `stroke-dasharray='3 2'`,
      ) +
      `<path d='M138 202h.1M138 226h.1M262 202h.1M262 226h.1' stroke='#6f6650' stroke-width='8' stroke-linecap='round'/><path d='M138 201.5h.1M138 225.5h.1M262 201.5h.1M262 225.5h.1' stroke='#cdbf98' stroke-width='6' stroke-linecap='round'/>`,
  };
}
