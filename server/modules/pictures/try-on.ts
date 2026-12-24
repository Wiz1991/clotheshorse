// Clothes on the person's own photo: which photo, which pictures, what to ask for, and what changed that should not have. The picture shows style; whether it fits is calculated elsewhere.
import sharp from 'sharp';
import { fit, info, kindOf, slot } from '../../../shared/logic.ts';
import { type Fault, standing } from '../../../shared/pose.ts';
import type { Body, BodyPhoto, Deal, Item, TryOn } from '../../../shared/types.ts';
import {
  afford,
  choose,
  hasPictures,
  type Model,
  NO_KEY,
  nearest,
} from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { describe } from '../wardrobe/garment-words.ts';
import { type Check, de2000, lab } from './fidelity.ts';

/** Words from people, shops and labels, made harmless before they go into an instruction. */
export const plainText = (s = '', n = 60) =>
  s
    .replace(/[^\p{L}\p{N} .,%'&/-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
const INTIMATE =
  /\b(bikini|swim\w*|lingerie|bra|bralette|briefs?|boxers?|panties|knickers|thong|underwear|negligee|corset|babydoll)\b/i;
/** Why these cannot be tried on, or null. */
export function refuse(items: Item[]): Fail | null {
  if (
    items.some(i => i.type === 'swimwear' || INTIMATE.test(`${i.name} ${i.tags?.join(' ') ?? ''}`))
  ) {
    return new Fail(422, 'not_tried', 'Underwear and swimwear cannot be tried on.');
  }
  for (const [s, w] of [
    ['bottom', 'two bottoms'],
    ['shoes', 'two pairs of shoes'],
    ['full', 'two dresses'],
  ] as const) {
    if (items.filter(i => slot(i) === s).length > 1) {
      return new Fail(422, 'clash', `That is ${w} at once. Pick one.`);
    }
  }
  if (items.some(i => slot(i) === 'full') && items.some(i => slot(i) === 'bottom')) {
    return new Fail(422, 'clash', 'A dress and a bottom do not go together here. Pick one.');
  }
  const bare = items.find(i => !garmentPic(i));
  return bare
    ? new Fail(
        422,
        'no_picture',
        `There is no photo of the ${plainText(bare.name).toLowerCase() || kindOf(bare)} yet. Add one first: a drawing is not enough to try on.`,
      )
    : null;
}
/** The real cut-out first, then the shop's picture, never the drawing. `plain`: only the garment is in it. */
export const garmentPic = (i: Item) => {
  const p = i.photos ?? {};
  return p.cut
    ? { id: p.cut, plain: true }
    : p.shop
      ? { id: p.shop, plain: false }
      : p.flat
        ? { id: p.flat, plain: true }
        : p.front
          ? { id: p.front, plain: false }
          : null;
};
const BEST: BodyPhoto['kind'][] = ['front', 'threequarter', 'side', 'back'];
/** The newest photo of the most useful kind. A close-up of the face cannot wear anything. */
export const bestPhoto = (all: BodyPhoto[]) =>
  all
    .filter(p => p.kind !== 'face')
    .sort((a, b) => BEST.indexOf(a.kind) - BEST.indexOf(b.kind) || b.at - a.at)[0];
/** From the skin outwards, shoes and accessories last. */
const ORDER = ['base', 'bottom', 'full', 'top', 'mid', 'outer', 'shoes', 'extra'];
export const layers = (items: Item[]) =>
  [...items].sort((a, b) => ORDER.indexOf(slot(a)) - ORDER.indexOf(slot(b)));
export const category = (i: Item) =>
  (({ top: 'tops', mid: 'tops', outer: 'tops', bottom: 'bottoms', full: 'one-pieces' }) as const)[
    slot(i) as 'top'
  ];

/* ---------- the calculated fit, in words ---------- */
/** Where a hem ends, from the garment's length and the person's height. Shares of body height: neck point 84.5%, natural waist 61%, knee 28%. */
export function hemAt(i: Item, b: Body): string | null {
  const len = i.fit?.length;
  const s = slot(i);
  if (!len || !b.height || (!['top', 'mid', 'outer', 'full'].includes(s) && i.type !== 'skirt')) {
    return null;
  }
  const at = ((s === 'bottom' ? 0.61 : 0.845) * b.height - len) / b.height;
  const [, word] = (
    [
      [0.585, 'at the waist'],
      [0.52, 'at the hips'],
      [0.465, 'just below the hips'],
      [0.41, 'at the top of the thigh'],
      [0.315, 'mid-thigh'],
      [0.24, 'at the knee'],
      [0.13, 'mid-calf'],
      [-9, 'at the ankle'],
    ] as const
  ).find(([v]) => at >= v)!;
  return `hem ends ${word}`;
}
export function fitWords(i: Item, b: Body): string {
  const f = fit(i, b);
  const out = (f?.rows ?? [])
    .map(r => {
      const n = Math.round(Math.abs(r.diff));
      const part = r.part.toLowerCase();
      return part === 'chest' || part === 'waist' || part === 'hips'
        ? n < 1
          ? `${part} exactly body size`
          : `${n} cm ${r.diff > 0 ? 'looser' : 'tighter'} than the ${part}`
        : n < 1
          ? ''
          : part === 'shoulders'
            ? `shoulder seams ${n} cm ${r.diff > 0 ? 'wider' : 'narrower'} than the shoulders`
            : `${part === 'sleeves' ? 'sleeves' : 'legs'} ${n} cm too ${r.diff > 0 ? 'long' : 'short'}`;
    })
    .filter(Boolean);
  const hem = hemAt(i, b);
  if (hem) {
    out.unshift(hem);
  }
  return out.join(', ');
}

/* ---------- what to ask ---------- */
const named = (i: Item) =>
  `${plainText(i.colour, 30).toLowerCase()} ${i.pattern !== 'plain' ? (({ stripe: 'striped ', check: 'checked ', print: 'printed ', colourblock: 'colour-block ' } as const)[i.pattern] ?? '') : ''}${kindOf(i)}`.trim();
const OVER = ['mid', 'outer'];
/** `first`: number of the first garment picture. One number for all of them when they share a board. */
export function tryPrompt(
  items: Item[],
  b: Body,
  o: { board?: boolean; face?: number; short?: boolean } = {},
): string {
  const all = layers(items);
  const open =
    all.length > 1 &&
    all.some(
      i =>
        OVER.includes(slot(i)) &&
        ['jacket', 'coat', 'blazer', 'cardigan', 'overshirt', 'gilet', 'shell'].includes(i.type),
    ) &&
    all.some(i => slot(i) === 'top' || slot(i) === 'mid');
  const fits = all.map(i => [named(i), fitWords(i, b)] as const).filter(f => f[1]);
  const wear = open ? ' The outermost layer is worn open so the layer under it shows.' : '';
  const fitText = fits.length
    ? ` Fit, calculated from measurements: ${fits.map(([n, w]) => `${n}: ${w}`).join('; ')}. Show that fit honestly.`
    : '';
  if (o.short) {
    return `${all.length > 1 ? `Wear the whole outfit: ${all.map(named).join(', ')}.` : `Wear the ${named(all[0])}.`}${wear}${fitText} Keep the face, hair, body shape, pose and background unchanged.`.slice(
      0,
      900,
    );
  }
  return `Edit picture 1, a photo of a person. Dress this same person in the clothes from ${o.board ? 'picture 2, which shows every piece' : all.length > 1 ? `pictures 2 to ${all.length + 1}` : 'picture 2'}. ${all.length > 1 ? 'Layers from the body outwards' : 'The garment'}: ${all.map((i, k) => `${named(i)}${o.board ? '' : ` (picture ${k + 2})`}`).join(', ')}.${wear}
Copy each garment exactly: colour, pattern and its scale, cloth, collar, buttons, pockets, seams, logos and printed words, length. Do not add or leave out anything. A garment picture may show another person; take only the clothes from it.${fitText}
Clothes in picture 1 that these cover or replace are gone; anything they do not replace stays as it is.
Keep the person exactly as in picture 1: face, expression, hair, skin, hands, body shape, weight, height, pose. Do not slim, smooth, retouch or beautify. Keep the camera position, framing, light and background unchanged.${o.face ? ` Picture ${o.face} is a close-up of the same person, only to get the face right.` : ''}
One realistic photo, no text, no border.`;
}

/* ---------- pictures to send ---------- */
const RATIO = [
  ['9:16', 9 / 16],
  ['2:3', 2 / 3],
  ['3:4', 3 / 4],
  ['4:5', 4 / 5],
  ['1:1', 1],
] as const;
/** The body photo trimmed a little at the sides to a shape every model can return, so the answer lines up with it. Head and feet are never cut. */
export async function framePhoto(buf: Buffer): Promise<{ image: Buffer; ratio: number }> {
  const m = await sharp(buf).metadata();
  const w = m.width!;
  const h = m.height!;
  const own = w / h;
  const r =
    [...RATIO].reverse().find(([, v]) => v <= own * 1.01 && v > own * 0.86)?.[1] ??
    RATIO.find(([n]) => n === nearest(own))?.[1] ??
    3 / 4;
  const tw = Math.min(w, Math.round(h * r));
  let img = sharp(buf).extract({ left: Math.floor((w - tw) / 2), top: 0, width: tw, height: h });
  const pad = Math.max(0, Math.round(h * r) - tw);
  if (pad > 2) {
    img = sharp(await img.toBuffer()).extend({
      left: pad >> 1,
      right: pad - (pad >> 1),
      extendWith: 'mirror',
    });
  }
  return {
    image: await sharp(await img.toBuffer())
      .resize({ height: 2048, withoutEnlargement: true })
      .jpeg({ quality: 92 })
      .toBuffer(),
    ratio: r,
  };
}
/** A garment on plain ground that differs from it, as JPEG. */
export async function onGround(buf: Buffer, hex = '#808080', max = 1400): Promise<Buffer> {
  return sharp(buf)
    .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: ground(hex) })
    .jpeg({ quality: 93 })
    .toBuffer();
}
export const ground = (hex: string) => {
  const n = parseInt((/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#888888').slice(1), 16);
  return lab(n >> 16, (n >> 8) & 255, n & 255)[0] > 84 ? '#d4d4d1' : '#f3f3f1';
};
/** One picture that shows the whole outfit, laid out as it is worn. For services that take a single product picture. */
export async function board(pics: { buf: Buffer; item: Item }[]): Promise<Buffer> {
  const W = 1500;
  const H = 1900;
  const spot = (i: Item): [number, number, number, number] => {
    const s = slot(i);
    const upper = pics.filter(p => ['top', 'mid', 'outer', 'full'].includes(slot(p.item)));
    if (s === 'bottom') {
      return [420, 930, 660, 800];
    }
    if (s === 'shoes') {
      return [40, 1500, 360, 360];
    }
    if (s === 'extra') {
      const k = pics.filter(p => slot(p.item) === 'extra').findIndex(p => p.item === i);
      return [1140, 940 + k * 310, 320, 290];
    }
    const n = upper.length;
    const k = upper.findIndex(p => p.item === i);
    const w = Math.min(860, (W - 60) / n - 20);
    return [
      Math.round((W - n * (w + 20)) / 2 + k * (w + 20) + 10),
      30,
      Math.floor(w),
      s === 'full' ? 1500 : 870,
    ];
  };
  const parts = await Promise.all(
    pics.map(async p => {
      const [left, top, width, height] = spot(p.item);
      const b = await sharp(p.buf)
        .trim({ threshold: 8 })
        .resize({ width, height, fit: 'inside' })
        .png()
        .toBuffer({ resolveWithObject: true });
      return {
        input: b.data,
        left: left + ((width - b.info.width) >> 1),
        top: top + ((height - b.info.height) >> 1),
      };
    }),
  );
  return sharp({
    create: {
      width: W,
      height: H,
      channels: 3,
      background: pics.some(p => ground(p.item.hex) !== '#f3f3f1') ? '#d4d4d1' : '#f3f3f1',
    },
  })
    .composite(parts)
    .jpeg({ quality: 93 })
    .toBuffer();
}

/* ---------- the body photo ---------- */
const SAYS: Record<Fault, string> = {
  small: 'It is too small. Use the original photo, not a preview.',
  upright: 'Hold the phone upright so your whole height is in the picture.',
  dark: 'It is too dark. Turn towards a window.',
  bright: 'It is too bright. Move out of direct light.',
  blur: 'It is not sharp. Wipe the lens and hold still, or use the timer.',
  nobody: 'Nobody can be made out in it. Stand in front of a plain wall.',
  far: 'You are too far away. Fill most of the height.',
  head: 'The top of your head is cut off. Step back a little.',
  feet: 'Your feet are cut off. Step back a little.',
};
export const photoProblems = async (buf: Buffer, kind: BodyPhoto['kind']) =>
  (await photoFaults(buf, kind)).map(f => SAYS[f]);
/** What is wrong with a new body photo. Only what can be measured: that it shows the right person is for the person to confirm. */
export async function photoFaults(buf: Buffer, kind: BodyPhoto['kind']): Promise<Fault[]> {
  const src = sharp(buf).rotate();
  const m = await sharp(await src.toBuffer()).metadata();
  const w = m.width!;
  const h = m.height!;
  const out: Fault[] = [];
  const face = kind === 'face';
  if (Math.max(w, h) < (face ? 500 : 900) || Math.min(w, h) < 400) {
    out.push('small');
  }
  if (!face && h < w * 1.15) {
    out.push('upright');
  }
  const { data, info: s } = await sharp(await src.toBuffer())
    .resize({ width: 480, height: 480, fit: 'inside' })
    .removeAlpha()
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  let dark = 0;
  let burnt = 0;
  for (const v of data) {
    sum += v;
    if (v < 22) {
      dark++;
    }
    if (v > 252) {
      burnt++;
    }
  }
  const n = data.length;
  if (sum / n < 52 || dark / n > 0.55) {
    out.push('dark');
  } else if (burnt / n > 0.4) {
    out.push('bright');
  }
  const edge: number[] = [];
  for (let y = 1; y < s.height - 1; y++) {
    for (let x = 1; x < s.width - 1; x++) {
      const i = y * s.width + x;
      edge.push(
        Math.abs(4 * data[i] - data[i - 1] - data[i + 1] - data[i - s.width] - data[i + s.width]),
      );
    }
  }
  edge.sort((a, b) => a - b);
  if (edge[Math.floor(edge.length * 0.995)] < 26) {
    out.push('blur');
  }
  if (!face) {
    const s = await small(buf, 320);
    const p = standing(s.d, s.w, s.h);
    if (p.k === 'nobody') {
      out.push('nobody');
    } else if (p.k === 'person') {
      if (p.b.h < s.h * 0.6) {
        out.push('far');
      } else if (p.b.y <= 1) {
        out.push('head');
      } else if (p.b.y + p.b.h >= s.h - 1) {
        out.push('feet');
      }
    }
  }
  return out;
}
interface Small {
  d: Buffer;
  w: number;
  h: number;
}
const small = async (b: Buffer, h: number, w?: number): Promise<Small> => {
  const o = await sharp(b)
    .rotate()
    .resize(w ? { width: w, height: h, fit: 'fill' } : { height: h })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { d: o.data, w: o.info.width, h: o.info.height };
};
/** The person against a calm background. Null when it is too busy to say, or when nobody is there. */
function subject(s: Small) {
  const p = standing(s.d, s.w, s.h);
  return p.k === 'person' ? { ...s, m: p.m, b: p.b } : null;
}

/* ---------- what changed that should not have ---------- */
const at = (s: Small, x: number, y: number) => {
  const i = (y * s.w + x) * 4;
  return lab(s.d[i], s.d[i + 1], s.d[i + 2]);
};
const grey = (s: Small, x: number, y: number) => {
  const i = (y * s.w + x) * 4;
  return 0.299 * s.d[i] + 0.587 * s.d[i + 1] + 0.114 * s.d[i + 2];
};
/** How alike two patches are, whatever their brightness: 1 is the same. A small shift is allowed. */
function likeness(a: Small, b: Small, x0: number, y0: number, w: number, h: number, slack = 3) {
  let best = -1;
  for (let dy = -slack; dy <= slack; dy++) {
    for (let dx = -slack; dx <= slack; dx++) {
      let n = 0;
      let sa = 0;
      let sb = 0;
      let aa = 0;
      let bb = 0;
      let ab = 0;
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
          const u = x + dx;
          const v = y + dy;
          if (x < 0 || y < 0 || x >= a.w || y >= a.h || u < 0 || v < 0 || u >= b.w || v >= b.h) {
            continue;
          }
          const p = grey(a, x, y);
          const q = grey(b, u, v);
          n++;
          sa += p;
          sb += q;
          aa += p * p;
          bb += q * q;
          ab += p * q;
        }
      }
      if (n < w * h * 0.6) {
        continue;
      }
      const c = (ab - (sa * sb) / n) / Math.sqrt((aa - (sa * sa) / n) * (bb - (sb * sb) / n) || 1);
      if (c > best) {
        best = c;
      }
    }
  }
  return best;
}
/** Compare the result with the photo it was made from: the face, the room, the height. The clothes are meant to differ. */
export async function drift(
  before: Buffer,
  after: Buffer,
  o: { hat?: boolean; kind?: BodyPhoto['kind'] } = {},
): Promise<Check[]> {
  const a = await small(before, 480);
  const meta = await sharp(after).metadata();
  const b =
    Math.abs(Math.log(meta.width! / meta.height! / (a.w / a.h))) < 0.1
      ? await small(after, a.h, a.w)
      : await sharp(after)
          .resize({ width: a.w, height: a.h, fit: 'cover', position: 'centre' })
          .ensureAlpha()
          .raw()
          .toBuffer()
          .then(d => ({ d, w: a.w, h: a.h }));
  const out: Check[] = [];
  const pa = subject(a);
  const pb = subject(b);
  const top = pa?.b.y ?? Math.round(a.h * 0.06);
  const tall = pa?.b.h ?? Math.round(a.h * 0.86);
  const hh = Math.round(tall * 0.135);
  // middle of the head: the subject's pixels in the top slice, or the middle of the photo
  let cx = a.w / 2;
  if (pa) {
    let s = 0;
    let n = 0;
    for (let y = top; y < top + hh; y++) {
      for (let x = 0; x < a.w; x++) {
        if (pa.m[y * a.w + x]) {
          s += x;
          n++;
        }
      }
    }
    if (n) {
      cx = s / n;
    }
  }
  const hw = Math.round(hh * 0.72);
  const skip = o.hat ? Math.round(hh * 0.4) : 0;
  if (o.kind !== 'back') {
    const v = likeness(a, b, Math.round(cx - hw / 2), top + skip, hw, hh - skip);
    // the middle of the face, away from hair and wall: some models lighten skin
    const tone = (s: Small) => {
      const c = [0, 0, 0];
      let n = 0;
      for (let y = top + Math.round(hh * 0.45); y < top + hh * 0.85; y++) {
        for (let x = Math.round(cx - hw * 0.25); x < cx + hw * 0.25; x++, n++) {
          at(s, x, y).forEach((q, k) => {
            c[k] += q;
          });
        }
      }
      return c.map(q => q / (n || 1)) as [number, number, number];
    };
    const ta = tone(a);
    const tb = tone(b);
    const skin = de2000(ta, tb) > 4.5;
    out.push({
      name: 'Face',
      ok: v >= 0.82 && !skin,
      ...((v < 0.82 || skin) && {
        note:
          v < 0.55
            ? 'The face is not yours any more. Do not judge the look by it.'
            : skin
              ? `Your skin came out ${Math.abs(tb[0] - ta[0]) < 3 ? 'in another tone' : tb[0] > ta[0] ? 'lighter' : 'darker'}.`
              : 'The face changed a little.',
      }),
    });
  }
  // everything well away from the person, before and after
  const pad = Math.round(a.h * 0.035);
  const clear = (p: typeof pa, x: number, y: number) =>
    !p || x < p.b.x - pad || x > p.b.x + p.b.w + pad || y < p.b.y - pad;
  let n = 0;
  let off = 0;
  for (let y = 2; y < a.h - 2; y += 3) {
    for (let x = 2; x < a.w - 2; x += 3) {
      if (pa ? !clear(pa, x, y) || !clear(pb, x, y) : x > a.w * 0.14 && x < a.w * 0.86) {
        continue;
      }
      n++;
      let d = 99;
      for (const [u, v] of [
        [0, 0],
        [-2, 0],
        [2, 0],
        [0, -2],
        [0, 2],
      ]) {
        d = Math.min(
          d,
          de2000(
            at(a, x, y),
            at(b, Math.max(0, Math.min(a.w - 1, x + u)), Math.max(0, Math.min(a.h - 1, y + v))),
          ),
        );
      }
      if (d > 7) {
        off++;
      }
    }
  }
  if (n > 60) {
    const s = off / n;
    out.push({
      name: 'Background',
      ok: s < 0.12,
      ...(s >= 0.12 && {
        note: s > 0.5 ? 'The room and light were replaced.' : 'Part of the background changed.',
      }),
    });
  }
  if (pa && pb) {
    const t = Math.log(pb.b.h / pa.b.h);
    const foot = Math.abs(pb.b.y + pb.b.h - pa.b.y - pa.b.h) / a.h;
    out.push({
      name: 'Body',
      ok: Math.abs(t) < 0.05 && foot < 0.04,
      ...((Math.abs(t) >= 0.05 || foot >= 0.04) && {
        note:
          Math.abs(t) >= 0.05
            ? `You look ${t > 0 ? 'taller' : 'shorter'} than in your photo.`
            : 'You stand in another place than in your photo.',
      }),
    });
  }
  return out;
}
/** Which models can take this: a try-on model needs a body garment, and one picture must do for an outfit unless it takes many. */
export const suits = (items: Item[]) => (m: Model) =>
  m.text || (items.length === 1 && !!category(items[0]) && info(items[0]).slot !== 'extra');

/* ---------- ordering one ---------- */
export const NOT_YET = {
  adult: () =>
    new Fail(
      409,
      'confirm_adult',
      'First confirm that the photos show you, and that you are an adult.',
    ),
  photo: () => new Fail(409, 'no_photo', 'Add a photo of yourself, head to toe, first.'),
  key: () => new Fail(409, 'no_images', NO_KEY),
};
export const pickModel = (r: Dresser, items: Item[]) =>
  choose(items.length > 1 ? 'outfit' : 'one', suits(items));
export const priceOf = (m: Model, items: Item[]) =>
  m.price(
    {
      what: 'tryon',
      prompt: '',
      images: Array.from({ length: Math.min(m.refs, items.length + 1) }, () => Buffer.alloc(0)),
      n: 1,
      ratio: 2 / 3,
    },
    1,
  );
/** A shop find as a piece of clothing. Its only picture is the shop's. */
export const findItem = (d: Deal): Item => {
  const x = { ...describe(d.title), ...d.item };
  return {
    type: 'tee',
    name: d.title,
    brand: '',
    colour: '',
    hex: '#808080',
    pattern: 'plain',
    texture: 'jersey',
    size: d.size ?? '',
    comp: [],
    ...x,
    id: d.id,
    tags: [],
    status: 'ready',
    wears: 0,
    total: 0,
    photos: d.image ? { shop: d.image } : {},
    src: {},
    created: d.checked,
    updated: d.checked,
  };
};
/** Everything a try-on shows, inside out. Own pieces around a shop find that are gone by now are left out. */
export const dressed = (r: Dresser, t: Pick<TryOn, 'ids' | 'deal'>): Item[] =>
  layers(
    t.deal
      ? [
          ...t.ids.flatMap(i => r.store.get('item', i) ?? []),
          findItem(r.store.need('deal', t.deal)),
        ]
      : t.ids.map(i => r.store.need('item', i)),
  );
/** Order the picture of the person wearing a shop find, with their own pieces around it when all of those have a real picture and the model takes that many. One at a time for each find. */
export async function tryFind(
  r: Dresser,
  key: string,
  o: {
    /** nobody asked for it, so it waits its turn and gives up quietly */ auto?: boolean /** money already set aside for others */;
    plus?: number;
  } = {},
): Promise<{ t: TryOn; usd: number }> {
  const { store } = r;
  const d = store.need('deal', key);
  const now = () => store.all('tryon').find(t => t.deal === key && t.state === 'working');
  const busy = now();
  if (busy) {
    return { t: busy, usd: 0 };
  }
  if (d.state === 'hidden') {
    throw new Fail(409, 'discarded', 'You discarded this one.');
  }
  if (store.settings().adultConfirmed !== true) {
    throw NOT_YET.adult();
  }
  if (!hasPictures()) {
    throw NOT_YET.key();
  }
  const photo = bestPhoto(store.all('bodyphoto'));
  if (!photo) {
    throw NOT_YET.photo();
  }
  const it = findItem(d);
  if (!d.image) {
    throw new Fail(422, 'no_picture', 'The shop gave no picture of this one.');
  }
  const no = refuse([it]);
  if (no) {
    throw no;
  }
  const own = (d.with ?? []).map(i => store.get('item', i));
  const all =
    own.length && own.every(i => i && garmentPic(i)) ? layers([...(own as Item[]), it]) : null;
  const big = all && !refuse(all) ? pickModel(r, all) : null;
  const fits = !!big && big.refs > all!.length;
  const items = fits ? all! : [it];
  const model = fits ? big : pickModel(r, items);
  if (!model) {
    throw NOT_YET.key();
  }
  const usd = priceOf(model, items);
  await afford(r, usd + (o.plus ?? 0));
  let made = false;
  const t = store.change(() => {
    const other = now();
    if (other) {
      return other;
    }
    made = true;
    for (const x of store.all('tryon')) {
      if (x.deal === key && x.state === 'failed') {
        store.del('tryon', x.id);
      }
    }
    const n: TryOn = {
      id: id('t'),
      ids: items.filter(i => i !== it).map(i => i.id),
      deal: key,
      photo: photo.id,
      state: 'working',
      step: 'Waiting to start',
      model: model.id,
      created: Date.now(),
    };
    store.put('deal', { ...store.need('deal', key), tryon: n.id });
    return store.put('tryon', n);
  }).data!;
  if (made) {
    r.jobs.add(
      'tryon',
      { id: t.id, ...(o.auto && { auto: true }) },
      { key: 'tryon:' + t.id, ...(!o.auto && { at: 1 }) },
    );
  }
  return { t, usd: made ? usd : 0 }; // at 1: somebody is looking at the screen, so it goes first
}
/** A picture for every find that never had one, newest first: after a search, and once a photo of the person or a working key is added. Whatever is missing is no error, the shop's picture is shown then. One that failed is not ordered again unasked, and neither is one whose find came back by undo from before it was ordered. */
export async function tryFinds(r: Dresser): Promise<number> {
  const { store } = r;
  const bare = (d?: Deal) =>
    !!d &&
    !d.tryon &&
    !!d.image &&
    (d.state === 'new' || d.state === 'saved') &&
    !store.all('tryon').some(t => t.deal === d.id);
  const when = (d: Deal) => d.found ?? d.checked;
  let n = 0;
  let plus = 0;
  if (!store.settings().fitAuto) {
    return n;
  }
  for (const { id: k } of store
    .all('deal')
    .filter(bare)
    .sort((a, b) => when(b) - when(a))) {
    if (!bare(store.get('deal', k))) {
      continue;
    }
    try {
      plus += (await tryFind(r, k, { auto: true, plus })).usd;
      n++;
    } catch (e) {
      if (!(e instanceof Fail)) {
        throw e;
      }
      if (['confirm_adult', 'no_images', 'no_photo', 'budget'].includes(e.code)) {
        break;
      }
    }
  }
  return n;
}
