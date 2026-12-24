// Which function draws which garment.
import type { GarmentType } from '../../../../../shared/types.ts';
import type { Kit, Layer } from '../layer.ts';
import { drawBag, drawBeanie, drawBelt, drawCap, drawGloves, drawScarf } from './accessories.ts';
import { drawBoot, drawHeel } from './boots.ts';
import { drawDress, drawJumpsuit, drawSkirt } from './one-pieces.ts';
import { drawGilet, drawJacket, drawShell } from './outerwear.ts';
import { drawPyjamas } from './pyjamas.ts';
import { drawLoafer, drawSandal, drawSneaker } from './shoes.ts';
import { drawSwimwear } from './swimwear.ts';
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
