// What the photos and AI add to the style profile. The rules themselves are in shared/stylist.ts and work without either.
import sharp from 'sharp';
import { z } from 'zod';
import { DAY, kindOf, slot, TYPES } from '../../../shared/logic.ts';
import {
  contrastOf,
  cutOf,
  depthOf,
  dressAge,
  EYES,
  HAIRS,
  judge,
  nearest,
  person,
  ruleName,
  shapeOf,
  TONES,
  toneOf,
} from '../../../shared/stylist.ts';
import type { Advice, Item, Look, Occasion } from '../../../shared/types.ts';
import { ask, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { mostWorn, numberedSheet, readPicture } from '../shop/finds/style-from-pictures.ts';

/* ---------- colours from a photo ---------- */
export type Spot = [x: number, y: number]; // shares of width and height
export interface Spots {
  skin: Spot;
  hair?: Spot;
  eyes?: Spot;
  white?: Spot;
}
const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v: number) =>
  Math.round(
    255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)),
  );
const mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
/** The colour at each spot, measured in the picture itself. Something white in the same light takes the tint of the lamp out. */
export async function coloursAt(
  buf: Buffer,
  at: Spots,
): Promise<Pick<Look, 'skin' | 'hair' | 'eyes'>> {
  const { data, info } = await sharp(buf)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const side = Math.min(info.width, info.height);
  const patch = ([x, y]: Spot, r: number, dark = false): number[] => {
    const cx = Math.round(x * (info.width - 1));
    const cy = Math.round(y * (info.height - 1));
    const n = Math.max(1, Math.round(side * r));
    const px: number[][] = [];
    for (let v = Math.max(0, cy - n); v <= Math.min(info.height - 1, cy + n); v++) {
      for (let u = Math.max(0, cx - n); u <= Math.min(info.width - 1, cx + n); u++) {
        const i = (v * info.width + u) * 3;
        px.push([data[i], data[i + 1], data[i + 2]].map(lin));
      }
    }
    // an eye: leave out the pupil and the light reflected in it. Skin and hair: leave out shine.
    const light = (p: number[]) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
    const s = px.sort((a, b) => light(a) - light(b));
    const part =
      s.length < 8
        ? s
        : s.slice(Math.floor(s.length * (dark ? 0.25 : 0.1)), Math.ceil(s.length * 0.75));
    return [0, 1, 2].map(k => mid(part.map(p => p[k])));
  };
  let gain = [1, 1, 1];
  if (at.white) {
    const w = patch(at.white, 0.012);
    const top = Math.max(...w);
    if (top > 0.12) {
      gain = w.map(v => Math.min(2.6, Math.max(0.6, 0.8 / Math.max(v, 0.02))));
    }
  }
  const hex = (p: number[]) =>
    '#' +
    p
      .map((v, k) =>
        gam(v * gain[k])
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  return {
    skin: hex(patch(at.skin, 0.018)),
    ...(at.hair && { hair: hex(patch(at.hair, 0.012)) }),
    ...(at.eyes && { eyes: hex(patch(at.eyes, 0.004, true)) }),
  };
}
const spot = z.object({ x: z.number(), y: z.number() }).nullable();
const Found = z.object({
  skin: spot,
  hair: spot,
  eye: spot,
  white: spot,
  bald: z.boolean().nullable(),
});
/** Where to measure, found by a model. It points; the numbers come from the picture. */
export async function findSpots(r: Dresser, photo: Buffer): Promise<{ at: Spots; bald?: boolean }> {
  const a = await ask(r, {
    what: 'style:spots',
    images: [photo],
    schema: Found,
    maxTokens: 2000,
    system:
      'Point at places in a portrait so that software can measure colours there. x and y run from 0 to 1, from the left and from the top.',
    text: 'Give the middle of: an evenly lit patch of bare skin on the cheek or forehead without shine, shadow, beard or make-up; the hair on the head, away from highlights; the coloured ring of one open eye, beside the pupil; something plainly white in the same light, such as paper, a wall or a shirt, or null when nothing is. bald is true when there is no hair on the head.',
  });
  const p = (s: z.infer<typeof spot>): Spot | undefined =>
    s && s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1 ? [s.x, s.y] : undefined;
  const skin = p(a.skin);
  if (!skin) {
    throw new Fail(422, 'no_face', 'No face was found in this photo. Tap the places yourself.');
  }
  return {
    at: { skin, hair: a.bald ? undefined : p(a.hair), eyes: p(a.eye), white: p(a.white) },
    ...(a.bald && { bald: true }),
  };
}

/* ---------- advice ---------- */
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
] as const;
const BUILDS = ['slim', 'average', 'athletic', 'broad', 'full'] as const;
const Reply = z.object({
  sum: z.string(),
  build: z.enum(BUILDS).optional(),
  suits: z.array(z.string()).optional(),
  avoid: z.array(z.string()).optional(),
  pieces: z
    .array(z.object({ number: z.number().int(), works: z.boolean(), text: z.string() }))
    .optional(),
  ideas: z.array(
    z.object({
      type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]),
      name: z.string(),
      colour: z.string(),
      hex: z.string(),
      texture: z.enum(TEXTURES),
      pattern: z.enum(['plain', 'stripe', 'check', 'print', 'colourblock']),
      cut: z.enum(['slim', 'straight', 'wide']).nullable(),
      dressiness: z.number(),
      fibre: z.string(),
      rain: z.boolean(),
      why: z.string(),
    }),
  ),
});
const HOW = `You are a professional personal stylist who dresses one private client from their own wardrobe. Judge what suits this person: proportions, colouring next to the face, the age they come across as, the life they lead, and above all what they already like to wear.
Suggest single pieces to buy only when they earn their place: each must suit this person, go with at least three things they own, and be something they would really put on. Never fill a category because it is empty. Never repeat something they own. Stay near their own style and take one small step at most.
When they come across as young, keep it clean, current and well fitted: nothing that belongs on somebody twenty years older, and nothing childish.
Write plainly to the person. Never guess at ethnicity, health or weight, never judge looks, and never flatter. sum is at most 60 words: what works on them, and why. suits and avoid are up to five phrases each, at most six words, about cut, length, cloth and colour on this person. What they said they like comes before convention: then say how to wear it, not that they should not. build is what the pictures of the person show, or null without such a picture.
pieces is about the numbered pictures of their own clothes, when there are any: up to three that work best on them, and up to three that work less, with how to wear those better. Its text is at most 14 words, about this piece on this person. why is at most 14 words, about this person and this piece, not general praise. hex is the exact colour of the cloth. dressiness runs from 1, the sofa, to 5, black tie. cut is null for shoes and accessories. Give up to six ideas, best first, or fewer.`;
const words = (n?: number, a = '') => (n ? `${a}${Math.round(n)} cm` : '');
/** Everything about the person and the wardrobe that goes with the question: no name, no brands, no prices. */
export function profileText(r: Dresser): string {
  const s = r.store.settings();
  const l = s.look;
  const b = s.body;
  const items = r.store.all('item').filter(i => i.status !== 'away');
  const p = person(items, s);
  const shape = shapeOf(s);
  const age = dressAge(p);
  const tidy = (x: string, n = 60) =>
    x
      .replace(/[^\p{L}\p{N} .,&'/-]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n);
  const out: string[] = [];
  out.push(
    `Department: ${s.dept === 'any' ? 'no preference' : s.dept === 'men' ? "men's" : "women's"}.`,
  );
  const size = [
    words(b.height, 'height '),
    words(b.chest, 'chest '),
    words(b.waist, 'waist '),
    words(b.hip, 'hips '),
    words(b.shoulder, 'shoulders '),
    words(b.inseam, 'inside leg '),
  ].filter(Boolean);
  if (size.length) {
    out.push(`Measurements: ${size.join(', ')}.`);
  }
  if (shape.build || shape.tall) {
    out.push(`Build: ${[shape.tall, shape.build].filter(Boolean).join(', ')}.`);
  }
  const has = [
    l.skin && `${depthOf(l.skin)} skin ${l.skin}`,
    l.bald
      ? 'no hair'
      : l.hair && `${nearest(l.hair, HAIRS, x => x[1])[0].toLowerCase()} hair ${l.hair}`,
    l.eyes && `${nearest(l.eyes, EYES, x => x[1])[0].toLowerCase()} eyes ${l.eyes}`,
  ].filter(Boolean);
  if (has.length) {
    out.push(
      `Colouring, measured in a photo or picked: ${has.join(', ')}${contrastOf(l) ? `, ${contrastOf(l)} contrast` : ''}.`,
    );
  }
  if (l.born) {
    out.push(
      `Age: ${new Date().getFullYear() - l.born}${l.seems === 'younger' ? ', looks younger' : l.seems === 'older' ? ', looks older' : ''}${age ? `. Dress for about ${Math.round(age)}` : ''}.`,
    );
  }
  const t = Object.entries(l.tones ?? {}) as [keyof typeof TONES, number][];
  const like = t.filter(x => x[1] > 0.25).map(x => TONES[x[0]].name.toLowerCase());
  const not = t.filter(x => x[1] < -0.25).map(x => TONES[x[0]].name.toLowerCase());
  if (like.length) {
    out.push(`Preferred next to the face: ${like.join(', ')}.`);
  }
  if (not.length) {
    out.push(`Not liked next to the face: ${not.join(', ')}.`);
  }
  for (const [k, w] of [
    ['never', 'Will not wear'],
    ['love', 'Wants more of'],
  ] as const) {
    const x = (l.rules ?? []).filter(q => q.say === k).map(ruleName);
    if (x.length) {
      out.push(`${w}: ${x.join(', ').toLowerCase()}.`);
    }
  }
  if (l.liked) {
    out.push(
      `Pictures of looks they like show: ${quoted('liked', tidy([l.liked.words, ...l.liked.onYou].join('. '), 700))}`,
    );
  }
  if (l.note) {
    out.push(`In their own words: ${quoted('note', tidy(l.note, 400))}`);
  }
  const wear = new Map<Occasion, number>();
  for (const w of r.store.log(Date.now() - 90 * DAY)) {
    wear.set(w.occ, (wear.get(w.occ) ?? 0) + 1);
  }
  if (wear.size) {
    out.push(
      `Dressed for lately: ${[...wear]
        .sort((a, c) => c[1] - a[1])
        .map(([o, n]) => `${o} ${n}`)
        .join(', ')}.`,
    );
  }
  const own = items
    .filter(i => !i.home && slot(i) !== 'base')
    .sort((a, c) => (c.total || 0) - (a.total || 0))
    .slice(0, 120);
  out.push(
    `Wardrobe, most worn first:\n${quoted('wardrobe', own.map(i => `- ${kindOf(i)}, ${tidy(i.colour, 30).toLowerCase() || TONES[toneOf(i.hex)].name.toLowerCase()} ${i.hex}${i.pattern !== 'plain' ? `, ${i.pattern}` : ''}, ${i.texture}${cutOf(i) ? `, ${cutOf(i)}` : ''}, worn ${i.total || 0} times`).join('\n'))}`,
  );
  return out.join('\n');
}
const HEX = /^#[0-9a-f]{6}$/i;
const phrases = (list: string[] = []) =>
  list
    .map(words => words.trim().replace(/\.$/, '').slice(0, 60))
    .filter(Boolean)
    .slice(0, 5);
/** What was said about their own clothes, tied to the piece behind each number. */
function aboutPieces(
  said: NonNullable<z.infer<typeof Reply>['pieces']>,
  shown: Item[],
): NonNullable<Advice['pieces']> {
  const seen = new Set<string>();
  return said
    .flatMap(({ number, works, text }) => {
      const id = shown[number - 1]?.id;
      const words = text.trim().replace(/\.$/, '').slice(0, 120);
      if (!id || !words || seen.has(id)) {
        return [];
      }
      seen.add(id);
      return [{ id, works, text: words }];
    })
    .slice(0, 6);
}
/** Measures skin, hair and eyes in the photo of the face, where the person has not set them. Advice goes on without when it does not work. */
async function fillColouring(r: Dresser): Promise<void> {
  const { store } = r;
  const { look } = store.settings();
  const face = store.all('bodyphoto').find(photo => photo.kind === 'face');
  if (!face || (look.skin && look.eyes && (look.hair || look.bald))) {
    return;
  }
  const photo = await readPicture(r, face.id);
  if (!photo) {
    return;
  }
  try {
    const found = await findSpots(r, photo);
    const seen = await coloursAt(photo, found.at);
    store.change(() => {
      const now = store.settings().look;
      const next: Look = { ...now, src: { ...now.src } };
      for (const part of ['skin', 'hair', 'eyes'] as const) {
        if (!now[part] && seen[part] && !(part === 'hair' && now.bald)) {
          next[part] = seen[part];
          next.src![part] = 'photo';
        }
      }
      if (found.bald && !now.hair) {
        next.bald = true;
      }
      store.setSettings({ look: next });
    });
  } catch (error) {
    r.log.warn({ err: error }, 'the colours in the face photo were not measured');
  }
}
/** Ask for advice and keep it. The rules have the last word on every idea. `photos` only when the person asked for that. */
export async function advise(r: Dresser, o: { photos?: boolean } = {}): Promise<Advice> {
  const { store } = r;
  if (o.photos) {
    await fillColouring(r);
  }
  const items = store.all('item');
  const s = store.settings();
  const had = store.kv<Advice>('advice');
  const images: Buffer[] = [];
  if (o.photos) {
    for (const k of ['face', 'front'] as const) {
      const p = store.all('bodyphoto').find(x => x.kind === k);
      const picture = p && (await readPicture(r, p.id));
      if (picture) {
        images.push(picture);
      }
    }
  }
  const ofPerson = images.length;
  const clothes = await numberedSheet(r, mostWorn(items));
  if (clothes) {
    images.push(clothes.sheet);
  }
  const a = await ask(r, {
    what: 'style',
    model: 'think',
    system: HOW,
    images,
    schema: Reply,
    maxTokens: 10_000,
    text: `${profileText(r)}${ofPerson ? `\n\nThe first ${ofPerson === 1 ? 'picture shows' : 'two pictures show'} this person.` : had?.sum ? `\n\nWhat was seen in their photos before: ${quoted('before', had.sum)}` : ''}${clothes ? '\n\nThe last picture shows the clothes they wear most, numbered.' : ''}\n\nWhat suits this person, and what is worth buying?`,
  });
  if (ofPerson && a.build && !shapeOf(s).build) {
    store.change(() => {
      const { look } = store.settings();
      store.setSettings({ look: { ...look, build: look.build ?? a.build! } });
    });
  }
  const who = person(items, store.settings());
  const now = Date.now();
  const why: Record<string, string> = {};
  const ideas: Item[] = [];
  for (const [k, x] of a.ideas.slice(0, 8).entries()) {
    if (!HEX.test(x.hex)) {
      continue;
    }
    const id = `advice-${now.toString(36)}-${k}`;
    const i: Item = {
      id,
      type: x.type,
      name: x.name.trim().slice(0, 80),
      brand: '',
      colour: x.colour.trim().slice(0, 40),
      hex: x.hex.toLowerCase(),
      pattern: x.pattern,
      texture: x.texture,
      size: '',
      comp: x.fibre ? [{ fibre: x.fibre.trim().slice(0, 40), pct: 100 }] : [],
      f: Math.min(5, Math.max(1, x.dressiness)),
      rain: x.rain || undefined,
      tags: [],
      status: 'ready',
      wears: 0,
      total: 0,
      photos: {},
      src: {},
      created: now,
      updated: now,
      art: { type: x.type, color: x.hex.toLowerCase(), ...(x.cut && { cut: x.cut }) },
    } as Item;
    if (!i.name || judge(i, who).no) {
      continue;
    }
    ideas.push(i);
    const w = x.why.trim().replace(/\.$/, '').slice(0, 120);
    if (w) {
      why[id] = w;
    }
    if (ideas.length === 6) {
      break;
    }
  }
  const advice: Advice = {
    at: now,
    ideas,
    why,
    suits: phrases(a.suits),
    avoid: phrases(a.avoid),
    pieces: clothes ? aboutPieces(a.pieces ?? [], clothes.shown) : [],
    ...(a.sum.trim() && { sum: a.sum.trim().slice(0, 600) }),
  };
  store.change(() => store.setKv('advice', advice));
  return advice;
}
