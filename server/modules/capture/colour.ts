// Colour maths, and the colour and pattern of a garment from its cut-out.
import sharp from 'sharp';
import type { Pattern } from '../../../shared/types.ts';
export type Lab = [L: number, a: number, b: number];
export interface Swatch {
  lab: Lab;
  share: number;
}

const LIN = Float32Array.from({ length: 256 }, (_, i) => {
  const v = i / 255;
  return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
});
const CBRT = Float32Array.from({ length: 4097 }, (_, i) => {
  const v = i / 4096;
  return v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
});
export const lin = (v: number) => LIN[v < 0 ? 0 : v > 255 ? 255 : v | 0];
/** RGB bytes to Lab, three floats per pixel. `step` is the number of bytes per pixel in the source. */
export function toLab(d: Uint8Array, n: number, step = 3): Float32Array {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const R = LIN[d[i * step]];
    const G = LIN[d[i * step + 1]];
    const B = LIN[d[i * step + 2]];
    const x = CBRT[Math.min(4096, ((R * 0.4339 + G * 0.3762 + B * 0.1899) * 4096 + 0.5) | 0)];
    const y = CBRT[Math.min(4096, ((R * 0.2126 + G * 0.7152 + B * 0.0722) * 4096 + 0.5) | 0)];
    const z = CBRT[Math.min(4096, ((R * 0.0178 + G * 0.1095 + B * 0.8727) * 4096 + 0.5) | 0)];
    out[i * 3] = 116 * y - 16;
    out[i * 3 + 1] = 500 * (x - y);
    out[i * 3 + 2] = 200 * (y - z);
  }
  return out;
}
export const hexLab = (hex: string): Lab => {
  const n = parseInt(hex.slice(1), 16);
  return [...toLab(Uint8Array.of(n >> 16, (n >> 8) & 255, n & 255), 1)] as Lab;
};
export function labHex([L, a, b]: Lab) {
  const y = (L + 16) / 116;
  const f = (t: number) => (t > 0.206893 ? t ** 3 : (t - 16 / 116) / 7.787);
  const X = f(y + a / 500) * 0.95047;
  const Y = f(y);
  const Z = f(y - b / 200) * 1.08883;
  const g = (v: number) =>
    Math.round(
      255 *
        Math.max(
          0,
          Math.min(1, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055),
        ),
    )
      .toString(16)
      .padStart(2, '0');
  return (
    '#' +
    g(3.2406 * X - 1.5372 * Y - 0.4986 * Z) +
    g(-0.9689 * X + 1.8758 * Y + 0.0415 * Z) +
    g(0.0557 * X - 0.204 * Y + 1.057 * Z)
  );
}
/** CIEDE2000: how different two colours look. About 2 is just visible. */
export function deltaE([L1, a1, b1]: Lab, [L2, a2, b2]: Lab) {
  const r = Math.PI / 180;
  const C = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const G = 0.5 * (1 - Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7)));
  const A1 = a1 * (1 + G);
  const A2 = a2 * (1 + G);
  const C1 = Math.hypot(A1, b1);
  const C2 = Math.hypot(A2, b2);
  const h = (a: number, b: number) => (a || b ? (Math.atan2(b, a) / r + 360) % 360 : 0);
  const h1 = h(A1, b1);
  const h2 = h(A2, b2);
  const dh = !(C1 * C2) ? 0 : Math.abs(h2 - h1) <= 180 ? h2 - h1 : h2 - h1 + (h2 > h1 ? -360 : 360);
  const dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh / 2) * r);
  const L = (L1 + L2) / 2;
  const Cm = (C1 + C2) / 2;
  const H = !(C1 * C2)
    ? h1 + h2
    : Math.abs(h1 - h2) <= 180
      ? (h1 + h2) / 2
      : (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2;
  const T =
    1 -
    0.17 * Math.cos((H - 30) * r) +
    0.24 * Math.cos(2 * H * r) +
    0.32 * Math.cos((3 * H + 6) * r) -
    0.2 * Math.cos((4 * H - 63) * r);
  const SL = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2);
  const SC = 1 + 0.045 * Cm;
  const SH = 1 + 0.015 * Cm * T;
  const RT =
    -2 *
    Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)) *
    Math.sin(60 * Math.exp(-(((H - 275) / 25) ** 2)) * r);
  const l = (L2 - L1) / SL;
  const c = (C2 - C1) / SC;
  const q = dH / SH;
  return Math.sqrt(l * l + c * c + q * q + RT * c * q);
}
/** Distance that mostly ignores light and shade, for deciding whether two patches are the same cloth. */
export const clothDist = (a: ArrayLike<number>, b: ArrayLike<number>, i = 0, j = 0) =>
  Math.hypot((a[i] - b[j]) * 0.45, a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]);

/** The few colours that make up a set of pixels, largest first. Folds and shadows of one cloth count as one colour. */
export function palette(
  lab: Float32Array,
  use: (i: number) => boolean,
  merge = 12,
  max = 6,
): Swatch[] {
  const bins = new Map<number, [number, number, number, number]>();
  let n = 0;
  for (let i = 0; i < lab.length / 3; i++) {
    if (use(i)) {
      const L = lab[i * 3];
      const a = lab[i * 3 + 1];
      const b = lab[i * 3 + 2];
      const k = (((L / 7) | 0) << 16) | ((((a + 128) / 6) | 0) << 8) | (((b + 128) / 6) | 0);
      let e = bins.get(k);
      if (!e) {
        bins.set(k, (e = [0, 0, 0, 0]));
      }
      e[0]++;
      e[1] += L;
      e[2] += a;
      e[3] += b;
      n++;
    }
  }
  const out: { lab: Lab; n: number }[] = [];
  for (const [c, L, a, b] of [...bins.values()].sort((x, y) => y[0] - x[0])) {
    const v: Lab = [L / c, a / c, b / c];
    let best: (typeof out)[0] | undefined;
    let d = merge;
    for (const o of out) {
      const q = clothDist(o.lab, v);
      if (q < d) {
        d = q;
        best = o;
      }
    }
    if (best) {
      const t = best.n + c;
      best.lab = best.lab.map((x, k) => (x * best.n + v[k] * c) / t) as Lab;
      best.n = t;
    } else {
      out.push({ lab: v, n: c });
    }
  }
  return out
    .sort((a, b) => b.n - a.n)
    .slice(0, max)
    .map(o => ({ lab: o.lab, share: o.n / Math.max(1, n) }));
}

/* ---------- names ---------- */
// Words people use for clothes. Greys, whites and blacks are decided by rule below, the rest by the nearest of these.
const NAMES: Record<string, string> = {
  cream: '#f1e4c4',
  oatmeal: '#d6c8b0',
  beige: '#cdb591',
  sand: '#c9ad82',
  stone: '#b5aa97',
  taupe: '#8b7b6c',
  camel: '#b98850',
  tan: '#c08a5a',
  khaki: '#978b64',
  brown: '#6d4a33',
  'dark brown': '#3e2a20',
  rust: '#a4482a',
  terracotta: '#bb6248',
  navy: '#1f2a48',
  'dark navy': '#161c2e',
  'royal blue': '#2348a8',
  blue: '#2f64b4',
  'mid blue': '#5a7ea9',
  'light blue': '#a9c4e0',
  'sky blue': '#7fb4e0',
  indigo: '#32406a',
  'slate blue': '#5b6c86',
  'grey blue': '#8797a8',
  petrol: '#1d4b5a',
  teal: '#1f7f80',
  turquoise: '#3dbcc0',
  'dark green': '#1e3a2b',
  green: '#2f8a4c',
  'bright green': '#3fc45c',
  'emerald green': '#0f9268',
  sage: '#9caa8c',
  mint: '#a9dcc3',
  olive: '#6d6a3b',
  'dark olive': '#43432b',
  lime: '#b4d03c',
  yellow: '#f2d23a',
  'pale yellow': '#f1e59b',
  mustard: '#c7962c',
  orange: '#e9762b',
  peach: '#f3bd9b',
  coral: '#ee7a66',
  red: '#c5252d',
  'bright red': '#e6332f',
  'dark red': '#8a1f26',
  burgundy: '#5c1a28',
  pink: '#ea86a8',
  'light pink': '#f2c6cf',
  'dusty pink': '#c9969a',
  'hot pink': '#e0317f',
  purple: '#6b3f91',
  'dark purple': '#3d2550',
  lilac: '#c3aedb',
  lavender: '#a9a0d2',
  plum: '#6a2f55',
};
const ANCHORS = Object.entries(NAMES).map(([name, hex]) => ({ name, lab: hexLab(hex) }));
export function colourName(c: string | Lab): string {
  const lab = typeof c === 'string' ? hexLab(c) : c;
  const [L, a, b] = lab;
  const C = Math.hypot(a, b);
  const warm = b > 0 && a > -4;
  // the darker a cloth is, the less its slight tint matters; near white the smallest tint is visible
  if (L < 20 && C < 5 + L * 0.12) {
    return 'black';
  }
  if (L < 13 && C < 9) {
    return 'black';
  }
  if (L >= 86 && C < 3.6) {
    return 'white';
  }
  if (L >= 82 && warm && C < 10) {
    return 'off-white';
  }
  if (C < (L > 60 ? 4.6 : L < 32 && b < 2 ? 8 : 5.6)) {
    return L < 38
      ? 'charcoal'
      : L < 52
        ? 'dark grey'
        : L < 70
          ? 'grey'
          : L < 86
            ? 'light grey'
            : 'white';
  }
  let best = ANCHORS[0];
  let d = Infinity;
  for (const x of ANCHORS) {
    const q = deltaE(lab, x.lab);
    if (q < d) {
      d = q;
      best = x;
    }
  }
  return best.name;
}

/* ---------- a garment ---------- */
export interface GarmentColour {
  hex: string;
  name: string;
  second?: { hex: string; name: string; share: number };
  pattern?: Pattern;
  metrics: Record<string, number>;
}
/** From a cut-out with a transparent background. */
export async function garmentColour(cut: Buffer): Promise<GarmentColour> {
  const W = 400;
  const {
    data: d,
    info: { height: H },
  } = await sharp(cut)
    .ensureAlpha()
    .resize({ width: W })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const n = W * H;
  const lab = toLab(d, n, 4);
  const solid = new Uint8Array(n);
  // stay a few pixels inside the outline: edges carry shadow and mixed colour
  for (let y = 4; y < H - 4; y++) {
    for (let x = 4; x < W - 4; x++) {
      const i = y * W + x;
      if (
        d[i * 4 + 3] > 250 &&
        d[(i - 4) * 4 + 3] > 250 &&
        d[(i + 4) * 4 + 3] > 250 &&
        d[(i - 4 * W) * 4 + 3] > 250 &&
        d[(i + 4 * W) * 4 + 3] > 250
      ) {
        solid[i] = 1;
      }
    }
  }
  const pal = palette(lab, i => !!solid[i], 11, 6);
  if (!pal.length) {
    return { hex: '#8a8d94', name: 'grey', metrics: {} };
  }
  /** Cloth looks like its lit parts, not its folds: take a brightness a little above the middle. */
  const lit = (s: Swatch): Lab => {
    const v: number[] = [];
    for (let i = 0; i < n; i += 2) {
      if (solid[i] && clothDist(lab, s.lab, i * 3) < 11) {
        v.push(lab[i * 3]);
      }
    }
    v.sort((a, b) => a - b);
    return [v[(v.length * 0.62) | 0] ?? s.lab[0], s.lab[1], s.lab[2]];
  };
  const main = lit(pal[0]);
  const other = pal
    .slice(1)
    .map(s => ({ s, lab: lit(s) }))
    .find(x => x.s.share > 0.12 && deltaE(x.lab, main) > 14);
  const { pattern, metrics } = findPattern(lab, solid, W, H, pal);
  return {
    hex: labHex(main),
    name: colourName(main),
    ...(other && {
      second: { hex: labHex(other.lab), name: colourName(other.lab), share: other.s.share },
    }),
    ...(pattern && { pattern }),
    metrics,
  };
}
/** Plain, stripe, check or print, and nothing when the picture does not make it clear (heavy knits and folds look like patterns). */
function findPattern(
  lab: Float32Array,
  solid: Uint8Array,
  W: number,
  H: number,
  pal: Swatch[],
): { pattern?: Pattern; metrics: Record<string, number> } {
  const T = 40;
  const N = T * T;
  const ANG = 12;
  const tiles: {
    one: number;
    two: number;
    flips: number;
    flips2: number;
    amp: number;
    chroma: number;
  }[] = [];
  const at = Array.from({ length: ANG }, (_, a) => {
    const c = Math.cos((a * Math.PI) / ANG);
    const s = Math.sin((a * Math.PI) / ANG);
    return Uint8Array.from(
      { length: N },
      (_, i) => Math.round(((i % T) - 19.5) * c + (((i / T) | 0) - 19.5) * s) + 28,
    );
  });
  for (let ty = 0; ty + T <= H; ty += T / 2) {
    for (let tx = 0; tx + T <= W; tx += T / 2) {
      let ok = 0;
      for (let y = 0; y < T; y += 3) {
        for (let x = 0; x < T; x += 3) {
          ok += solid[(ty + y) * W + tx + x];
        }
      }
      if (ok < 14 * 14 * 0.98) {
        continue;
      }
      // take the slow change of light (a plane) out, then see how much of what is left runs in one direction
      const v = new Float32Array(N * 3);
      let all = 0;
      let ch = 0;
      for (let k = 0; k < 3; k++) {
        let m = 0;
        let gx = 0;
        let gy = 0;
        const q = ((N - 1) / 12) * N;
        for (let i = 0; i < N; i++) {
          const z = lab[((ty + ((i / T) | 0)) * W + tx + (i % T)) * 3 + k];
          m += z;
          gx += z * ((i % T) - 19.5);
          gy += z * (((i / T) | 0) - 19.5);
        }
        m /= N;
        gx /= q;
        gy /= q;
        for (let i = 0; i < N; i++) {
          const z =
            lab[((ty + ((i / T) | 0)) * W + tx + (i % T)) * 3 + k] -
            m -
            gx * ((i % T) - 19.5) -
            gy * (((i / T) | 0) - 19.5);
          v[i * 3 + k] = z;
          all += z * z;
          if (k) {
            ch += z * z;
          }
        }
      }
      const dir = at.map(bin => {
        const s = new Float32Array(57 * 3);
        const n = new Uint16Array(57);
        for (let i = 0; i < N; i++) {
          const b = bin[i];
          n[b]++;
          for (let k = 0; k < 3; k++) {
            s[b * 3 + k] += v[i * 3 + k];
          }
        }
        let e = 0;
        let flips = 0;
        let was = 0;
        const lim = Math.sqrt(all / N) * 0.3;
        for (let b = 0; b < 57; b++) {
          if (n[b]) {
            for (let k = 0; k < 3; k++) {
              e += s[b * 3 + k] ** 2 / n[b];
            }
            const z = s[b * 3] / n[b];
            const g = n[b] > 12 && Math.abs(z) > lim ? Math.sign(z) : 0;
            if (g && was && g !== was) {
              flips++;
            }
            if (g) {
              was = g;
            }
          }
        }
        return { e: e / all, flips };
      });
      let a = 0;
      for (let i = 1; i < ANG; i++) {
        if (dir[i].e > dir[a].e) {
          a = i;
        }
      }
      const b = dir[(a + ANG / 2) % ANG];
      tiles.push({
        one: dir[a].e,
        two: b.e,
        flips: dir[a].flips,
        flips2: b.flips,
        amp: Math.sqrt(all / N),
        chroma: Math.sqrt(ch / N),
      });
    }
  }
  const med = (f: (t: (typeof tiles)[0]) => number) =>
    tiles.map(f).sort((a, b) => a - b)[tiles.length >> 1] ?? 0;
  const share = (f: (t: (typeof tiles)[0]) => boolean) =>
    tiles.filter(f).length / Math.max(1, tiles.length);
  const metrics = {
    tiles: tiles.length,
    amp: med(t => t.amp),
    chroma: med(t => t.chroma),
    one: med(t => t.one),
    two: med(t => t.two),
    flips: med(t => t.flips),
    flips2: med(t => t.flips2),
    busy: share(t => t.amp > 11),
    lines: share(t => t.amp > 5 && t.one > 0.5 && t.two < 0.25 && t.flips >= 3),
    grid: share(
      t => t.amp > 5 && t.two > 0.15 && t.one + t.two > 0.5 && t.flips >= 2 && t.flips2 >= 2,
    ),
    main: pal[0].share,
    kinds: pal.filter(s => s.share > 0.05).length,
  };
  const m = metrics;
  if (m.tiles < 20) {
    return { metrics };
  }
  if (m.lines > 0.45 && m.flips >= 4 && m.amp > 8 && m.two < 0.06 && m.main < 0.82 && m.kinds > 1) {
    return { pattern: 'stripe', metrics };
  }
  if (m.grid > 0.5 && m.amp > 6 && m.flips >= 3) {
    return { pattern: 'check', metrics };
  }
  if (
    m.busy > 0.9 &&
    m.amp > 12 &&
    m.grid < 0.3 &&
    ((m.kinds > 3 && m.one < 0.47 && m.chroma > 9) || (m.kinds > 1 && m.one < 0.25))
  ) {
    return { pattern: 'print', metrics };
  }
  if (m.amp < 3.3 && m.busy < 0.1 && m.main > 0.9 && m.kinds === 1) {
    return { pattern: 'plain', metrics };
  }
  return { metrics };
}
