import { TYPES } from '../../../../shared/logic.ts';
import type { Art, GarmentType } from '../../../../shared/types.ts';
import { cleanColour, lightness, lightUp, shadeColour } from './colour.ts';
import type { Kit } from './layer.ts';
import { hashText, makeRandom } from './random.ts';
import { WEAVES } from './weaves.ts';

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
function findType(stored: unknown): GarmentType {
  const name = String(stored ?? '').toLowerCase();
  if (Object.hasOwn(TYPES, name)) {
    return name as GarmentType;
  }
  return WORDS.find(([pattern]) => pattern.test(name))?.[1] ?? 'tee';
}

/** How much the light shows on a cloth; 1 where nothing is said. */
const SHEEN: Record<string, number> = {
  satin: 1.6,
  leather: 1.4,
  linen: 1.2,
  fleece: 0.7,
  cable: 0.8,
  knit: 0.85,
  waffle: 0.85,
  denim: 1.1,
};
const TWO_COLOURED = new Set(['stripe', 'check', 'print', 'colourblock']);
const LEATHERY = new Set<GarmentType>([
  'sneaker',
  'boot',
  'loafer',
  'sandal',
  'heel',
  'belt',
  'bag',
]);

/** Works out everything a drawing needs from what was stored, whatever that is. */
export function makeKit(art: Partial<Art>): Kit {
  const type = findType(art?.type);
  const seed = hashText(JSON.stringify([art]));
  const colour = makeRoomForLight(cleanColour(art?.color));
  const light = lightness(colour);
  const weave = findWeave(art?.tex, type);
  const secondColour = cleanColour(art?.color2, shadeColour(colour, light > 0.5 ? -0.62 : 0.72));
  // light meant for white cloth would bleach its navy stripes
  const dimming = TWO_COLOURED.has(weave)
    ? 1 - 0.75 * Math.max(0, light - lightness(secondColour))
    : 1;
  return {
    art: { ...art, type, color: colour },
    id: `r${(seed % 60466176).toString(36)}`,
    colour,
    secondColour,
    lightness: light,
    highlight: Math.max(0.17 - 0.3 * light, 0.1 + 0.62 * light * light + 0.1 * light) * dimming,
    shadow: 0.62 - 0.4 * light,
    ink: shadeColour(colour, light < 0.15 ? -0.8 : -0.7),
    glow: lightUp(colour),
    weave,
    sheen: SHEEN[weave] ?? 1,
    tone: amount => shadeColour(colour, amount),
    random: makeRandom(seed),
    weaveTurns: new Map(),
  };
}

/** Pure black and pure white have no room for light and shade, so both are pulled in a little. */
function makeRoomForLight(colour: string): string {
  const light = lightness(colour);
  if (light < 0.09) {
    return shadeColour(colour, 0.1 - light * 0.5);
  }
  return light > 0.97 ? shadeColour(colour, -0.03) : colour;
}

function findWeave(stored: unknown, type: GarmentType): string {
  const asked = String(stored ?? '').toLowerCase();
  if (Object.hasOwn(WEAVES, asked)) {
    return asked;
  }
  return LEATHERY.has(type) ? 'leather' : 'jersey';
}
