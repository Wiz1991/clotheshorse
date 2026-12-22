// Clothes on a body, drawn to scale from centimetres. It shows size honestly, which generated try-on pictures do not.
// All shapes are in centimetres with y going up from the floor; one group flips them for the screen.
// The markup only ever contains numbers, checked #rrggbb colours and the fixed words below, never text from an item.
import type { Body, GarmentFit, GarmentType, Item } from '../../../shared/types.ts';
import { slot, type FitRow } from '../../../shared/logic.ts';
import { lum, shade, tile } from './art.ts';

type P = [x: number, y: number, corner?: 0 | 1];
export type Unit = 'cm' | 'in';
export type FullBody = Required<Omit<Body, 'refs'>>;
type Fit = Required<GarmentFit>;
const r = (n: number) => String(Math.round(n * 100) / 100);
const hexOf = (h: string | undefined, d = '#8a8d94') => /^#[0-9a-f]{6}$/i.test(h ?? '') ? h! : d;
const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A soft line through points; a point marked 1 is a sharp corner. */
function path(pts: P[], close = true): string {
  const n = pts.length, at = (i: number) => pts[close ? (i + n) % n : clamp(i, 0, n - 1)];
  const dir = (i: number): [number, number] => { const [a, b] = [at(i - 1), at(i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return at(i)[2] ? [0, 0] : [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const a = at(i), b = at(i + 1), h = Math.hypot(b[0] - a[0], b[1] - a[1]) * .36, u = dir(i), v = dir(i + 1);
    d += a[2] && b[2] ? `L${r(b[0])} ${r(b[1])}` : `C${r(a[0] + u[0] * h)} ${r(a[1] + u[1] * h)} ${r(b[0] - v[0] * h)} ${r(b[1] - v[1] * h)} ${r(b[0])} ${r(b[1])}`;
  }
  return d + (close ? 'Z' : '');
}
const flip = (pts: P[]): P[] => pts.map(([x, y, c]) => [-x, y, c]);
/** Close a right half (centre top to centre bottom) into a whole shape. */
const whole = (half: P[]) => path([...half, ...flip(half).reverse().filter(p => p[0] !== 0)]);
const both = (s: string) => `${s}<g transform="scale(-1 1)">${s}</g>`;
const line = (pts: P[], w = .35, o = .4, col = '#000', dash = '') => `<path d="${path(pts, false)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round"${dash && ` stroke-dasharray="${dash}"`}/>`;
const patch = (pts: P[], fill: string, o = .3) => `<path d="${path(pts)}" fill="${fill}" stroke="#000" stroke-opacity="${o}" stroke-width=".3"/>`;
const dot = (x: number, y: number, s: number, fill: string) => `<circle cx="${r(x)}" cy="${r(y)}" r="${s}" fill="${fill}" stroke="#000" stroke-opacity=".4" stroke-width=".2"/>`;

/* ---------- the body ---------- */
/** Fill in what has not been measured, in proportion to what has. */
export function fullBody(b: Body = {}, dept: 'men' | 'women' | 'any' = 'any'): FullBody {
  const [H, C, W, P, S, A, I] = dept === 'women' ? [166, 91, 75, 100, 39, 57.5, 76] : dept === 'men' ? [178, 98, 84, 99, 45, 63, 81] : [172, 95, 80, 100, 42, 60, 78];
  const g = ([[b.chest, C], [b.waist, W], [b.hip, P]] as const).filter(x => x[0]).map(x => x[0]! / x[1]), k = g.length ? g.reduce((a, x) => a + x, 0) / g.length : 1, h = (b.height ?? H) / H;
  return { height: b.height ?? H, chest: b.chest ?? Math.round(C * k), waist: b.waist ?? Math.round(W * k), hip: b.hip ?? Math.round(P * k), shoulder: b.shoulder ?? S * h * (1 + (k - 1) * .4), arm: b.arm ?? A * h, inseam: b.inseam ?? I * h };
}
function marks(b: FullBody) {
  const H = b.height, crotch = b.inseam, sh = Math.max(H * .818, crotch + 42), up = (t: number) => mix(crotch, sh, t);
  const m = { H, crotch, sh, neck: sh + H * .024, chin: H * .872, pit: up(.8), chest: up(.73), waist: up(.475), hip: up(.11), knee: H * .283, ankle: H * .046, wc: b.chest * .163, ww: b.waist * .171, wh: b.hip * .176, nw: clamp(b.chest * .061, 5, 7.6), S: b.shoulder / 2, A: b.arm };
  const s = (b.hip / 99) ** .6, bic = b.chest * .05, elb = b.chest * .042, wri = Math.min(3.3, b.chest * .029), jx = m.S - 4, jy = sh - 1;
  const need = Math.max((m.wc + 1.2 + elb - jx) / (.42 * b.arm), (m.wh + 3 + wri - jx) / b.arm), ang = Math.asin(clamp(need, .15, .45));
  return { ...m, bic, elb, wri,
    /** Half the width of the torso, seen from the front, at a height. */
    half: (y: number) => { const at: P[] = [[m.wc * .98, m.pit], [m.wc, m.chest], [m.ww, m.waist], [m.wh, m.hip], [m.wh * .985, m.crotch]]; if (y >= at[0][1]) return at[0][0]; for (let i = 1; i < at.length; i++) if (y >= at[i][1]) { const t = (at[i - 1][1] - y) / (at[i - 1][1] - at[i][1]); return mix(at[i - 1][0], at[i][0], t * t * (3 - 2 * t)); } return at[4][0]; },
    /** Centre and half width of one leg at a height. */
    leg: (y: number) => { const at: [number, number, number][] = [[m.wh * .5, m.wh * .475, m.crotch - 3], [9.2 * s, 6 * s, m.knee + 5], [9.3 * s, 5.4 * s, m.knee - 3], [9.8 * s, 5.8 * s, H * .2], [10 * s, 3.6, m.ankle]]; if (y >= at[0][2]) return { c: at[0][0], w: at[0][1] }; for (let i = 1; i < 5; i++) if (y >= at[i][2]) { const t = (at[i - 1][2] - y) / (at[i - 1][2] - at[i][2]); return { c: mix(at[i - 1][0], at[i][0], t), w: mix(at[i - 1][1], at[i][1], t) }; } return { c: at[4][0], w: at[4][1] }; },
    /** A point along the arm: distance from the shoulder, and how far to the outside. */
    arm: (l: number, off = 0, c?: 0 | 1): P => [jx + Math.sin(ang) * l + Math.cos(ang) * off, jy - Math.cos(ang) * l + Math.sin(ang) * off, c] };
}
type Marks = ReturnType<typeof marks>;
function bodyHalf(m: Marks): P[] {
  const { A, bic, elb, wri, nw } = m, k = m.leg(m.knee), c = m.leg(m.H * .2), a = m.leg(m.ankle), t = m.leg(m.crotch - 14);
  return [[0, m.chin + 3], [nw * .94, m.chin + 2.5], [nw * .96, m.neck + 2], [nw * 1.9, m.sh + 2.6], [m.S - 3, m.sh + .5], m.arm(6, bic - .2), m.arm(A * .28, bic), m.arm(A * .52, elb), m.arm(A * .68, elb), m.arm(A - 1, wri), m.arm(A + 5, 3.9), m.arm(A + 11, 3.3), m.arm(A + 17.5, 1.2), m.arm(A + 18, -.8), m.arm(A + 12, -2.6), m.arm(A + 8, -4.4), m.arm(A + 3, -3.4), m.arm(A - 1, -wri), m.arm(A * .7, -elb * .98), m.arm(A * .46, -elb),
    [m.wc + .5, m.pit - 1, 1], [m.wc, m.chest - 1], [m.half((m.chest + m.waist) / 2), (m.chest + m.waist) / 2], [m.ww, m.waist], [m.half((m.hip + m.waist) / 2) + .3, (m.hip + m.waist) / 2], [m.wh, m.hip], [t.c + t.w + .8, m.crotch - 14], [k.c + k.w, m.knee], [c.c + c.w, m.H * .2], [a.c + a.w, m.ankle + 2], [a.c + 5.4, 2.4], [a.c + 5.2, .2], [a.c - 2.6, .2], [a.c - 3.4, 2.6], [a.c - a.w, m.ankle + 2], [c.c - c.w * .95, m.H * .2], [k.c - k.w, m.knee], [t.c - t.w, m.crotch - 14], [.5, m.crotch - 3], [0, m.crotch, 1]];
}
const head = (m: Marks) => { const y = m.chin, h = m.H - y, w = m.H * .0425; return whole([[0, m.H], [w * .72, m.H - h * .1], [w, m.H - h * .42], [w * .86, y + h * .26], [w * .42, y + h * .03], [0, y]]); };

/* ---------- the clothes ---------- */
const LEN: Partial<Record<GarmentType, number>> = { tee: 70, polo: 70, shirt: 75, roll: 67, knit: 66, cardigan: 67, hoodie: 69, overshirt: 74, blazer: 73, gilet: 67, coat: 104, jacket: 65, shell: 74, dress: 102, jumpsuit: 64, skirt: 62 };
const EASE: Partial<Record<GarmentType, number>> = { tee: 10, polo: 10, shirt: 13, roll: 4, knit: 11, cardigan: 12, hoodie: 20, overshirt: 18, blazer: 12, gilet: 16, coat: 21, jacket: 20, shell: 22, dress: 7, jumpsuit: 11 };
/** A garment of this type that would fit this body: stands in for anything not measured. */
export function typical(i: Pick<Item, 'type' | 'art'>, b: FullBody): Fit {
  const t = i.type, h = b.height / 178, wide = i.art?.cut === 'wide', slim = i.art?.cut === 'slim', dress = t === 'dress';
  return { chest: (b.chest + (EASE[t] ?? 12)) / 2, shoulder: b.shoulder + (['hoodie', 'tee', 'coat', 'overshirt'].includes(t) ? 2.5 : .5), length: (LEN[t] ?? 68) * h, sleeve: t === 'gilet' || dress ? 0 : t === 'tee' || t === 'polo' ? 21 * h : b.arm + (slot(i) === 'outer' ? 1.5 : .5),
    waist: dress ? b.waist + 9 : t === 'jumpsuit' ? b.waist + 12 : b.waist + 1, hip: b.hip + (t === 'leggings' ? -2 : dress ? 8 : wide ? 11 : slim ? 3 : 6), rise: (t === 'jumpsuit' ? 32 : wide ? 31 : 28) * h, inseam: t === 'shorts' ? 18 * h : b.inseam + (t === 'sweats' ? -3 : 0), hem: t === 'skirt' ? 50 : dress ? 56 : t === 'shorts' ? 29 : wide ? 26 : slim || t === 'sweats' ? 15.5 : t === 'leggings' ? 11 : 19 };
}
interface Drawn { back?: string; front?: string; cloth: string[]; over: string; hem: number; at: Partial<Record<FitRow['part'], [number, number]>> }
const RIB = 'url(#RIB)';

const armWidth = (m: Marks, k: number, lay: number) => m.bic * (1 + (k - 1) * .55) + 1 + lay;
/** Where a shoulder seam lands: on the bone, inside it, or down the arm along its curve. */
function seamAt(m: Marks, drop: number, up: number, lay: number, extra = 0): P {
  if (drop < 0 && !extra) return [m.S + drop, m.sh + .9 + lay * .5 - drop * .28];
  const a: P = [m.S, m.sh + .9 + lay * .5], z = m.arm(9, up + .3), c: P = [mix(a[0], z[0], .8), a[1] - .8], t = clamp(mix(Math.max(0, drop) / 11, 1, extra), 0, 1);
  return [mix(mix(a[0], c[0], t), mix(c[0], z[0], t), t), mix(mix(a[1], c[1], t), mix(c[1], z[1], t), t)];
}
function sleeves(m: Marks, g: Fit, wC: number, pit: number, gs: number, yS: number, lay: number, cuffHalf: number, k: number) {
  const drop = g.shoulder / 2 - m.S, L = g.sleeve + Math.max(-3, drop), short = g.sleeve <= 40, up = armWidth(m, k, lay), mid = short ? up : mix(up, cuffHalf, .55), end = short ? up * 1.02 : cuffHalf;
  const s: P[] = [[gs - 5, yS - .4], [gs, yS], ...(drop < 0 ? [seamAt(m, 0, up, lay)] : []), seamAt(m, drop, up, lay, .5), m.arm(Math.min(9, L * .5), up + .3), m.arm(L * .55, mid + .2), m.arm(L, end, 1), m.arm(L + .5, 0), m.arm(L, -end, 1), m.arm(L * .6, -mid), [wC + .4, pit - 2.5], [wC - 4, pit + 6]];
  return { L, end, d: [path(s), path(flip(s))], cuff: (len: number) => { const w = mix(end, mid, len / Math.max(10, L * .45)); return { box: [m.arm(L - len, w + .1, 1), m.arm(L, end, 1), m.arm(L + .5, 0), m.arm(L, -end, 1), m.arm(L - len, -w - .1, 1)] as P[], line: [m.arm(L - len, w), m.arm(L - len + .4, 0), m.arm(L - len, -w)] as P[] }; } };
}
function upperPart(i: Pick<Item, 'type'>, g: Fit, b: FullBody, m: Marks, c: string, open: boolean): Drawn {
  const t = i.type, sl = slot(i), lay = sl === 'outer' ? 1.3 : sl === 'mid' ? .6 : 0, dress = t === 'dress', suit = t === 'jumpsuit', bare = g.sleeve < 4;
  const k = g.chest * 2 / b.chest, wC = m.wc * Math.max(.985, k) + lay * .5, hps = m.neck + .4 + lay * .4, seam = seamAt(m, bare ? Math.min(g.shoulder / 2 - m.S, dress ? -3.5 : 1) : g.shoulder / 2 - m.S, armWidth(m, k, lay), lay);
  const [gs, yS] = seam, pit = m.pit - 1.2 - lay - Math.max(0, k - 1) * 13, hem = Math.max(1, suit ? m.waist - 2 : hps - g.length);
  const cover = (y: number, w: number) => Math.max(w, m.half(Math.max(y, m.crotch)) + .35);
  const wv = dress || suit ? cover(m.waist, m.ww * Math.max(.985, g.waist / b.waist)) : cover(m.waist, wC * (t === 'blazer' ? .93 : t === 'coat' ? .965 : .985)), wh = cover(m.hip, dress ? m.wh * Math.max(.985, g.hip / b.hip) : wC * (t === 'coat' ? 1.02 : t === 'blazer' ? .98 : .985));
  const wE = suit ? wv + .3 : dress ? Math.max(hem > m.hip ? wh : g.hem * .47, cover(hem, 0)) : ['jacket', 'knit', 'hoodie'].includes(t) ? cover(hem, wC * .95) : cover(hem, wC * (t === 'coat' ? 1.09 : 1));
  const side: P[] = [[gs, yS, 1], [gs - (bare ? 1.4 : 2.1), mix(yS, pit, .55)], [wC, pit, 1]];
  if (hem < m.waist - 3 || suit) side.push([wv, m.waist]); if (hem < m.hip - 3) side.push([wh, m.hip]); side.push([wE, hem + 1, dress ? 1 : 0], [wE - .15, hem, 1]);
  const s = bare ? null : sleeves(m, g, wC, pit, gs, yS, lay, sl === 'outer' ? 6.2 : t === 'blazer' ? 5.4 : t === 'overshirt' ? 5 : t === 'shirt' ? 4.5 : 4.1, k), short = g.sleeve <= 40;
  const lapel = t === 'blazer' || t === 'coat', vee = lapel || t === 'cardigan' ? hps - (m.waist + (t === 'coat' ? 8 : 3)) : t === 'shirt' || t === 'polo' ? 6.5 : t === 'overshirt' ? 8 : dress ? 9 : suit ? 14 : t === 'roll' ? 2.4 : 5.2, nh = t === 'roll' ? m.nw + .8 : dress ? 9.5 : 7.9;
  const gap = (y: number) => mix(3.4, 6.2, clamp((hps - y) / Math.max(20, hps - hem), 0, 1));
  const neck: P[] = lapel || t === 'cardigan' || t === 'shirt' || suit ? [[0, hps - vee, 1], [nh * .74, hps - vee * .4], [nh, hps, 1]] : [[0, hps - vee], [nh * .66, hps - vee * .74], [nh, hps, 1]];
  const panel: P[] = [[nh, hps, 1], ...side, [gap(hem), hem - .3, 1], [gap(mix(hem, m.chest, .5)), mix(hem, m.chest, .5)], [gap(m.chest), m.chest], [nh - 2.6, hps - 7]];
  const cloth = [...(s?.d ?? []), ...(open ? [path(panel), path(flip(panel))] : [whole([...neck, ...side, [0, hem - .5]])])];
  const dk = shade(c, -.14), lt = shade(c, .07), btn = lum(c) > .6 ? '#f3efe5' : shade(c, -.5); let over = '', back = '';
  if (!bare) over += both(line([[gs, yS], [gs - 2.1, mix(yS, pit, .55)], [wC, pit]], .4, .32));
  const collar = (h: number, spread: number) => both(patch([[nh - 1.4, hps + 2.2, 1], [open ? nh - 1.6 : .4, hps - (open ? 4 : 4.6), 1], [open ? nh + 1.5 : spread, hps - h, 1], [nh + 2.4, hps - .8, 1]], lt, .42));
  const rib = (h: number) => { const w = mix(wE, hem < m.hip - 3 ? wh : wv, .12); if (open) over += both(patch([[gap(hem), hem - .3, 1], [wE - .15, hem, 1], [w, hem + h, 1], [gap(hem) - .2, hem + h - .3, 1]], dk, .2) + patch([[gap(hem), hem - .3, 1], [wE - .15, hem, 1], [w, hem + h, 1], [gap(hem) - .2, hem + h - .3, 1]], RIB, 0)); else { const q = whole([[0, hem + h - .5], [w, hem + h, 1], [wE - .15, hem, 1], [0, hem - .5]]); over += `<path d="${q}" fill="${dk}"/><path d="${q}" fill="${RIB}"/>` + line([[-w, hem + h], [0, hem + h - .5], [w, hem + h]], .3, .4); } };
  const cuff = (h: number, ribbed = true) => { if (!s) return; const q = s.cuff(h); over += both(ribbed ? patch(q.box, dk, .15) + patch(q.box, RIB, 0) + line(q.line, .3, .4) : line(q.line, .35, .42)); };
  const band = (w: number, col: string) => line([...flip(neck).reverse(), ...neck.slice(1)].map(([x, y]): P => [x, y]), w, 1, col) + line([...flip(neck).reverse(), ...neck.slice(1)].map(([x, y]): P => [x * 1.05, y - w * .55]), .25, .38);
  const pocket = (x: number, y: number, w: number, h: number, flap = true) => both(patch([[x, y, 1], [x + w, y, 1], [x + w, y - h, 1], [x, y - h, 1]], shade(c, .02), .34) + (flap ? patch([[x - .3, y + .4, 1], [x + w + .3, y + .4, 1], [x + w + .3, y - 2.6, 1], [x + w / 2, y - 3.7, 1], [x - .3, y - 2.6, 1]], dk, .36) : ''));
  const placket = (from: number, to: number, step = 8.6) => { let q = line([[1.5, from], [1.5, to]], .25, .3) + line([[-1.5, from], [-1.5, to]], .25, .22); for (let y = from - 1; y > to + 3; y -= step) q += dot(0, y, .55, btn); return q; };
  const low = Math.max(hem, m.crotch - 1), hipY = clamp(m.hip + 8, hem + 9, m.waist - 6);
  if (t === 'tee' || t === 'polo') { over += t === 'tee' ? band(2, dk) : placket(hps - 5, hps - 17, 5) + collar(8.5, 6.2); if (short && s) over += both(line(s.cuff(2.2).line, .22, .5, '#000', '1 .7')); else cuff(4); over += line([[-wE, hem + 2.2], [0, hem + 1.7], [wE, hem + 2.2]], .22, .45, '#000', '1 .7'); }
  if (t === 'shirt') { over += placket(hps - 7, hem + 1) + collar(9.6, 7) + patch([[5.4, m.chest + 3, 1], [14, m.chest + 3, 1], [14, m.chest - 6.5, 1], [9.7, m.chest - 8.2, 1], [5.4, m.chest - 6.5, 1]].map(([x, y, q]): P => [Math.min(x, wC - 3), y, q as 1]), shade(c, .03), .26); cuff(6, false); }
  if (t === 'roll') { const n = whole([[0, m.chin - .3], [m.nw + 1, m.chin - .1, 1], [m.nw + 1.5, mix(m.chin, hps, .5)], [nh + .6, hps - .4, 1], [0, hps - 3.6]]); over += `<path d="${n}" fill="${lt}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/><path d="${n}" fill="${RIB}"/>` + line([[-m.nw - 1.3, mix(m.chin, hps, .55)], [0, mix(m.chin, hps, .55) - 1.4], [m.nw + 1.3, mix(m.chin, hps, .55)]], .3, .45); rib(5); cuff(6); }
  if (t === 'knit') { over += band(2.4, dk); rib(6); cuff(6.5); }
  if (t === 'cardigan') { if (open) over += both(line([[nh - 1.2, hps - 1], [nh - 2.6, hps - 7], [gap(m.chest) + 1, m.chest], [gap(mix(hem, m.chest, .5)) + 1, mix(hem, m.chest, .5)], [gap(hem) + 1, hem]], 2, 1, dk)); else { over += band(2.2, dk); for (let y = hps - vee - 3; y > hem + 3; y -= 8) over += dot(0, y, .8, btn); } rib(6); cuff(6.5); }
  if (t === 'hoodie') { back = `<path d="${whole([[0, m.chin + 5], [8.5, m.chin + 3.5], [12.2, m.chin - 2], [12, hps - 1], [6, hps - 5], [0, hps - 6]])}" fill="${shade(c, -.2)}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/>`;
    over += both(patch([[nh + 3.6, hps + 1.2], [nh - .6, hps + 4], [3, hps - 5.4], [0, hps - 7.4, 1], [0, hps - 9.8, 1], [6, hps - 7]], lt, .34)) + line([[-2.4, hps - 8], [-3, hps - 15], [-2.4, hps - 23]], .8, 1, shade(c, .5)) + line([[2.6, hps - 8], [3.2, hps - 14], [2.8, hps - 20]], .8, 1, shade(c, .5));
    const y = clamp(m.waist - 4, hem + 24, m.waist + 6), x = Math.min(13, wC - 4); over += patch([[-x * .62, y, 1], [x * .62, y, 1], [x, y - 11, 1], [x, y - 17, 1], [-x, y - 17, 1], [-x, y - 11, 1]], shade(c, .02), .4); rib(6); cuff(6.5); }
  if (t === 'overshirt') { over += collar(10.5, 8) + (open ? both(line([[gap(hem) + 2.6, hem], [gap(m.chest) + 2.6, m.chest], [nh - .6, hps - 9]], .25, .35)) : placket(hps - 9, hem + 1, 11)); const x = open ? gap(m.chest) + 3 : 5; pocket(x, m.chest + 2, Math.max(6, Math.min(10.5, wC - x - 2)), 12); cuff(5.5, false); }
  if (lapel) {
    const bot = open ? hem + (hps - hem) * .5 : hps - vee, wL = t === 'coat' ? 10.5 : 9, yN = mix(hps, bot, .34), e = open ? gap(bot) : 0, inY = open ? mix(hps, bot, .4) : yN;
    over += both(patch([[nh - 1, hps + 1.6, 1], [nh + 2.8, hps - .2, 1], [nh + 3.4, yN + 3.4, 1], [wL * .72, yN + 1.8, 1], [wL + 1.4, yN - .6, 1], [e + .3, bot, 1], [open ? gap(m.chest) - .6 : nh * .5, inY]], lt, .5) + line([[wL * .72, yN + 1.8], [nh - 1, yN + 5]], .3, .5));
    if (!open) for (const j of t === 'coat' ? [0, 11, 22] : [0, 10]) over += dot(1.2, bot - 1.6 - j, .9, btn); else for (const j of [0, 12, 24]) if (bot - 2 - j > hem + 6) over += dot(gap(bot - 2 - j) + 2.4, bot - 2 - j, 1, btn);
    if (!open) over += line([[.2, bot], [.5, hem + 8], [3.4, hem + .4]], .35, .5); over += both(patch([[wC * .5, hipY + 6, 1], [wC * .5 + 11, hipY + 6.6, 1], [wC * .5 + 11, hipY + 3, 1], [wC * .5, hipY + 2.4, 1]].map(([x, y, q]): P => [Math.min(x, wh - 1.6), y, q as 1]), dk, .45)); if (t === 'blazer') over += line([[wC * .42, m.chest + 1.6], [wC * .42 + 7, m.chest + 2.4]], .7, .4); cuff(1.2, false);
  }
  if (t === 'jacket' || t === 'gilet' || t === 'shell') {
    if (t === 'shell') back = `<path d="${whole([[0, m.chin + 4.5], [9, m.chin + 3], [12.6, m.chin - 3], [12.4, hps - 1], [6, hps - 5], [0, hps - 6]])}" fill="${shade(c, -.22)}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/>`;
    over += both(patch([[nh - .8, hps + (t === 'shell' ? 4.6 : 3.4), 1], [nh + 1.6, hps + 1.4], [nh + 2.4, hps - 1.6, 1], [open ? nh - 2.2 : .1, hps - 7.4, 1], [open ? nh - 3 : .1, hps - 3.4, 1]], t === 'jacket' ? dk : lt, .4));
    if (open) over += both(line([[nh - 2.5, hps - 7], [gap(m.chest), m.chest], [gap(mix(hem, m.chest, .5)), mix(hem, m.chest, .5)], [gap(hem), hem]], .7, .75, shade(c, -.45))); else over += line([[0, hps - 6], [0, hem]], .8, .7, shade(c, -.5));
    over += both(line([[wC * .55, hipY + 9], [wC * .84, hipY - 1]], .8, .5)); if (t === 'gilet') for (let y = pit; y > hem + 4; y -= 7.5) over += both(line([[open ? gap(y) : 0, y - .8], [wC * .5, y - 1.6], [Math.max(wv, wC) * .985, y]], .4, .34));
    if (t === 'jacket') { rib(5); cuff(5); } else if (t === 'shell') { cuff(4, false); over += both(line([[gs - 1, yS - 2], [nh + 1, hps - 12], [open ? gap(m.chest) : 0, m.chest + 3]], .3, .3)); }
  }
  if (dress) { over += band(1.1, dk) + line([[-wv, m.waist - .3], [0, m.waist - 1.1], [wv, m.waist - .3]], .4, .45); for (const x of [.22, .55, .84]) over += both(line([[wv * x, m.waist - 2], [wh * x * 1.03, m.hip], [wE * x * 1.02, hem + 3]], .5, .15)); over += line([[-wE, hem + 2], [0, hem + 1.5], [wE, hem + 2]], .22, .4, '#000', '1 .7'); if (short && s) over += both(line(s.cuff(1.6).line, .22, .45)); if (!short) cuff(4, false); }
  if (suit) { over += band(1.4, dk) + placket(hps - vee - 1, m.waist, 8); cuff(short ? 2 : 5, false); }
  // how it hangs: pulled lines when tight, soft folds when there is cloth to spare
  if (k < 1.025 && t !== 'roll') for (const y of [0, 4.5, 9]) over += both(line([[wC * .96, m.chest + 3 - y], [wC * .62, m.chest + 1.8 - y], [wC * .3, m.chest + 2.4 - y]], .4, .28));
  else if (!dress && t !== 'gilet') { over += both(line([[wC - .6, pit - 1], [wC * .72, pit - 9], [wC * .7, pit - 15]], .7, .08)); if (k > 1.13 && low < m.waist) over += both(line([[wC * .92, m.waist + 5], [wC * .74, m.waist - 1], [wC * .7, m.waist - 7]], .9, .13)); }
  if (s && g.sleeve > 40) { over += both(line([m.arm(s.L * .49, -s.end), m.arm(s.L * .515, -s.end * .3), m.arm(s.L * .5, s.end * .4)], .5, .15)); const long = s.L - m.A; if (long > 2.5) for (let j = 0; j < Math.min(4, long / 1.6); j++) over += both(line([m.arm(s.L - 7 - j * 2.6, s.end + .6), m.arm(s.L - 6 - j * 2.6, 0), m.arm(s.L - 7.4 - j * 2.6, -s.end - .4)], .5, .26)); }
  const e = s ? m.arm(s.L, 0) : ([gs, yS] as P);
  return { back, cloth, over, hem, at: { Chest: [wC, m.chest], Shoulders: [gs, yS], Sleeves: [e[0], e[1]], ...(dress && { Waist: [wv, m.waist] as [number, number], 'Hips': [wh, m.hip] as [number, number] }) } };
}
function legPart(i: Pick<Item, 'type'>, g: Fit, b: FullBody, m: Marks, c: string): Drawn {
  const t = i.type, short = g.inseam < 40, cr = m.crotch - .8, top = t === 'jumpsuit' ? m.waist - 1.4 : Math.min(cr + g.rise - 3.5, m.waist + 5), end = cr + .8 - g.inseam + (short ? 0 : 2.2), low = Math.max(short ? .7 : 4.2, end), jean = t === 'jeans', sweat = t === 'sweats', tight = t === 'leggings';
  const wW = m.half(top) * Math.max(.985, g.waist / b.waist) + .35, wH = m.wh * Math.max(.985, g.hip / b.hip) + .2, lH = m.leg(low), lK = m.leg(m.knee), hH = tight ? lH.w + .15 : short ? Math.max(lH.w + .4, g.hem * .345) : Math.max(lH.w + .5, g.hem * .4), hK = tight ? lK.w + .15 : Math.max(lK.w + .5, mix(wH * .49, hH, .62)), cH = Math.max(lH.c, hH + .5), cK = Math.max(lK.c, hK + .4);
  const half: P[] = [[0, top - .9], [wW, top, 1], [Math.max(mix(wW, wH, .66), m.half(m.hip + 8) + .2), m.hip + 8], [wH, m.hip], [wH - .1, cr - 3]];
  if (!short) half.push([cK + hK, m.knee]); half.push([cH + hH, low + (short ? .1 : .9), short ? 1 : 0], [cH + hH - .1, low, 1], [cH, low - .4], [cH - hH + .1, low, 1]); if (!short) half.push([cK - hK, m.knee]); half.push([.7, cr - (short ? 3 : 8)], [0, cr, 1]);
  const st = jean ? '#d29a5c' : '#000', so = jean ? .9 : .3; let over = '';
  const bandBox = whole([[0, top - .9], [wW, top, 1], [mix(wW, wH, .14), top - 3.8, 1], [0, top - 4.7]]);
  if (t !== 'jumpsuit') over += `<path d="${bandBox}" fill="${shade(c, sweat || tight ? -.12 : .05)}" stroke="#000" stroke-opacity=".38" stroke-width=".3"/>` + (sweat ? `<path d="${bandBox}" fill="${RIB}"/>` : '');
  if (!tight) over += line([[0, top - 4.7], [0, cr]], .4, .45);
  if (sweat || t === 'shorts') over += line([[-.8, top - 3], [-1.6, top - 9], [-1, top - 14]], .7, 1, shade(c, .5)) + line([[.8, top - 3], [1.8, top - 8], [1.3, top - 12]], .7, 1, shade(c, .5));
  else if (!tight && t !== 'jumpsuit') { over += both([wW * .46, wW * .86].map(x => patch([[x - .5, top + .3, 1], [x + .5, top + .3, 1], [x + .5, top - 4.6, 1], [x - .5, top - 4.6, 1]], shade(c, -.04), .4)).join('')) + dot(0, top - 2.7, .8, jean ? '#b9824a' : shade(c, -.4)) + line([[2.8, top - 5], [2.9, top - 14], [0, cr + 3]], .24, so, st, jean ? '1 .6' : ''); }
  if (jean) over += both(line([[wW * .52, top - 4.4], [wW * .66, top - 9], [mix(wW, wH, .6), top - 10.5]], .3, .5) + line([[wW * .46, top - 4.6], [wW * .62, top - 9.8], [mix(wW, wH, .62), top - 11.5]], .24, so, st, '1 .6')); else if (!tight) over += both(line([[wW * .68, top - 4], [mix(wW, wH, .7), top - 15]], .4, .4));
  if (t === 'trousers' && !short) over += both(line([[wW * .54, top - 5], [cK + .4, m.knee], [cH + .2, low + .6]], .8, .2, '#fff') + line([[wW * .54 + .7, top - 5], [cK + 1, m.knee], [cH + .8, low + .6]], .35, .3));
  if (sweat) { const w = mix(hH, hK, .1); over += both(patch([[cH - w, low + 5.5, 1], [cH + w, low + 5.5, 1], [cH + hH - .1, low, 1], [cH, low - .4], [cH - hH + .1, low, 1]], shade(c, -.14), .3) + patch([[cH - w, low + 5.5, 1], [cH + w, low + 5.5, 1], [cH + hH - .1, low, 1], [cH, low - .4], [cH - hH + .1, low, 1]], RIB, 0)); }
  else if (!tight) over += both(line([[cH - hH, low + 2.4], [cH, low + 2], [cH + hH, low + 2.4]], .24, so, st, '1 .6'));
  if (!tight) { over += both(line([[.8, cr - 1], [wH * .26, cr - .2], [wH * .48, cr + 2.6]], .5, .17)); }
  for (let j = 0; j < Math.min(5, (low - end - 2.2) / 1.3); j++) over += both(line([[cH - hH, low + 4 + j * 2.8], [cH - 1, low + 5.2 + j * 2.8], [cH + hH, low + 3.6 + j * 2.8]], .55, .28)); // cloth stacks on the shoe
  if (g.hip / b.hip < 1.01 && !tight) for (const y of [0, 4]) over += both(line([[.6, cr + 5 + y], [wH * .5, cr + 7.4 + y], [wH * .95, m.hip + 3 + y]], .4, .26));
  return { cloth: [whole(half)], over, hem: low, at: { Waist: [wW, top - 1.5], 'Hips': [wH, m.hip], 'Leg': [cH + hH, Math.max(2, low)] } };
}
function skirtPart(g: Fit, b: FullBody, m: Marks, c: string): Drawn {
  const top = m.waist - 1, low = Math.max(1, top - g.length), wW = m.ww * Math.max(.985, g.waist / b.waist) + .35, wH = m.wh * Math.max(.985, g.hip / b.hip) + .2, wE = Math.max(low > m.hip ? 0 : m.half(m.crotch) * .96, g.hem * .47);
  const q = (h: number) => mix(top, low, h); let over = ''; const band = whole([[0, top - .8], [wW, top, 1], [mix(wW, wH, .12), top - 3.4, 1], [0, top - 4.2]]);
  for (const x of [.2, .5, .8]) over += both(line([[wW * x, top - 5], [wH * x, m.hip], [wE * x * 1.02, low + 2.6]], .55, .17));
  over += `<path d="${band}" fill="${shade(c, .05)}" stroke="#000" stroke-opacity=".38" stroke-width=".3"/>` + line([[-wE, low + 2], [0, low + 1.4], [wE, low + 2]], .24, .4, '#000', '1 .7');
  return { cloth: [whole([[0, top - .8], [wW, top, 1], [Math.max(mix(wW, wH, .72), m.half(q(.18)) + .2), mix(top, m.hip, .6)], [wH, m.hip], [wE, low + .6, 1], [wE - .2, low, 1], [0, low - .9]])], over, hem: low, at: { Waist: [wW, top - 1.5], 'Hips': [wH, m.hip] } };
}
function shoes(i: Item, m: Marks, c: string): Drawn {
  const t = i.type, x = m.leg(m.ankle).c + .6, sole = hexOf(i.art?.sole, t === 'sneaker' ? '#f3f1ec' : '#221d1a'), dk = shade(c, -.3), half = (p: P[]) => [path(p), path(flip(p))], none = { hem: 0, at: {} };
  const floor = (h: number, w = 0) => patch([[x - 4.9 - w, h, 1], [x + 5.9 + w, h, 1], [x + 5.7 + w, 0, 1], [x - 4.7 - w, 0, 1]], sole, .3);
  // seen from the front the toe points at you, so it is drawn over the trouser hem
  const toe = (h: number, w = 0) => patch([[x - 4.6 - w, .9, 1], [x - 4.3 - w, h * .62], [x - 1.4, h], [x + 2.2, h], [x + 5.3 + w, h * .62], [x + 5.6 + w, .9, 1]], c, .4);
  if (t === 'heel') return { cloth: half([[x - 2.8, 6.6, 1], [x, 3.8], [x + 3, 6.6, 1], [x + 4.4, 4], [x + 3, .5], [x + .4, 0, 1], [x - 2.4, .7], [x - 3.6, 4]]), over: '', ...none };
  if (t === 'sandal') return { cloth: half([[x - 3.9, 9.4, 1], [x + .4, 8.4], [x + 4.4, 9.4, 1], [x + 4.4, 8], [x + .4, 7], [x - 3.9, 8, 1]]), over: '', front: both(floor(1.2) + line([[x - 4.2, 2.4], [x + .4, 4.8], [x + 5, 2.4]], 1.7, 1, c)), ...none };
  if (t === 'boot') return { cloth: half([[x - 4.6, 17, 1], [x + .2, 16.4], [x + 4.6, 17, 1], [x + 4.6, 9], [x + 5.6, 4.6], [x + 5.7, 1.4, 1], [x - 4.7, 1.4, 1], [x - 4.6, 5], [x - 4.4, 10]]), over: both(line([[x - 2.6, 16.6], [x - 2.4, 9.5]], 1.5, .5, dk) + line([[x + 3, 16.6], [x + 3.2, 9.5]], 1.5, .5, dk)), front: both(toe(5.8) + floor(1.6)), ...none };
  if (t === 'loafer') return { cloth: half([[x - 3.6, 7.4, 1], [x + .4, 6], [x + 4.4, 7.4, 1], [x + 5.4, 4], [x + 5.6, 1.2, 1], [x - 4.6, 1.2, 1], [x - 4.5, 3.8]]), over: '', front: both(toe(5.4) + line([[x - 3.4, 3.7], [x + .5, 4.6], [x + 4.3, 3.7]], .8, .7, dk) + floor(1.3)), ...none };
  const lace = hexOf(i.art?.lace, lum(c) > .6 ? '#ffffff' : shade(c, .5));
  return { cloth: half([[x - 3.6, 9, 1], [x + .3, 8], [x + 4.2, 9, 1], [x + 5.4, 5], [x + 5.7, 2, 1], [x - 4.8, 2, 1], [x - 4.7, 4.8]]), over: both([0, 1.5].map(j => line([[x - 1.8, 7.4 - j], [x + 2.4, 7.4 - j]], .7, 1, lace) + line([[x - 1.8, 7 - j], [x + 2.4, 7 - j]], .2, .3)).join('')), front: both(toe(5, .2) + floor(2.3, .3)), ...none };
}
function draw(i: Item, g: Fit, b: FullBody, m: Marks, c: string, open: boolean): Drawn {
  const s = slot(i);
  if (s === 'shoes') return shoes(i, m, c); if (i.type === 'skirt') return skirtPart(g, b, m, c); if (s === 'bottom') return legPart(i, g, b, m, c);
  if (i.type === 'jumpsuit') { const u = upperPart(i, g, b, m, c, false), l = legPart(i, g, b, m, c); return { cloth: [...l.cloth, ...u.cloth], over: l.over + u.over + line([[-m.ww - 1, m.waist - 1.4], [0, m.waist - 2.2], [m.ww + 1, m.waist - 1.4]], .5, .5), hem: l.hem, at: { ...u.at, ...l.at } }; }
  return upperPart(i, g, b, m, c, open);
}
const ORDER = ['shoes', 'bottom', 'top', 'full', 'mid', 'outer'] as const;
const inches = (cm: number) => Math.round(cm / 2.54 * 4) / 4;
export const len = (cm: number, u: Unit) => u === 'in' ? `${inches(cm)} in` : `${Math.round(cm * 10) / 10} cm`;
export const signed = (cm: number, u: Unit) => { const v = u === 'in' ? inches(cm) : Math.round(cm * 10) / 10; return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)} ${u}`; };
export interface FigureOpts { /** makes ids unique on the page */ uid: string; dept?: 'men' | 'women' | 'any'; rows?: FitRow[]; focus?: string; unit?: Unit; outline?: boolean; ruler?: boolean }
/** The whole picture as SVG markup. Pieces without measurements are drawn in a typical size for this body. */
export function figure(items: Item[], body: Body, o: FigureOpts): string {
  const b = fullBody(body, o.dept), m = marks(b), u = o.unit ?? 'cm', id = (k: string | number) => `${o.uid.replace(/[^\w-]/g, '')}-${k}`;
  const parts = ORDER.map(s => items.find(i => slot(i) === s)).filter((i): i is Item => !!i), focus = parts.find(i => i.id === o.focus), hasTop = parts.some(i => ['top', 'mid', 'full'].includes(slot(i)));
  const tuck = parts.some(i => slot(i) === 'bottom' && i.type !== 'jeans') && parts.some(i => slot(i) === 'top' && i.id !== o.focus && (i.type === 'roll' || i.type === 'shirt') && !parts.some(x => slot(x) === 'mid' && x.type !== 'blazer' && x.type !== 'cardigan' && x.type !== 'overshirt'));
  const seq = tuck ? [...parts.filter(i => slot(i) === 'shoes'), ...parts.filter(i => slot(i) === 'top'), ...parts.filter(i => !['shoes', 'top'].includes(slot(i)))] : parts;
  let defs = '', back = '', cloth = '', front = '', at: Drawn['at'] = {}; const upper = (i: Item) => ['top', 'full', 'mid', 'outer'].indexOf(slot(i)), size = (i: Item) => ({ ...typical(i, b), ...i.fit }) as Fit;
  seq.forEach((i, n) => {
    const c = hexOf(i.hex), g = size(i); for (const x of parts) if (upper(i) >= 0 && upper(x) > upper(i)) { const z = size(x); g.chest = Math.min(g.chest, z.chest - 1.5); g.shoulder = Math.min(g.shoulder, z.shoulder - .6); if (z.sleeve > 4) g.sleeve = 0; }
    const opens = ['coat', 'jacket', 'shell', 'overshirt', 'cardigan', 'gilet'].includes(i.type) && hasTop && parts.some(x => x !== i && ['top', 'full', 'mid'].includes(slot(x)));
    const d = draw(i, g, b, m, c, opens), tx = i.art?.tex ?? (i.pattern === 'stripe' || i.pattern === 'check' || i.pattern === 'print' ? i.pattern : i.texture), flat = !tx || tx === 'jersey' || tx === 'oxford', rough = !i.fit && slot(i) !== 'shoes' && i.id === o.focus;
    if (!flat) defs += (tile({ ...i.art, tex: slot(i) === 'shoes' ? 'leather' : tx, color: c, color2: hexOf(i.art?.color2, shade(c, lum(c) > .5 ? -.45 : .5)) }, id('t' + n)) as string).replace('scale(.5)', 'scale(.13)');
    back += d.back ?? ''; if (d.front) front = d.front; if (i === focus) at = d.at;
    cloth += `<g${rough ? ' opacity=".5"' : ''}>${d.cloth.map(p => `<path d="${p}" fill="${c}"/>${flat ? '' : `<path d="${p}" fill="url(#${id('t' + n)})"/>`}<path d="${p}" fill="url(#${id('s')})"/><path d="${p}" fill="none" stroke="${lum(c) < .2 ? '#fff' : '#000'}" stroke-opacity="${lum(c) < .2 ? .2 : .34}" stroke-width=".35"/>`).join('')}${d.over.replaceAll('#RIB', '#' + id('r'))}</g>`;
  });
  const skin = [whole(bodyHalf(m)), head(m)], edge = path([...bodyHalf(m).slice(3), ...flip(bodyHalf(m).slice(3, -1)).reverse()], false);
  const rows = (o.rows ?? []).filter(x => x.k !== 'good' && at[x.part as keyof Drawn['at']]).map(x => ({ x, p: at[x.part as keyof Drawn['at']]!, y: at[x.part as keyof Drawn['at']]![1] })).sort((a, z) => z.y - a.y);
  for (let j = 1; j < rows.length; j++) if (rows[j - 1].y - rows[j].y < 15) rows[j].y = rows[j - 1].y - 15; for (let j = rows.length - 1; j >= 0; j--) { const min = 10 + (rows.length - 1 - j) * 15; if (rows[j].y < min) rows[j].y = min; }
  const reach = m.arm(m.A, 5)[0] + 3, L = Math.max(62, reach + 22), R = L, T = 6, B = 5, Y = (y: number) => r(T + m.H - y), txt = (x: number, y: number, s: string, size: number, col: string, w = 500, anchor = 'start') => `<text x="${r(x)}" y="${Y(y)}" font-size="${size}" font-weight="${w}" fill="${col}" text-anchor="${anchor}" font-family="'Helvetica Neue',Helvetica,Arial,sans-serif">${s}</text>`;
  const step = u === 'in' ? 50.8 : 50, ticks = o.ruler === false ? '' : [0, 1, 2, 3].filter(n => n * step < m.H - 6).map(n => `<path d="M${r(-L + 1)} ${Y(n * step)}h4" stroke="#111" stroke-opacity=".45" stroke-width=".4"/>` + txt(-L + 6, n * step - 1.5, n ? (u === 'in' ? `${n * 20} in` : `${n * 50} cm`) : 'Floor', 4.4, '#6b6b6b')).join('');
  const notes = rows.map(({ x, p, y }) => { const bad = x.k === 'tight' || x.k === 'loose', col = bad ? '#c81e1e' : '#111'; return `<path d="M${r(p[0])} ${Y(p[1])}L${r(reach - 1.5)} ${Y(y)}h1.8" fill="none" stroke="${col}" stroke-width=".5"/><circle cx="${r(p[0])}" cy="${Y(p[1])}" r="1.5" fill="${col}" stroke="#fff" stroke-width=".5"/>` + txt(reach + 1.6, y + .5, x.part, 4.7, col, 600) + txt(reach + 1.6, y - 4.7, signed(x.diff, u), 4.7, col); }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r(-L)} 0 ${r(L + R)} ${r(m.H + T + B)}" role="img" aria-label="Clothes drawn to scale on ${body.height || body.chest ? 'your measurements' : 'a standard figure'}"><defs>${defs}<pattern id="${id('r')}" width="1.1" height="4" patternUnits="userSpaceOnUse"><rect width=".45" height="4" fill="#000" opacity=".22"/><rect x=".6" width=".25" height="4" fill="#fff" opacity=".14"/></pattern><linearGradient id="${id('s')}"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".2" stop-color="#000" stop-opacity=".03"/><stop offset=".42" stop-color="#fff" stop-opacity=".07"/><stop offset=".75" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient></defs>
<ellipse cx="0" cy="${Y(.4)}" rx="${r(m.wh * 1.9)}" ry="3" fill="#000" opacity=".12"/>${ticks}<g transform="translate(0 ${r(T + m.H)}) scale(1 -1)">${back}${skin.map(p => `<path d="${p}" fill="#d9d9d9" stroke="#a3a3a3" stroke-width=".5"/><path d="${p}" fill="url(#${id('s')})" opacity=".5"/>`).join('')}${cloth}${front}${o.outline === false ? '' : `<path d="${edge}" fill="none" stroke="#111" stroke-opacity=".28" stroke-width=".7"/><path d="${edge}" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.8 1.5"/>`}</g>${notes}</svg>`;
}

/* ---------- where to measure a body ---------- */
export type BodyKey = keyof FullBody;
export const BODY_PARTS: [BodyKey, string, string][] = [['height', 'Height', 'Barefoot, against a wall'], ['chest', 'Chest', 'Around the fullest part, tape level'], ['waist', 'Waist', 'Where your trousers sit'], ['hip', 'Hips', 'Around the widest part'], ['shoulder', 'Shoulders', 'Across the back, bone to bone'], ['arm', 'Arm', 'Shoulder bone to wrist bone'], ['inseam', 'Inside leg', 'Crotch to floor']];
export function bodyGuide(body: Body, active: BodyKey | null, dept?: 'men' | 'women' | 'any'): string {
  const b = fullBody(body, dept), m = marks(b), half = bodyHalf(m), out: string[] = [], T = 6, Y = (y: number) => T + m.H - y;
  const tag = (k: BodyKey, x: number, y: number) => { const on = active === k, n = BODY_PARTS.findIndex(p => p[0] === k) + 1; return `<circle cx="${r(x)}" cy="${r(Y(y))}" r="${on ? 5.2 : 4.3}" fill="${on || !active ? '#111' : '#8a8a8a'}"/><text x="${r(x)}" y="${r(Y(y) + 1.9)}" font-size="5.6" font-weight="600" fill="#fff" text-anchor="middle" font-family="'Helvetica Neue',Helvetica,Arial,sans-serif">${n}</text>`; };
  const ln = (k: BodyKey, d: string) => out.push(`<path d="${d}" fill="none" stroke="#111" stroke-width="${active === k ? 1.5 : .7}" stroke-opacity="${active === k || !active ? 1 : .45}"/>`);
  const ring = (k: BodyKey, y: number, w: number) => { ln(k, `M${r(-w)} ${r(Y(y))}C${r(-w * .6)} ${r(Y(y) + 3.4)} ${r(w * .6)} ${r(Y(y) + 3.4)} ${r(w)} ${r(Y(y))}`); out.push(tag(k, w + 7, y)); };
  const side = m.arm(m.A + 18, 4)[0] + 8, a0 = m.arm(0, m.bic + 3.5), a1 = m.arm(m.A, m.wri + 4.5);
  ln('height', `M${r(-side)} ${r(Y(0))}V${r(Y(m.H))}M${r(-side - 3)} ${r(Y(0))}h6M${r(-side - 3)} ${r(Y(m.H))}h6`); out.push(tag('height', -side, m.H * .55));
  ln('shoulder', `M${r(-m.S + .6)} ${r(Y(m.sh + .4))}C${r(-m.S * .4)} ${r(Y(m.sh + 5))} ${r(m.S * .4)} ${r(Y(m.sh + 5))} ${r(m.S - .6)} ${r(Y(m.sh + .4))}`); out.push(tag('shoulder', m.S + 5, m.sh + 6));
  ring('chest', m.chest, m.wc); ring('waist', m.waist - 3, m.half(m.waist - 3)); ring('hip', m.hip, m.wh);
  ln('arm', `M${r(-a0[0])} ${r(Y(a0[1]))}L${r(-a1[0])} ${r(Y(a1[1]))}`); out.push(tag('arm', -(a0[0] + a1[0]) / 2 - 1, (a0[1] + a1[1]) / 2)); ln('inseam', `M0 ${r(Y(m.crotch))}V${r(Y(0))}M-3 ${r(Y(0))}h6`); out.push(tag('inseam', 0, m.crotch * .52));
  const skin = [whole(half), head(m)];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r(-side - 8)} 0 ${r(side * 2 + 16)} ${r(m.H + T + 5)}" role="img" aria-label="Where to measure"><ellipse cx="0" cy="${r(Y(.4))}" rx="${r(m.wh * 1.9)}" ry="3" fill="#000" opacity=".12"/><g transform="translate(0 ${r(T + m.H)}) scale(1 -1)">${skin.map(p => `<path d="${p}" fill="#d9d9d9" stroke="#a3a3a3" stroke-width=".5"/>`).join('')}</g>${out.join('')}</svg>`;
}

/* ---------- garments laid flat ---------- */
export type FlatKey = keyof GarmentFit;
/** What to measure on each kind of garment, laid flat and closed. `twice` marks a flat width that is saved as a full circumference. */
export function flatParts(t: GarmentType): { k: FlatKey; label: string; how: string; twice?: boolean }[] {
  const legs = [{ k: 'waist', label: 'Waist', how: 'Across the waistband, closed.', twice: true }, { k: 'hip', label: 'Hips', how: 'Across the seat, at the bottom of the fly.', twice: true }] as const, s = slot({ type: t });
  const up = [{ k: 'chest', label: 'Chest', how: 'Armpit to armpit.' }, { k: 'shoulder', label: 'Shoulders', how: 'Seam to seam, across the back.' }, { k: 'length', label: 'Length', how: 'From the top of the shoulder by the collar to the hem.' }] as const, sleeve = { k: 'sleeve', label: 'Sleeve', how: 'Shoulder seam to the end of the cuff.' } as const, hem = { k: 'hem', label: 'Hem', how: 'Across the bottom of one leg.' } as const;
  if (t === 'skirt') return [...legs, { k: 'length', label: 'Length', how: 'Waistband to hem.' }, { ...hem, how: 'Across the bottom.' }];
  if (s === 'bottom') return [...legs, { k: 'rise', label: 'Rise', how: 'Crotch seam to the top of the waistband.' }, { k: 'inseam', label: 'Inside leg', how: 'Crotch seam to the hem.' }, hem];
  if (t === 'dress') return [...up, { ...legs[0], how: 'Across the narrowest part.' }, { ...legs[1], how: 'Across the widest part of the seat.' }, sleeve, { ...hem, how: 'Across the bottom.' }];
  if (t === 'jumpsuit') return [up[0], up[1], sleeve, { ...legs[0], how: 'Across the waist seam.' }, legs[1], { k: 'inseam', label: 'Inside leg', how: 'Crotch seam to the hem.' }];
  return s === 'top' || s === 'mid' || s === 'outer' ? t === 'gilet' ? [...up] : [...up, sleeve] : [];
}
interface Flat { d: string; h: number; w: number; dim: Partial<Record<FlatKey, [P, P]>> }
function flatShape(t: GarmentType, g: Fit): Flat {
  const s = slot({ type: t }), dim: Flat['dim'] = {};
  if (t === 'skirt') { const w = g.waist / 4, h = g.hip / 4, e = g.hem / 2; dim.waist = [[-w, 0], [w, 0]]; dim.hip = [[-h, 20], [h, 20]]; dim.length = [[0, 0], [0, g.length]]; dim.hem = [[-e, g.length], [e, g.length]]; return { d: whole([[0, 1], [w, 0, 1], [h, 20], [e, g.length, 1], [0, g.length + 1.4]]), h: g.length, w: Math.max(e, h), dim }; }
  const legs = (y0: number): P[] => { const w = g.waist / 4, h = g.hip / 4, cr = y0 + g.rise, end = cr + g.inseam, x0 = 1.2 + h * .12, e = g.hem; dim.waist = [[-w, y0], [w, y0]]; dim.hip = [[-h, cr - 7], [h, cr - 7]]; dim.rise = [[0, y0], [0, cr]]; dim.inseam = [[0, cr], [x0, end]]; dim.hem = [[x0, end], [x0 + e, end]]; return [[w, y0, 1], [h - .3, cr - 12], [h, cr - 3], ...(g.inseam > 40 ? [[mix(h, x0 + e, .55), cr + g.inseam * .45] as P] : []), [x0 + e, end, 1], [x0, end, 1], [0, cr, 1]]; };
  if (s === 'bottom') { const p = legs(0); return { d: whole([[0, 1], ...p]), h: g.rise + g.inseam, w: Math.max(g.hip / 4, g.hem + 4), dim }; }
  const S = g.shoulder / 2, C = g.chest / 2, a = g.sleeve > 40 ? .4 : .95, pit = 22 + C * .12, sh = 4.5, end: P = [S + Math.sin(a) * g.sleeve, sh + Math.cos(a) * g.sleeve], cu = g.sleeve > 40 ? 5.5 : 9, up: P[] = [[0, 8], [5.5, 5.4], [8, 0, 1], [S, sh, 1]];
  if (g.sleeve > 4) up.push([end[0] + Math.cos(a) * cu * .35, end[1] - Math.sin(a) * cu * .35, 1], [end[0] - Math.cos(a) * cu * 1.65, end[1] + Math.sin(a) * cu * 1.65, 1]); else up.push([S - 3, mix(sh, pit, .6)]); up.push([C, pit, 1]);
  dim.chest = [[-C, pit], [C, pit]]; dim.shoulder = [[-S, sh], [S, sh]]; if (g.sleeve > 4) dim.sleeve = [[S, sh], end];
  if (t === 'jumpsuit') { const y = 44, p = legs(y); delete dim.rise; return { d: whole([...up, ...p]), h: y + g.rise + g.inseam, w: Math.max(end[0] + 3, g.hem + 4), dim }; }
  dim.length = [[8, 0], [8, g.length]];
  if (t === 'dress') { const w = g.waist / 4, h = g.hip / 4, e = Math.max(g.hem / 2, h); dim.waist = [[-w, 42], [w, 42]]; dim.hip = [[-h, 63], [h, 63]]; dim.hem = [[-e, g.length], [e, g.length]]; up.push([w, 42], ...(g.length > 66 ? [[h, 63] as P] : []), [e, g.length, 1]); return { d: whole([...up, [0, g.length + 1.4]]), h: g.length, w: Math.max(end[0] + 3, e), dim }; }
  return { d: whole([...up, [C - (t === 'blazer' ? 1.5 : 0), 44], [C, g.length, 1], [0, g.length + .8]]), h: g.length, w: Math.max(end[0] + 3, C), dim };
}
/** One garment laid flat at true proportions. `ref` is laid over it as a dashed line; `active` marks one measurement with an arrow. */
export function flatPicture(i: Pick<Item, 'type' | 'fit' | 'hex' | 'art'>, o: { ref?: Pick<Item, 'type' | 'fit' | 'art'>; active?: FlatKey | null; guide?: boolean; body?: Body }): string {
  const b = fullBody(o.body), t = i.type, own = typical(i, b) as Fit, long = (x?: number) => (x ?? 0) > 40, base = { ...own, ...o.ref?.fit, ...(long(own.sleeve) !== long(o.ref?.fit?.sleeve) && { sleeve: own.sleeve }), ...i.fit } as Fit, a = flatShape(t, base), c = hexOf(i.hex), z = o.ref ? flatShape(t, { ...base, ...o.ref.fit } as Fit) : null;
  const W = Math.max(a.w, z?.w ?? 0) + 6, H = Math.max(a.h, z?.h ?? 0) + 9;
  const arrow = (k: FlatKey) => { const p = a.dim[k]; if (!p) return ''; const on = o.active === k, n = flatParts(t).findIndex(x => x.k === k) + 1, at = { waist: .24, hip: .8, length: .72, rise: .5 }[k as 'hip'] ?? .5, x = mix(p[0][0], p[1][0], at), y = mix(p[0][1], p[1][1], at), col = on || !o.active ? '#111' : '#8a8a8a'; return `<path d="M${r(p[0][0])} ${r(p[0][1])}L${r(p[1][0])} ${r(p[1][1])}" stroke="${col}" stroke-width="${on ? 1.3 : .6}" stroke-dasharray="${on ? 'none' : '1.6 1.2'}"/>${p.map(q => `<circle cx="${r(q[0])}" cy="${r(q[1])}" r="${on ? 1.6 : 1}" fill="${col}"/>`).join('')}<circle cx="${r(x)}" cy="${r(y)}" r="${on ? 4.4 : 3.7}" fill="${col}"/><text x="${r(x)}" y="${r(y + 1.6)}" font-size="4.8" font-weight="600" fill="#fff" text-anchor="middle" font-family="'Helvetica Neue',Helvetica,Arial,sans-serif">${n}</text>`; };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r(-W)} -6 ${r(W * 2)} ${r(H + 2)}" role="img" aria-label="${o.ref ? 'Outline laid over your best-fitting one' : 'Where to measure the garment, laid flat'}"><path d="${a.d}" fill="${o.guide ? '#d9d9d9' : c}" stroke="#000" stroke-opacity=".35" stroke-width=".5"/>${z ? `<path d="${z.d}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.9"/><path d="${z.d}" fill="none" stroke="#111" stroke-width="1.1" stroke-dasharray="3 1.900"/>` : ''}${o.guide ? flatParts(t).map(x => arrow(x.k)).join('') : ''}</svg>`;
}
