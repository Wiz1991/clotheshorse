// Finding a standing person in a small copy of a picture, by plain image maths. The server checks finished photos with it, the camera screen the live picture, so both mean the same.
export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
  area: number;
}
/** Box around the subject, ignoring stray specks. */
export function boundsOf(m: Uint8Array, w: number, h: number): Bounds | null {
  const cols = new Int32Array(w);
  const rows = new Int32Array(h);
  let area = 0;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      if (m[i]) {
        cols[x]++;
        rows[y]++;
        area++;
      }
    }
  }
  const cx = Math.max(1, h * 0.004);
  const cy = Math.max(1, w * 0.004);
  const x0 = cols.findIndex(v => v > cx);
  const x1 = cols.findLastIndex(v => v > cx);
  const y0 = rows.findIndex(v => v > cy);
  const y1 = rows.findLastIndex(v => v > cy);
  return x0 < 0 || y0 < 0 || area < w * h * 0.004
    ? null
    : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, area };
}
/** `nobody`: a calm picture with nothing of a person's size in it. `busy`: the background is too lively to say anything, which is no fault. */
export type Seen = { k: 'person'; m: Uint8Array; b: Bounds } | { k: 'nobody' | 'busy' };
/** The person against a calm background: each row is compared with its own two ends, so a floor or a shaded wall does not count, and with those of the rows next to it, so the edge of a skirting board does not either when the phone is a little crooked. Takes RGBA, about 320 high. */
export function standing(d: ArrayLike<number>, w: number, h: number): Seen {
  const m = new Uint8Array(w * h);
  const e = Math.max(2, Math.round(w * 0.03));
  const L = new Float32Array(h * 3);
  const R = new Float32Array(h * 3);
  for (let y = 0; y < h; y++) {
    for (let k = 0; k < 3; k++) {
      for (let x = 0; x < e; x++) {
        L[y * 3 + k] += d[(y * w + x) * 4 + k] / e;
        R[y * 3 + k] += d[(y * w + w - 1 - x) * 4 + k] / e;
      }
    }
  }
  const like = (i: number, r: number, t: number) => {
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[i + k] - L[r + k] * (1 - t) - R[r + k] * t) > 20) {
        return false;
      }
    }
    return true;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const t = x / w;
      let same = false;
      for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1) && !same; v++) {
        same = like(i, v * 3, t) || like(i, v * 3, 0) || like(i, v * 3, 1);
      }
      m[y * w + x] = same ? 0 : 1;
    }
  }
  const b = boundsOf(m, w, h);
  const share = b ? b.area / (w * h) : 0;
  if (!b || share < 0.04) {
    return { k: 'nobody' };
  }
  if (share > 0.62 || b.w > w * 0.92) {
    return { k: 'busy' };
  }
  return b.h < h * 0.2 ? { k: 'nobody' } : { k: 'person', m, b };
}
/** What can be wrong with a photo of a person. */
export const FAULTS = [
  'small',
  'upright',
  'dark',
  'bright',
  'blur',
  'nobody',
  'far',
  'head',
  'feet',
] as const;
export type Fault = (typeof FAULTS)[number];
