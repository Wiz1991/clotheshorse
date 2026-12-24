// Which of a shop's pictures shows the garment alone. Shops often put a model first and the garment by itself far down the page, or only in the data behind it.
// First every picture of the product is found, then image maths looks for one garment on plain ground. Only when that finds none for certain is a model asked, if there is one.
import sharp from 'sharp';
import { z } from 'zod';
import { slot } from '../../../shared/logic.ts';
import { boundsOf } from '../../../shared/pose.ts';
import type { GarmentType } from '../../../shared/types.ts';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { de2000, lab, maskOf } from '../pictures/fidelity.ts';

type Lab = [number, number, number];

/* ---------- every picture of the product ---------- */
const PIC = /\.(?:jpe?g|png|webp|avif)(?:$|[?&/])/i;
const SIDE =
  /chip|swatch|\bnavi|navi_|thumb|sprite|icon|logo|video|poster|size[-_]?(?:chart|guide)|measure/i;
/** What only this product's pictures have in their address: its number, or the folder they lie in. */
const marks = (u: string) => {
  try {
    return new URL(u).pathname
      .split('/')
      .flatMap(s => s.match(/\d{5,}|[0-9a-f]{8}-[0-9a-f-]{20,}|[0-9a-f]{16,}/gi) ?? []);
  } catch {
    return [];
  }
};
/** One picture in several sizes has one of these. */
const same = (u: string) => {
  const x = new URL(u);
  return (
    x.hostname +
    decodeURIComponent(x.pathname)
      .replace(/([_-])(?:\d{2,4}x\d{0,4}|\d{2,4}w|small|medium|large|xl|zoom)(?=[_.-]|$)/gi, '')
      .replace(/\/(?:w|h|t)_?\/?\d{2,4}(?=\/)/gi, '')
      .toLowerCase()
  );
};
/** Other pictures on the page that belong to the same product, in the order of the page. `named`: pictures whose description is the product's name. */
export function siblings(
  html: string,
  images: string[],
  named: string[] = [],
  code?: string,
): string[] {
  const had = new Set(
    images.flatMap(u => {
      try {
        return [same(u)];
      } catch {
        return [];
      }
    }),
  );
  const out: string[] = [];
  const hosts = new Set(
    images.flatMap(u => {
      try {
        return [new URL(u).hostname];
      } catch {
        return [];
      }
    }),
  );
  const own = [
    ...new Set([...images.slice(0, 3).flatMap(marks), ...(code?.match(/\d{5,}/g) ?? [])]),
  ].map(s => s.toLowerCase());
  const add = (u: string) => {
    try {
      const x = new URL(u);
      if (
        !/^https?:$/.test(x.protocol) ||
        SIDE.test(decodeURIComponent(x.pathname)) ||
        had.has(same(u))
      ) {
        return;
      }
      had.add(same(u));
      out.push(u);
    } catch {
      /* not an address */
    }
  };
  named.forEach(add);
  if (!own.length || !hosts.size) {
    return out.slice(0, 16);
  }
  const text = html
    .replaceAll('\\u002F', '/')
    .replaceAll('\\/', '/')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"');
  for (const m of text.matchAll(/(?:https?:)?\/\/[^\s"'<>\\(),]{12,600}/g)) {
    const u = m[0].startsWith('//') ? 'https:' + m[0] : m[0];
    if (!PIC.test(u)) {
      continue;
    }
    try {
      const x = new URL(u);
      const p = x.pathname.toLowerCase();
      if (hosts.has(x.hostname) && own.some(k => p.includes(k))) {
        add(u);
      }
    } catch {
      /* not an address */
    }
    if (out.length >= 16) {
      break;
    }
  }
  return out;
}

/** Pictures that carry the number of the colour in the address beside the product's own, as in goods_12_450535. */
export function inColour(url: string, images: string[], code?: string): string[] {
  const n = code?.match(/\d{5,}/)?.[0];
  if (!n) {
    return [];
  }
  const asked = [...new URL(url).searchParams]
    .filter(([k]) => /colou?r/i.test(k))
    .map(([, v]) => v.replace(/^COL/i, ''))
    .filter(v => /^\d{1,4}$/.test(v));
  return asked.flatMap(c =>
    images.filter(u =>
      new RegExp(`(?:^|[_/-])${c}[_-]${n}(?:\\D|$)|(?:^|\\D)${n}[_-]${c}(?:\\D|$)`).test(
        new URL(u).pathname,
      ),
    ),
  );
}

/* ---------- what one picture shows, measured ---------- */
export interface Look {
  /** surely one garment by itself on plain ground */ alone: boolean /** share of skin in what is shown */;
  skin: number;
  tint?: Lab;
  near: (c: Lab) => number;
  why?: string;
}
/** Width against height that a garment lying flat can have. */
const FORM: Record<string, [number, number]> = {
  top: [0.55, 1.9],
  mid: [0.55, 1.9],
  outer: [0.45, 1.8],
  bottom: [0.28, 1.35],
  full: [0.28, 1.1],
  shoes: [0.5, 3],
  head: [0.6, 2.2],
  bag: [0.45, 2.2],
};
export async function look(b: Buffer, type?: GarmentType): Promise<Look> {
  const { data, info } = await sharp(b, { limitInputPixels: 80e6 })
    .rotate()
    .resize({ width: 260, height: 260, fit: 'inside' })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const m = maskOf(data, w, h);
  const box = boundsOf(m, w, h);
  const none = { alone: false, skin: 0, near: () => 0 };
  if (!box) {
    return { ...none, why: 'nothing' };
  }
  const at: Lab[] = [];
  const isSkin = new Uint8Array(w * h);
  let n = 0;
  let skin = 0;
  let top = 0;
  let topSkin = 0;
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      const i = y * w + x;
      if (!m[i]) {
        continue;
      }
      const R = data[i * 4];
      const G = data[i * 4 + 1];
      const B = data[i * 4 + 2];
      const cb = 128 - 0.169 * R - 0.331 * G + 0.5 * B;
      const cr = 128 + 0.5 * R - 0.419 * G - 0.081 * B;
      const s = R > 80 && cr > 138 && cr < 172 && cb > 85 && cb < 125 && R - B > 25;
      n++;
      if (y < box.y + box.h * 0.22) {
        top++;
        if (s) {
          topSkin++;
        }
      }
      if (s) {
        skin++;
        isSkin[i] = 1;
      }
      if ((x + y) % 3 === 0) {
        at.push(lab(R, G, B));
      }
    }
  }
  let edge = 0;
  for (let x = 0; x < w; x++) {
    edge += m[x] + m[(h - 1) * w + x];
  }
  for (let y = 0; y < h; y++) {
    edge += m[y * w] + m[y * w + w - 1];
  }
  let both = 0;
  let any = 0;
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = 0; x < box.w; x++) {
      const p = m[y * w + box.x + x];
      const q = m[y * w + box.x + box.w - 1 - x];
      if (p || q) {
        any++;
      }
      if (p && q) {
        both++;
      }
    }
  }
  // one garment has the same colours left and right; a fan of the same jumper in seven colours does not
  const G = 8;
  const cell = Array.from({ length: G * G }, () => [0, 0, 0, 0]);
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      const i = y * w + x;
      if (!m[i]) {
        continue;
      }
      const c =
        cell[Math.floor(((y - box.y) * G) / box.h) * G + Math.floor(((x - box.x) * G) / box.w)];
      const p = lab(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
      c[0] += p[0];
      c[1] += p[1];
      c[2] += p[2];
      c[3]++;
    }
  }
  const least = ((box.w * box.h) / G / G) * 0.5;
  const off: number[] = [];
  for (let j = 0; j < G; j++) {
    for (let k = 0; k < G / 2; k++) {
      const a = cell[j * G + k];
      const b = cell[j * G + G - 1 - k];
      if (a[3] < least || b[3] < least) {
        continue;
      }
      const avg = (c: number[]): Lab => [c[0] / c[3], c[1] / c[3], c[2] / c[3]];
      off.push(de2000(avg(a), avg(b)));
    }
  }
  const mixed = off.length > 5 ? off.filter(d => d > 11).length / off.length : 0;
  // the largest piece that hangs together; a pair of shoes is two
  const seen = new Uint8Array(w * h);
  const parts: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || seen[i]) {
      continue;
    }
    const q = [i];
    seen[i] = 1;
    for (let k = 0; k < q.length; k++) {
      const j = q[k];
      const x = j % w;
      for (const t of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) {
        if (t >= 0 && t < w * h && m[t] && !seen[t]) {
          seen[t] = 1;
          q.push(t);
        }
      }
    }
    parts.push(q.length);
  }
  parts.sort((a, c) => c - a);
  const s = type && slot({ type });
  const [lo, hi] = FORM[s ?? ''] ?? [0.28, 2.2];
  const form = box.w / box.h;
  const fill = n / (w * h);
  const whole = (parts[0] + (s === 'shoes' ? (parts[1] ?? 0) : 0)) / n;
  const med = (k: number) => {
    const v = at.map(c => c[k]).sort((a, c) => a - c);
    return v[v.length >> 1];
  };
  const tint: Lab = [med(0), med(1), med(2)];
  const why =
    edge > (w + h) * 0.012
      ? 'cut off'
      : fill < 0.04 || fill > 0.8
        ? 'size'
        : whole < 0.9
          ? 'several'
          : skin / n < 0.75 /* more than that is a pink or camel garment, not a person */ &&
              (skin / n > 0.012 || topSkin / (top || 1) > 0.03)
            ? 'skin'
            : both / any < (s === 'shoes' ? 0.55 : 0.8)
              ? 'lopsided'
              : mixed > 0.3
                ? 'colours'
                : form < lo || form > hi
                  ? 'form'
                  : undefined;
  return {
    alone: !why,
    skin: why || skin / n < 0.75 ? skin / n : 0,
    tint,
    near: c => at.filter(p => de2000(p, c) < 9).length / (at.length || 1),
    ...(why && { why }),
  };
}

/* ---------- which one to take ---------- */
export interface About {
  name?: string;
  type?: GarmentType;
  colour?: string;
}
/** Part of a picture, in shares of its width and height. */
export interface Part {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Choice {
  /** the picture to show */ main: number /** it shows somebody wearing the garment, and there is none of the garment alone */;
  worn: boolean /** where the garment is in it */;
  part?: Part /** other pictures that help to understand it: the back, another view, the cloth */;
  others: number[] /** places on the main picture where its plain cloth can be measured */;
  cloth: { x: number; y: number }[];
}
const share = z.number().min(0).max(1000);
const Seen = z.object({
  pictures: z
    .array(
      z.object({
        n: z.number().int(),
        shows: z.enum(['alone', 'worn', 'detail', 'other']),
        side: z.enum(['front', 'back', 'side']).nullable(),
        whole: z.boolean(),
        same_colour: z.boolean(),
        garment: z.object({ left: share, top: share, right: share, bottom: share }).nullable(),
      }),
    )
    .max(16),
  cloth: z
    .object({ n: z.number().int(), points: z.array(z.object({ x: share, y: share })).max(5) })
    .nullable(),
});
const HOW = `You sort the pictures of one garment from a shop page.
For each picture:
- shows: "alone" when it shows this garment and nothing else of clothing: laid flat, on a hanger, or as if worn by nobody. "worn" when a person, a part of a person or a shop dummy wears it. "detail" for a close-up of it. "other" for anything else, such as several colours side by side, a size table or another product.
- side: the side of the garment that faces the camera.
- whole: the garment is in the picture from top to bottom and not cut off.
- same_colour: it is the colour named in the question, or the one in picture 1 when none is named.
- garment: the box around this garment alone, without the head, hands, legs and other clothes, in thousandths of the width and height of the picture.
cloth: up to five places on the garment in the best front picture where only its main cloth is seen, in ordinary light, away from folds, seams, prints and shadows, in thousandths. n is that picture.`;
/** Where a picture of only the garment is, by image maths alone; -1 when none is certain. */
export async function findAlone(all: Buffer[], about: About, sure = 1): Promise<number> {
  return aloneIn(await lookAtAll(all, about), sure);
}
const UNREADABLE: Look = { alone: false, skin: 0, near: () => 0, why: 'unreadable' };
const lookAtAll = (all: Buffer[], about: About) =>
  Promise.all(all.map(b => look(b, about.type).catch(() => UNREADABLE)));
/** A picture that the shop does not give for this colour has to share its colour with the first one. */
const fitsFirst = (seen: Look[], sure: number) => (i: number) =>
  i < sure || !seen[i].tint || seen[0].near(seen[i].tint!) > 0.12;
const aloneIn = (seen: Look[], sure: number) =>
  seen.findIndex((x, i) => x.alone && fitsFirst(seen, sure)(i));

/** `sure`: how many of the first pictures the shop itself gives for this colour. The others may show another one. */
export async function pick(
  r: Dresser,
  all: Buffer[],
  about: About,
  sure = 1,
  free = false,
): Promise<Choice> {
  const seen = await lookAtAll(all, about);
  const fits = fitsFirst(seen, sure);
  const plain = aloneIn(seen, sure);
  if (plain >= 0) {
    return { main: plain, worn: false, others: [], cloth: [] };
  }
  // nothing certain: of the shop's own pictures for this colour the one with the least skin. The others may show anything
  const least =
    seen
      .slice(0, sure)
      .map((x, i) => ({ i, v: x.skin * 4 + i * 0.04 }))
      .sort((a, b) => a.v - b.v)[0]?.i ?? 0;
  const worn = seen[least].skin > 0.02;
  const guess: Choice = {
    main: least,
    worn,
    others: worn
      ? all
          .map((_, i) => i)
          .filter(i => i !== least && fits(i) && seen[i].skin > 0.02 && seen[i].why !== 'colours')
          .slice(0, 3)
      : [],
    cloth: [],
  };
  if (free || !hasAI()) {
    return guess;
  }
  try {
    const images = await Promise.all(
      all.map(b =>
        sharp(b)
          .rotate()
          .resize({ width: 768, height: 768, fit: 'inside', withoutEnlargement: true })
          .flatten({ background: '#fff' })
          .jpeg({ quality: 84 })
          .toBuffer(),
      ),
    );
    const a = await ask(r, {
      what: 'gallery',
      system: HOW,
      images,
      schema: Seen,
      text: `${all.length} pictures, numbered from 1 in this order. ${quoted('garment', [about.name, about.colour && `colour: ${about.colour}`].filter(Boolean).join(', ') || 'the garment in picture 1')}`,
    });
    const l = a.pictures
      .filter(p => p.n >= 1 && p.n <= all.length)
      .map(p => ({ ...p, i: p.n - 1 }));
    const mine = l.filter(p => p.same_colour && p.shows !== 'other');
    const front = (p: (typeof l)[number]) => p.side !== 'back' && p.whole;
    const alone =
      mine.find(p => p.shows === 'alone' && front(p) && p.side === 'front') ??
      mine.find(p => p.shows === 'alone' && front(p));
    if (alone) {
      return { main: alone.i, worn: false, others: [], cloth: [] };
    }
    const size = (p: (typeof l)[number]) =>
      p.garment ? (p.garment.right - p.garment.left) * (p.garment.bottom - p.garment.top) : 0;
    const on = mine.filter(p => p.shows === 'worn');
    const best =
      on
        .filter(front)
        .sort((x, y) => +(y.side === 'front') - +(x.side === 'front') || size(y) - size(x))[0] ??
      on[0];
    if (!best) {
      return guess;
    }
    const g = best.garment;
    const part =
      g && g.right - g.left > 60 && g.bottom - g.top > 60
        ? {
            x: g.left / 1000,
            y: g.top / 1000,
            w: (g.right - g.left) / 1000,
            h: (g.bottom - g.top) / 1000,
          }
        : undefined;
    const back = mine.find(p => p.i !== best.i && p.side === 'back' && p.shows !== 'detail');
    const view = on.find(p => p.i !== best.i && p.i !== back?.i && p.side !== 'back');
    const cloth = mine.find(p => p.shows === 'detail');
    return {
      main: best.i,
      worn: true,
      ...(part && { part }),
      others: [view, back, cloth].filter(p => !!p).map(p => p.i),
      cloth:
        a.cloth && a.cloth.n - 1 === best.i
          ? a.cloth.points.map(p => ({ x: p.x / 1000, y: p.y / 1000 }))
          : [],
    };
  } catch (e) {
    r.log.info(
      { err: String((e as Error)?.message ?? e).slice(0, 120) },
      'shop pictures were not sorted',
    );
    return guess;
  }
}
/** The garment with a little room around it, so the person's face is left out where that is possible. */
export async function cropTo(b: Buffer, p: Part, room = 0.05): Promise<Buffer> {
  const img = sharp(b).rotate();
  const turned = await img.toBuffer();
  const m = await sharp(turned).metadata();
  const W = m.width!;
  const H = m.height!;
  const left = Math.max(0, Math.round((p.x - p.w * room) * W));
  const top = Math.max(0, Math.round((p.y - p.h * room) * H));
  return sharp(turned)
    .extract({
      left,
      top,
      width: Math.min(W - left, Math.round(p.w * (1 + 2 * room) * W)),
      height: Math.min(H - top, Math.round(p.h * (1 + 2 * room) * H)),
    })
    .toBuffer();
}
/** The colour of the cloth itself, from small patches where it is plain to see. */
export async function clothAt(b: Buffer, points: { x: number; y: number }[]): Promise<Lab | null> {
  if (points.length < 2) {
    return null;
  }
  const { data, info } = await sharp(b)
    .rotate()
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const d = Math.max(3, Math.round(W * 0.012));
  const v: Lab[] = [];
  for (const p of points) {
    const cx = Math.round(p.x * W);
    const cy = Math.round(p.y * H);
    let r = 0;
    let g = 0;
    let c = 0;
    let n = 0;
    for (let y = Math.max(0, cy - d); y <= Math.min(H - 1, cy + d); y++) {
      for (let x = Math.max(0, cx - d); x <= Math.min(W - 1, cx + d); x++) {
        const i = (y * W + x) * 3;
        r += data[i];
        g += data[i + 1];
        c += data[i + 2];
        n++;
      }
    }
    if (n) {
      v.push(lab(Math.round(r / n), Math.round(g / n), Math.round(c / n)));
    }
  }
  const mid = (k: number) => {
    const s = v.map(x => x[k]).sort((a, c) => a - c);
    return s[s.length >> 1];
  };
  return v.length ? [mid(0), mid(1), mid(2)] : null;
}
