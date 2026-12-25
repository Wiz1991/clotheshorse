// Which function draws which garment.
import type { GarmentType } from '../../../../../shared/types.ts';
import { cleanColour, shadeColour } from '../colour.ts';
import type { Kit, Layer } from '../layer.ts';
import { type Fold } from '../layer.ts';
import { closeHalf, drawTwice, movePath } from '../paths.ts';
import { drawFill, drawGloss, drawLine, inkEdge } from '../strokes.ts';
import { drawBag, drawBeanie, drawBelt, drawCap, drawGloves, drawScarf } from './accessories.ts';
import { drawDrawcord, followHems, makeElasticWaist, makeGathers, makeLegPanels } from './legs.ts';
import { drawDress, drawJumpsuit, drawSkirt } from './one-pieces.ts';
import { drawGilet, drawJacket, drawShell } from './outerwear.ts';
import { drawPyjamas } from './pyjamas.ts';
import { drawLoafer, drawSandal, drawSneaker } from './shoes.ts';
import { drawBlazer, drawCoat } from './tailoring.ts';
import {
  drawCardigan,
  drawHoodie,
  drawJumper,
  drawOvershirt,
  drawPolo,
  drawRollNeck,
  drawShirt,
  drawTee,
} from './tops.ts';
import {
  drawChinos,
  drawJeans,
  drawLeggings,
  drawShorts,
  drawSweatpants,
  drawTrousers,
} from './trousers.ts';

// Boots and heels, drawn from the side.

const BOOT_FOLDS: Fold[] = [
  [126, 84, 120, 154, 118, 230, 10],
  [204, 84, 202, 130, 218, 158, 6],
  [218, 158, 238, 182, 236, 220, 5],
  [232, 170, 256, 190, 260, 220, 4],
  [144, 184, 152, 210, 148, 238, 5],
];
/** The elastic at the ankle, with its lines spreading a little towards the foot. */
const ELASTIC_LINES = [74, 80, 86, 92, 98]
  .map(x => `M${x} 41C${x} 80 ${x + 2} 110 ${x + 8} ${138 - Math.abs(x - 86) * 0.3}`)
  .join('');
function drawBoot(kit: Kit): Layer {
  const place = (path: string) => movePath(path, 78, 24);
  const sole =
    'M26 222L268 220C275 226 275 234 268 239L116 240L112 254L30 254C24 246 22 234 26 222Z';
  const gore = 'M68 40L104 40C104 80 106 112 114 134Q96 146 80 136C70 108 68 74 68 40Z';
  return {
    again: [-66, 176],
    ground: place(sole),
    behind:
      drawFill(place(sole), cleanColour(kit.art.sole, '#211d1a'), 1, `stroke='#00000080'`) +
      drawLine(place('M28 227L270 225'), '#fff', 1.2, 0.18) +
      drawFill(
        place('M38 44C34 20 40 8 47 11Q52 14 56 44Z'),
        kit.tone(-0.12),
        1,
        inkEdge(kit, 0.8),
      ),
    panels: [
      {
        path: place(
          'M36 36C62 27 98 27 124 36C122 76 124 104 138 124C160 144 210 146 244 172C264 188 272 204 270 222L27 224C22 200 33 162 35 122C38 90 38 62 36 36Z',
        ),
      },
    ],
    trim:
      drawFill(place('M39 36C62 43 98 43 121 36C98 29 62 29 39 36Z'), kit.tone(-0.62)) +
      drawFill(place(gore), kit.tone(kit.lightness < 0.2 ? -0.35 : -0.45), 1, inkEdge(kit, 0.8)) +
      drawLine(
        place(ELASTIC_LINES),
        kit.lightness < 0.2 ? '#fff' : '#000',
        1.8,
        kit.lightness < 0.2 ? 0.14 : 0.35,
      ),
    seams: place('M96 142C92 170 91 198 93 226'),
    stitches: place('M64 38C64 76 66 110 77 140Q96 151 118 137C109 112 108 80 108 38'),
    folds: BOOT_FOLDS,
    shine:
      drawGloss(kit, place('M176 154C212 162 242 178 256 202'), 6, 1.7) +
      drawGloss(kit, place('M47 56C48 112 38 166 36 206'), 4.5, 1.1),
  };
}

const HEEL_FOLDS: Fold[] = [
  [40, 70, 38, 90, 44, 112, 6],
  [110, 118, 150, 146, 196, 190, 7],
  [232, 142, 226, 166, 210, 190, 6],
];
function drawHeel(kit: Kit): Layer {
  const place = (path: string) => movePath(path, 58, 40);
  const sole = cleanColour(kit.art.sole, shadeColour(kit.colour, -0.55));
  const spike = 'M29 106C33 146 42 186 46 212L54 212C56 180 66 152 101 134L108 112Z';
  const under =
    'M94 124C128 140 160 180 204 204C238 215 290 215 322 207L322 212C290 220 238 220 202 210C156 188 128 150 94 132Z';
  return {
    again: [-46, 186],
    ground: place(spike) + place(under),
    behind:
      drawFill(place(spike), kit.tone(-0.1), 1, inkEdge(kit, 0.8)) +
      drawLine(place('M38 122C41 150 46 186 50 210'), '#fff', 3, kit.highlight * 0.8) +
      drawFill(place('M45 209L56 209L55 215L46 215Z'), '#1c1917') +
      drawFill(place(under), sole) +
      drawFill(
        place('M42 46C60 48 88 62 122 80C162 100 206 114 232 134L200 150L60 90Z'),
        kit.tone(-0.45),
        1,
        inkEdge(kit, 0.8),
      ) +
      drawFill(
        place('M50 54C70 60 96 74 124 88C160 106 196 118 218 132L190 140L70 90Z'),
        '#c9a27c',
      ),
    panels: [
      {
        path: place(
          'M42 46C36 44 32 48 31 56C28 76 24 94 29 114C46 126 70 122 96 126C130 140 160 180 204 204C238 214 290 214 320 208C327 205 322 197 310 188C284 168 256 150 232 134C200 134 164 128 130 108C98 90 74 60 42 46Z',
        ),
      },
    ],
    folds: HEEL_FOLDS,
    stitches: place('M43 51C74 66 98 95 129 113C164 133 198 139 230 139'),
    shine:
      drawGloss(kit, place('M240 152C268 166 292 182 308 198'), 5, 1.8) +
      drawGloss(kit, place('M39 62C38 80 36 94 40 108'), 4, 1.2),
  };
}

// Swimming trunks, and a swimsuit for the slim cut.

const TRUNKS_FOLDS: Fold[] = [
  [122, 200, 116, 270, 128, 320, 16],
  [280, 200, 280, 270, 270, 320, 16],
  [196, 240, 170, 234, 140, 214, 5],
  [204, 241, 232, 236, 262, 218, 5],
  [193, 256, 176, 270, 152, 300, 5],
  [208, 258, 226, 278, 248, 296, 4],
];
function drawSwimwear(kit: Kit): Layer | Layer[] {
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

export const GARMENTS: Record<GarmentType, (kit: Kit) => Layer | Layer[]> = {
  tee: drawTee,
  shirt: drawShirt,
  polo: drawPolo,
  roll: drawRollNeck,
  knit: drawJumper,
  cardigan: drawCardigan,
  hoodie: drawHoodie,
  overshirt: drawOvershirt,
  blazer: drawBlazer,
  coat: drawCoat,
  jacket: drawJacket,
  shell: drawShell,
  gilet: drawGilet,
  jeans: drawJeans,
  chinos: drawChinos,
  trousers: drawTrousers,
  sweats: drawSweatpants,
  leggings: drawLeggings,
  shorts: drawShorts,
  skirt: drawSkirt,
  dress: drawDress,
  jumpsuit: drawJumpsuit,
  sneaker: drawSneaker,
  boot: drawBoot,
  loafer: drawLoafer,
  sandal: drawSandal,
  heel: drawHeel,
  beanie: drawBeanie,
  cap: drawCap,
  scarf: drawScarf,
  gloves: drawGloves,
  belt: drawBelt,
  bag: drawBag,
  sleepwear: drawPyjamas,
  swimwear: drawSwimwear,
};
