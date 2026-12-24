import { TYPES } from '../../../../shared/logic.ts';
import type { GarmentType } from '../../../../shared/types.ts';

/** Words a shop or a model may use for a type we do not have. The first match counts. */
const WORDS: [RegExp, GarmentType][] = [
  [/swim|bikini/, 'swimwear'],
  [/pyjama|pajama|sleep|night/, 'sleepwear'],
  [/boot(?!.?(cut|leg))/, 'boot'],
  [/heel|pump|stiletto/, 'heel'],
  [/sandal|slide|flip/, 'sandal'],
  [/loafer|derby|brogue|mocc|oxford shoe/, 'loafer'],
  [/shoe|trainer|sneak/, 'sneaker'],
  [/polo/, 'polo'],
  [/cardi/, 'cardigan'],
  [/hood|sweatshirt/, 'hoodie'],
  [/turtle|roll/, 'roll'],
  [/jumper|sweater|knit|pullover/, 'knit'],
  [/t-?shirt|\btop\b/, 'tee'],
  [/blouse|shirt/, 'shirt'],
  [/vest|gilet|waistcoat|warmer/, 'gilet'],
  [/rain|anorak|parka|shell/, 'shell'],
  [/\bsuit|blazer/, 'blazer'],
  [/coat|trench/, 'coat'],
  [/jacket|bomber/, 'jacket'],
  [/jean|denim/, 'jeans'],
  [/jogger|sweat|track/, 'sweats'],
  [/legging|tight/, 'leggings'],
  [/short/, 'shorts'],
  [/chino/, 'chinos'],
  [/trouser|pant|slack/, 'trousers'],
  [/skirt/, 'skirt'],
  [/dress|gown/, 'dress'],
  [/overall|playsuit|dungaree/, 'jumpsuit'],
  [/glove|mitten/, 'gloves'],
  [/scar[fv]|shawl/, 'scarf'],
  [/belt/, 'belt'],
  [/beanie/, 'beanie'],
  [/hat|cap/, 'cap'],
  [/bag|pack|tote/, 'bag'],
];

/** The type of garment to draw for whatever was stored; a tee when nothing fits. */
export function findType(stored: unknown): GarmentType {
  const name = String(stored ?? '').toLowerCase();
  if (Object.hasOwn(TYPES, name)) {
    return name as GarmentType;
  }
  return WORDS.find(([pattern]) => pattern.test(name))?.[1] ?? 'tee';
}
