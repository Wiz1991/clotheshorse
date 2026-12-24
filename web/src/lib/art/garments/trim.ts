// Necks, collars, hems and cuffs that several tops share.
import type { Kit, Panel } from '../layer.ts';
import { drawTwice, format, mirrorPath, movePath, round, WIDTH } from '../paths.ts';
import {
  drawFill,
  drawLabel,
  drawLine,
  drawPatch,
  drawRibbing,
  inkEdge,
  ROUND_ENDS,
} from '../strokes.ts';
import type { Cut } from './cuts.ts';

interface Neckband {
  /** the front edge, from left to right */
  front: string;
  left: number;
  neckY: number;
  width: number;
  tone: number;
  pitch: number;
}

/** The band round a neck as one closed ring, so no corners stick out at the shoulders. */
export function drawNeckband(
  kit: Kit,
  { front, left, neckY, width, tone, pitch }: Neckband,
): { behind: string; trim: string } {
  const right = WIDTH - left;
  const dipY = format(neckY + 3);
  const back = `C${right - 12} ${format(neckY)} 220 ${dipY} 200 ${dipY}C180 ${dipY} ${left + 12} ${format(neckY)} ${left} ${neckY}`;
  const ring = `${front}${back}Z`;
  // the front band runs up to the shoulder, over the end of the back one
  const topY = round(neckY - width * 0.34);
  const raisedFront = `M${left} ${topY}L${front.slice(1)}L${right} ${topY}`;
  return {
    behind:
      drawFill(ring, kit.tone(kit.lightness < 0.2 ? -0.5 : -0.27)) +
      drawLine(ring, kit.ink, width + 2, 0.75, ROUND_ENDS) +
      drawLine(ring, kit.tone(-0.1), width, 1, ROUND_ENDS) +
      drawRibbing(kit, `M${right} ${neckY}${back}`, width, -0.14, pitch) +
      drawLabel(200, neckY + 3 + width / 2 + 2.5),
    trim:
      drawLine(raisedFront, kit.ink, width + 1.8, 0.55) +
      drawRibbing(kit, raisedFront, width, tone, pitch),
  };
}

export function drawCrewNeck(kit: Kit, cut: Cut, width: number, tone = -0.03, pitch = 4) {
  // set in, so the ring does not stand proud of the shoulder
  const half = cut.neckHalf - width * 0.3;
  const neckY = cut.neckY + width * 0.42;
  const { frontY } = cut;
  const bendY = format(neckY + (frontY - neckY) * 0.6);
  const left = format(200 - half);
  const right = format(200 + half);
  const front = `M${left} ${format(neckY)}C${left} ${bendY} ${format(200 - half * 0.55)} ${frontY} 200 ${frontY}C${format(200 + half * 0.55)} ${frontY} ${right} ${bendY} ${right} ${format(neckY)}`;
  return drawNeckband(kit, {
    front,
    left: round(200 - half),
    neckY: round(neckY),
    width,
    tone,
    pitch,
  });
}

/** A line along the hem, some way up from it. `beyond` lets it start outside the cloth. */
export function followHem({ hemX, hemY, hemMiddleY }: Cut, up: number, beyond = 0): string {
  const middleY = hemMiddleY - up;
  return `M${hemX - beyond} ${hemY - up}Q${(hemX + 200) / 2} ${middleY} 200 ${middleY}Q${(600 - hemX) / 2} ${middleY} ${WIDTH - hemX} ${hemY - up}`;
}

/** Ribbed hem and cuffs shared by jumpers, hoodies and bombers. */
export function drawRibbedEnds(
  kit: Kit,
  cut: Cut,
  width: number,
): { bands: string; seams: string } {
  const cuff = 'M22 386Q46 395 76 397';
  return {
    bands:
      drawRibbing(kit, followHem(cut, width / 2 - 3, 6), width + 6) +
      drawRibbing(kit, drawTwice(cuff), 26),
    seams: followHem(cut, width) + drawTwice(movePath(cuff, 2, -13)),
  };
}

interface CollarShape {
  /** height at the back of the neck */
  top: number;
  neckHalf: number;
  /** the point of a leaf */
  tipX: number;
  tipY: number;
  /** where the two leaves meet at the centre front */
  meetY: number;
}
const SHIRT_COLLAR: CollarShape = { top: 41, neckHalf: 28, tipX: 150, tipY: 112, meetY: 86 };

/** A soft shirt collar: two leaves meeting at the centre front, rounded where they fold over at the neck. */
export function drawCollar(kit: Kit, options: Partial<CollarShape> = {}) {
  const { top, neckHalf, tipX, tipY, meetY } = { ...SHIRT_COLLAR, ...options };
  const left = 200 - neckHalf;
  const right = WIDTH - left;
  const middleX = (tipX + 200) / 2 + 3;
  const leaf = `M${left} ${top}C${left - 9} ${top} ${left - 14} ${top + 6} ${left - 16} ${top + 14}C${left - 21} ${top + 32} ${tipX - 2} ${tipY - 24} ${tipX} ${tipY}Q${middleX} ${tipY - 7} 199.5 ${meetY}C${left + 14} ${meetY - 7} ${left + 2} ${meetY - 24} ${left - 2} ${top + 10}Q${left - 3} ${top + 3} ${left} ${top}Z`;
  const lowerEdge = `L${right + 8} ${meetY + 6}L200 ${meetY + 14}L${left - 8} ${meetY + 6}Z`;
  const backOfCollar = `M${left - 2} ${top + 1}Q200 ${top - 5} ${right + 2} ${top + 1}${lowerEdge}`;
  const inside = `M${left - 4} ${top + 14}Q200 ${top + 26} ${right + 4} ${top + 14}${lowerEdge}`;
  const leaves: Panel[] = [
    { path: leaf, turn: -16, tone: 0.05, flat: true },
    { path: mirrorPath(leaf), turn: 16, tone: 0.05, flat: true },
  ];
  return {
    behind:
      drawFill(backOfCollar, kit.tone(-0.12), 1, inkEdge(kit, 0.6)) +
      drawFill(inside, kit.tone(kit.lightness < 0.2 ? -0.5 : -0.27), 1, inkEdge(kit, 0.4)) +
      drawLabel(200, top + 24),
    leaves,
    stitches: drawTwice(
      `M${tipX + 4} ${tipY - 5}Q${middleX} ${tipY - 11} 197 ${meetY + 1}M${tipX + 4} ${tipY - 5}C${tipX + 2} ${tipY - 28} ${left - 17} ${top + 32} ${left - 11} ${top + 14}`,
    ),
  };
}

export const drawButtonCuffs = (kit: Kit) =>
  drawPatch(kit, drawTwice('M22 376Q48 388 78 388L74 412L20 404Z'));
export const CUFF_STITCHES = drawTwice('M24 381Q49 392 76 392');
