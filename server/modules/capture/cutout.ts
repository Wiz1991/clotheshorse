// Real pixels of the garment, background removed, on a transparent 1000 x 1200 canvas with the same margins for every item.
// The work is done in a child process: it blocks for seconds, needs about 1.3 GB while it runs, and gives all of it back when it is closed after five idle minutes.
// If that process dies (too little memory) or the model is not installed, a plain flood fill takes over, and the answer says so.

import { type ChildProcess, fork } from 'node:child_process';
import { existsSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { modelsDir } from '../../core/paths.ts';
import { clothDist, deltaE, type Lab, palette, type Swatch, toLab } from './colour.ts';
import { evenOut, findLight } from './even-light.ts';

export interface Cutout {
  image: Buffer;
  share: number;
  confident: boolean;
  method: 'model' | 'plain';
  /** what made it unsure, in plain words */
  why?: string;
  /** degrees it was straightened by */
  turned?: number;
  /** white balance applied, red green blue */
  gain?: number[];
  /** uneven light was taken out */
  evened?: boolean;
}
/** Where the garment is, on a small copy of the photo. `paper` is a white or grey sheet lying beside it. */
export interface Found {
  mask: Uint8Array;
  w: number;
  h: number;
  share: number;
  confident: boolean;
  method: 'model' | 'plain';
  why?: string;
  paper?: Lab;
}
/** What cutout() throws when no garment can be told from the background. */
export const EMPTY = 'No garment found';
export const modelFile = () => join(modelsDir(), 'birefnet-lite.onnx');
export const hasModel = () => existsSync(modelFile());

/* ---------- small image tools ---------- */
export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const t = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    let s = 0;
    let n = 0;
    const o = y * w;
    for (let x = 0; x < Math.min(r, w); x++) {
      s += src[o + x];
      n++;
    }
    for (let x = 0; x < w; x++) {
      if (x + r < w) {
        s += src[o + x + r];
        n++;
      }
      if (x - r - 1 >= 0) {
        s -= src[o + x - r - 1];
        n--;
      }
      t[o + x] = s / n;
    }
  }
  const sum = new Float64Array(w);
  let n = 0;
  for (let y = 0; y < Math.min(r, h); y++) {
    n++;
    for (let x = 0; x < w; x++) {
      sum[x] += t[y * w + x];
    }
  }
  for (let y = 0; y < h; y++) {
    if (y + r < h) {
      n++;
      for (let x = 0, o = (y + r) * w; x < w; x++) {
        sum[x] += t[o + x];
      }
    }
    if (y - r - 1 >= 0) {
      n--;
      for (let x = 0, o = (y - r - 1) * w; x < w; x++) {
        sum[x] -= t[o + x];
      }
    }
    for (let x = 0, o = y * w; x < w; x++) {
      out[o + x] = sum[x] / n;
    }
  }
  return out;
}
function scale(src: ArrayLike<number>, sw: number, sh: number, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  const kx = sw / w;
  const ky = sh / h;
  for (let y = 0; y < h; y++) {
    const v = Math.max(0, Math.min(sh - 1, (y + 0.5) * ky - 0.5));
    const y0 = v | 0;
    const y1 = Math.min(sh - 1, y0 + 1);
    const fy = v - y0;
    for (let x = 0; x < w; x++) {
      const u = Math.max(0, Math.min(sw - 1, (x + 0.5) * kx - 0.5));
      const x0 = u | 0;
      const x1 = Math.min(sw - 1, x0 + 1);
      const fx = u - x0;
      const a = src[y0 * sw + x0];
      const b = src[y0 * sw + x1];
      const c = src[y1 * sw + x0];
      const d = src[y1 * sw + x1];
      out[y * w + x] = (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
    }
  }
  return out;
}
export interface Blob {
  n: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** Connected areas where `on` is not zero. */
export function blobs(on: Uint8Array, w: number, h: number): { id: Int32Array; list: Blob[] } {
  const id = new Int32Array(on.length);
  const list: Blob[] = [{ n: 0, x0: 0, y0: 0, x1: 0, y1: 0 }];
  const st = new Int32Array(on.length);
  for (let s = 0; s < on.length; s++) {
    if (on[s] && !id[s]) {
      const k = list.length;
      const b: Blob = { n: 0, x0: w, y0: h, x1: 0, y1: 0 };
      list.push(b);
      let q = 0;
      st[q++] = s;
      id[s] = k;
      while (q) {
        const p = st[--q];
        const x = p % w;
        const y = (p / w) | 0;
        b.n++;
        if (x < b.x0) {
          b.x0 = x;
        }
        if (x > b.x1) {
          b.x1 = x;
        }
        if (y < b.y0) {
          b.y0 = y;
        }
        if (y > b.y1) {
          b.y1 = y;
        }
        if (x > 0 && on[p - 1] && !id[p - 1]) {
          id[p - 1] = k;
          st[q++] = p - 1;
        }
        if (x < w - 1 && on[p + 1] && !id[p + 1]) {
          id[p + 1] = k;
          st[q++] = p + 1;
        }
        if (y > 0 && on[p - w] && !id[p - w]) {
          id[p - w] = k;
          st[q++] = p - w;
        }
        if (y < h - 1 && on[p + w] && !id[p + w]) {
          id[p + w] = k;
          st[q++] = p + w;
        }
      }
    }
  }
  return { id, list };
}
const bin = (p: Float32Array, t = 0.5) => {
  const o = new Uint8Array(p.length);
  for (let i = 0; i < o.length; i++) {
    o[i] = p[i] > t ? 1 : 0;
  }
  return o;
};
const iou = (a: Uint8Array, b: Uint8Array) => {
  let i = 0;
  let u = 0;
  for (let k = 0; k < a.length; k++) {
    i += a[k] & b[k];
    u += a[k] | b[k];
  }
  return u ? i / u : 1;
};
const count = (a: Uint8Array) => {
  let n = 0;
  for (const v of a) {
    n += v;
  }
  return n;
};
/** Grow or shrink a shape by about r pixels. */
const reach = (m: Uint8Array, w: number, h: number, r: number, grow: boolean) => {
  const b = boxBlur(Float32Array.from(m), w, h, r);
  const o = new Uint8Array(m.length);
  for (let i = 0; i < o.length; i++) {
    o[i] = grow ? (b[i] > 1e-4 ? 1 : 0) : b[i] > 1 - 1e-4 ? 1 : 0;
  }
  return o;
};

/* ---------- finding the garment ---------- */
/** Without the model: grow inwards from the photo's edges through similar colour. Good on a plain sheet or floor, poor on patterns. */
export function flood(
  lab: Float32Array,
  w: number,
  h: number,
): { p: Float32Array; ok: boolean; why?: string } {
  const N = w * h;
  const rim: number[] = [];
  const m = Math.max(3, Math.round(Math.min(w, h) * 0.025));
  for (let x = 0; x < w; x += 3) {
    for (let y = 0; y < m; y += 3) {
      rim.push(y * w + x, (h - 1 - y) * w + x);
    }
  }
  for (let y = 0; y < h; y += 3) {
    for (let x = 0; x < m; x += 3) {
      rim.push(y * w + x, y * w + w - 1 - x);
    }
  }
  const med = (k: number) => {
    const a = rim.map(i => lab[i * 3 + k]).sort((p, q) => p - q);
    return a[a.length >> 1];
  };
  const bg = [med(0), med(1), med(2)];
  // compare with the median of the rim, but follow slow changes of light by also comparing with a blurred copy of the surroundings
  const dist = (i: number) =>
    Math.hypot((lab[i * 3] - bg[0]) * 0.7, lab[i * 3 + 1] - bg[1], lab[i * 3 + 2] - bg[2]);
  const ds = rim.map(dist).sort((a, b) => a - b);
  const tol = Math.min(24, Math.max(7, ds[(ds.length * 0.9) | 0] * 1.5));
  const step = Math.max(9, ds[ds.length >> 1] * 1.6);
  const out = new Uint8Array(N);
  const q = new Int32Array(N);
  let n = 0;
  const push = (i: number) => {
    if (!out[i] && dist(i) < tol) {
      out[i] = 1;
      q[n++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (n) {
    const i = q[--n];
    const x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (
        j >= 0 &&
        j < N &&
        !out[j] &&
        dist(j) < tol &&
        Math.hypot(
          lab[i * 3] - lab[j * 3],
          lab[i * 3 + 1] - lab[j * 3 + 1],
          lab[i * 3 + 2] - lab[j * 3 + 2],
        ) < step
      ) {
        out[j] = 1;
        q[n++] = j;
      }
    }
  }
  // specks of noise in the background are not garment: open the shape a little before measuring it
  const inv = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    inv[i] = out[i] ? 0 : 1;
  }
  const r = Math.max(1, Math.round(Math.min(w, h) / 400));
  const clean = reach(reach(inv, w, h, r, false), w, h, r, true);
  const p = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    p[i] = clean[i] & inv[i];
  }
  const { list } = blobs(bin(p), w, h);
  const big = list.slice(1).sort((a, b) => b.n - a.n)[0];
  const share = (big?.n ?? 0) / N;
  const fill = big ? big.n / ((big.x1 - big.x0 + 1) * (big.y1 - big.y0 + 1)) : 0;
  const sides = big
    ? [big.x0 <= 1, big.y0 <= 1, big.x1 >= w - 2, big.y1 >= h - 2].filter(Boolean).length
    : 4;
  const ok = share > 0.05 && share < 0.88 && fill > 0.28 && sides < 3;
  return { p, ok, ...(!ok && { why: 'Use a plain background' }) };
}
const nearest = (lab: Float32Array, i: number, set: Swatch[]) => {
  let d = 60;
  for (const s of set) {
    d = Math.min(d, clothDist(lab, s.lab, i * 3));
  }
  return d;
};
/** Is there cloth in the mask that looks like the background, where the outline runs through plain cloth instead of along an edge? Such as a red sheet between two trouser legs. Grey sleeves on a grey floor look the same, so this is only a reason to look again. */
function sheet(p: Float32Array, lab: Float32Array, w: number, h: number): boolean {
  const on = bin(p);
  const N = w * h;
  const far = reach(on, w, h, Math.round(Math.min(w, h) * 0.012), true);
  const back = palette(lab, i => !far[i], 12, 8).filter(s => s.share > 0.07);
  if (!back.length) {
    return false;
  }
  const like = new Uint8Array(N);
  let n = 0;
  let all = 0;
  for (let i = 0; i < N; i++) {
    if (on[i]) {
      all++;
      if (nearest(lab, i, back) < 13) {
        like[i] = 1;
        n++;
      }
    }
  }
  if (n < all * 0.004) {
    return false;
  }
  const { id, list } = blobs(like, w, h);
  const gap = Math.max(4, Math.round(Math.min(w, h) * 0.008));
  const hits = list.map(() => 0);
  const tries = list.map(() => 0);
  for (let y = gap; y < h - gap; y++) {
    for (let x = gap; x < w - gap; x++) {
      const i = y * w + x;
      if (!on[i]) {
        continue;
      }
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (!on[i + dy * w + dx]) {
          const a = i - (dy * w + dx) * (gap >> 1);
          const b = i + (dy * w + dx) * gap;
          const k = id[a] || id[i];
          if (!k || on[b]) {
            continue;
          }
          tries[k]++;
          if (
            Math.hypot(
              lab[a * 3] - lab[b * 3],
              lab[a * 3 + 1] - lab[b * 3 + 1],
              lab[a * 3 + 2] - lab[b * 3 + 2],
            ) < 9
          ) {
            hits[k]++;
          }
        }
      }
    }
  }
  return list.some(
    (b, k) => k > 0 && b.n > all * 0.003 && tries[k] >= 12 && hits[k] / tries[k] >= 0.5,
  );
}
/** Several looks at one photo, made into one answer. Where they differ, whole patches are judged: by their colour (does it occur in what all looks call garment, or in what all call background?) and by the majority. */
function settle(looks: Float32Array[], lab: Float32Array, w: number, h: number): Float32Array {
  const N = w * h;
  const lo = new Float32Array(N);
  const hi = new Float32Array(N);
  const avg = new Float32Array(N);
  let sure = 0;
  for (let i = 0; i < N; i++) {
    let a = 1;
    let b = 0;
    let s = 0;
    for (const q of looks) {
      const v = q[i];
      s += v;
      if (v < a) {
        a = v;
      }
      if (v > b) {
        b = v;
      }
    }
    lo[i] = a;
    hi[i] = b;
    avg[i] = s / looks.length;
    if (a > 0.5) {
      sure++;
    }
  }
  const p = Float32Array.from(avg);
  const fg = palette(lab, i => lo[i] > 0.6, 10, 8).filter(s => s.share > 0.03);
  const bg = palette(lab, i => hi[i] < 0.3, 10, 10).filter(s => s.share > 0.03);
  if (!fg.length || !bg.length) {
    return p;
  }
  let ev: Float32Array = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (hi[i] > 0.5) {
      ev[i] = Math.max(-1, Math.min(1, (nearest(lab, i, bg) - nearest(lab, i, fg)) / 14));
    }
  }
  ev = boxBlur(ev, w, h, 3);
  const gone = new Uint8Array(N);
  for (const side of [1, -1]) {
    const m = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (lo[i] <= 0.5 && hi[i] > 0.5 && (ev[i] >= 0 ? 1 : -1) === side) {
        m[i] = 1;
      }
    }
    const { id, list } = blobs(m, w, h);
    const v = list.map(() => 0);
    const c = list.map(() => 0);
    for (let i = 0; i < N; i++) {
      if (id[i]) {
        v[id[i]] += avg[i];
        c[id[i]] += ev[i];
      }
    }
    const keep = list.map((b, k) => {
      const vote = v[k] / b.n - 0.5;
      return b.n < sure * 0.02 ? vote > 0 : vote * 1.2 + c[k] / b.n > 0;
    });
    for (let i = 0; i < N; i++) {
      if (id[i]) {
        if (keep[id[i]]) {
          p[i] = hi[i];
        } else {
          p[i] = Math.min(lo[i], 0.49);
          if (list[id[i]].n >= sure * 0.008) {
            gone[i] = 1;
          }
        }
      }
    }
  }
  // More of the sheet that was just thrown out may be left at the outline, where all looks were wrong together. Only when that colour is nowhere near the garment's own.
  const own = palette(lab, i => p[i] > 0.5, 10, 6).filter(s => s.share > 0.12);
  const red = palette(lab, i => !!gone[i], 12, 3).filter(
    s => s.share > 0.25 && own.every(o => clothDist(o.lab, s.lab) > 22),
  );
  if (red.length) {
    const m = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (p[i] > 0.5 && nearest(lab, i, red) < 15) {
        m[i] = 1;
      }
    }
    const { id, list } = blobs(m, w, h);
    const open = new Uint8Array(list.length);
    for (let i = w; i < N - w; i++) {
      if (id[i] && (p[i - 1] <= 0.5 || p[i + 1] <= 0.5 || p[i - w] <= 0.5 || p[i + w] <= 0.5)) {
        open[id[i]] = 1;
      }
    }
    for (let i = 0; i < N; i++) {
      if (id[i] && open[id[i]] && list[id[i]].n < sure * 0.12) {
        p[i] = Math.min(p[i], 0.1);
      }
    }
  }
  // a hole that has the garment's colours, not those of the ground around it, is a mistake
  const off = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    off[i] = p[i] > 0.5 ? 0 : 1;
  }
  const holes = blobs(off, w, h);
  const outer = palette(
    lab,
    i => {
      const b = holes.list[holes.id[i]];
      return !!holes.id[i] && (b.x0 === 0 || b.y0 === 0 || b.x1 === w - 1 || b.y1 === h - 1);
    },
    10,
    8,
  ).filter(s => s.share > 0.03);
  const mine = holes.list.map(() => 0);
  for (let i = 0; i < N; i++) {
    if (off[i] && nearest(lab, i, fg) < nearest(lab, i, outer) - 2) {
      mine[holes.id[i]]++;
    }
  }
  for (let i = 0; i < N; i++) {
    const k = holes.id[i];
    const b = holes.list[k];
    if (k && b.x0 > 0 && b.y0 > 0 && b.x1 < w - 1 && b.y1 < h - 1 && mine[k] > b.n * 0.6) {
      p[i] = 1;
    }
  }
  return p;
}
interface Mask {
  p: Float32Array;
  w: number;
  h: number;
  share: number;
  confident: boolean;
  method: 'model' | 'plain';
  why?: string;
  paper?: Lab;
}
type Infer = (rgb: Uint8Array) => Promise<Float32Array>;
const SIDE = 1024;
const spin = (d: Uint8Array | Float32Array, c: number, k: 1 | 2 | 3) => {
  const o = new (d.constructor as any)(d.length);
  const n = SIDE;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const [u, v] = k === 1 ? [n - 1 - y, x] : k === 2 ? [n - 1 - x, n - 1 - y] : [y, n - 1 - x];
      const s = (y * n + x) * c;
      const t = (v * n + u) * c;
      for (let i = 0; i < c; i++) {
        o[t + i] = d[s + i];
      }
    }
  }
  return o;
};

interface First {
  p: Float32Array;
  took: number;
}
/** Find the garment. `rgb` is the upright photo at w x h. `quick` stops after one look; that look can be handed in again later as `first`. */
async function find(
  rgb: Buffer,
  w: number,
  h: number,
  infer: Infer | null,
  quick = false,
  first?: First,
): Promise<Mask & { first?: First }> {
  const raw = { raw: { width: w, height: h, channels: 3 as const } };
  const k = Math.min(1, SIDE / Math.max(w, h));
  const W = Math.round(w * k);
  const H = Math.round(h * k);
  const small = await sharp(rgb, raw).resize(W, H, { fit: 'fill' }).raw().toBuffer();
  const lab = toLab(small, W * H);
  const plain = flood(lab, W, H);
  let p = plain.p;
  let method: Mask['method'] = 'plain';
  let why = plain.why;
  let sure = plain.ok;
  if (infer) {
    method = 'model';
    const sq = await sharp(rgb, raw).resize(SIDE, SIDE, { fit: 'fill' }).raw().toBuffer();
    const t0 = performance.now();
    const one = first?.p ?? scale(await infer(sq), SIDE, SIDE, W, H);
    const took = first?.took ?? performance.now() - t0;
    first = { p: one, took };
    p = Float32Array.from(one);
    why = undefined;
    sure = true;
    const m = bin(p);
    const area = count(m);
    const look = blobs(m, W, H)
      .list.slice(1)
      .filter(b => b.n > area * 0.04);
    let edge = 0;
    let soft = 0;
    for (let x = 0; x < W; x++) {
      edge += m[x] + m[(H - 1) * W + x];
    }
    for (let y = 0; y < H; y++) {
      edge += m[y * W] + m[y * W + W - 1];
    }
    for (const v of p) {
      if (v > 0.1 && v < 0.9) {
        soft++;
      }
    }
    const odd =
      !quick &&
      (area < W * H * 0.02 ||
        edge > (W + H) * 0.03 ||
        soft > area * 0.035 ||
        look.length > 1 ||
        sheet(p, lab, W, H) ||
        (plain.ok && iou(m, bin(plain.p)) < 0.93));
    // Something looks off: look twice more with the photo turned
    if (odd && took < 6000) {
      const all = [
        one,
        scale(spin(await infer(spin(sq, 3, 2)), 1, 2), SIDE, SIDE, W, H),
        scale(spin(await infer(spin(sq, 3, 1)), 1, 3), SIDE, SIDE, W, H),
      ];
      const ms = all.map(q => bin(q));
      const pair = [
        [0, 1],
        [0, 2],
        [1, 2],
      ]
        .map(([a, b]) => ({ a, b, v: iou(ms[a], ms[b]) }))
        .sort((x, y) => y.v - x.v);
      const lost = Math.max(pair[1].v, pair[2].v) < 0.5;
      p = settle(lost ? [all[pair[0].a], all[pair[0].b]] : all, lab, W, H);
      if (pair[0].v < 0.9) {
        sure = false;
        why = 'Use a plain background';
      }
      if (lost && pair[0].v < 0.6 && plain.ok) {
        p = plain.p;
        method = 'plain';
      }
    }
  }
  // keep the garment: the largest piece, its twin when it is one of a pair, and small parts lying right next to it
  const on = bin(p);
  const { id, list } = blobs(on, W, H);
  let best = 0;
  for (let i = 1; i < list.length; i++) {
    if (!best || list[i].n > list[best].n) {
      best = i;
    }
  }
  let paper: Lab | undefined;
  const keep = new Set([best]);
  const B = list[best];
  const colour = (k: number) => palette(lab, i => id[i] === k, 14, 1)[0]?.lab ?? ([0, 0, 0] as Lab);
  if (best) {
    for (let i = 1; i < list.length; i++) {
      const b = list[i];
      const r = b.n / B.n;
      if (i === best || r < 0.004) {
        continue;
      }
      const c = colour(i);
      const box = b.n / ((b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1));
      if (
        c[0] > 62 &&
        Math.hypot(c[1], c[2]) < 16 &&
        box > 0.6 &&
        r < 0.7 &&
        isSheet(lab, id, i, b, W)
      ) {
        paper = c;
        continue;
      }
      const gapX = Math.max(b.x0 - B.x1, B.x0 - b.x1, 0);
      const gapY = Math.max(b.y0 - B.y1, B.y0 - b.y1, 0);
      const gap = Math.hypot(gapX, gapY);
      const size = Math.max(B.x1 - B.x0, B.y1 - B.y0);
      if (r > 0.5 && deltaE(c, colour(best)) < 16) {
        keep.add(i);
      } else if (r < 0.2 && gap < size * 0.035) {
        keep.add(i);
      } else if (r > 0.3) {
        sure = false;
        why = 'Photograph one garment only';
      }
    }
  }
  for (let i = 0; i < p.length; i++) {
    if (on[i] && !keep.has(id[i])) {
      p[i] = 0;
    }
  }
  // pinholes are mistakes (a button, a bright thread); real gaps between sleeve and body are larger and stay open
  const off = new Uint8Array(on.length);
  for (let i = 0; i < off.length; i++) {
    off[i] = p[i] > 0.5 ? 0 : 1;
  }
  const gaps = blobs(off, W, H);
  const area = off.length - count(off);
  const fill = new Uint8Array(gaps.list.length);
  gaps.list.forEach((g, i) => {
    if (i && g.n < area * 0.0006 && g.x0 > 0 && g.y0 > 0 && g.x1 < W - 1 && g.y1 < H - 1) {
      fill[i] = 1;
    }
  });
  for (let i = 0; i < p.length; i++) {
    if (off[i] && fill[gaps.id[i]]) {
      p[i] = 1;
    }
  }
  const share = area / p.length;
  const sides = best
    ? [B.x0 <= 1, B.y0 <= 1, B.x1 >= W - 2, B.y1 >= H - 2].filter(Boolean).length
    : 4;
  if (!area || share < 0.02 || share > 0.95) {
    sure = false;
    why = EMPTY;
  } else if (sides > 2) {
    sure = false;
    why ??= 'Step back, show it all';
  }
  if (!paper && sure) {
    paper = strayPaper(lab, p, W, H);
  }
  return {
    p,
    w: W,
    h: H,
    share,
    confident: sure,
    method,
    ...(why && { why }),
    ...(paper && { paper }),
    ...(first && { first }),
  };
}
/** Flat and even: a sheet of paper or a grey card, not a white shoe. */
function isSheet(lab: Float32Array, id: Int32Array, k: number, b: Blob, w: number) {
  let s = 0;
  let s2 = 0;
  let n = 0;
  for (let y = b.y0; y <= b.y1; y += 2) {
    for (let x = b.x0; x <= b.x1; x += 2) {
      if (id[y * w + x] === k) {
        const L = lab[(y * w + x) * 3];
        s += L;
        s2 += L * L;
        n++;
      }
    }
  }
  return n > 20 && Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) < 5;
}
/** A white sheet on the background that was not marked as an object: a bright, even, straight-sided patch that differs from its surroundings. */
function strayPaper(lab: Float32Array, p: Float32Array, w: number, h: number): Lab | undefined {
  const back = palette(lab, i => p[i] < 0.1, 9, 3)[0]?.lab;
  if (!back) {
    return;
  }
  const m = new Uint8Array(p.length);
  for (let i = 0; i < m.length; i++) {
    if (
      p[i] < 0.1 &&
      lab[i * 3] > Math.max(66, back[0] + 9) &&
      Math.hypot(lab[i * 3 + 1], lab[i * 3 + 2]) < 18
    ) {
      m[i] = 1;
    }
  }
  const { id, list } = blobs(m, w, h);
  let best = 0;
  for (let k = 1; k < list.length; k++) {
    const b = list[k];
    const n = b.n / m.length;
    if (n < 0.006 || n > 0.25) {
      continue;
    }
    const a = (b.x1 - b.x0 + 1) / (b.y1 - b.y0 + 1);
    if (
      b.n / ((b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1)) > 0.72 &&
      a > 0.4 &&
      a < 2.5 &&
      isSheet(lab, id, k, b, w) &&
      (!best || b.n > list[best].n)
    ) {
      best = k;
    }
  }
  return best ? palette(lab, i => id[i] === best, 14, 1)[0].lab : undefined;
}

/* ---------- making the picture ---------- */
/** Red, green and blue gains that make the reference neutral. Paper is trusted; a pale background only when its tint is slight, because sheets and floors have colours of their own. */
export function balance(paper: Lab | undefined, back: Lab | undefined): number[] | null {
  const ref = paper ?? back;
  if (!ref) {
    return null;
  }
  const C = Math.hypot(ref[1], ref[2]);
  if (C < 2 || C > (paper ? 34 : 11) || (!paper && ref[0] < 78)) {
    return null;
  }
  const y = (ref[0] + 16) / 116;
  const f = (t: number) => (t > 0.206893 ? t ** 3 : (t - 16 / 116) / 7.787);
  const X = f(y + ref[1] / 500) * 0.95047;
  const Y = f(y);
  const Z = f(y - ref[2] / 200) * 1.08883;
  const rgb = [
    3.2406 * X - 1.5372 * Y - 0.4986 * Z,
    -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
    0.0557 * X - 0.204 * Y + 1.057 * Z,
  ].map(v => Math.max(0.02, v));
  const by = paper ? 1 : 0.7;
  const g = rgb.map(v => (Y / v) ** by);
  const hi = g.map(v => Math.max(0.62, Math.min(1.7, v)));
  const lum = hi[0] * 0.2126 * rgb[0] + hi[1] * 0.7152 * rgb[1] + hi[2] * 0.0722 * rgb[2];
  return hi.map(v => (v * Y) / lum);
}
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const v = i / 255;
  return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
});
const curve = (g: number) =>
  Uint8Array.from({ length: 256 }, (_, i) => {
    const v = Math.min(1, LINEAR[i] * g);
    return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  });

/** How far it is turned, from its own left-right symmetry. 0 when it is straight, or when it is not symmetric enough to say. */
export function tilt(on: Uint8Array, w: number, h: number): number {
  const s = Math.max(1, Math.max(w, h) / 190);
  const pts: [number, number][] = [];
  const W = Math.ceil(w / s);
  const H = Math.ceil(h / s);
  const g = new Uint8Array(W * H);
  let cx = 0;
  let cy = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (on[Math.min(h - 1, (y * s) | 0) * w + Math.min(w - 1, (x * s) | 0)]) {
        g[y * W + x] = 1;
        pts.push([x, y]);
        cx += x;
        cy += y;
      }
    }
  }
  if (pts.length < 300) {
    return 0;
  }
  cx /= pts.length;
  cy /= pts.length;
  const even = (deg: number) => {
    const c = Math.cos((2 * deg * Math.PI) / 180);
    const q = Math.sin((2 * deg * Math.PI) / 180);
    let best = 0;
    for (let o = -4; o <= 4; o += 2) {
      let hit = 0;
      for (const [x, y] of pts) {
        const u = x - cx;
        const v = y - cy;
        const a = Math.round(cx + o - u * c - v * q);
        const b = Math.round(cy + v * c - u * q);
        if (a >= 0 && b >= 0 && a < W && b < H && g[b * W + a]) {
          hit++;
        }
      }
      best = Math.max(best, hit / (2 * pts.length - hit));
    }
    return best;
  };
  // mirror line at `deg` from upright; the garment is turned by the same angle
  const at0 = even(0);
  let deg = 0;
  let top = at0;
  for (let a = -24; a <= 24; a += 2) {
    const v = even(a);
    if (v > top) {
      top = v;
      deg = a;
    }
  }
  for (const a of [deg - 1, deg + 1]) {
    const v = even(a);
    if (v > top) {
      top = v;
      deg = a;
    }
  }
  return Math.abs(deg) >= 3 && Math.abs(deg) < 24 && top > 0.84 && top - at0 > 0.035 ? -deg : 0;
}
const CW = 1000;
const CH = 1200;
const INW = 860;
const INH = 1040;
async function render(
  rgb: Buffer,
  w: number,
  h: number,
  m: Mask,
): Promise<Pick<Cutout, 'image' | 'turned' | 'gain' | 'evened'>> {
  const on = bin(m.p);
  const k = w / m.w;
  const turn = tilt(on, m.w, m.h);
  const a = (turn * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  let x0 = m.w;
  let y0 = m.h;
  let x1 = 0;
  let y1 = 0;
  let u0 = 1e9;
  let u1 = -1e9;
  let v0 = 1e9;
  let v1 = -1e9;
  for (let y = 0; y < m.h; y++) {
    for (let x = 0; x < m.w; x++) {
      if (on[y * m.w + x]) {
        if (x < x0) {
          x0 = x;
        }
        if (x > x1) {
          x1 = x;
        }
        if (y < y0) {
          y0 = y;
        }
        if (y > y1) {
          y1 = y;
        }
        const u = x * c - y * s;
        const v = x * s + y * c;
        if (u < u0) {
          u0 = u;
        }
        if (u > u1) {
          u1 = u;
        }
        if (v < v0) {
          v0 = v;
        }
        if (v > v1) {
          v1 = v;
        }
      }
    }
  }
  if (x1 <= x0) {
    throw new Error(EMPTY);
  }
  // crop the original around the garment, already at its final size, so detail is only resampled once
  const pad = Math.max(4, Math.round(Math.max(x1 - x0, y1 - y0) * 0.03));
  const X0 = Math.max(0, x0 - pad);
  const Y0 = Math.max(0, y0 - pad);
  const X1 = Math.min(m.w, x1 + pad + 1);
  const Y1 = Math.min(m.h, y1 + pad + 1);
  const left = Math.round(X0 * k);
  const top = Math.round(Y0 * k);
  const cw = Math.min(w - left, Math.round((X1 - X0) * k));
  const ch = Math.min(h - top, Math.round((Y1 - Y0) * k));
  const z = Math.min(INW / ((u1 - u0 + 1) * k), INH / ((v1 - v0 + 1) * k));
  const W = Math.max(8, Math.round(cw * z));
  const H = Math.max(8, Math.round(ch * z));
  const N = W * H;
  const img = await sharp(rgb, { raw: { width: w, height: h, channels: 3 } })
    .extract({ left, top, width: cw, height: ch })
    .resize(W, H, { fit: 'fill', kernel: 'lanczos3' })
    .raw()
    .toBuffer();
  const margin = Math.round(Math.min(m.w, m.h) * 0.02);
  const beyond = reach(on, m.w, m.h, margin, true);
  const small = await sharp(rgb, { raw: { width: w, height: h, channels: 3 } })
    .resize(m.w, m.h, { fit: 'fill' })
    .raw()
    .toBuffer();
  const light = m.confident
    ? findLight(
        small,
        m.w,
        m.h,
        reach(on, m.w, m.h, margin, false),
        beyond.map(v => 1 - v),
      )
    : null;
  if (light) {
    evenOut(img, W, H, light, (x, y) => [(left + (x / W) * cw) / w, (top + (y / H) * ch) / h]);
  }
  const part = new Float32Array((X1 - X0) * (Y1 - Y0));
  for (let y = Y0; y < Y1; y++) {
    for (let x = X0; x < X1; x++) {
      part[(y - Y0) * (X1 - X0) + x - X0] = m.p[y * m.w + x];
    }
  }
  let al = scale(part, X1 - X0, Y1 - Y0, W, H);

  // Edges: follow the picture (guided filter) along the colour direction that best separates garment from background
  const px = Math.max(1, z * k);
  const r = Math.max(2, Math.min(9, Math.round(2.2 * px)));
  const wide = boxBlur(al, W, H, r * 2);
  const band = new Uint8Array(N);
  let nf = 0;
  let nb = 0;
  const F = [0, 0, 0];
  const B = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    if (wide[i] > 0.02 && wide[i] < 0.98) {
      band[i] = 1;
      if (al[i] > 0.97) {
        nf++;
        for (let q = 0; q < 3; q++) {
          F[q] += img[i * 3 + q];
        }
      } else if (al[i] < 0.03) {
        nb++;
        for (let q = 0; q < 3; q++) {
          B[q] += img[i * 3 + q];
        }
      }
    }
  }
  const d = [0, 1, 2].map(q => F[q] / Math.max(1, nf) - B[q] / Math.max(1, nb));
  const len = Math.hypot(...d);
  if (nf > 50 && nb > 50 && len > 18) {
    const I = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      I[i] = (img[i * 3] * d[0] + img[i * 3 + 1] * d[1] + img[i * 3 + 2] * d[2]) / len / 255;
    }
    const mul = (p: Float32Array, q: Float32Array) => {
      const o = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        o[i] = p[i] * q[i];
      }
      return o;
    };
    const mI = boxBlur(I, W, H, r);
    const mp = boxBlur(al, W, H, r);
    const II = boxBlur(mul(I, I), W, H, r);
    const Ip = boxBlur(mul(I, al), W, H, r);
    const A = new Float32Array(N);
    const C = new Float32Array(N);
    const eps = 6e-4;
    for (let i = 0; i < N; i++) {
      A[i] = (Ip[i] - mI[i] * mp[i]) / (II[i] - mI[i] * mI[i] + eps);
      C[i] = mp[i] - A[i] * mI[i];
    }
    const mA = boxBlur(A, W, H, r);
    const mC = boxBlur(C, W, H, r);
    for (let i = 0; i < N; i++) {
      if (band[i]) {
        const q = mA[i] * I[i] + mC[i];
        al[i] = 0.35 * al[i] + 0.65 * Math.max(0, Math.min(1, q));
      }
    }
  }
  // steepen, a touch inside the line, so no background colour is left on the rim
  for (let i = 0; i < N; i++) {
    al[i] = Math.max(0, Math.min(1, (al[i] - 0.42) / 0.4));
  }
  al = boxBlur(al, W, H, 1);
  // and give the rim the colour of the cloth just inside it
  const wt = new Float32Array(N);
  const ch3 = [0, 1, 2].map(() => new Float32Array(N));
  for (let i = 0; i < N; i++) {
    if (al[i] > 0.985) {
      wt[i] = 1;
      for (let q = 0; q < 3; q++) {
        ch3[q][i] = img[i * 3 + q];
      }
    }
  }
  const R = Math.max(2, Math.round(px * 1.5));
  const R2 = R * 3;
  const bw = boxBlur(wt, W, H, R);
  const bc = ch3.map(q => boxBlur(q, W, H, R));
  const bw2 = boxBlur(wt, W, H, R2);
  const bc2 = ch3.map(q => boxBlur(q, W, H, R2));
  const sl = m.confident ? palette(toLab(small, m.w * m.h), i => !beyond[i], 9, 3)[0] : undefined;
  const gain = balance(m.paper, sl && sl.share > 0.6 ? sl.lab : undefined);
  const lut = (gain ?? [1, 1, 1]).map(curve);
  const out = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    const t = al[i];
    if (t <= 0) {
      continue;
    }
    for (let q = 0; q < 3; q++) {
      let v = img[i * 3 + q];
      if (t < 0.985) {
        const e = bw[i] > 0.02 ? bc[q][i] / bw[i] : bw2[i] > 0.004 ? bc2[q][i] / bw2[i] : v;
        v = v * t * t * 0.6 + e * (1 - t * t * 0.6);
      }
      out[i * 4 + q] = lut[q][v < 0 ? 0 : v > 255 ? 255 : (v + 0.5) | 0];
    }
    out[i * 4 + 3] = (t * 255 + 0.5) | 0;
  }
  const pic = sharp(out, { raw: { width: W, height: H, channels: 4 } });
  const flat = turn
    ? sharp(
        await pic
          .rotate(turn, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .png({ compressionLevel: 1 })
          .toBuffer(),
      )
    : pic;
  const { data, info } = await flat
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 })
    .resize({ width: INW, height: INH, fit: 'inside', withoutEnlargement: true })
    .png({ compressionLevel: 2 })
    .toBuffer({ resolveWithObject: true });
  const image = await sharp({
    create: { width: CW, height: CH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([
      {
        input: data,
        left: Math.round((CW - info.width) / 2),
        top: Math.round((CH - info.height) / 2),
      },
    ])
    .png({ compressionLevel: 6 })
    .toBuffer();
  return {
    image,
    ...(turn && { turned: turn }),
    ...(gain && { gain: gain.map(v => +v.toFixed(3)) }),
    ...(light && { evened: true }),
  };
}

/* ---------- the child process ---------- */
type Ask = { id: number; photo: Uint8Array; want: 'cut' | 'find' };
type Reply = { id: number; ok?: any; error?: string };
let session: Promise<Infer | null> | undefined;
async function loadModel(): Promise<Infer | null> {
  if (process.env.DRESSER_CUTOUT === 'plain' || !hasModel()) {
    return null;
  }
  try {
    // no memory arena: it would keep the peak for ever. Its own logging is turned down to real errors.
    const ort = await import('onnxruntime-node');
    const s = await ort.InferenceSession.create(modelFile(), {
      intraOpNumThreads: Math.max(1, Math.min(6, availableParallelism() - 1)),
      interOpNumThreads: 1,
      enableCpuMemArena: false,
      enableMemPattern: false,
      logSeverityLevel: 3,
    });
    const n = SIDE * SIDE;
    const mean = [0.485, 0.456, 0.406];
    const std = [0.229, 0.224, 0.225];
    const lut = mean.map((m, c) =>
      Float32Array.from({ length: 256 }, (_, i) => (i / 255 - m) / std[c]),
    );
    return async rgb => {
      const x = new Float32Array(3 * n);
      for (let c = 0; c < 3; c++) {
        for (let i = 0, o = c * n, l = lut[c]; i < n; i++) {
          x[o + i] = l[rgb[i * 3 + c]];
        }
      }
      const r = await s.run({
        [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, SIDE, SIDE]),
      });
      const o = r[s.outputNames[0]].data as Float32Array;
      const p = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        p[i] = 1 / (1 + Math.exp(-o[i]));
      }
      return p;
    };
  } catch (e) {
    console.error('cut-out model could not be loaded:', String(e).slice(0, 200));
    return null;
  }
}
/** The last few answers, found again by comparing tiny copies: the same photo is usually checked first and cut out a moment later, after being saved anew. */
const recent: { key: Uint8Array; m: Mask; first?: First; done: boolean }[] = [];
const infer = (): Promise<Infer | null> => (session ??= loadModel());
export async function work(photo: Uint8Array, want: 'cut' | 'find'): Promise<Cutout | Found> {
  const {
    data: rgb,
    info: { width: w, height: h },
  } = await sharp(photo, { limitInputPixels: 80e6 })
    .rotate()
    .toColourspace('srgb')
    .removeAlpha()
    .resize({ width: 3200, height: 3200, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const key = new Uint8Array([
    ...(await sharp(rgb, { raw: { width: w, height: h, channels: 3 } })
      .resize(16, 16, { fit: 'fill' })
      .raw()
      .toBuffer()),
    Math.round((w / h) * 60),
  ]);
  const old = recent.find(r => r.key.every((v, i) => Math.abs(v - key[i]) < 4));
  const quick = want === 'find';
  let m = old && (old.done || quick) && (old.m.w * h) / w - old.m.h < 2 ? old.m : undefined;
  if (!m) {
    const { first, ...x } = await find(rgb, w, h, await infer(), quick, old?.first);
    m = x;
    if (old) {
      recent.splice(recent.indexOf(old), 1);
    }
    recent.unshift({ key, m, first, done: !quick });
    recent.length = Math.min(recent.length, 3);
  }
  if (want === 'find') {
    return {
      mask: bin(m.p),
      w: m.w,
      h: m.h,
      share: m.share,
      confident: m.confident,
      method: m.method,
      why: m.why,
      paper: m.paper,
    };
  }
  if (m.share < 0.004) {
    throw new Error(EMPTY);
  }
  return {
    ...(await render(rgb, w, h, m)),
    share: m.share,
    confident: m.confident,
    method: m.method,
    ...(m.why && { why: m.why }),
  };
}
if (process.env.DRESSER_CHILD === 'cutout' && process.send) {
  sharp.cache(false);
  sharp.concurrency(2);
  let line = Promise.resolve();
  process.on('disconnect', () => process.exit(0));
  process.on('message', (q: Ask) => {
    line = line.then(async () => {
      let r: Reply;
      try {
        r = { id: q.id, ok: await work(q.photo, q.want) };
      } catch (e: any) {
        r = { id: q.id, error: String(e?.message ?? e) };
      }
      process.send!(r);
    });
  });
}

let child: ChildProcess | undefined;
let idle: NodeJS.Timeout | undefined;
let n = 0;
let crashes = 0;
const waiting = new Map<number, { ok: (v: any) => void; no: (e: Error) => void }>();
const IDLE = 5 * 60_000;
const LIMIT = 90_000;
function start(plain: boolean) {
  const { PATH, HOME, TMPDIR, MODELS_DIR, DATA_DIR, LD_LIBRARY_PATH } = process.env;
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries({
    PATH,
    HOME,
    TMPDIR,
    MODELS_DIR,
    DATA_DIR,
    LD_LIBRARY_PATH,
  })) {
    if (v) {
      env[k] = v;
    }
  }
  // The runtime reports usage to its maker unless told not to. The MALLOC settings make Linux hand large blocks back at once. No keys are passed on.
  const c = fork(fileURLToPath(import.meta.url), [], {
    env: {
      ...env,
      DRESSER_CHILD: 'cutout',
      ...(plain && { DRESSER_CUTOUT: 'plain' }),
      ORT_DISABLE_TELEMETRY: '1',
      MALLOC_ARENA_MAX: '2',
      MALLOC_MMAP_THRESHOLD_: '1048576',
      MALLOC_TRIM_THRESHOLD_: '1048576',
    },
    execArgv: [],
    serialization: 'advanced',
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
  });
  c.on('message', (r: Reply) => {
    const w = waiting.get(r.id);
    waiting.delete(r.id);
    if (r.error) {
      w?.no(new Error(r.error));
    } else {
      w?.ok(r.ok);
    }
    rest();
  });
  c.on('error', () => c.kill());
  c.on('exit', () => {
    if (child !== c) {
      return;
    }
    child = undefined;
    const all = [...waiting.values()];
    waiting.clear();
    if (all.length) {
      crashes++;
      const e = Object.assign(
        new Error(
          'The picture could not be processed: the helper stopped, probably because the server ran out of memory.',
        ),
        { crashed: true },
      );
      all.forEach(w => w.no(e));
    }
  });
  return c;
}
/** Let the program end when nothing is being worked on, and close the helper after a while. */
function rest() {
  clearTimeout(idle);
  if (waiting.size) {
    return;
  }
  child?.unref();
  child?.channel?.unref();
  idle = setTimeout(stopCutout, IDLE).unref();
}
export function stopCutout() {
  clearTimeout(idle);
  const c = child;
  child = undefined;
  c?.kill('SIGKILL');
  const e = new Error('Stopped.');
  for (const w of waiting.values()) {
    w.no(e);
  }
  waiting.clear();
}
async function send<T>(photo: Buffer, want: Ask['want']): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      clearTimeout(idle);
      child ??= start(crashes > 1);
      child.ref();
      child.channel?.ref();
      const id = ++n;
      let late: NodeJS.Timeout | undefined;
      try {
        return await new Promise<T>((ok, no) => {
          waiting.set(id, { ok, no });
          late = setTimeout(() => {
            if (waiting.has(id)) {
              child?.kill('SIGKILL');
            }
          }, LIMIT);
          child!.send({ id, photo, want } satisfies Ask, e => {
            if (e) {
              waiting.delete(id);
              no(Object.assign(e, { crashed: true }));
            }
          });
        });
      } finally {
        clearTimeout(late);
      }
    } catch (e: any) {
      if (!e?.crashed || i > 1) {
        throw e;
      }
      if (i === 1) {
        child?.kill('SIGKILL');
        child = start(true);
      }
    }
  }
}
/** The garment on a clear 1000 x 1200 canvas. Throws when nothing in the picture can be told apart. */
export async function cutout(photo: Buffer): Promise<Cutout> {
  const r = await send<Cutout>(photo, 'cut');
  return { ...r, image: Buffer.from(r.image) };
}
/** Only where the garment is, after one look. Makes a cut-out of the same photo faster afterwards. */
export const locate = (photo: Buffer): Promise<Found> => send<Found>(photo, 'find');
