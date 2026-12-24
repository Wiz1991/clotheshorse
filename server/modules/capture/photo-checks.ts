// Is this photo good enough? Measured from the pixels, never judged by a language model. Every answer comes with one thing to do about it.
import sharp, { type Sharp } from 'sharp';
import type { CheckResult, PhotoCheck } from '../../../shared/types.ts';
import { lines } from './care-label/label-ocr.ts';
import { type Lab, labHex, palette, toLab } from './colour.ts';
import { blobs, boxBlur, type Found, flood, locate } from './cutout.ts';

export type ShotKind = 'front' | 'back' | 'texture' | 'label';
const say = (
  id: CheckResult['id'],
  state: CheckResult['state'],
  label: string,
  tip?: string,
): CheckResult => ({ id, state, label, ...(tip && { tip }) });
interface Grey {
  g: Float32Array;
  w: number;
  h: number;
}
const greyOf = async (s: Sharp): Promise<Grey> => {
  const { data, info } = await s
    .greyscale()
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { g: Float32Array.from(data), w: info.width, h: info.height };
};
const at = (sorted: ArrayLike<number>, q: number) =>
  sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0;

/** How wide edges are, in pixels: 1 to 2 in a sharp photo, more when blurred. Each edge is compared with its own height, so black cloth and a dim room do not count as blur. */
export function edgeWidth(
  { g, w, h }: Grey,
  use?: (i: number) => boolean,
): { width: number; edges: number } {
  // noise level from the calmest places, so grain in a dark photo is not taken for detail
  const m = boxBlur(g, w, h, 1);
  const rough: number[] = [];
  for (let y = 8; y < h - 8; y += 16) {
    for (let x = 8; x < w - 8; x += 16) {
      let s = 0;
      for (let v = -3; v <= 3; v++) {
        for (let u = -3; u <= 3; u++) {
          const i = (y + v) * w + x + u;
          s += Math.abs(g[i] - m[i]);
        }
      }
      rough.push(s / 49);
    }
  }
  rough.sort((a, b) => a - b);
  const floor = Math.max(4, at(rough, 0.2) * 9);
  const found: { rise: number; width: number }[] = []; // width: the height of the edge divided by its steepest slope
  const line = (i: number, step: number, n: number, k: number) => {
    // walk both ways from a steep place to where the slope ends
    const d = m[i + step] - m[i - step];
    if (Math.abs(d) < floor * 0.5) {
      return;
    }
    const s = Math.sign(d);
    let a = 0;
    let b = 0;
    while (k - a > 1 && a < 24 && (m[i - a * step] - m[i - (a + 1) * step]) * s > 0.35) {
      a++;
    }
    while (k + b < n - 2 && b < 24 && (m[i + (b + 1) * step] - m[i + b * step]) * s > 0.35) {
      b++;
    }
    const rise = Math.abs(m[i + b * step] - m[i - a * step]);
    if (rise < floor) {
      return;
    }
    found.push({ rise, width: rise / (Math.abs(d) / 2) });
  };
  for (let y = 3; y < h - 3; y += 2) {
    for (let x = 3; x < w - 3; x++) {
      const i = y * w + x;
      const d = Math.abs(m[i + 1] - m[i - 1]);
      if (
        d > floor * 0.5 &&
        d >= Math.abs(m[i] - m[i - 2]) &&
        d > Math.abs(m[i + 2] - m[i]) &&
        (!use || use(i))
      ) {
        line(i, 1, w, x);
      }
    }
  }
  for (let x = 3; x < w - 3; x += 2) {
    for (let y = 3; y < h - 3; y++) {
      const i = y * w + x;
      const d = Math.abs(m[i + w] - m[i - w]);
      if (
        d > floor * 0.5 &&
        d >= Math.abs(m[i] - m[i - 2 * w]) &&
        d > Math.abs(m[i + 2 * w] - m[i]) &&
        (!use || use(i))
      ) {
        line(i, w, h, y);
      }
    }
  }
  if (found.length < 60) {
    return { width: 0, edges: found.length };
  }
  // folds and shadows are soft in any photo: the narrow end of the strong edges tells how sharp the lens was. On 110 real photos: 2.2 to 3.9 as taken, 4.5 to 9.4 with a blur of 3 px
  found.sort((a, b) => b.rise - a.rise);
  const strong = found
    .slice(0, Math.max(60, (found.length * 0.1) | 0))
    .map(e => e.width)
    .sort((a, b) => a - b);
  return { width: at(strong, 0.1), edges: found.length };
}
/** Fine structure of cloth against its own brightness. Grain is left out: it disappears when neighbouring pixels are averaged, a weave does not. */
export function weave({ g, w, h }: Grey): number {
  const a = boxBlur(boxBlur(g, w, h, 1), w, h, 1);
  const b = boxBlur(boxBlur(g, w, h, 5), w, h, 5);
  const v: number[] = [];
  const T = 32;
  for (let y = 0; y + T <= h; y += T) {
    for (let x = 0; x + T <= w; x += T) {
      let s = 0;
      let m = 0;
      for (let j = 0; j < T; j++) {
        for (let i = 0; i < T; i++) {
          const k = (y + j) * w + x + i;
          const d = a[k] - b[k];
          s += d * d;
          m += g[k];
        }
      }
      v.push((Math.sqrt(s / (T * T)) / (m / (T * T) + 18)) * 100);
    }
  }
  v.sort((p, q) => p - q);
  return at(v, 0.5);
}
const tint = (l: Lab) => {
  const h = ((Math.atan2(l[2], l[1]) * 180) / Math.PI + 360) % 360;
  return h < 25 || h > 330
    ? 'pink'
    : h < 60
      ? 'orange'
      : h < 110
        ? 'yellow'
        : h < 190
          ? 'green'
          : 'blue';
};

/** 0 to 1: how much of the rim of the picture is unlike its middle, and how uneven the middle is. One cloth close by has the same colour all over; a whole garment has floor around it. */
async function around(s: Sharp): Promise<{ rim: number; uneven: number }> {
  const T = 12;
  const l = toLab(await s.resize(T, T, { fit: 'fill' }).raw().toBuffer(), T * T);
  const rim: number[][] = [];
  const mid: number[][] = [];
  for (let i = 0; i < T * T; i++) {
    const x = i % T;
    const y = (i / T) | 0;
    const p = [l[i * 3], l[i * 3 + 1], l[i * 3 + 2]];
    if (!x || !y || x === T - 1 || y === T - 1) {
      rim.push(p);
    } else if (Math.min(x, y, T - 1 - x, T - 1 - y) > 2) {
      mid.push(p);
    }
  }
  const m = [0, 1, 2].map(c =>
    at(
      mid.map(p => p[c]).sort((a, b) => a - b),
      0.5,
    ),
  );
  const far = (p: number[]) => Math.hypot((p[0] - m[0]) * 0.6, p[1] - m[1], p[2] - m[2]);
  return {
    rim: rim.filter(p => far(p) > 12).length / rim.length,
    uneven: at(
      mid.map(far).sort((a, b) => a - b),
      0.8,
    ),
  };
}
/** `find` may be given by tests. A slow answer from the model is not waited for: the plain method is good enough for advice. */
export async function checkPhoto(
  photo: Buffer,
  kind: ShotKind,
  find: (b: Buffer) => Promise<Found> = locate,
  patience = 1700,
): Promise<PhotoCheck> {
  const {
    data: rgb,
    info: { width: W0, height: H0 },
  } = await sharp(photo, { limitInputPixels: 80e6 })
    .rotate()
    .toColourspace('srgb')
    .removeAlpha()
    .resize({ width: 3000, height: 3000, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const src = () => sharp(rgb, { raw: { width: W0, height: H0, channels: 3 } });
  const res: CheckResult[] = [];
  const metrics: Record<string, number> = {};
  const k = Math.min(1, 900 / Math.max(W0, H0));
  const W = Math.round(W0 * k);
  const H = Math.round(H0 * k);
  const small = await src().resize(W, H, { fit: 'fill' }).raw().toBuffer();
  const lab = toLab(small, W * H);
  const whole = kind === 'front' || kind === 'back';
  const N = W * H;
  let on: Uint8Array = new Uint8Array(N).fill(1);
  let seen: Found | null = null;
  if (whole) {
    seen = await Promise.race([
      find(photo).catch(() => null),
      new Promise<null>(ok => setTimeout(() => ok(null), patience).unref()),
    ]);
    if (!seen) {
      const f = flood(lab, W, H);
      const { id, list } = blobs(
        Uint8Array.from(f.p, v => (v > 0.5 ? 1 : 0)),
        W,
        H,
      );
      const best = list.reduce((b, x, i) => (i && x.n > (list[b]?.n ?? 0) ? i : b), 0);
      const mask = new Uint8Array(N);
      let n = 0;
      if (best) {
        for (let i = 0; i < N; i++) {
          if (id[i] === best) {
            mask[i] = 1;
            n++;
          }
        }
      }
      seen = { mask, w: W, h: H, share: n / N, confident: f.ok, method: 'plain' };
    }
    on =
      seen.w === W && seen.h === H
        ? seen.mask
        : Uint8Array.from(
            { length: N },
            (_, i) =>
              seen!.mask[
                Math.min(seen!.h - 1, ((((i / W) | 0) * seen!.h) / H) | 0) * seen!.w +
                  Math.min(seen!.w - 1, (((i % W) * seen!.w) / W) | 0)
              ],
          );
    if (!seen.confident && seen.share < 0.02) {
      on = new Uint8Array(N).fill(1);
    }
  } else {
    const mx = W * (kind === 'label' ? 0.1 : 0.15);
    const my = H * (kind === 'label' ? 0.1 : 0.15);
    on.fill(0);
    for (let y = Math.ceil(my); y < H - my; y++) {
      for (let x = Math.ceil(mx); x < W - mx; x++) {
        on[y * W + x] = 1;
      }
    }
  }

  /* light */
  const L = new Float32Array(N);
  const inside: number[] = [];
  let clip = 0;
  let n = 0;
  for (let i = 0; i < N; i++) {
    L[i] = lab[i * 3];
    if (on[i]) {
      n++;
      inside.push(L[i]);
      if (small[i * 3] > 250 && small[i * 3 + 1] > 250 && small[i * 3 + 2] > 248) {
        clip++;
      }
    }
  }
  const all = Float32Array.from(L).sort();
  inside.sort((a, b) => a - b);
  const bright = at(all, 0.95);
  const mid = at(all, 0.5);
  const own = at(inside, 0.5);
  const burnt = clip / Math.max(1, n);
  Object.assign(metrics, { bright, mid, own, burnt });
  // a black jumper on a black chair is dark in good light too, so the brightest things in the picture decide
  if (bright < 38 || (mid < 13 && bright < 50)) {
    res.push(say('light', 'bad', 'Too dark', 'Add more light'));
  } else if (burnt > (kind === 'label' ? 0.5 : 0.12)) {
    res.push(say('light', 'bad', 'Too bright', 'Turn the flash off'));
  } else if (bright < 52) {
    res.push(say('light', 'warn', 'A little dark', 'Add more light'));
  } else if (burnt > (kind === 'label' ? 0.3 : 0.035)) {
    res.push(say('light', 'warn', 'A little bright', 'Turn the flash off'));
  } else {
    res.push(say('light', 'ok', 'Good light'));
  }

  /* sharpness, at the size it will be shown */
  const ks = Math.min(1, 1300 / Math.max(W0, H0));
  const g = await greyOf(src().resize(Math.round(W0 * ks), Math.round(H0 * ks), { fit: 'fill' }));
  const e = edgeWidth(
    g,
    whole
      ? i => {
          const x = Math.min(W - 1, (((i % g.w) * W) / g.w) | 0);
          const y = Math.min(H - 1, ((((i / g.w) | 0) * H) / g.h) | 0);
          return !!(
            on[y * W + x] ||
            on[Math.max(0, y - 6) * W + x] ||
            on[Math.min(H - 1, y + 6) * W + x] ||
            on[y * W + Math.max(0, x - 6)] ||
            on[y * W + Math.min(W - 1, x + 6)]
          );
        }
      : undefined,
  );
  Object.assign(metrics, { edge: e.width, edges: e.edges });
  if (e.width > 5.6) {
    res.push(say('sharp', 'bad', 'Blurry', 'Hold still, tap to focus'));
  } else if (e.width > 4.2) {
    res.push(say('sharp', 'warn', 'A little soft', 'Hold still'));
  } else if (e.width) {
    res.push(say('sharp', 'ok', 'Sharp'));
  }

  if (whole && seen) {
    let edge = 0;
    let rim = 0;
    const s = seen;
    for (let x = 0; x < s.w; x++) {
      for (const y of [0, s.h - 1]) {
        edge += s.mask[y * s.w + x];
      }
    }
    for (let y = 0; y < s.h; y++) {
      for (const x of [0, s.w - 1]) {
        edge += s.mask[y * s.w + x];
      }
    }
    for (let y = 1; y < s.h; y++) {
      for (let x = 1; x < s.w; x++) {
        const i = y * s.w + x;
        if (s.mask[i] !== s.mask[i - 1] || s.mask[i] !== s.mask[i - s.w]) {
          rim++;
        }
      }
    }
    const cut = edge / Math.max(1, rim + edge);
    Object.assign(metrics, { share: s.share, cut, model: s.method === 'model' ? 1 : 0 });
    if (s.share < 0.02 || (!s.confident && s.method === 'plain')) {
      res.push(say('frame', 'warn', 'Outline unclear', 'Use a plain background'));
    } else if (cut > 0.035) {
      res.push(say('frame', 'bad', 'Cut off', 'Step back'));
    } else if (s.share < 0.1) {
      res.push(say('frame', 'warn', 'Too far away', 'Move closer'));
    } else {
      res.push(say('frame', 'ok', 'Fully in the picture'));
    }
    /* colour of the light: white paper tells for sure, a pale ground is a hint, anything else says nothing */
    const pale = palette(lab, i => !on[i], 9, 3).find(x => x.share > 0.3 && x.lab[0] > 68);
    const ref = s.paper ?? pale?.lab;
    const C = ref ? Math.hypot(ref[1], ref[2]) : 0;
    if (ref) {
      metrics.cast = C;
      if (s.paper && C > 9) {
        res.push(say('cast', 'ok', 'Colour corrected from the paper'));
      } else if (!s.paper && C > 13 && C < 30) {
        res.push(say('cast', 'warn', `Light looks ${tint(ref)}`, 'Use daylight'));
      } else if (s.paper || C <= 13) {
        res.push(say('cast', 'ok', 'Colours look true'));
      }
    }
  }
  if (kind === 'texture') {
    const side = Math.min(W0, H0, 1100);
    const v = weave(
      await greyOf(
        src().extract({ left: (W0 - side) >> 1, top: (H0 - side) >> 1, width: side, height: side }),
      ),
    );
    metrics.weave = v;
    const a = await around(src());
    Object.assign(metrics, a);
    if (a.rim > 0.5 || a.uneven > 15) {
      res.push(say('weave', 'bad', 'Too far away', 'Fill the picture with fabric'));
    } else {
      res.push(
        v < 1.1
          ? say('weave', 'bad', 'Weave not visible', 'Move closer')
          : v < 2
            ? say('weave', 'warn', 'Weave is faint', 'Move closer')
            : say('weave', 'ok', 'Weave is clear'),
      );
    }
  }
  if (kind === 'label') {
    const look = async (side: number) => {
      const kl = Math.min(1, side / Math.max(W0, H0));
      const y = await greyOf(
        src()
          .resize(Math.round(W0 * kl), Math.round(H0 * kl), { fit: 'fill' })
          .normalise(),
      );
      const q = lines(y.g, y.w, y.h)[0];
      return { count: q?.count ?? 0, height: (q?.height ?? 0) / kl, clear: q?.clear ?? 0 };
    };
    const low = await look(700);
    const big =
      low.count >= 12 && low.clear > 8
        ? low
        : await look(1700) /* six times slower, for small print */;
    const t = low.clear > big.clear * 0.9 ? low : big;
    Object.assign(metrics, { letters: t.count, letter: t.height });
    // the reader levels the picture itself: a dim label, or white print on black, is fine as long as the letters stand out
    const dark = res.find(x => x.id === 'light' && x.state === 'bad' && x.label === 'Too dark');
    if (dark && t.count >= 12 && bright > 18) {
      Object.assign(dark, say('light', 'warn', 'A little dark', 'Add more light'));
    }
    if (t.count < 12) {
      if (!dark) {
        // some pages of a label hold a few big words, symbols and a code
        const state = t.count >= 6 ? 'warn' : 'bad';
        res.push(
          say(
            'read',
            state,
            state === 'warn' ? 'Little text found' : 'No text found',
            'Fill the picture with the label',
          ),
        );
      }
    } else if (t.height < 9) {
      res.push(say('size', 'bad', 'Text too small', 'Move closer'));
    } else if (t.height < 14) {
      res.push(say('size', 'warn', 'Text is small', 'Move closer'));
    } else {
      res.push(say('size', 'ok', 'Text is large enough'));
    }
  }
  const main = palette(lab, i => !!on[i], 11, 1)[0]?.lab ?? ([50, 0, 0] as Lab);
  const rank = { bad: 0, warn: 1, ok: 2 };
  for (const x of Object.keys(metrics)) {
    metrics[x] = +metrics[x].toFixed(3);
  }
  return {
    ok: res.every(r => r.state !== 'bad'),
    results: res.sort((a, b) => rank[a.state] - rank[b.state]),
    colour: labHex(main),
    metrics,
  };
}
