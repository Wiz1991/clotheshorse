// Photo checks and barcode reading. Plain image maths on a small copy of the picture: no AI, no server, an answer in well under a second.
// The maths (everything up to "browser side") takes raw pixels, so it can be tested without a browser.
import type { CheckResult, PhotoCheck } from '../../../shared/types.ts';
export type ShotKind = 'front' | 'back' | 'texture' | 'label';
export interface Px { data: Uint8ClampedArray | Uint8Array; width: number; height: number }
export type Look = PhotoCheck & { /** where the garment is, 0 to 1: left, top, right, bottom */ box?: [number, number, number, number] };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Half the size, averaging four pixels into one. Averaging also takes out most sensor noise. */
export function half(p: Px): Px {
  const w = p.width >> 1, h = p.height >> 1, s = p.data, W = p.width * 4, o = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0, i = y * 2 * W, j = y * w * 4; x < w; x++, i += 8, j += 4) { for (let k = 0; k < 3; k++) o[j + k] = (s[i + k] + s[i + k + 4] + s[i + k + W] + s[i + k + W + 4] + 2) >> 2; o[j + 3] = 255; }
  return { data: o, width: w, height: h };
}
interface Grey { g: Float32Array; w: number; h: number }
function grey(p: Px): Grey { const n = p.width * p.height, g = new Float32Array(n), d = p.data; for (let i = 0, j = 0; j < n; i += 4, j++) g[j] = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; return { g, w: p.width, h: p.height }; }
type Box = [number, number, number, number];

/**
 * Sharpness from edge width: at each strong edge, how much of the whole step happens within two pixels?
 * About 1 for a crisp edge, .25 for a smear. Unlike "how much detail is there", this reads the same for plain black cloth as for a white shirt.
 * Across and down are measured apart and the worse one counts, because a moving hand blurs in one direction only.
 */
export function crisp({ g, w, h }: Grey, [x0, y0, x1, y1]: Box): { sharp: number; edges: number; gap: number; pairs: number } {
  const R = 4, out: number[] = []; let edges = 0, gaps: number[] = [];
  for (const [step, a0, a1, b0, b1] of [[1, y0, y1, x0, x1], [w, x0, x1, y0, y1]] as const) {
    const cross = step === 1 ? w : 1, hist = new Uint32Array(26 * 50); let n = 0;
    for (let a = Math.max(0, a0); a < Math.min(step === 1 ? h : w, a1); a++) {
      let was = -1;
      for (let b = Math.max(R + 1, b0), e = Math.min((step === 1 ? w : h) - R - 1, b1), i = a * cross + b * step; b < e; b++, i += step) {
        const d = Math.abs(g[i + step] - g[i - step]); if (d < 5) continue;
        if (d < Math.abs(g[i] - g[i - 2 * step]) || d <= Math.abs(g[i + 2 * step] - g[i])) continue; // only the steepest point of each edge
        let lo = 255, hi = 0; for (let k = -R; k <= R; k++) { const v = g[i + k * step]; if (v < lo) lo = v; if (v > hi) hi = v; }
        const r = hi - lo; if (r < 14) continue; hist[Math.min(25, r / 10 | 0) * 50 + Math.min(49, d / r * 50 | 0)]++; n++;
        if (r > 45 && step === 1) { if (was >= 0 && b - was < 60 && gaps.length < 4e4) gaps.push(b - was); was = b; }
      }
    }
    edges += n; if (n < 60) continue;
    // the strongest edges only, then the crisp quarter of those: folds and shadows are soft in a perfect photo too
    const want = Math.max(60, n * .12), bins = new Uint32Array(50); let got = 0;
    for (let r = 25; r >= 0 && got < want; r--) for (let k = 0; k < 50; k++) { bins[k] += hist[r * 50 + k]; got += hist[r * 50 + k]; }
    let c = 0; for (let k = 49; k >= 0; k--) { c += bins[k]; if (c >= got * .25) { out.push((k + .5) / 50); break; } }
  }
  gaps.sort((p, q) => p - q);
  return { sharp: out.length ? Math.min(...out) : 0, edges, gap: gaps[gaps.length >> 1] ?? 0, pairs: gaps.length };
}

/**
 * Is there weave or knit, or only smooth colour? The contrast of thread-sized structures in % of the local brightness.
 * It measures how much neighbouring points agree after folds and shading are taken out: threads do, sensor noise does not.
 */
export function weave(p: Px): { any: number; thread: number } {
  const at = (q: Px, R: number) => {
    const { g, w, h } = grey(q), sum = new Float64Array((w + 1) * (h + 1)), hp = new Float32Array(w * h); let mean = 0, c = 0, n = 0;
    for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) { row += g[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; }
    for (let y = R; y < h - R; y++) for (let x = R; x < w - R; x++) { const a = (y - R) * (w + 1), b = (y + R + 1) * (w + 1); hp[y * w + x] = clamp(g[y * w + x] - (sum[b + x + R + 1] - sum[b + x - R] - sum[a + x + R + 1] + sum[a + x - R]) / (2 * R + 1) ** 2, -40, 40); mean += g[y * w + x]; }
    for (let y = R; y < h - R - 1; y++) for (let x = R; x < w - R - 1; x++) { const i = y * w + x; c += hp[i] * (hp[i + 1] + hp[i + w]) / 2; n++; }
    return Math.sqrt(Math.max(0, c / n - .3)) / (mean / n + 12) * 100;
  };
  const a = half(half(p)), thread = at(a, 2); return { any: Math.max(thread, at(a, 4), at(half(a), 4)), thread };
}

/* ---- finding the garment ---- */
const lin = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; lin[i] = v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }
export function lab(r: number, g: number, b: number): [number, number, number] {
  const R = lin[r], G = lin[g], B = lin[b], f = (v: number) => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  const y = f(R * .2126 + G * .7152 + B * .0722); return [116 * y - 16, 500 * (f((R * .4124 + G * .3576 + B * .1805) / .95047) - y), 200 * (y - f((R * .0193 + G * .1192 + B * .9505) / 1.08883))];
}
export interface Found { mask: Uint8Array; w: number; h: number; box: Box; share: number; bg: [number, number, number]; /** how much of the rim is plain background */ plain: number; /** how much of the rest is one other colour: high for a garment that runs out of the picture, low for clutter */ same: number; sides: string[]; centre: number; /** how much of its own box it fills; a ragged shape means the ground has the same colour */ solid: number }
/** Grows inwards from the edges of the picture through similar colour. What is left in the middle is the garment. */
export function find(p: Px): Found {
  const w = p.width, h = p.height, N = w * h, L = new Float32Array(N * 3), d = p.data, m = Math.max(2, Math.round(Math.min(w, h) * .025));
  for (let i = 0; i < N; i++) L.set(lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]), i * 3);
  const rim: number[] = []; for (let x = 0; x < w; x += 2) for (let y = 0; y < m; y += 2) rim.push(y * w + x, (h - 1 - y) * w + x); for (let y = 0; y < h; y += 2) for (let x = 0; x < m; x += 2) rim.push(y * w + x, y * w + w - 1 - x);
  const med = (k: number) => { const a = rim.map(i => L[i * 3 + k]).sort((x, y) => x - y); return a[a.length >> 1]; }, bg: Found['bg'] = [med(0), med(1), med(2)];
  const dist = (i: number) => Math.hypot((L[i * 3] - bg[0]) * .7, L[i * 3 + 1] - bg[1], L[i * 3 + 2] - bg[2]), far = rim.map(dist).sort((a, b) => a - b);
  const tol = clamp(far[Math.floor(far.length * .45)] * 2.6, 8, 18), plain = far.filter(v => v < tol).length / far.length;
  const odd = rim.filter(i => dist(i) >= tol), oddMid = [0, 1, 2].map(k => { const a = odd.map(i => L[i * 3 + k]).sort((x, y) => x - y); return a[a.length >> 1] ?? 0; }), same = odd.length ? odd.filter(i => Math.hypot((L[i * 3] - oddMid[0]) * .7, L[i * 3 + 1] - oddMid[1], L[i * 3 + 2] - oddMid[2]) < 14).length / odd.length : 1;
  const out = new Uint8Array(N), q: number[] = [], push = (i: number) => { if (!out[i] && dist(i) < tol) { out[i] = 1; q.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (q.length) {
    const i = q.pop()!, x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && !out[j] && dist(j) < tol && Math.hypot(L[i * 3] - L[j * 3], L[i * 3 + 1] - L[j * 3 + 1], L[i * 3 + 2] - L[j * 3 + 2]) < 9) { out[j] = 1; q.push(j); }
  }
  // keep the largest solid piece, and others nearly as big: shoes and gloves come in twos
  const id = new Int32Array(N), size = [0]; let best = 0;
  for (let i = 0; i < N; i++) if (!out[i] && !id[i]) {
    const k = size.length, st = [i]; size.push(0); id[i] = k;
    while (st.length) { const c = st.pop()!, x = c % w; size[k]++; for (const j of [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) if (j >= 0 && j < N && !out[j] && !id[j]) { id[j] = k; st.push(j); } }
    if (size[k] > size[best]) best = k;
  }
  const mask = new Uint8Array(N), on = [0, 0, 0, 0]; let area = 0, mid = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; const near = 2;
  if (best) for (let i = 0; i < N; i++) if (id[i] && size[id[i]] > size[best] * .3) {
    const x = i % w, y = i / w | 0; mask[i] = 1; area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (x === near) on[0]++; if (x === w - 1 - near) on[1]++; if (y === near) on[2]++; if (y === h - 1 - near) on[3]++;
    if (x > w * .4 && x < w * .6 && y > h * .4 && y < h * .6) mid++;
  }
  const sides = ['left', 'right', 'top', 'bottom'].filter((_, k) => on[k] > (k < 2 ? h : w) * .025);
  return { mask, w, h, box: [x0, y0, x1, y1], share: area / N, solid: area / Math.max(1, (x1 - x0) * (y1 - y0)), bg, plain, same, sides, centre: mid / Math.max(1, Math.floor(w * .2) * Math.floor(h * .2)) };
}
/** The colour there is most of, ignoring highlights and shadows. */
export function mainColour(p: Px, m?: Pick<Found, 'mask'> | null): string {
  const d = p.data, bins = new Map<number, number[]>(), n = p.width * p.height;
  for (let i = 0; i < n; i += 3) { if (m && !m.mask[i]) continue; const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], k = (r >> 4) << 8 | (g >> 4) << 4 | b >> 4, e = bins.get(k) ?? [0, 0, 0, 0]; e[0]++; e[1] += r; e[2] += g; e[3] += b; bins.set(k, e); }
  const e = [...bins.values()].sort((a, b) => b[0] - a[0]).slice(0, 5).reduce((a, x) => a.map((v, i) => v + x[i]), [0, 0, 0, 0]);
  return '#' + [1, 2, 3].map(i => Math.round(e[i] / Math.max(1, e[0])).toString(16).padStart(2, '0')).join('');
}

/* ---- the verdict ---- */
/** Below this, edges are smeared over so many pixels that the wardrobe picture would look soft. */
export const SHARP = .44, WEAVE = 1.3, THREAD = .7;
/** `p` is the picture at about 2000 px on its long side, `close` the middle of it at full size (for cloth), `full` the size it was taken at. */
export function judge(p: Px, kind: ShotKind, full: { w: number; h: number }, close?: Px): Look {
  const res: CheckResult[] = [], add = (id: CheckResult['id'], state: CheckResult['state'], label: string, tip?: string) => res.push({ id, state, label, ...(tip && { tip }) });
  const whole = kind === 'front' || kind === 'back', mid = Math.max(p.width, p.height) > 1300 ? half(p) : p, small = Math.max(mid.width, mid.height) > 640 ? half(mid) : mid;
  const f = whole ? find(small) : null, W = small.width, H = small.height, d = small.data, lost = !f || f.share < .008, hidden = !!f && !lost && (f.plain < .5 || f.plain < .85 && f.same < .6 || f.solid < .26), inside = !!f && !lost && !hidden;
  // brightness, of the whole picture and of the garment
  const all = new Uint32Array(256), own = new Uint32Array(256); let n = 0, k = 0, clip = 0, sum = 0;
  for (let i = 0; i < W * H; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], v = Math.round(.299 * r + .587 * g + .114 * b), x = i % W, y = i / W | 0; all[v]++; n++; sum += v; if (inside ? f!.mask[i] : x > W * .15 && x < W * .85 && y > H * .15 && y < H * .85) { own[v]++; k++; const hi = Math.max(r, g, b); if (hi >= 253 && r + g + b - hi - Math.min(r, g, b) >= 238) clip++; } }
  const pct = (a: Uint32Array, t: number, q: number) => { let c = 0; for (let i = 0; i < 256; i++) { c += a[i]; if (c >= t * q) return i; } return 255; };
  const mean = sum / n, top = pct(all, n, .95), glare = clip / Math.max(1, k), cloth = pct(own, k, .9);
  const dark = kind === 'texture' ? top < 46 : top < 72 || top < 105 && mean < 40; // black cloth can fill a good close-up
  if (dark) add('light', 'bad', 'Too dark', 'Move next to a window or turn the lights on.');
  else if (glare > (whole ? .08 : .3)) add('light', 'bad', 'Too bright, the detail is gone', 'Move out of direct sun and turn the flash off.');
  else if (kind === 'texture' ? top < 60 : top < 118 && mean < 72) add('light', 'warn', 'A bit dark', 'More light shows the true colour.');
  else if (inside && cloth < 26) add('light', 'warn', 'The dark cloth shows no detail', 'Put it nearer to a window.');
  else if (glare > (whole ? .03 : .15) && kind !== 'label') add('light', 'warn', 'A bit bright', 'A step away from the window keeps the pale parts.');
  else add('light', 'ok', 'Light is good');

  // sharpness, on the garment
  const kx = mid.width / W, grown: Box = inside ? [(f!.box[0] - 4) * kx, (f!.box[1] - 4) * kx, (f!.box[2] + 4) * kx, (f!.box[3] + 4) * kx].map(Math.round) as Box : [.12, .12, .88, .88].map((v, i) => Math.round(v * (i % 2 ? mid.height : mid.width))) as Box;
  const c = crisp(grey(mid), grown), threads = kind === 'texture' ? weave(close ?? p) : null; let sharp = c.sharp;
  if (kind === 'texture') {
    if (close) sharp = Math.max(sharp, crisp(grey(half(close)), [0, 0, close.width, close.height]).sharp);
    if (threads!.any >= WEAVE && threads!.thread >= THREAD) add('weave', 'ok', 'The weave shows clearly'); else if (!dark) add('weave', 'bad', 'The weave does not show', 'One hand away, light from the side, hold still.');
  } else if (kind === 'label') {
    const text = c.pairs / (mid.width * mid.height) * 1000, gap = c.gap * full.w / mid.width;
    if (sharp < SHARP && text > .05) add('read', 'bad', 'The text is blurred', 'Tap the label on the screen to focus, hold still.');
    else if (text < 1.6) { if (!dark) add('read', 'warn', 'No text to read here', 'Fill the picture with the label, text side up.'); }
    else if (gap && gap < 5) add('read', 'warn', 'The text is very small', 'Go closer until the label fills the picture.');
    else add('read', 'ok', 'The text is sharp enough to read');
  } else if (c.edges < 150) { if (!dark) add('sharp', 'warn', 'Hard to tell if it is sharp', 'Look at it yourself, or take it in better light.'); }
  else if (sharp < SHARP) add('sharp', 'bad', 'Blurred', 'Hold still, tap the garment to focus, take it again.');
  else add('sharp', 'ok', 'Sharp');

  if (f) {
    const fill = f.centre < .1 && f.sides.length > 1;
    if (dark && (lost || hidden)) { /* one thing at a time: light first */ }
    else if (lost) add('frame', 'warn', 'The garment is hard to find', 'Lay it on a plain sheet in a different colour.');
    else if (fill && f.plain >= .5) add('frame', 'bad', 'Not all of it is in the picture', 'Step back until there is space all round it.');
    else if (hidden) add('frame', 'warn', 'Hard to tell from the background', 'Lay it on a plain sheet in a different colour, with space all round.');
    else if (f.sides.length) add('frame', 'bad', f.sides.length > 1 ? 'Cut off at the edges' : `Cut off at the ${f.sides[0]}`, 'Step back until all of it is in the picture.');
    else if (f.share < .07) add('frame', 'warn', 'Small in the picture', 'Go closer until it nearly fills the picture.');
    else add('frame', 'ok', 'All of it is in the picture');
    const [bL, bA, bB] = f.bg, chroma = Math.hypot(bA, bB);
    // colour of the light can only be judged on something that ought to be white or grey
    if (inside && bL > 60) { if (chroma > 12) add('cast', 'warn', Math.abs(bA) > Math.abs(bB) ? bA > 0 ? 'Pinkish light' : 'Greenish light' : bB > 0 ? 'Yellowish light' : 'Bluish light', 'Daylight with the lamps off gives the true colour. Fine if the sheet has that colour itself.'); else add('cast', 'ok', 'Colours look true'); }
  }
  if (Math.min(full.w, full.h) < 600) add('size', 'warn', 'A small picture', 'The original from the camera shows more.');
  const box = inside ? [f!.box[0] / W, f!.box[1] / H, f!.box[2] / W, f!.box[3] / H] as Look['box'] : undefined;
  return { ok: !res.some(r => r.state === 'bad'), results: res, colour: mainColour(small, inside ? f : null), metrics: { sharp, edges: c.edges, fine: threads?.any ?? 0, thread: threads?.thread ?? 0, mean, top, glare, cloth, gap: c.gap, share: f?.share ?? 0, plain: f?.plain ?? 0, same: f?.same ?? 0, solid: f?.solid ?? 0, pairs: c.pairs, centre: f?.centre ?? 0, sides: f?.sides.length ?? 0, w: full.w, h: full.h }, ...(box && { box }) };
}
/** The one thing to do, worst first. */
export const advice = (c?: Pick<PhotoCheck, 'results'>) => c?.results.find(r => r.state === 'bad') ?? c?.results.find(r => r.state === 'warn');

/* ---- browser side ---- */
export class BadPicture extends Error {}
export async function open(src: Blob): Promise<HTMLImageElement> {
  const u = URL.createObjectURL(src), i = new Image(); i.src = u;
  try { await i.decode(); return i; } catch { throw new BadPicture(/hei[cf]/i.test(src.type + (src as File).name) ? 'This browser cannot open HEIC pictures. Add it from the iPhone itself, or save it as JPEG first.' : 'That file is not a picture this app can open. JPEG, PNG and WebP work.'); } finally { setTimeout(() => URL.revokeObjectURL(u), 2e4); }
}
function draw(img: HTMLImageElement, max: number, crop?: { x: number; y: number; w: number; h: number }) {
  const s = crop ?? { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }, k = Math.min(1, max / Math.max(s.w, s.h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(s.w * k)); c.height = Math.max(1, Math.round(s.h * k));
  const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, s.x, s.y, s.w, s.h, 0, 0, c.width, c.height); return c;
}
const pixels = (c: HTMLCanvasElement): Px => c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);
/** iOS keeps canvas memory until told otherwise, which matters with forty photos. */
const free = (c: HTMLCanvasElement) => { c.width = c.height = 0; };
const blob = (c: HTMLCanvasElement, q: number) => new Promise<Blob>((ok, no) => c.toBlob(b => { free(c); b ? ok(b) : no(new BadPicture('This picture could not be saved. Try another one.')); }, 'image/jpeg', q));
/** Check a picture and make the small copy that is shown while it uploads. */
export async function look(file: Blob, kind: ShotKind): Promise<{ check: Look; thumb: Blob }> {
  const img = await open(file), w = img.naturalWidth, h = img.naturalHeight, c = draw(img, 2000), p = pixels(c); let close: Px | undefined;
  if (kind === 'texture') { const s = Math.min(1200, w, h), k = draw(img, s, { x: (w - s) / 2, y: (h - s) / 2, w: s, h: s }); close = pixels(k); free(k); }
  const check = judge(p, kind, { w, h }, close); free(c); return { check, thumb: await blob(draw(img, 720), .82) };
}
const FINE = ['image/jpeg', 'image/png', 'image/webp'];
/** A copy that is quick to send, for a look at it only. */
export const smaller = async (file: Blob, max = 1400) => blob(draw(await open(file), max), .88);
/** The original as it is when the server can take it, otherwise a JPEG of it. */
export async function forUpload(file: Blob): Promise<Blob> { return FINE.includes(file.type) && file.size < 24e6 ? file : blob(draw(await open(file), 4000), .93); }

/* ---- codes on tags ---- */
export interface Code { text: string; format: string }
declare const BarcodeDetector: { new(o?: { formats?: string[] }): { detect: (c: CanvasImageSource) => Promise<{ rawValue: string; format: string }[]> }; getSupportedFormats?: () => Promise<string[]> };
let reader: Promise<typeof import('zxing-wasm/reader')> | null = null;
const zxing = () => reader ??= Promise.all([import('zxing-wasm/reader'), import('zxing-wasm/reader/zxing_reader.wasm?url')]).then(([z, u]) => { z.prepareZXingModule({ overrides: { locateFile: (f: string, dir: string) => f.endsWith('.wasm') ? u.default : dir + f } }); return z; }).catch(e => { reader = null; throw e; });
/** Barcode or QR code on a photo of a tag. The browser's own reader first where there is one, then ZXing. Null when there is none. */
export async function readCode(file: Blob): Promise<Code | null> {
  const img = await open(file), w = img.naturalWidth, h = img.naturalHeight, whole = draw(img, 1800);
  // a small code in a big photo needs the middle at full size
  const views = [whole, ...(Math.max(w, h) > 2400 ? [draw(img, 1800, { x: w * .2, y: h * .2, w: w * .6, h: h * .6 })] : [])];
  try {
    if ('BarcodeDetector' in globalThis) for (const c of views) try { const r = (await new BarcodeDetector().detect(c)).find(x => x.rawValue); if (r) return { text: r.rawValue, format: r.format }; } catch { break; }
    const z = await zxing(); for (const c of views) { const r = (await z.readBarcodes(pixels(c) as ImageData, { tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true, maxNumberOfSymbols: 4 })).find(x => x.isValid && x.text); if (r) return { text: r.text, format: r.format }; }
    return null;
  } finally { views.forEach(free); }
}
