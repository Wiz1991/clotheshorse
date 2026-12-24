// Is the recreated picture still the same garment? Several narrow measurements against the real cut-out, each with a plain sentence. No single number can be trusted here.
import sharp from 'sharp';
import { z } from 'zod';
import { boundsOf } from '../../../shared/pose.ts';
import type { GarmentType, Item } from '../../../shared/types.ts';

export { boundsOf };

import type { Dresser } from '../../core/context.ts';

export interface Check {
  name: string;
  ok: boolean;
  note?: string;
}
export interface Verdict {
  score: number;
  checks: Check[];
}
type Lab = [L: number, a: number, b: number];

/* ---------- colour ---------- */
const LIN = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const cube = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
export function lab(r: number, g: number, b: number): Lab {
  const R = LIN[r];
  const G = LIN[g];
  const B = LIN[b];
  const x = cube((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = cube(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = cube((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const back = (t: number) => (t > 0.206893 ? t ** 3 : (t - 16 / 116) / 7.787);
const gam = (c: number) =>
  Math.max(
    0,
    Math.min(255, Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055))),
  );
export function rgb([L, a, b]: Lab): [number, number, number] {
  const y = (L + 16) / 116;
  const X = 0.95047 * back(y + a / 500);
  const Y = back(y);
  const Z = 1.08883 * back(y - b / 200);
  return [
    gam(3.2406 * X - 1.5372 * Y - 0.4986 * Z),
    gam(-0.9689 * X + 1.8758 * Y + 0.0415 * Z),
    gam(0.0557 * X - 0.204 * Y + 1.057 * Z),
  ];
}
const rad = Math.PI / 180;
/** CIEDE2000. The textile trade halves the weight of lightness (kL = 2), which also forgives the shadows of a home photo. */
export function de2000(p: Lab, q: Lab, kL = 2): number {
  const [L1, a1, b1] = p;
  const [L2, a2, b2] = q;
  const Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const A1 = a1 * (1 + G);
  const A2 = a2 * (1 + G);
  const C1 = Math.hypot(A1, b1);
  const C2 = Math.hypot(A2, b2);
  const h = (a: number, b: number) => (a || b ? (Math.atan2(b, a) / rad + 360) % 360 : 0);
  const h1 = h(A1, b1);
  const h2 = h(A2, b2);
  let dh = h2 - h1;
  if (C1 * C2 === 0) {
    dh = 0;
  } else if (dh > 180) {
    dh -= 360;
  } else if (dh < -180) {
    dh += 360;
  }
  const dL = L2 - L1;
  const dC = C2 - C1;
  const dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh / 2) * rad);
  const L = (L1 + L2) / 2;
  const C = (C1 + C2) / 2;
  const H =
    C1 * C2 === 0
      ? h1 + h2
      : Math.abs(h1 - h2) <= 180
        ? (h1 + h2) / 2
        : (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2;
  const T =
    1 -
    0.17 * Math.cos((H - 30) * rad) +
    0.24 * Math.cos(2 * H * rad) +
    0.32 * Math.cos((3 * H + 6) * rad) -
    0.2 * Math.cos((4 * H - 63) * rad);
  const Sl = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2);
  const Sc = 1 + 0.045 * C;
  const Sh = 1 + 0.015 * C * T;
  const Rt =
    -2 *
    Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7)) *
    Math.sin(60 * Math.exp(-(((H - 275) / 25) ** 2)) * rad);
  return Math.sqrt(
    (dL / (kL * Sl)) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh),
  );
}
const median = (v: number[]) => {
  if (!v.length) {
    return 0;
  }
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const at = (v: number[], q: number) => {
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0;
};
/** How far past "fine" a value is, 0 to 1. */
const over = (v: number, fine: number, bad: number) =>
  Math.max(0, Math.min(1, (v - fine) / (bad - fine)));

/* ---------- finding the garment ---------- */
/** Which pixels belong to the subject: the transparency when there is any, else everything that is not joined to the edge by an even background. */
export function maskOf(px: Buffer, w: number, h: number): Uint8Array {
  const n = w * h;
  const m = new Uint8Array(n);
  let clear = 0;
  for (let i = 0; i < n; i++) {
    if (px[i * 4 + 3] < 128) {
      clear++;
    }
  }
  if (clear > n * 0.02) {
    for (let i = 0; i < n; i++) {
      m[i] = px[i * 4 + 3] >= 128 ? 1 : 0;
    }
    return m;
  }
  const edge: number[][] = [[], [], []];
  const ring = (i: number) => {
    for (let c = 0; c < 3; c++) {
      edge[c].push(px[i * 4 + c]);
    }
  };
  for (let x = 0; x < w; x++) {
    ring(x);
    ring((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    ring(y * w);
    ring(y * w + w - 1);
  }
  const bg = edge.map(median);
  const far = edge[0].map((_, i) => Math.max(...edge.map((e, c) => Math.abs(e[i] - bg[c]))));
  const tol = Math.max(14, Math.min(34, at(far, 0.8) * 1.8 + 8));
  // walk in from the border; a soft shadow is followed because each step may differ a little from the last one as well
  m.fill(1);
  const stack = new Int32Array(n);
  let top = 0;
  const near = (i: number, from: number) => {
    let a = 0;
    let b = 0;
    for (let c = 0; c < 3; c++) {
      a = Math.max(a, Math.abs(px[i * 4 + c] - bg[c]));
      if (from >= 0) {
        b = Math.max(b, Math.abs(px[i * 4 + c] - px[from * 4 + c]));
      }
    }
    return a <= tol || (from >= 0 && b <= 3 && a <= tol * 2.2);
  };
  const push = (i: number, from: number) => {
    if (m[i] && near(i, from)) {
      m[i] = 0;
      stack[top++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x, -1);
    push((h - 1) * w + x, -1);
  }
  for (let y = 0; y < h; y++) {
    push(y * w, -1);
    push(y * w + w - 1, -1);
  }
  while (top) {
    const i = stack[--top];
    const x = i % w;
    if (x) {
      push(i - 1, i);
    }
    if (x < w - 1) {
      push(i + 1, i);
    }
    if (i >= w) {
      push(i - w, i);
    }
    if (i < n - w) {
      push(i + w, i);
    }
  }
  return m;
}
/** Simple background removal for a picture on plain ground, on the same 1000 x 1200 canvas as every other tile. Used only when the proper cut-out is not available. */
export async function plainCut(buf: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(buf)
    .rotate()
    .resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  let m = maskOf(data, w, h);
  for (let k = 0; k < (h > 800 ? 2 : 1); k++) {
    const t = m.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (
          m[i] &&
          ((x && !m[i - 1]) ||
            (x < w - 1 && !m[i + 1]) ||
            (y && !m[i - w]) ||
            (y < h - 1 && !m[i + w]))
        ) {
          t[i] = 0;
        }
      }
    }
    m = t;
  } // the outermost pixels are half background
  for (let i = 0; i < w * h; i++) {
    if (!m[i]) {
      data[i * 4 + 3] = 0;
    }
  }
  const b = boundsOf(m, w, h);
  if (!b) {
    return sharp(buf).resize(1000, 1200, { fit: 'contain', background: '#0000' }).png().toBuffer();
  }
  const cut = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: b.x, top: b.y, width: b.w, height: b.h })
    .resize({ width: 880, height: 1080, fit: 'inside' })
    .png()
    .toBuffer();
  return sharp({ create: { width: 1000, height: 1200, channels: 4, background: '#0000' } })
    .composite([{ input: cut, gravity: 'centre' }])
    .png()
    .toBuffer();
}
/* ---------- one picture, measured ---------- */
interface Pic {
  w: number;
  h: number;
  m: Uint8Array;
  L: Float32Array;
  a: Float32Array;
  b: Float32Array;
}
/** The garment alone, cropped to its edges and brought to a fixed height, optionally turned upright first. */
async function load(buf: Buffer, height: number, turn = 0): Promise<Pic | null> {
  const first = await sharp(buf)
    .ensureAlpha()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  let { data } = first;
  let w = first.info.width;
  let h = first.info.height;
  let m = maskOf(data, w, h);
  for (let i = 0; i < w * h; i++) {
    data[i * 4 + 3] = m[i] ? 255 : 0;
  }
  if (turn) {
    const t = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
      .rotate(turn, { background: '#0000' })
      .raw()
      .toBuffer({ resolveWithObject: true });
    data = t.data;
    w = t.info.width;
    h = t.info.height;
    m = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      m[i] = data[i * 4 + 3] >= 128 ? 1 : 0;
    }
  }
  const b = boundsOf(m, w, h);
  if (!b) {
    return null;
  }
  const o = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: b.x, top: b.y, width: b.w, height: b.h })
    .resize({ height })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const W = o.info.width;
  const H = o.info.height;
  const n = W * H;
  const p: Pic = {
    w: W,
    h: H,
    m: new Uint8Array(n),
    L: new Float32Array(n),
    a: new Float32Array(n),
    b: new Float32Array(n),
  };
  for (let i = 0; i < n; i++) {
    p.m[i] = o.data[i * 4 + 3] > 200 ? 1 : 0;
    const c = lab(o.data[i * 4], o.data[i * 4 + 1], o.data[i * 4 + 2]);
    p.L[i] = c[0];
    p.a[i] = c[1];
    p.b[i] = c[2];
  }
  return p;
}
/** Small outline with equal area and centred on its middle, for comparing shapes at any angle. */
function outline(p: Pic) {
  let n = 0;
  let sx = 0;
  let sy = 0;
  for (let y = 0, i = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++, i++) {
      if (p.m[i]) {
        n++;
        sx += x;
        sy += y;
      }
    }
  }
  return { cx: sx / n, cy: sy / n, s: Math.sqrt(n), p };
}
type Out = ReturnType<typeof outline>;
function overlap(a: Out, b: Out, deg: number, flat = 0) {
  const S = 72;
  const c = Math.cos(deg * rad);
  const s = Math.sin(deg * rad);
  const hit = (o: Out, u: number, v: number) => {
    const x = Math.round(o.cx + u * o.s);
    const y = Math.round(o.cy + v * o.s);
    return x >= 0 && y >= 0 && x < o.p.w && y < o.p.h && !!o.p.m[y * o.p.w + x];
  };
  let both = 0;
  let any = 0;
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = (i / S - 0.5) * 2.2;
      const v = (j / S - 0.5) * 2.2 + flat;
      const A = hit(a, u * c + v * s, -u * s + v * c);
      const B = hit(b, u, v);
      if (A || B) {
        any++;
      }
      if (A && B) {
        both++;
      }
    }
  }
  return any ? both / any : 0;
}
/** Overlap once both are stretched to the same box: only a different outline is left, not a different proportion. */
function stretched(a: Pic, b: Pic) {
  const S = 96;
  let both = 0;
  let any = 0;
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const g = (p: Pic) =>
        p.m[Math.floor(((j + 0.5) / S) * p.h) * p.w + Math.floor(((i + 0.5) / S) * p.w)];
      const A = g(a);
      const B = g(b);
      if (A || B) {
        any++;
      }
      if (A && B) {
        both++;
      }
    }
  }
  return both / (any || 1);
}
/** Width of the body itself against the height: the run of cloth through the middle, below the arms. */
function trunk(p: Pic) {
  const v: number[] = [];
  const mid = p.w >> 1;
  for (let y = Math.floor(p.h * 0.6); y < p.h * 0.88; y += 2) {
    if (!p.m[y * p.w + mid]) {
      continue;
    }
    let l = mid;
    let r = mid;
    while (l > 0 && p.m[y * p.w + l - 1]) {
      l--;
    }
    while (r < p.w - 1 && p.m[y * p.w + r + 1]) {
      r++;
    }
    v.push(r - l + 1);
  }
  return v.length > 10 ? median(v) / p.h : 0;
}

/* ---------- colour in matching places ---------- */
const GX = 7;
const GY = 8;
function cells(p: Pic): (Lab | null)[] {
  const out: (Lab | null)[] = [];
  for (let j = 0; j < GY; j++) {
    for (let i = 0; i < GX; i++) {
      const x0 = Math.floor((i * p.w) / GX);
      const x1 = Math.floor(((i + 1) * p.w) / GX);
      const y0 = Math.floor((j * p.h) / GY);
      const y1 = Math.floor(((j + 1) * p.h) / GY);
      let n = 0;
      let L = 0;
      let a = 0;
      let b = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0, k = y * p.w + x0; x < x1; x++, k++) {
          if (p.m[k]) {
            n++;
            L += p.L[k];
            a += p.a[k];
            b += p.b[k];
          }
        }
      }
      out.push(n > (x1 - x0) * (y1 - y0) * 0.85 ? [L / n, a / n, b / n] : null);
    }
  }
  return out;
}
const mean = (v: Lab[]): Lab => [0, 1, 2].map(c => median(v.map(x => x[c]))) as Lab;
function colour(r: Pic, g: Pic) {
  const A = cells(r);
  const B = cells(g);
  const pair = A.flatMap((a, i) => (a && B[i] ? [[a, B[i]!] as const] : []));
  if (pair.length < 4) {
    return null;
  }
  const from = mean(pair.map(x => x[0]));
  const to = mean(pair.map(x => x[1]));
  const d = de2000(from, to);
  const off = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const local = at(
    pair.map(([a, b]) => de2000(a, [b[0] - off[0], b[1] - off[1], b[2] - off[2]])),
    0.92,
  );
  return { d, local, from, to, off: off as Lab };
}
const shift = (f: Lab, t: Lab) => {
  const dL = t[0] - f[0];
  const c0 = Math.hypot(f[1], f[2]);
  const c1 = Math.hypot(t[1], t[2]);
  const dh = Math.hypot(t[1] - f[1], t[2] - f[2]);
  return Math.abs(dL) > dh
    ? dL > 0
      ? 'lighter'
      : 'darker'
    : Math.abs(c1 - c0) > dh * 0.7
      ? c1 > c0
        ? 'stronger in colour'
        : 'greyer'
      : 'a different shade';
};
/** Bring a recreated picture back to the measured colour of the real one. Only for an even, moderate difference: the usual warm or cool cast. */
export async function matchColour(
  real: Buffer,
  made: Buffer,
): Promise<{ image: Buffer; moved: number } | null> {
  const [a, b] = await Promise.all([load(real, 480), load(made, 480)]);
  const c = a && b && colour(a, b);
  if (!c || c.d < 2 || c.d > 11 || c.local > 7) {
    return null;
  }
  const { data, info } = await sharp(made)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]) {
      const l = lab(data[i], data[i + 1], data[i + 2]);
      const o = rgb([
        Math.max(0, Math.min(100, l[0] - c.off[0])),
        l[1] - c.off[1],
        l[2] - c.off[2],
      ]);
      data[i] = o[0];
      data[i + 1] = o[1];
      data[i + 2] = o[2];
    }
  }
  return {
    image: await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
      .png()
      .toBuffer(),
    moved: c.d,
  };
}

/* ---------- cloth, stripes, details ---------- */
function blur(src: Float32Array, w: number, h: number, r: number) {
  const t = new Float32Array(src.length);
  const o = new Float32Array(src.length);
  const k = 2 * r + 1;
  const cl = (v: number, n: number) => (v < 0 ? 0 : v >= n ? n - 1 : v);
  for (let y = 0; y < h; y++) {
    let s = 0;
    for (let x = -r; x <= r; x++) {
      s += src[y * w + cl(x, w)];
    }
    for (let x = 0; x < w; x++) {
      t[y * w + x] = s / k;
      s += src[y * w + cl(x + r + 1, w)] - src[y * w + cl(x - r, w)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) {
      s += t[cl(y, h) * w + x];
    }
    for (let y = 0; y < h; y++) {
      o[y * w + x] = s / k;
      s += t[cl(y + r + 1, h) * w + x] - t[cl(y - r, h) * w + x];
    }
  }
  return o;
}
/** Strength of the finest and the coarser surface detail, in lightness units: the median over many small patches, so seams and prints do not count. */
function cloth(p: Pic) {
  const b1 = blur(p.L, p.w, p.h, 1);
  const b4 = blur(p.L, p.w, p.h, 5);
  const S = 24;
  const fine: number[] = [];
  const mid: number[] = [];
  for (let y = 0; y + S <= p.h; y += S) {
    next: for (let x = 0; x + S <= p.w; x += S) {
      let f = 0;
      let m = 0;
      for (let j = 0; j < S; j++) {
        for (let i = 0; i < S; i++) {
          const k = (y + j) * p.w + x + i;
          if (!p.m[k]) {
            continue next;
          }
          f += (p.L[k] - b1[k]) ** 2;
          m += (b1[k] - b4[k]) ** 2;
        }
      }
      fine.push(Math.sqrt(f / S / S));
      mid.push(Math.sqrt(m / S / S));
    }
  }
  return { fine: median(fine), mid: median(mid), n: fine.length };
}
export interface Period {
  count: number;
  strength: number;
}
/** Repeating lines across the body, and how many of them fit on the whole garment. axis y: horizontal stripes, x: vertical ones. */
function lines(p: Pic, axis: 'x' | 'y'): Period | null {
  const along = axis === 'y' ? p.h : p.w;
  const a0 = Math.floor(along * (axis === 'y' ? 0.2 : 0.3));
  const a1 = Math.floor(along * (axis === 'y' ? 0.92 : 0.7));
  const across = axis === 'y' ? p.w : p.h;
  const use: number[] = [];
  const n = a1 - a0;
  for (const [f, t] of axis === 'y'
    ? [
        [0.26, 0.42],
        [0.58, 0.74],
      ]
    : [[0.5, 0.8]]) {
    for (let c = Math.floor(across * f); c < across * t; c++) {
      use.push(c); // beside the middle, so a row of buttons is not taken for stripes
    }
  }
  if (n < 40) {
    return null;
  }
  let best: Period | null = null;
  for (const ch of [p.L, p.a, p.b]) {
    const v = new Float64Array(n);
    let ok = 0;
    for (let i = 0; i < n; i++) {
      let s = 0;
      let k = 0;
      for (const c of use) {
        const q = axis === 'y' ? (a0 + i) * p.w + c : c * p.w + a0 + i;
        if (p.m[q]) {
          s += ch[q];
          k++;
        }
      }
      if (k > use.length / 2) {
        v[i] = s / k;
        ok++;
      } else {
        v[i] = i ? v[i - 1] : 0;
      }
    }
    if (ok < n * 0.9) {
      continue;
    }
    const R = Math.max(6, Math.round(n / 8));
    const flat = Float64Array.from(v, (x, i) => {
      let s = 0;
      let k = 0;
      for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) {
        s += v[j];
        k++;
      }
      return x - s / k;
    });
    const power = flat.reduce((s, x) => s + x * x, 0) / n;
    if (Math.sqrt(power) < 1.6) {
      continue;
    }
    const ac = (t: number) => {
      let s = 0;
      let e0 = 0;
      let e1 = 0;
      for (let i = 0; i + t < n; i++) {
        s += flat[i] * flat[i + t];
        e0 += flat[i] ** 2;
        e1 += flat[i + t] ** 2;
      }
      return s / Math.sqrt(e0 * e1 || 1);
    };
    const max = Math.floor(n / 2.5);
    const r = Array.from({ length: max + 1 }, (_, t) => (t < 3 ? 0 : ac(t)));
    const peaks: number[] = [];
    for (let t = 4; t < max; t++) {
      if (r[t] > 0.35 && r[t] >= r[t - 1] && r[t] >= r[t + 1]) {
        peaks.push(t);
      }
    }
    if (!peaks.length) {
      continue;
    }
    const top = Math.max(...peaks.map(t => r[t]));
    const t1 = peaks.find(t => r[t] > top * 0.8)!;
    let t = t1; // later repeats of the same line give a finer reading of the distance
    for (let k = 2; k * t < max; k++) {
      const near = peaks
        .filter(q => Math.abs(q - k * t) <= Math.max(1.5, t * 0.2))
        .sort((a, b) => r[b] - r[a])[0];
      if (!near) {
        break;
      }
      t = near / k;
    }
    const found = { count: along / t, strength: top * Math.min(1, Math.sqrt(power) / 4) };
    if (!best || found.strength > best.strength) {
      best = found;
    }
  }
  return best && best.strength > 0.3 ? best : null;
}
const EX = 48;
const EY = 56;
/** Where there are lines and edges inside the garment, above the level of its ordinary surface. */
function edges(p: Pic) {
  const L = blur(p.L, p.w, p.h, 1);
  const a = blur(p.a, p.w, p.h, 1);
  const b = blur(p.b, p.w, p.h, 1);
  const g = new Float32Array(EX * EY);
  const inside = new Uint8Array(EX * EY);
  const far = Math.round(p.h * 0.025);
  const m = new Float32Array(p.m);
  const near = blur(m, p.w, p.h, far);
  for (let j = 0; j < EY; j++) {
    for (let i = 0; i < EX; i++) {
      const x0 = Math.floor((i * p.w) / EX);
      const x1 = Math.max(x0 + 1, Math.floor(((i + 1) * p.w) / EX));
      const y0 = Math.floor((j * p.h) / EY);
      const y1 = Math.floor(((j + 1) * p.h) / EY);
      let s = 0;
      let n = 0;
      let ok = 1;
      for (let y = Math.max(1, y0); y < y1; y++) {
        for (let x = Math.max(1, x0); x < x1; x++) {
          const k = y * p.w + x;
          if (near[k] < 0.999 || x < far || y < far || x >= p.w - far || y >= p.h - far) {
            ok = 0;
            continue;
          }
          s = Math.max(
            s,
            Math.hypot(L[k] - L[k - 1], L[k] - L[k - p.w]) +
              0.7 *
                Math.hypot(a[k] - a[k - 1], a[k] - a[k - p.w], b[k] - b[k - 1], b[k] - b[k - p.w]),
          );
          n++;
        }
      }
      inside[j * EX + i] = ok && n ? 1 : 0;
      g[j * EX + i] = ok ? s : 0;
    }
  }
  const base = median([...g].filter((_, i) => inside[i]));
  for (let i = 0; i < g.length; i++) {
    g[i] = inside[i] ? Math.max(0, g[i] - base) : 0;
  }
  return { g, inside, base };
}
/** Lines in `x` that have no partner near the same place in `y`. */
function extra(x: ReturnType<typeof edges>, y: ReturnType<typeof edges>, least: number) {
  const hit: number[] = [];
  for (let j = 0; j < EY; j++) {
    for (let i = 0; i < EX; i++) {
      const k = j * EX + i;
      if (!x.inside[k] || !y.inside[k] || x.g[k] < least) {
        continue;
      }
      let near = 0;
      for (let v = Math.max(0, j - 3); v <= Math.min(EY - 1, j + 3); v++) {
        for (let u = Math.max(0, i - 3); u <= Math.min(EX - 1, i + 3); u++) {
          near = Math.max(near, y.g[v * EX + u]);
        }
      }
      if (x.g[k] > near * 1.8 + least * 0.6) {
        hit.push(k);
      }
    }
  }
  // keep only what hangs together: a pocket or a print, not scattered creases
  const left = new Set(hit);
  const groups: number[][] = [];
  for (const k of hit) {
    if (!left.delete(k)) {
      continue;
    }
    const g = [k];
    for (let q = 0; q < g.length; q++) {
      for (let v = -2; v <= 2; v++) {
        for (let u = -2; u <= 2; u++) {
          const z = g[q] + v * EX + u;
          if (left.delete(z)) {
            g.push(z);
          }
        }
      }
    }
    groups.push(g);
  }
  const best = groups.sort((a, b) => b.length - a.length)[0] ?? [];
  const cx = best.reduce((s, k) => s + (k % EX), 0) / (best.length || 1) / EX;
  const cy = best.reduce((s, k) => s + Math.floor(k / EX), 0) / (best.length || 1) / EY;
  return {
    n: best.length,
    where: `${cy < 0.36 ? 'near the top' : cy > 0.7 ? 'near the hem' : 'in the middle'}${cx < 0.4 ? ', on the left' : cx > 0.6 ? ', on the right' : ''}`,
  };
}

/** Small round parts in one straight column down the front: buttons. How many, or 0 when there is no such column. */
function column(p: Pic): number {
  const x0 = Math.floor(p.w * 0.36);
  const x1 = Math.ceil(p.w * 0.64);
  const w = x1 - x0;
  const R = Math.round(p.h * 0.022);
  const bg = blur(p.L, p.w, p.h, R);
  let most = 0;
  for (const sign of [1, -1]) {
    most = Math.max(most, row(sign));
  }
  return most;
  function row(sign: number) {
    const seen = new Uint8Array(w * p.h);
    const spots: { x: number; y: number }[] = [];
    const on = (x: number, y: number) =>
      p.m[y * p.w + x + x0] && sign * (p.L[y * p.w + x + x0] - bg[y * p.w + x + x0]) > 7;
    for (let y = 0; y < p.h; y++) {
      for (let x = 0; x < w; x++) {
        if (seen[y * w + x] || !on(x, y)) {
          continue;
        }
        const q = [y * w + x];
        seen[q[0]] = 1;
        let l = x;
        let r = x;
        let t = y;
        let b = y;
        for (let i = 0; i < q.length; i++) {
          const u = q[i] % w;
          const v = (q[i] - u) / w;
          l = Math.min(l, u);
          r = Math.max(r, u);
          t = Math.min(t, v);
          b = Math.max(b, v);
          for (const [du, dv] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const a = u + du;
            const c = v + dv;
            if (a >= 0 && c >= 0 && a < w && c < p.h && !seen[c * w + a] && on(a, c)) {
              seen[c * w + a] = 1;
              q.push(c * w + a);
            }
          }
        }
        const W = r - l + 1;
        const H = b - t + 1;
        if (
          H >= p.h * 0.007 &&
          H <= p.h * 0.035 &&
          W / H > 0.55 &&
          W / H < 1.8 &&
          q.length > W * H * 0.4
        ) {
          spots.push({ x: (l + r) / 2, y: (t + b) / 2 });
        }
      }
    }
    let best: typeof spots = [];
    for (const s of spots) {
      const c = spots.filter(o => Math.abs(o.x - s.x) <= p.h * 0.008);
      if (c.length > best.length) {
        best = c;
      }
    }
    if (best.length < 4) {
      return 0;
    }
    const y = best.map(s => s.y).sort((a, b) => a - b);
    const gap = y.slice(1).map((v, i) => v - y[i]);
    const g = median(gap);
    return y.at(-1)! - y[0] > p.h * 0.25 &&
      gap.filter(v => Math.abs(v - g) < g * 0.35).length >= gap.length * 0.6
      ? best.length
      : 0;
  }
}

/* ---------- together ---------- */
const SHOES: GarmentType[] = ['sneaker', 'boot', 'loafer', 'sandal', 'heel'];
export interface Known {
  type?: GarmentType;
  pattern?: Item['pattern'] /** words printed on the garment, when something can read them */;
  read?: (b: Buffer, sure: boolean) => Promise<string[] | null>;
}
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** Compare the real cut-out with a recreated picture. Both on transparent or plain ground. */
export async function compare(real: Buffer, made: Buffer, k: Known = {}): Promise<Verdict> {
  let a = await load(real, 480);
  const b = await load(made, 480);
  if (!a || !b) {
    return {
      score: 0,
      checks: [{ name: 'Shape', ok: false, note: 'No garment could be found in the picture.' }],
    };
  }
  const checks: Check[] = [];
  const out = outline(b);
  let keep = 1;
  let turn = 0;
  const add = (name: string, bad: number, weight: number, note: string, fine?: string) => {
    const ok = bad <= 0;
    keep *= 1 - weight * bad;
    checks.push({ name, ok, ...(ok ? fine && { note: fine } : { note }) });
  };
  // a garment photographed at a slant is turned upright before anything is measured
  {
    const o = outline(a);
    let best = overlap(o, out, 0);
    for (let d = -18; d <= 18; d += 3) {
      const v = overlap(o, out, d) - Math.abs(d) * 0.0006;
      if (v > best + 0.004) {
        best = v;
        turn = d;
      }
    }
    if (turn) {
      a = (await load(real, 480, turn)) ?? a;
    }
  }
  const wide = Math.log(b.w / b.h / (a.w / a.h));
  const ta = SHOES.includes(k.type!) ? 0 : trunk(a);
  const tb = trunk(b);
  const body = ta && tb ? Math.log(tb / ta) : wide;
  const rim = stretched(a, b);
  const pct = (v: number) => Math.round(Math.abs(Math.exp(v) - 1) * 100);
  const bad = Math.max(over(Math.abs(body), 0.075, 0.24), over(Math.abs(wide), 0.14, 0.4));
  const odd = over(1 - rim, 0.14, 0.36);
  add(
    'Shape',
    Math.max(bad, odd),
    0.75,
    bad >= odd
      ? Math.abs(body) > 0.075
        ? `The body came out ${pct(body)}% ${body < 0 ? 'narrower' : 'wider'} for its length.`
        : `It came out ${pct(wide)}% ${wide < 0 ? 'narrower' : 'wider'} for its length.`
      : 'The outline is different: look at the sleeves, collar and hem.',
  );
  const c = colour(a, b);
  if (c) {
    add(
      'Colour',
      Math.max(over(c.d, 4.5, 14), over(c.local, 9, 22) * 0.8),
      0.8,
      c.d > 4.5
        ? `The colour is ${shift(c.from, c.to)} than the real one.`.replace(
            'a different shade than',
            'a different shade from',
          )
        : 'Part of it has another colour than the real one.',
    );
  }
  const [ha, hb] = await Promise.all([load(real, 960, turn), load(made, 960)]);
  const ca = ha && cloth(ha);
  const cb = hb && cloth(hb);
  if (ca && cb && ca.n > 6 && cb.n > 6) {
    const f = Math.log((cb.fine + 1.2) / (ca.fine + 1.2));
    const m = Math.log((cb.mid + 1.2) / (ca.mid + 1.2));
    const v = Math.abs(f) > Math.abs(m) ? f : m;
    add(
      'Cloth',
      over(Math.abs(v), 0.75, 1.7),
      0.5,
      v < 0
        ? 'The cloth looks smoother than the real one.'
        : 'The cloth looks rougher than the real one.',
    );
  }
  let ruled = false;
  for (const [axis, word] of [
    ['y', 'horizontal'],
    ['x', 'vertical'],
  ] as const) {
    const p = lines(a, axis);
    const q = lines(b, axis);
    if (!p && !q) {
      continue;
    }
    const sure =
      Math.max(p?.strength ?? 0, q?.strength ?? 0) > 0.5 ||
      k.pattern === 'stripe' ||
      k.pattern === 'check';
    if ((!p || !q) && !sure) {
      continue;
    }
    ruled = true;
    const name = k.pattern === 'check' ? 'Check' : 'Stripes';
    if (!p) {
      add(name, 1, 0.6, `It has ${word} stripes that the real one does not have.`);
    } else if (!q) {
      add(name, 1, 0.6, `The ${word} stripes are gone or no longer even.`);
    } else {
      const d = Math.abs(Math.log(q.count / p.count));
      const n = Math.round(p.count);
      const m = Math.round(q.count);
      add(
        name,
        d > 0.055 ? 0.5 + over(d, 0.055, 0.3) * 0.5 : 0,
        0.6,
        n === m
          ? `The ${word} stripes are spaced differently.`
          : `About ${n} ${word} stripes became ${m}.`,
        `${plural(n, 'stripe')} in both.`,
      );
    }
  }
  const na = (ha && column(ha)) || 0;
  const nb = (hb && column(hb)) || 0;
  if (na || nb) {
    add(
      'Buttons',
      na === nb ? 0 : 1,
      0.45,
      na && nb
        ? `About ${na} buttons became ${nb}. Count them.`
        : na
          ? 'The row of buttons is gone or no longer even.'
          : 'It has a row of buttons that cannot be seen on the real one.',
      `${na} in both.`,
    );
  }
  // stripes and checks are lines everywhere, so looking for an extra line there says nothing
  if (!ruled) {
    const ea = edges(a);
    const eb = edges(b);
    const plus = extra(eb, ea, 1.5);
    const minus = extra(ea, eb, 3);
    add(
      'Details',
      plus.n >= 9
        ? 0.6 + over(plus.n, 9, 40) * 0.4
        : minus.n >= 12
          ? 0.4 + over(minus.n, 12, 60) * 0.4
          : 0,
      0.6,
      plus.n >= 9
        ? `There is something ${plus.where} that the real one does not have.`
        : `Something ${minus.where} is missing or much fainter.`,
    );
  }
  if (k.read && !ruled && k.pattern !== 'check') {
    const [ra, rb] = await (async () => {
      const a = await k.read!(real, true);
      return [a, a?.length ? await k.read!(made, false) : null];
    })().catch(() => [null, null]);
    if (ra?.length && rb) {
      const lost = ra.filter(w => !rb.some(x => alike(w, x) >= 0.8));
      add(
        'Text',
        lost.length / ra.length,
        0.8,
        `The words are not the same: “${lost[0]?.slice(0, 24)}” is wrong or missing.`,
        'The words match.',
      );
    }
  }
  return { score: Math.round(keep * 100) / 100, checks };
}
/** Share of letters that agree, by edit distance. */
export function alike(a: string, b: string) {
  a = a.toLowerCase();
  b = b.toLowerCase();
  let d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) {
      n[j] = Math.min(d[j] + 1, n[j - 1] + 1, d[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    d = n;
  }
  return 1 - d[b.length] / Math.max(a.length, b.length, 1);
}

/* ---------- a second pair of eyes ---------- */
const Parts = z.object({ parts: z.array(z.string().max(80)).max(16) });
/** What can be seen on the real garment, counted, for the instructions and for the comparison. Empty without a model. */
export async function partsOf(r: Dresser, images: Buffer[]): Promise<string[]> {
  const { ask, hasAI } = await import('../../ai/language.ts');
  if (!hasAI()) {
    return [];
  }
  try {
    return (
      await ask(r, {
        what: 'judge',
        images,
        schema: Parts,
        text: 'These pictures show one garment: first the whole front, then possibly a close-up of the cloth and the back. List every part a copy of the front must have, one short phrase each, with counts and places: collar or neckline, closure, buttons, pockets, cuffs, hem, seams that show, stripes, logo, print, visible words. Only what can be seen on the front. Example: "7 white buttons down the front".',
      })
    ).parts
      .map(p => p.replace(/[^\p{L}\p{N} .,'"()°%/-]/gu, '').trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}
const Judged = z.object({
  parts: z
    .array(
      z.object({
        part: z.string().max(60),
        same: z.boolean(),
        note: z.string().max(140).nullable(),
      }),
    )
    .max(20),
  overall: z.enum(['same', 'close', 'different']),
});
/** A careful look by a model at both pictures. It can only lower the score, never lift it. */
export async function judge(
  r: Dresser,
  real: Buffer,
  made: Buffer,
  v: Verdict,
  parts: string[] = [],
): Promise<Verdict> {
  const { ask, hasAI } = await import('../../ai/language.ts');
  if (!hasAI()) {
    return v;
  }
  try {
    const j = await ask(r, {
      what: 'judge',
      images: [real, made],
      schema: Judged,
      text: `Picture 1 is a real garment, cut out of a photo. Picture 2 is a computer-made picture that should show the very same garment. Compare them part by part: buttons (count), pockets, collar or neckline, cuffs, seams, closure, logo, print, visible words${parts.length ? `, and each of these, listed earlier from the real one: ${parts.join('; ')}` : ''}. Creases, light and how it is laid out may differ. For each part say whether it is the same; if not, say in at most 12 plain words what differs. overall: "same" if nobody would notice a difference, "close" for one small difference, "different" otherwise.`,
    });
    const diff = j.parts.filter(p => !p.same);
    const cap =
      j.overall === 'different'
        ? diff.length > 2
          ? 0.3
          : 0.5
        : j.overall === 'close' || diff.length
          ? 0.65
          : 1;
    return {
      score: Math.min(v.score, cap),
      checks: [
        ...v.checks,
        {
          name: 'Second look',
          ok: !diff.length && j.overall === 'same',
          note: diff.length
            ? diff
                .slice(0, 3)
                .map(p =>
                  (p.note ? `${p.part}: ${p.note}` : `The ${p.part.toLowerCase()} differs`).replace(
                    /[.\s]*$/,
                    '.',
                  ),
                )
                .join(' ')
            : j.overall === 'same'
              ? 'Every part matches.'
              : 'Something small is different.',
        },
      ],
    };
  } catch {
    return v;
  }
}
