// Boots and heels, drawn from the side.
import { cleanColour, shadeColour } from '../colour.ts';
import type { Fold, Kit, Layer } from '../layer.ts';
import { movePath } from '../paths.ts';
import { drawFill, drawGloss, drawLine, inkEdge } from '../strokes.ts';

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
export function drawBoot(kit: Kit): Layer {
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
export function drawHeel(kit: Kit): Layer {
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
