// The hood that hoodies and shells share.
import type { Kit } from '../layer.ts';
import { drawFill, drawLabel, inkEdge } from '../strokes.ts';

export const HOOD =
  'M144 80C132 40 154 13 200 13C246 13 268 40 256 80C248 102 226 114 200 124C174 114 152 102 144 80Z';
const HOOD_MOUTH =
  'M200 122C174 106 158 82 161 50C165 32 182 27 200 27C218 27 235 32 239 50C242 82 226 106 200 122Z';

export const drawHoodInside = (kit: Kit, dark: number) =>
  drawFill(HOOD_MOUTH, kit.tone(dark), 1, inkEdge(kit, 0.7)) +
  drawFill('M168 56Q200 42 232 56Q228 80 200 92Q172 80 168 56Z', kit.tone(dark * 0.55), 0.8) +
  drawLabel(200, 60);
