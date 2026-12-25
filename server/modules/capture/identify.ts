// What a garment is, from its pictures. Fibre content is never read from a photo: that comes from a label, a shop page or the person.
import { z } from 'zod';
import { type Language, languageName } from '../../../shared/languages.ts';
import { cap, NOT_KEPT, TYPES } from '../../../shared/logic.ts';
import type { Draft, GarmentType, Item, Pattern, Texture } from '../../../shared/types.ts';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { KIND_NOTES } from '../wardrobe/kind-notes.ts';
import { shade } from './shade.ts';

const PATTERNS = ['plain', 'stripe', 'check', 'print', 'colourblock'] as [Pattern, ...Pattern[]];
const TEXTURES = [
  'jersey',
  'rib',
  'cable',
  'waffle',
  'cord',
  'twill',
  'denim',
  'oxford',
  'knit',
  'melange',
  'fleece',
  'leather',
  'satin',
  'linen',
] as [Texture, ...Texture[]];
const FIELDS = [
  'type',
  'name',
  'colour',
  'pattern',
  'texture',
  'brand',
  'dressiness',
  'warmth',
  'rain',
] as const;
const UNDER = 'socks_or_underwear';
const seen = z.object({
  type: z.enum([...(Object.keys(TYPES) as GarmentType[]), UNDER]).nullable(),
  name: z.string().max(120).nullable(),
  colour: z.string().max(60).nullable(),
  hex: z.string().nullable(),
  pattern: z.enum(PATTERNS).nullable(),
  texture: z.enum(TEXTURES).nullable(),
  brand: z.string().max(60).nullable(),
  dressiness: z.number().nullable(),
  warmth: z.enum(['light', 'normal', 'heavy']).nullable(),
  rain: z.boolean().nullable(),
  unsure: z.array(z.enum(FIELDS)),
});
const howIn = (language: Language) => `Identify one garment from its pictures.
- type: ${Object.entries(TYPES)
  .map(([k, t]) => `${k} (${t.label})`)
  .join(', ')}. ${KIND_NOTES} ${UNDER}: socks, tights, bras, briefs and other underwear.
- name: two to five plain words as a good shop would write it, sentence case, without brand, colour or fibre. "Cable jumper", "Slim jeans", "Chelsea boots".
- colour: the main colour in one or two plain words ("Navy", "Grey marl", "Ecru and navy" for two equal colours). hex: that main colour as #rrggbb, corrected for the light in the room.
- pattern and texture: judge from the close-up when there is one. Texture is the look of the surface, not the fibre.
- brand: only when a logo, print or label in the pictures shows it. Otherwise null.
- dressiness: 1 for the sofa, 2 casual, 3 smart casual, 4 office or dinner, 5 black tie. Halves are allowed.
- warmth: compared with others of its type. rain: true only when it is clearly made to keep rain out.
- unsure: every field you would not bet on. Never state what it is made of; pictures cannot show that.${language === 'en' ? '' : `\nWrite name and colour in ${languageName(language)}.`}`;
const FIBRE =
  /\b(?:organic |pure |supima |lambs?)?(?:cotton|wool(?:len)?|merino|cashmere|silk|linen|polyester|nylon|viscose|acrylic|alpaca|mohair)(?:[- ](?:blend|mix|rich))?\b\s*/gi;
const strong = (s?: string) => !!s && s !== 'photo' && s !== 'guess';

/** What the label or the shop said helps to see the rest: a lamp turns olive into brown. */
function knownFacts({ name, brand, colour, src }: Partial<Item>) {
  const known = [
    strong(src?.brand) && brand && `brand ${brand}`,
    strong(src?.name) && name && `name ${name}`,
    strong(src?.colour) && colour && `colour ${colour}`,
  ].filter(Boolean);
  return known.length
    ? ` Its label or shop page says: ${quoted('known', known.join(', '))} Compare with that.`
    : '';
}

/** Returns {} without a key. Facts that came from a label, a shop, an order or the person are kept as they are. Throws when it is worth trying again, and 'not_kept' for socks and underwear. */
export async function identify(r: Dresser, d: Draft): Promise<Partial<Draft>> {
  const p = d.item.photos ?? {};
  const shots: [string, string | undefined][] = [
    ['the front', p.front ?? p.cut ?? p.shop],
    ['a close-up of the fabric', p.texture],
    ['the back', p.back],
  ];
  const have = shots.filter((s): s is [string, string] => !!s[1] && !!r.media.row(s[1]));
  if (!hasAI() || !have.length) {
    return {};
  }
  const { language } = r.store.settings();
  let a: z.infer<typeof seen>;
  try {
    a = await ask(r, {
      what: 'identify',
      system: howIn(language),
      text: `${have.map(([n], i) => `Picture ${i + 1} shows ${n}.`).join(' ')}${knownFacts(d.item)} Identify the garment.`,
      images: await Promise.all(have.map(([, m]) => r.media.read(m))),
      schema: seen,
    });
  } catch (e) {
    if (e instanceof Fail && e.code !== 'ai_down') {
      return { notes: [...(d.notes ?? []), e.message] };
    }
    throw e;
  }
  if (a.type === UNDER && !d.item.type) {
    throw new Fail(422, 'not_kept', NOT_KEPT);
  }
  const type = a.type === UNDER ? null : a.type;
  const src: Item['src'] = { ...d.item.src };
  const item: Partial<Item> = { ...d.item };
  const doubt = new Set<string>(a.unsure);
  const unsure = new Set(d.unsure ?? []);
  const put = <K extends 'type' | 'name' | 'colour' | 'brand'>(
    k: K,
    v: Item[K] | null | undefined,
  ) => {
    if (strong(src[k]) && item[k]) {
      return;
    }
    if (!v) {
      if (k !== 'brand' && !item[k]) {
        unsure.add(k);
      }
      return;
    }
    item[k] = v;
    if (k === 'name' || k === 'colour') {
      item.words = { ...item.words, [k]: { from: v, to: v, lang: language } };
    }
    src[k] = doubt.has(k) ? 'guess' : 'photo';
    doubt.has(k) ? unsure.add(k) : unsure.delete(k);
  };
  const colourKnown = strong(src.colour) && item.colour;
  put('type', type);
  put(
    'name',
    (a.name && cap(a.name.replace(FIBRE, '').replace(/\s+/g, ' ').trim())) ||
      (item.type && TYPES[item.type].label),
  );
  put('colour', a.colour && cap(a.colour));
  put('brand', a.brand && !/^(?:none|unknown|n\/a|no brand|null)$/i.test(a.brand) ? a.brand : null);
  // a lamp changes what was measured, so it has to fit the name of the colour
  if (item.hex && !colourKnown && item.colour) {
    item.hex = shade(item.colour, { hex: item.hex, name: '' }).hex;
  }
  // image maths elsewhere measures the shade better than a model, so this only fills a gap
  if (!item.hex && !colourKnown && /^#[0-9a-f]{6}$/i.test(a.hex ?? '')) {
    item.hex = a.hex!.toLowerCase();
  }
  if (a.pattern) {
    item.pattern = a.pattern;
  }
  if (a.texture) {
    item.texture = a.texture;
  }
  if (a.dressiness && item.f === undefined && !doubt.has('dressiness')) {
    item.f = Math.max(1, Math.min(5, Math.round(a.dressiness * 2) / 2));
  }
  if (
    item.type &&
    item.warm === undefined &&
    a.warmth &&
    a.warmth !== 'normal' &&
    !doubt.has('warmth')
  ) {
    item.warm = +(TYPES[item.type].clo * (a.warmth === 'heavy' ? 1.3 : 0.75)).toFixed(2);
  }
  if (a.rain && !doubt.has('rain')) {
    item.rain = true;
  }
  return { item: { ...item, src }, unsure: [...unsure] };
}
