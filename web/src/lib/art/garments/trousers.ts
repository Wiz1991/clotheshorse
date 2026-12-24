// Trousers and shorts: a layer for the legs, and one for the waistband that lies on it.
import type { Fold, Kit, Layer } from '../layer.ts';
import { drawTwice, format, movePath } from '../paths.ts';
import {
  drawBlurred,
  drawButtons,
  drawLabel,
  drawLine,
  drawPatch,
  drawRibbing,
} from '../strokes.ts';
import {
  drawBeltLoops,
  drawDrawcord,
  findHemMiddle,
  findLegCut,
  followHems,
  type LegCut,
  makeCrotchFolds,
  makeElasticWaist,
  makeGathers,
  makeLegFolds,
  makeLegPanels,
  placeBeltLoops,
  shapeFly,
  shapeWaistband,
} from './legs.ts';

const BRASS = '#b98a52';
const findButtonColour = (kit: Kit) => kit.tone(kit.lightness < 0.25 ? 0.25 : -0.45);

/** Creases across the lap, which jeans keep. */
const makeWhiskers = ({ hipHalf, crotch }: LegCut): Fold[] => {
  const hipX = 200 - hipHalf;
  return [
    [hipX + 8, crotch - 44, hipX + 34, crotch - 30, hipX + 74, crotch - 26, 3],
    [392 - hipX, crotch - 40, 364 - hipX, crotch - 28, 328 - hipX, crotch - 28, 3],
    [hipX + 6, crotch - 22, hipX + 36, crotch - 10, hipX + 70, crotch - 10, 3],
  ];
};

/** Copper at the four corners of the pockets, each a dark dot with a lighter one on it. */
function drawRivets([outerLeft, innerLeft, innerRight, outerRight]: number[], top: number) {
  const drawDots = (highY: number, lowY: number, colour: string, size: number) => {
    const places = [
      [outerLeft, highY],
      [innerLeft, lowY],
      [innerRight, lowY],
      [outerRight, highY],
    ];
    const path = places.map(([x, y]) => `M${format(x)} ${y}h.1`).join('');
    return `<path d='${path}' stroke='${colour}' stroke-width='${size}' stroke-linecap='round'/>`;
  };
  return (
    drawDots(top + 28, top + 50, '#7d5a30', 4.4) + drawDots(top + 27.6, top + 49.6, '#c79a60', 3)
  );
}

export function drawJeans(kit: Kit): Layer[] {
  const cut = findLegCut(kit);
  const band = shapeWaistband(kit, cut, 19);
  const top = cut.top;
  const left = 200 - cut.waistHalf;
  const hipX = 200 - cut.hipHalf;
  const middle = findHemMiddle(cut);
  const isBlack = kit.lightness < 0.14;
  const thread = isBlack ? '#8d7a62' : '#c88c4e';
  const crotch = cut.crotch;
  const pocketEdge = `M${left + 14} ${top + 23}C${left + 16} ${top + 48} ${left + 34} ${top + 56} ${left + 58} ${top + 52}`;
  const pocketBag = `${pocketEdge}L${left + 62} ${top + 24}L${left + 14} ${top + 23}Z`;
  const worn = drawTwice(
    `M${hipX + 44} ${crotch - 20}C${middle + 2} 220 ${middle - 2} 270 ${middle} 340`,
  );
  return [
    {
      behind: band.behind + drawLabel(200, top - 4, 22, 9),
      panels: makeLegPanels(cut),
      thread,
      trim:
        drawBlurred(kit, 'b', worn, kit.glow, 34, isBlack ? 0.1 : 0.26) +
        drawPatch(kit, drawTwice(pocketBag), -0.08, 0.4),
      folds: [...makeLegFolds(cut), ...makeWhiskers(cut)],
      seams:
        `M200 ${top + 26}L200 ${crotch}` +
        drawTwice(`${pocketEdge}L${left + 62} ${top + 26}`) +
        `M${352 - left} ${top + 38}L${376 - left} ${top + 35}`,
      stitches:
        drawTwice(movePath(pocketEdge, 1.5, 3.5) + movePath(pocketEdge, 1, 6)) +
        shapeFly(top + 27, 80) +
        movePath(shapeFly(top + 27, 84), 3, 0) +
        `M203 ${top + 27}L203 ${crotch - 2}` +
        followHems(cut, 9),
      over: drawRivets([left + 15, left + 57, 343 - left, 385 - left], top),
    },
    {
      flush: true,
      panels: [{ path: band.outline, tone: 0.03 }],
      thread,
      stitches: movePath(band.lowerEdge, 0, -2.5) + movePath(band.lowerEdge, 0, -16),
      over:
        drawBeltLoops(kit, cut, 19, placeBeltLoops(cut)) +
        drawButtons(kit, [[200, top + 17.5]], 5, BRASS),
    },
  ];
}

export function drawChinos(kit: Kit): Layer[] {
  const cut = findLegCut(kit);
  const band = shapeWaistband(kit, cut, 18);
  const left = 200 - cut.waistHalf;
  const pocket = `M${left + 28} ${cut.top + 24}L${210 - cut.hipHalf} ${cut.top + 84}`;
  return [
    {
      behind: band.behind + drawLabel(200, cut.top - 4, 22, 9),
      panels: makeLegPanels(cut),
      folds: makeLegFolds(cut),
      seams: `M200 ${cut.top + 26}L200 ${cut.crotch}` + drawTwice(pocket),
      stitches:
        drawTwice(movePath(pocket, 4, 1.5)) + shapeFly(cut.top + 27, 80) + followHems(cut, 11),
    },
    {
      flush: true,
      panels: [{ path: band.outline, tone: 0.03 }],
      over:
        drawBeltLoops(kit, cut, 18, placeBeltLoops(cut)) +
        drawButtons(kit, [[200, cut.top + 17]], 4.4, findButtonColour(kit)),
    },
  ];
}

export function drawTrousers(kit: Kit): Layer[] {
  const cut = { ...findLegCut(kit), crotch: findLegCut(kit).crotch + 4 };
  const band = shapeWaistband(kit, cut, 20);
  const left = 200 - cut.waistHalf;
  const middle = findHemMiddle(cut);
  const creaseX = (left + 200) / 2;
  const crease = `M${creaseX + 2} ${cut.top + 30}C${middle + 10} ${cut.crotch} ${middle + 3} 290 ${middle} ${cut.hem + 3}`;
  const pocket = `M${left + 24} ${cut.top + 26}L${210 - cut.hipHalf} ${cut.top + 92}`;
  return [
    {
      behind: band.behind + drawLabel(200, cut.top - 4, 24, 9),
      panels: makeLegPanels(cut),
      folds: [
        ...makeCrotchFolds(cut),
        [creaseX + 8, cut.top + 40, middle + 16, cut.crotch, middle + 8, cut.hem, 15],
        [392 - creaseX, cut.top + 40, 384 - middle, cut.crotch, 392 - middle, cut.hem, 15],
      ],
      bands:
        drawLine(drawTwice(movePath(crease, -1.4, 0)), kit.glow, 1.8, kit.highlight * 1.1) +
        drawLine(drawTwice(crease), kit.ink, 1.4, kit.shadow),
      seams:
        `M200 ${cut.top + 28}L200 ${cut.crotch}` +
        drawTwice(pocket + `M${left + 48} ${cut.top + 27}L${left + 46} ${cut.top + 58}`),
    },
    {
      flush: true,
      panels: [{ path: band.outline, tone: 0.03 }],
      over:
        drawBeltLoops(kit, cut, 20, [left + 12, 388 - left]) +
        drawLine(`M214 ${cut.top + 8}L214 ${cut.top + 27}`, kit.ink, 1.2, 0.55) +
        `<path d='M203 ${cut.top + 16}h7v4h-7z' fill='#a9a69d' stroke='#00000066' stroke-width='.7'/>`,
    },
  ];
}

export function drawSweatpants(kit: Kit): Layer[] {
  const straight = findLegCut(kit);
  const cut = { ...straight, outer: straight.outer + 5, inner: straight.inner - 6 };
  const waist = makeElasticWaist(kit, cut, 24, drawDrawcord(kit, cut.top + 21));
  const left = 200 - cut.waistHalf;
  const cuff = `M${cut.outer - 7} ${cut.hem - 12}Q${findHemMiddle(cut)} ${cut.hem - 3} ${cut.inner + 7} ${cut.hem - 11}`;
  const pocket = `M${left + 18} ${cut.top + 32}C${left + 14} ${cut.top + 56} ${216 - cut.hipHalf} ${cut.top + 84} ${204 - cut.hipHalf} ${cut.top + 96}`;
  return [
    {
      behind: waist.behind,
      panels: makeLegPanels(cut),
      bands: drawRibbing(kit, drawTwice(cuff), 25),
      seams: `M200 ${cut.top + 33}L200 ${cut.crotch}` + drawTwice(pocket + movePath(cuff, 0, -12)),
      stitches: drawTwice(movePath(pocket, 4.5, 1)),
      folds: [...makeLegFolds(cut), ...makeGathers(cut, 26)],
    },
    waist.layer,
  ];
}

const LEGGINGS_FOLDS: Fold[] = [
  [146, 176, 158, 250, 160, 430, 12],
  [256, 176, 243, 250, 241, 430, 12],
  [180, 306, 166, 320, 150, 318, 3],
  [221, 312, 236, 322, 250, 316, 3],
  [152, 418, 164, 430, 177, 424, 3],
  [248, 424, 238, 430, 224, 416, 3],
];
export function drawLeggings(kit: Kit): Layer[] {
  const cut = {
    waistHalf: 62,
    top: 38,
    hipHalf: 82,
    crotch: 164,
    outer: 143,
    inner: 181,
    hem: 448,
  };
  const band = shapeWaistband(kit, cut, 40, 6);
  return [
    {
      behind: band.behind,
      panels: makeLegPanels(cut, 6),
      seams: `M200 ${cut.top + 46}L200 ${cut.crotch}`,
      stitches: drawTwice('M129 112C126 190 147 300 156 452') + followHems(cut, 8),
      folds: [...makeCrotchFolds(cut), ...LEGGINGS_FOLDS],
    },
    {
      flush: true,
      panels: [{ path: band.outline, tone: 0.02 }],
      stitches: movePath(band.lowerEdge, 0, -3) + movePath(band.lowerEdge, 0, -5.5),
    },
  ];
}

const SHORTS_FOLDS: Fold[] = [
  [120, 190, 116, 270, 128, 334, 17],
  [282, 190, 280, 270, 272, 334, 17],
  [196, 232, 170, 226, 138, 204, 5],
  [204, 233, 232, 228, 264, 210, 5],
  [193, 248, 174, 264, 148, 296, 5],
  [208, 250, 226, 272, 250, 292, 4],
  [92, 250, 112, 272, 118, 306, 4],
  [310, 256, 294, 274, 288, 300, 4],
];
const WOVEN = ['twill', 'denim', 'linen', 'cord', 'oxford', 'check', 'stripe', 'melange'];

/** Sporty cloth gets an elastic waist and a cord, woven cloth a waistband and a fly. */
export function drawShorts(kit: Kit): Layer[] {
  const isWoven = WOVEN.includes(kit.weave);
  const cut = {
    waistHalf: 86,
    top: 98,
    hipHalf: 107,
    crotch: 236,
    outer: 80,
    inner: 190,
    hem: 340,
  };
  const left = 200 - cut.waistHalf;
  const band = shapeWaistband(kit, cut, 20);
  const pocket = `M${left + 24} ${cut.top + 30}L${209 - cut.hipHalf} ${cut.top + 96}`;
  return [
    {
      behind: band.behind + (isWoven ? drawLabel(200, cut.top - 4, 22, 9) : ''),
      panels: makeLegPanels(cut),
      folds: [...SHORTS_FOLDS, ...(isWoven ? [] : makeGathers(cut, 28))],
      seams: `M200 ${cut.top + 28}L200 ${cut.crotch}` + drawTwice(pocket),
      stitches:
        drawTwice(movePath(pocket, 4, 1.5)) +
        followHems(cut, 10) +
        (isWoven ? shapeFly(cut.top + 29, 84) : ''),
    },
    isWoven
      ? makeShortsWaistband(kit, cut, band.outline)
      : makeElasticWaist(kit, cut, 26, drawDrawcord(kit, cut.top + 21)).layer,
  ];
}

function makeShortsWaistband(kit: Kit, cut: LegCut, outline: string): Layer {
  const buttonColour = kit.weave === 'denim' ? BRASS : findButtonColour(kit);
  const loops = [212 - cut.waistHalf, 164, 236, 188 + cut.waistHalf];
  return {
    flush: true,
    panels: [{ path: outline, tone: 0.03 }],
    over:
      drawBeltLoops(kit, cut, 20, loops) +
      drawButtons(kit, [[200, cut.top + 18]], 4.6, buttonColour),
  };
}
