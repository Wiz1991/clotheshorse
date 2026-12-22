// Garment drawings: studio flat lays built from paths, one small function per garment. They stand in until there is a photo and are the sample wardrobe.
// Every garment is cloth panels + trim + folds + seams. render() lights them all the same way: one lamp, top left.
import type { Art, GarmentType } from '../../../shared/types.ts';

const W = 400, H = 480;

// ---------- colour ----------
const NAMED: Record<string, string> = { black: '#1c1d21', white: '#f5f4f0', navy: '#26304f', grey: '#8a8d94', gray: '#8a8d94', red: '#b5382c', blue: '#3f5f95', green: '#3f5f45', brown: '#5a3521', beige: '#cdbfa4', cream: '#ece5d3', pink: '#d9a3a8', yellow: '#d9b44a', orange: '#c96f2e', purple: '#5b4470' };
const NEUTRAL = '#8a8d94';
const hex2 = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
/** Any colour someone may have stored becomes #rrggbb; nonsense becomes the fallback. Also keeps stray text out of the markup. */
function clean(v: unknown, fallback = NEUTRAL): string {
  const s = String(v ?? '').trim().toLowerCase(), h = /^#?([0-9a-f]{3,8})$/.exec(s)?.[1], rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(s);
  if (NAMED[s]) return NAMED[s];
  if (h && (h.length === 6 || h.length === 8)) return '#' + h.slice(0, 6);
  if (h && (h.length === 3 || h.length === 4)) return '#' + [...h.slice(0, 3)].map(x => x + x).join('');
  return rgb ? '#' + rgb.slice(1, 4).map(x => hex2(+x)).join('') : fallback;
}
/** k below 0 is darker, above 0 lighter. */
function shade(hex: string, k: number): string { const n = parseInt(clean(hex).slice(1), 16); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(c => hex2(k < 0 ? c * (1 + k) : c + (255 - c) * k)).join(''); }
const lum = (hex: string): number => { const n = parseInt(clean(hex).slice(1), 16); return (.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) / 255; };

// ---------- paths: absolute M L C Q S Z only, always "x y" pairs, so they can be mirrored as text ----------
const r = (n: number) => Math.round(n * 10) / 10;
const flip = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${r(W - +x)} ${y}`);
const both = (d: string) => d + flip(d);
/** Left half, centre top to centre bottom, becomes the whole closed outline. */
function sym(left: string): string {
  const seg = [...left.matchAll(/([MLCQ])([^MLCQ]*)/g)].map(m => { const n = (m[2].match(/-?[\d.]+/g) ?? []).map(Number); return { c: m[1], p: n.flatMap((v, i) => i % 2 ? [] : [[v, n[i + 1]]]) }; });
  let d = left;
  for (let i = seg.length - 1; i > 0; i--) d += seg[i].c + [...seg[i].p.slice(0, -1).reverse(), seg[i - 1].p.at(-1)!].map(([x, y]) => `${r(W - x)} ${y}`).join(' ');
  return d + 'Z';
}
const move = (d: string, dx: number, dy: number, s = 1) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${r(+x * s + dx)} ${r(+y * s + dy)}`);

// ---------- the drawing kit ----------
interface Kit { o: Art; id: string; c: string; c2: string; L: number; hi: number; lo: number; ink: string; glow: string; tex: string; sheen: number; tone: (k: number) => string; rnd: () => number; /** weave variants in use: 'lean|middle' to the end of their id */ turns: Map<string, string> }
/** One piece of cloth. turn: how far the weave leans, in degrees; false leaves the weave off. mid: the x that a repeat should be centred on. under: trim that this piece covers. flat: a collar or lapel, which lies thin on the cloth below instead of being rounded. */
interface Panel { d: string; turn?: number | false; mid?: number; tone?: number; fill?: string; under?: string; flat?: boolean }
/** A soft ridge from a to b bending through c: x0 y0 cx cy x1 y1 width. The side facing the lamp is lit, the other falls into shade. */
type Fold = [number, number, number, number, number, number, number];
interface Look {
  behind?: string; panels: Panel[]; folds?: Fold[];
  bands?: string; trim?: string;                          // before the light: bands stay inside the cloth, trim may stick out
  seams?: string; stitches?: string; thread?: string;     // paths, inside the cloth
  over?: string; shine?: string;                          // buttons and metal; gloss on leather
  ground?: string;                                        // more outline for the shadow, such as a sole
  flush?: boolean;                                        // sewn on level with the piece before, such as a waistband: no shadow, no rounding
  twin?: boolean; again?: [number, number];               // a mirrored second piece, or the same piece once more at an offset
}

const n1 = (n: number) => String(r(n)), op = (n: number) => String(Math.round(Math.max(0, Math.min(1, n)) * 100) / 100).replace('0.', '.');
/** A see-through colour, #rrggbbaa. Never opacity on a single shape: Safari then paints it through a layer of its own, which doubles the cost of a drawing. */
const veil = (c: string, o: number) => o >= 1 ? c : (c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c) + hex2(o * 255);
const line = (d: string, stroke: string, w: number, o = 1, more = '') => `<path d='${d}' fill='none' stroke='${veil(stroke, o)}' stroke-width='${n1(w)}'${more && ' ' + more}/>`;
const fill = (d: string, f: string, o = 1, more = '') => `<path d='${d}' fill='${veil(f, o)}'${more && ' ' + more}/>`;
const edge = (k: Kit, o = .5) => `stroke='${veil(k.ink, o)}'`;
const ROUND = `stroke-linecap='round'`;   // joins are rounded for the whole drawing
/** A sewn-on piece in the same cloth: pocket, placket, cuff. */
const patch = (k: Kit, d: string, t = .03, o = .5) => fill(d, k.tone(t)) + fill(d, `url(#${k.id}t)`, 1, edge(k, o));
/** Ribbing: a wide stroke along the band, dashed across, so the ribs follow every curve. */
const rib = (k: Kit, d: string, w: number, t = -.05, pitch = 4.4) => line(d, k.tone(t), w) + line(d, k.ink, w, k.lo * .5, `stroke-dasharray='1.4 ${n1(pitch - 1.4)}'`) + line(d, '#fff', w, k.hi * .3, `stroke-dasharray='1.3 ${n1(pitch - 1.3)}' stroke-dashoffset='-2'`);
function buttons(k: Kit, at: number[][], size: number, c: string): string {
  const id = `${k.id}B${Math.round(size * 10)}`, [x0, y0] = at[0];
  return `<g id='${id}'><circle cx='${n1(x0 + .6)}' cy='${n1(y0 + 1.2)}' r='${size}' fill='#00000047'/><circle cx='${x0}' cy='${y0}' r='${size}' fill='${c}' stroke='#00000066' stroke-width='.7'/><circle cx='${x0}' cy='${y0}' r='${n1(size * .6)}' fill='none' stroke='${lum(c) > .4 ? '#000000' : '#ffffff'}38' stroke-width='.8'/></g>` + at.slice(1).map(([x, y]) => `<use href='#${id}'${x === x0 ? '' : ` x='${n1(x - x0)}'`} y='${n1(y - y0)}'/>`).join('');
}
const label = (x: number, y: number, w = 17, h = 9) => `<path d='M${n1(x - w / 2)} ${y}h${w}v${h}h${-w}z' fill='#f1eee6'/><path d='M${n1(x - w * .28)} ${n1(y + h * .5)}h${n1(w * .56)}' stroke='#55534e' stroke-width='1.3'/>`;
function zip(k: Kit, x: number, y0: number, y1: number, pull = y0, metal = '#b4b2ab'): string {
  const d = `M${x} ${y0}L${x} ${y1}`;
  return line(d, k.tone(k.L < .3 ? -.45 : -.3), 7) + line(d, metal, 3, .9, `stroke-dasharray='1.3 1.2'`) + (pull < 0 ? '' : `<path d='M${x - 2.5} ${pull}h5v7h-5zM${n1(x - 1.8)} ${pull + 7}h3.6v13q-1.8 2 -3.6 0z' fill='${metal}' stroke='#00000073' stroke-width='.7'/>`);
}

// ---------- weave ----------
/** One repeat of a weave. mid: the x inside the repeat that should sit on the middle of a panel. */
interface Tile { w: number; h: number; b: string; mid?: number }
const rep = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
function random(seed: number) { let a = seed; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const bar = (x: number, y: number, w: number, h: number, f: string, o: number) => `<path d='M${x} ${y}h${w}v${h}h${-w}z' fill='${veil(f, o)}'/>`;
/** Irregular flecks for very few bytes: one line running up and down (or to and fro) the repeat, dashed unevenly. */
function flecks(size: number, gap: number, f: string, w: number, o: number, dashes: string, down: boolean, from = 0): string {
  const [a, b] = down ? ['v', 'h'] : ['h', 'v'], n = Math.floor((size - from) / gap);
  return line(`M${down ? `${from} 0` : `0 ${from}`}` + rep(n, i => `${a}${i % 2 ? -size : size}${b}${gap}`), f, w, o, `stroke-dasharray='${dashes}'`);
}
const WEAVE: Record<string, (k: Kit) => Tile> = {
  jersey: ({ lo, ink }) => ({ w: 3, h: 3, b: bar(0, 0, 1, 3, ink, lo * .1) }),
  rib: ({ hi, lo, ink }) => ({ w: 6.5, h: 13, b: bar(0, 0, 2.2, 13, ink, lo * .45) + bar(3.5, 0, 1.8, 13, '#fff', hi * .45) }),
  cable: k => {
    const s = (d: string) => line(d, k.ink, 11, k.lo * .8) + line(d, k.tone(.07), 8.6) + line(move(d, -1.6, 0), '#fff', 2.4, k.hi * .55);
    return { w: 42, h: 30, mid: 14, b: bar(0, 0, 42, 30, k.ink, k.lo * .16) + s('M20 0C20 12 8 18 8 30') + s('M8 0C8 12 20 18 20 30') + [29, 35.5].map(x => bar(x, 0, 4, 30, k.tone(.07), 1) + bar(x + 4, 0, 1.6, 30, k.ink, k.lo * .45)).join('') };
  },
  waffle: ({ hi, lo, ink }) => ({ w: 10, h: 10, b: bar(2, 2, 7, 7, ink, lo * .28) + line('M2 9L2 2L9 2', ink, 1.3, lo * .5) + line('M0 9.6L9.6 9.6L9.6 0', '#fff', 1.4, hi * .55) }),
  cord: ({ hi, lo, ink }) => ({ w: 6, h: 12, b: bar(0, 0, 1.5, 12, ink, lo * .62) + bar(2.6, 0, 2, 12, '#fff', hi * .5) }),
  twill: ({ hi, lo, ink }) => ({ w: 4, h: 4, b: line('M-1 5L5 -1M-1 1L1 -1M3 5L5 3', ink, 1, lo * .2) + line('M1 5L5 1M-1 3L3 -1', '#fff', .8, hi * .2) }),
  denim: ({ hi, lo, ink }) => ({ w: 56, h: 56, b: line(rep(27, i => i < 14 ? `M0 ${i * 4 + 4}L${i * 4 + 4} 0` : `M${i * 4 - 52} 56L56 ${i * 4 - 52}`), ink, 1.1, lo * .3) + flecks(56, 3.5, '#fff', .8, hi * .55, '3 21 4.5 13 2 30 5 17', true) + flecks(56, 4.3, ink, .9, lo * .42, '4 16 2 25 6 19 3 33', true) }),
  oxford: ({ hi, lo, ink }) => ({ w: 4, h: 4, b: bar(0, 0, 2, 2, ink, lo * .15) + bar(2, 2, 2, 2, ink, lo * .15) + bar(0, 2, 2, 2, '#fff', hi * .25) }),
  knit: ({ hi, lo, ink }) => ({ w: 7, h: 5.5, b: bar(6.4, 0, .6, 5.5, ink, lo * .3) + bar(0, 0, .6, 5.5, ink, lo * .3) + line('M1 0L3.5 3.6L6 0', '#fff', 1.4, hi * .42) + line('M1 2.6L3.5 6.2L6 2.6M1 -2.9L3.5 .7L6 -2.9', ink, 1, lo * .34) }),
  melange: ({ hi, lo, ink }) => ({ w: 58, h: 58, b: flecks(58, 2.3, ink, .9, lo * .5, '1.6 5.3 .9 8.1 2.2 4.7 1.3 11.9', true) + flecks(58, 2.3, '#fff', .9, hi * .6, '1.2 7.7 2.1 5.9 .8 10.3 1.7 4.1', true, 1.1) }),
  fleece: ({ hi, lo, ink }) => { const curls = (y0: number) => rep(8, i => `M${i % 2 * -3} ${n1(y0 + i * 5.25)}q2 -4 4 0t4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0`); return { w: 40, h: 42, b: line(curls(2.6), ink, 2, lo * .4, `stroke-dasharray='5 2 8 3 3 2.5'`) + line(curls(1), '#fff', 2, hi * .6, `stroke-dasharray='4 3 7 2 6 3.5'`) }; },
  leather: ({ hi, lo, ink }) => { const q = random(8), crack = (n: number) => rep(n, () => `M${Math.round(q() * 48)} ${Math.round(q() * 52)}q${n1(q() * 4)} ${n1(q() * 4 - 2)} ${n1(2 + q() * 4)} ${n1(q() * 6 - 3)}`); return { w: 56, h: 56, b: line(crack(22), ink, .8, lo * .22) + line(crack(10), '#fff', .7, hi * .18) }; },
  satin: ({ hi }) => ({ w: 3, h: 3, b: bar(0, 0, 1, 3, '#fff', hi * .1) }),
  linen: ({ hi, lo, ink }) => ({ w: 64, h: 64, b: flecks(64, 2.9, ink, .8, lo * .3, '14 9 5 17 22 6 9 13', true) + flecks(64, 3.1, ink, .8, lo * .3, '11 14 19 7 6 21', false) + flecks(64, 2.9, '#fff', .9, hi * .42, '9 15 17 8 5 23', true, 1.3) + flecks(64, 3.1, '#fff', .9, hi * .42, '16 11 7 19 12 8', false, 1.4) }),
  stripe: k => UPRIGHT.has(k.o.type) ? { w: 12, h: 12, b: bar(0, 0, 3.6, 12, k.c2, .85) } : { w: 17, h: 17, b: bar(0, 10, 17, 6, k.c2, 1) },
  check: k => { const thin = k.L > .6 ? k.c2 : '#fff'; return { w: 46, h: 46, mid: 8, b: bar(0, 0, 16, 46, k.c2, .5) + bar(0, 0, 46, 16, k.c2, .5) + bar(30, 0, 1.6, 46, thin, .5) + bar(0, 30, 46, 1.6, thin, .5) + bar(7, 0, 1.6, 46, k.ink, .3) + bar(0, 7, 46, 1.6, k.ink, .3) }; },
  print: k => {
    const petals = (x: number, y: number, a: number) => rep(5, i => { const t = a + i * Math.PI * .4; return `M${n1(x + 5.6 * Math.cos(t))} ${n1(y + 5.6 * Math.sin(t))}h.1`; }), dot = (d: string, f: string, w: number) => line(d, f, w, 1, ROUND), leaf = shade(k.c2, k.L > .5 ? .35 : -.3);
    return { w: 60, h: 60, b: fill('M27 15Q34 5 42 9Q37 18 27 15ZM8 29Q0 36 5 43Q13 38 8 29ZM56 33Q49 24 52 17Q60 23 56 33ZM33 52Q25 59 19 55Q23 47 33 52Z', leaf) + dot(petals(16, 17, .3), k.c2, 8.4) + dot(petals(44, 46, 1), k.c2, 8.4) + dot('M16 17h.1M44 46h.1', leaf, 5) + dot('M46 4h.1M4 52h.1M30 32h.1', k.c2, 3.4) };
  },
  colourblock: k => ({ w: W, h: H, b: bar(0, 0, W, BLOCK[k.o.type] ?? 190, k.c2, 1) + bar(0, BLOCK[k.o.type] ?? 190, W, 1.4, k.ink, .5) }),
};
const UPRIGHT = new Set(['shirt', 'blazer', 'trousers', 'chinos', 'sleepwear', 'shorts', 'jeans', 'jumpsuit']);   // stripes run down, not across
const BLOCK: Record<string, number> = { jeans: 270, chinos: 270, trousers: 270, sweats: 270, leggings: 270, shorts: 160, swimwear: 190, scarf: 240, beanie: 200, sneaker: 200, loafer: 200, boot: 300, belt: 250, bag: 300, cap: 200, skirt: 220, gloves: 240 };
const SHEEN: Record<string, number> = { satin: 1.6, leather: 1.4, linen: 1.2, fleece: .7, cable: .8, knit: .85, waffle: .85, denim: 1.1 };
const TWO_TONE = new Set(['stripe', 'check', 'print', 'colourblock']);
const pattern = (id: string, t: Tile, transform = '') => `<pattern id='${id}' width='${t.w}' height='${t.h}' patternUnits='userSpaceOnUse'${transform && ` patternTransform='${transform}'`}>${t.b}</pattern>`;

// ---------- lighting ----------
const AWAY = [.8, .6];
function lens([x0, y0, cx, cy, x1, y1, w]: Fold, lit: boolean): string {
  let nx = y0 - y1, ny = x1 - x0; const len = Math.hypot(nx, ny) || 1, s = (nx * AWAY[0] + ny * AWAY[1] < 0 ? -1 : 1) * (lit ? -1 : 1) * 2 * w / len, i = Math.round; nx *= s; ny *= s;
  return `M${i(x0)} ${i(y0)}Q${i(cx)} ${i(cy)} ${i(x1)} ${i(y1)}Q${i(cx + nx)} ${i(cy + ny)} ${i(x0)} ${i(y0)}`;
}
/** Safari cuts a clipped group to the box of its bare paths and forgets how wide the strokes are; an unseen path over the whole frame makes that box big enough. */
const FRAME = `<path d='M0 0h${W}v${H}H0z' fill='none'/>`;
/** A soft stroke, with an unseen box as large as the stroke really is, for the same reason. */
function blurred(k: Kit, by: 's' | 'b' | 'f', d: string, stroke: string, w: number, o: number): string {
  const n = (d.match(/-?[\d.]+/g) ?? []).map(Number), xs = n.filter((_, i) => !(i % 2)), ys = n.filter((_, i) => i % 2), a = Math.floor(Math.min(...xs) - w), b = Math.floor(Math.min(...ys) - w);
  return `<g filter='url(#${k.id}${by})'><path d='M${a} ${b}H${Math.ceil(Math.max(...xs) + w)}V${Math.ceil(Math.max(...ys) + w)}H${a}z' fill='none'/>${line(d, stroke, w, o, ROUND)}</g>`;
}
const MIRROR = `matrix(-1 0 0 1 ${W} 0)`, FLIP = `transform='${MIRROR}'`;
function render(k: Kit, look: Look, n: number): string {
  const p = k.id + n, use = (id: string, more = '') => `<use href='#${p}${id}'${more && ' ' + more}/>`, each = look.panels.map((_, i) => use(i.toString(36))).join(''), all = use('u'), flat = look.panels.some(q => q.flat), twin = (s: string, id: string) => look.twin ? `<g id='${p}${id}'>${s}</g>` : s;
  /** Light falls from the same side on both pieces of a pair, so this part is worked out twice instead of mirrored. */
  const light = (mirror: boolean) => {
    const folds = (look.folds ?? []).map(f => f.map((v, i) => { const x = i < 6 ? v + (k.rnd() - .5) * 7 : v; return mirror && i < 6 && !(i % 2) ? W - x : x; }) as Fold), part = (wide: boolean, lit: boolean) => folds.filter(f => f[6] >= 12 === wide).map(f => lens(f, lit)).join('');
    // Shade is plain black: a faint colour that goes through a blur is rounded to whole numbers, and Safari turns navy folds green.
    const soft = (wide: boolean, dark: number, lit: number) => folds.some(f => f[6] >= 12 === wide) ? fill(part(wide, false), '#000', Math.min(.8, k.lo * dark * k.sheen * .82)) + fill(part(wide, true), k.glow, Math.min(.85, k.hi * lit * k.sheen)) : '';
    // The same cure as FRAME, but no larger than the garment: a blur costs by the area it covers. The rims already span all but the flat pieces.
    const g = mirror ? ' ' + FLIP : '', box = use('u', `fill='none'${g}`), rim = (stroke: string, w: number, o: number, shift: string) => use(flat ? 'r' : 'u', `fill='none' stroke='${stroke}' stroke-width='${w}' opacity='${op(o)}' transform='${shift}${mirror ? MIRROR : ''}'`), wide = soft(true, .62, .8);
    return use('u', `fill='url(#${k.id}${mirror ? 'h' : 'g'})'${g}`) + `<g clip-path='url(#${p}${mirror ? 'z' : 'y'})'>${wide && `<g filter='url(#${k.id}b)'>${box}${wide}</g>`}<g filter='url(#${k.id}f)'>${flat || look.flush ? box : ''}${look.flush ? '' : rim('#fff', 6, k.hi * .5 * k.sheen, 'translate(2 3)') + rim('#000', 9, k.lo * .42, 'translate(-2 -3)')}${soft(false, .85, .62)}</g></g>`;
  };
  const cloth = twin((look.behind ?? '') + look.panels.map((q, i) => {
    let t = `${k.id}t`;
    if (q.turn || q.mid !== undefined) { const a = q.turn || 0, key = `${a}|${q.mid ?? ''}`; if (!k.turns.has(key)) k.turns.set(key, k.turns.size.toString(36)); t += k.turns.get(key); }
    return (q.under ?? '') + (q.flat ? [[1, 1.5], [2, 4]].map(([x, y]) => use(i.toString(36), `fill='#00000021' transform='translate(${x} ${y})'`)).join('') : '') + use(i.toString(36), `fill='${q.fill ?? (q.tone ? k.tone(q.tone) : k.c)}' stroke='${veil(k.ink, .55)}'`) + (q.turn === false ? '' : use(i.toString(36), `fill='url(#${t})'`));
  }).join('') + (look.bands ? `<g clip-path='url(#${p}y)'>${FRAME}${look.bands}</g>` : '') + (look.trim ?? ''), 'm');
  const seam = (d: string) => `<g fill='none'><g stroke='${veil('#fff', k.hi * .45)}' transform='translate(.9 1.2)'><path id='${p}l' d='${d}'/></g>${use('l', `stroke='${veil(k.ink, k.L < .15 ? .9 : .55)}' stroke-width='1.2'`)}</g>`;
  const lines = (look.seams ? seam(look.seams) : '') + (look.stitches ? line(look.stitches, look.thread ?? (k.L < .3 ? k.tone(.3) : k.ink), 1.1, look.thread ? .9 : k.L < .3 ? .5 : .42, `stroke-dasharray='3 2'`) : '');
  const detail = twin((lines && `<g clip-path='url(#${p}y)'>${FRAME}${lines}</g>`) + (look.shine ?? '') + (look.over ?? ''), 'v'), ground = (look.ground ? `<path d='${look.ground}'/>` : '') + all, shadow = twin(ground, 'w') + (look.twin ? use('w', FLIP) : '');
  const cut = (thin: boolean) => look.panels.map((q, i) => !!q.flat === thin ? `<path id='${p}${i.toString(36)}' d='${q.d}'/>` : '').join('');
  const out = `<defs><g id='${p}u'>${flat ? `<g id='${p}r'>${cut(false)}</g>${cut(true)}` : cut(false)}</g><clipPath id='${p}y'>${each}</clipPath>${look.twin ? `<clipPath id='${p}z'>${look.panels.map((_, i) => use(i.toString(36), FLIP)).join('')}</clipPath>` : ''}</defs>`
    + (look.flush ? '' : `<g filter='url(#${k.id}s)' fill='#00000057' transform='translate(4 8)'>${shadow}</g><g fill='#00000029' transform='translate(1 2)'>${shadow.replace(/ id='\w+'/, '')}</g>`)
    + cloth + light(false) + (look.twin ? use('m', FLIP) + light(true) : '') + detail + (look.twin ? use('v', FLIP) : '');
  return look.again ? `<g id='${p}q'>${out}</g><use href='#${p}q' x='${look.again[0]}' y='${look.again[1]}'/>` : out;
}

// ---------- tops ----------
/** n: half neck width, ny: height of the shoulder at the neck, cf: front neckline, s: shoulder tip, u: underarm, h: hem corner, hc: hem at the centre. */
interface Cut { n: number; ny: number; cf: number; sx: number; sy: number; ux: number; uy: number; hx: number; hy: number; hc: number }
const TEE: Cut = { n: 40, ny: 62, cf: 100, sx: 102, sy: 85, ux: 87, uy: 184, hx: 88, hy: 420, hc: 427 };
const LONG: Cut = { n: 40, ny: 56, cf: 96, sx: 107, sy: 79, ux: 95, uy: 180, hx: 95, hy: 418, hc: 426 };
const torso = (q: Cut, neck = `M200 ${q.cf}C${200 - q.n * .55} ${q.cf} ${200 - q.n} ${q.ny + (q.cf - q.ny) * .6} ${200 - q.n} ${q.ny}`, hem = `Q${(q.hx + 200) / 2} ${q.hc} 200 ${q.hc}`) =>
  sym(`${neck}Q${(200 - q.n + q.sx) / 2} ${(q.ny + q.sy) / 2 - 1.5} ${q.sx} ${q.sy}C${q.sx + 6} ${q.sy + 34} ${q.ux + 13} ${q.uy - 44} ${q.ux} ${q.uy}C${q.ux + 5} ${n1(q.uy + (q.hy - q.uy) * .3)} ${q.hx + 4} ${n1(q.uy + (q.hy - q.uy) * .62)} ${q.hx} ${q.hy}${hem}`);
const intoArmhole = (q: Cut) => `C${q.ux + 13} ${q.uy - 44} ${q.sx + 6} ${q.sy + 34} ${q.sx + 1} ${q.sy - .5}Z`;
/** Long sleeve hanging beside the body; o is the outer cuff corner, i the inner. */
const sleeve = (q: Cut, ox = 26, oy = 398, ix = 68, iy = 408, full = 0) => `M${q.sx + 1} ${q.sy - .5}C${q.sx - 19} ${q.sy + 10} ${q.ux - 32 - full} ${q.uy - 62} ${q.ux - 44 - full} ${q.uy + 16}C${q.ux - 55 - full} ${q.uy + 88} ${ox + 6 - full} ${oy - 78} ${ox} ${oy}Q${(ox + ix) / 2 - 1} ${oy + 9} ${ix} ${iy}C${ix + 8} ${iy - 84} ${q.ux - 3} ${q.uy + 74} ${q.ux} ${q.uy}${intoArmhole(q)}`;
const shortSleeve = (q: Cut, ox = 27, oy = 182, ix = 76, iy = 214) => `M${q.sx + 1} ${q.sy - .5}C${q.sx - 20} ${q.sy + 10} ${ox + 26} ${oy - 50} ${ox} ${oy}Q${(ox + ix) / 2 - 3} ${(oy + iy) / 2 + 6} ${ix} ${iy}Q${q.ux - 4} ${iy - 14} ${q.ux} ${q.uy}${intoArmhole(q)}`;
const sleeved = (body: string, arm: string, turn = 11, mid = 58): Panel[] => [{ d: body, mid: 200 }, { d: arm, turn, mid }, { d: flip(arm), turn: -turn, mid: W - mid }];
const BODY_FOLDS: Fold[] = [[146, 120, 136, 250, 158, 410, 22], [262, 140, 250, 280, 264, 420, 20], [206, 210, 196, 320, 214, 424, 15], [98, 194, 122, 224, 132, 292, 5], [302, 190, 282, 214, 262, 264, 5], [303, 212, 292, 246, 288, 316, 4], [150, 356, 145, 392, 152, 424, 4]];
const ARM_FOLDS: Fold[] = [[88, 112, 60, 190, 54, 300, 13], [312, 112, 336, 200, 344, 310, 13], [80, 236, 66, 262, 44, 270, 4], [76, 264, 60, 278, 40, 306, 4.5], [320, 226, 334, 254, 357, 262, 4], [323, 258, 340, 276, 358, 298, 4.5], [92, 200, 80, 224, 70, 262, 4], [308, 198, 320, 220, 328, 252, 4]];
const LONG_FOLDS = [...BODY_FOLDS, ...ARM_FOLDS];

/** The band round a neck as one closed ring, so no corners stick out at the shoulders. front runs left to right. */
function neckRing(k: Kit, front: string, L: number, ny: number, w: number, t: number, pitch: number, drop = 3): { behind: string; trim: string } {
  const R = W - L, back = `C${R - 12} ${n1(ny + drop - 3)} 220 ${n1(ny + drop)} 200 ${n1(ny + drop)}C180 ${n1(ny + drop)} ${L + 12} ${n1(ny + drop - 3)} ${L} ${ny}`, arc = `M${R} ${ny}${back}`, top = r(ny - w * .34), up = `M${L} ${top}L${front.slice(1)}L${R} ${top}`;   // the front band runs up to the shoulder, over the end of the back one
  return {
    behind: fill(front + back + 'Z', k.tone(k.L < .2 ? -.5 : -.27)) + line(front + back + 'Z', k.ink, w + 2, .75, ROUND) + line(front + back + 'Z', k.tone(-.1), w, 1, ROUND) + rib(k, arc, w, -.14, pitch) + label(200, ny + drop + w / 2 + 2.5),
    trim: line(up, k.ink, w + 1.8, .55) + rib(k, up, w, t, pitch),
  };
}
function crewNeck(k: Kit, q: Cut, w: number, t = -.03, pitch = 4) {
  const n = q.n - w * .3, y = q.ny + w * .42, m = n1(y + (q.cf - y) * .6);   // set in, so the ring does not stand proud of the shoulder
  return neckRing(k, `M${n1(200 - n)} ${n1(y)}C${n1(200 - n)} ${m} ${n1(200 - n * .55)} ${q.cf} 200 ${q.cf}C${n1(200 + n * .55)} ${q.cf} ${n1(200 + n)} ${m} ${n1(200 + n)} ${n1(y)}`, r(200 - n), r(y), w, t, pitch);
}
const hemLine = (q: Cut, up: number) => `M${q.hx} ${q.hy - up}Q${(q.hx + 200) / 2} ${q.hc - up} 200 ${q.hc - up}Q${(600 - q.hx) / 2} ${q.hc - up} ${W - q.hx} ${q.hy - up}`;
/** Ribbed hem and cuffs shared by jumpers, hoodies and bombers. */
function ribEnds(k: Kit, q: Cut, w = 24, cuffs = 'M22 386Q46 395 76 397'): { bands: string; seams: string } {
  return { bands: rib(k, hemLine(q, w / 2 - 3).replace(`M${q.hx}`, `M${q.hx - 6}`), w + 6) + rib(k, both(cuffs), 26), seams: hemLine(q, w) + both(move(cuffs, 2, -13)) };
}

function tee(k: Kit): Look {
  const q = TEE;
  return { ...crewNeck(k, q, 10, .02, 2.8), panels: sleeved(torso(q), shortSleeve(q), 28), folds: [...BODY_FOLDS, [76, 112, 62, 146, 60, 188, 8], [324, 112, 340, 150, 342, 188, 8], [94, 178, 78, 186, 66, 204, 4], [306, 176, 322, 182, 336, 198, 4]], stitches: both('M27 173Q50 193 82 205') + hemLine(q, 9) + hemLine(q, 6.5) };
}
/** A soft shirt collar: two leaves meeting at the centre front, rounded where they fold over at the neck. */
function collar(k: Kit, y = 41, n = 28, tip = 112, reach = 150, meet = 86): { behind: string; leaves: Panel[]; stitch: string } {
  const A = 200 - n, leaf = `M${A} ${y}C${A - 9} ${y} ${A - 14} ${y + 6} ${A - 16} ${y + 14}C${A - 21} ${y + 32} ${reach - 2} ${tip - 24} ${reach} ${tip}Q${(reach + 200) / 2 + 3} ${tip - 7} 199.5 ${meet}C${A + 14} ${meet - 7} ${A + 2} ${meet - 24} ${A - 2} ${y + 10}Q${A - 3} ${y + 3} ${A} ${y}Z`;
  return {
    behind: fill(`M${A - 2} ${y + 1}Q200 ${y - 5} ${W - A + 2} ${y + 1}L${W - A + 8} ${meet + 6}L200 ${meet + 14}L${A - 8} ${meet + 6}Z`, k.tone(-.12), 1, edge(k, .6)) + fill(`M${A - 4} ${y + 14}Q200 ${y + 26} ${W - A + 4} ${y + 14}L${W - A + 8} ${meet + 6}L200 ${meet + 14}L${A - 8} ${meet + 6}Z`, k.tone(k.L < .2 ? -.5 : -.27), 1, edge(k, .4)) + label(200, y + 24),
    leaves: [{ d: leaf, turn: -16, tone: .05, flat: true }, { d: flip(leaf), turn: 16, tone: .05, flat: true }], stitch: both(`M${reach + 4} ${tip - 5}Q${(reach + 200) / 2 + 3} ${tip - 11} 197 ${meet + 1}M${reach + 4} ${tip - 5}C${reach + 2} ${tip - 28} ${A - 17} ${y + 32} ${A - 11} ${y + 14}`),
  };
}
function polo(k: Kit): Look {
  const q = { ...TEE, n: 38, cf: 92, ny: 58 }, c = collar(k, 46, 30, 106, 151, 90), cuffs = 'M22 177Q50 199 84 208';
  return {
    behind: c.behind, panels: [...sleeved(torso(q), shortSleeve(q), 28), { ...c.leaves[0], under: patch(k, 'M191 92L209 92L209 170L191 170Z') }, c.leaves[1]].map((p, i) => i > 2 ? { ...p, turn: false as const } : p), folds: tee(k).folds, bands: rib(k, both(cuffs), 13),
    seams: both('M26 168Q54 190 86 200M91 394L88 420'), stitches: 'M193 165L207 165' + hemLine(q, 8), over: buttons(k, [[200, 108], [200, 132], [200, 156]], 3.1, k.L > .6 ? '#f4f1ea' : k.tone(k.L < .2 ? .35 : -.35)),
  };
}
function knit(k: Kit): Look {
  const q = { ...LONG, hx: 102, ux: 94 }, neck = crewNeck(k, q, 14), ends = ribEnds(k, q, 25);
  return { ...neck, ...ends, panels: sleeved(torso(q), sleeve(q, 28, 398, 69, 409, 2)), folds: LONG_FOLDS };
}
function roll(k: Kit): Look[] {
  const q = { ...LONG, hx: 101, n: 38, cf: 84 }, tube = 'M160 66C157 48 158 34 163 25Q200 17 237 25C242 34 243 48 240 66Q222 88 200 88Q178 88 160 66Z';
  return [{ ...ribEnds(k, q, 24), panels: sleeved(torso(q), sleeve(q, 28, 398, 69, 409)), folds: LONG_FOLDS }, { panels: [{ d: tube, turn: false }], bands: rib(k, 'M150 46Q200 62 250 46', 92, .02, 5) + fill('M166 25Q200 33 234 25Q200 18 166 25Z', k.ink, .6), folds: [[170, 32, 164, 50, 174, 74, 6], [226, 30, 232, 52, 222, 78, 6], [164, 62, 200, 86, 236, 62, 4]] }];
}
function cardigan(k: Kit): Look {
  const q = { ...LONG, hx: 100 }, ends = ribEnds(k, q, 24), down = 'M160 58C163 110 184 164 194 206L194 425.5', ring = neckRing(k, `M160 61C163 110 184 164 200 210C216 164 237 110 240 61`, 160, 61, 14, -.03, 4), pocket = 'M112 322Q140 327 166 326L166 394L112 390Z';
  return {
    ...ends, behind: ring.behind, panels: sleeved(torso(q, 'M200 206C188 166 164 116 160 56'), sleeve(q, 28, 398, 69, 409, 2)), folds: LONG_FOLDS, trim: patch(k, both(pocket)) + [flip(down), down].map(d => line(d, k.ink, 16.5, .55) + rib(k, d, 15, -.02, 4)).join(''),
    seams: ends.seams + both('M112 332Q140 337 166 336'), over: buttons(k, [222, 262, 302, 342, 382, 414].map(y => [195, y]), 4.6, k.L > .5 ? k.tone(-.5) : k.tone(k.L < .2 ? .22 : -.4)),
  };
}
const cuff = (k: Kit) => { const d = 'M22 376Q48 388 78 388L74 412L20 404Z'; return patch(k, both(d)); };
const CUFF_STITCH = both('M24 381Q49 392 76 392');
function shirt(k: Kit): Look {
  const q = { ...LONG, n: 37, cf: 88, ny: 53, hy: 398, hc: 438 }, c = collar(k), white = k.L > .45 ? '#f6f3ec' : k.L < .15 ? k.tone(.2) : '#e4dfd4', panels = [...sleeved(torso(q, undefined, 'C100 404 112 414 134 426Q160 438 200 438'), sleeve(q)), ...c.leaves];
  panels[3] = { ...panels[3], under: patch(k, 'M191.5 84L208.5 84L208.5 438L191.5 438ZM240 176L282 176L282 217L261 226L240 217Z') };
  return {
    behind: c.behind, panels, folds: LONG_FOLDS, bands: cuff(k), seams: both('M113 98Q140 94 158 84'),
    stitches: c.stitch + 'M194.5 100L194.5 438M205.5 100L205.5 438M240 182L282 182' + CUFF_STITCH + 'M99 394C116 412 148 432 200 432C252 432 284 412 301 394', over: buttons(k, [[200, 95], ...[126, 170, 214, 258, 302, 346, 390].map(y => [200, y]), [62, 398], [338, 398]], 3.2, white),
  };
}
function overshirt(k: Kit): Look {
  const q = { ...LONG, n: 37, cf: 88, ny: 53, hx: 92, hy: 420, hc: 427, sx: 108 }, c = collar(k, 41, 28, 120, 146), panels = [...sleeved(torso(q), sleeve(q, 25, 398, 69, 409, 3)), ...c.leaves];
  const pocket = 'M122 176L170 176L170 228L146 237L122 228Z', flap = 'M120 168L172 168L172 186L146 197L120 186Z';
  panels[3] = { ...panels[3], under: patch(k, 'M190 84L210 84L210 427L190 427Z' + both(pocket)) + patch(k, both(flap), .06, .65) };
  return {
    behind: c.behind, panels, folds: LONG_FOLDS, bands: cuff(k), stitches: c.stitch + both('M123 171L123 184L146 193.5L169 184L169 171M193.5 100L193.5 427') + CUFF_STITCH + hemLine(q, 9),
    over: buttons(k, [[200, 97], ...[138, 187, 236, 285, 334, 383].map(y => [200, y]), [146, 188], [254, 188], [62, 398], [338, 398]], 4.4, k.tone(k.L < .25 ? -.55 : -.62)),
  };
}
const HOOD = 'M144 80C132 40 154 13 200 13C246 13 268 40 256 80C248 102 226 114 200 124C174 114 152 102 144 80Z', HOOD_MOUTH = 'M200 122C174 106 158 82 161 50C165 32 182 27 200 27C218 27 235 32 239 50C242 82 226 106 200 122Z';
const hoodInside = (k: Kit, dark: number) => fill(HOOD_MOUTH, k.tone(dark), 1, edge(k, .7)) + fill('M168 56Q200 42 232 56Q228 80 200 92Q172 80 168 56Z', k.tone(dark * .55), .8) + label(200, 60);
function hoodie(k: Kit): Look[] {
  const q = { ...LONG, n: 46, ny: 64, cf: 118, sy: 85 }, ends = ribEnds(k, q, 26), string = 'M185 112C181 138 187 158 182 188M215 112C220 136 213 154 218 178', pouch = 'M150 304Q200 299 250 304L280 372Q279 388 264 392L136 392Q121 388 120 372Z';
  return [{ ...ends, panels: sleeved(torso(q), sleeve(q, 26, 398, 70, 409, 4)), folds: [...LONG_FOLDS, [152, 312, 160, 340, 156, 378, 5], [250, 312, 242, 340, 248, 376, 5]], trim: patch(k, pouch, .02), stitches: 'M155 308L126 372M245 308L274 372M152 309Q200 304 248 309' + hemLine(q, 29) }, {
    panels: [{ d: HOOD, turn: 4 }], trim: hoodInside(k, k.L < .2 ? -.5 : -.38), folds: [[154, 40, 146, 66, 168, 100, 6], [248, 40, 254, 68, 232, 102, 6]], stitches: 'M197 114C170 98 151 76 155 46M203 114C230 98 249 76 245 46',
    over: line(string, '#000', 4, .22, `transform='translate(1.5 2)' ${ROUND}`) + line(string, k.L > .7 ? k.tone(-.12) : k.tone(.55), 3.4, 1, ROUND) + line('M182.5 180L181.8 189M217.5 170L218.2 179', k.tone(-.4), 4) + [185, 215].map(x => `<circle cx='${x}' cy='111' r='3.4' fill='#8d8a84' stroke='#00000066'/>`).join(''),
  }];
}

// ---------- outerwear ----------
/** Notched-lapel tailoring. v: where the lapels meet, at: button heights, open: how far the fronts swing apart below them (0 for a coat). */
function tailored(k: Kit, q: Cut, arm: string, v: number, at: number[], open: number, flapY: number): Look {
  const B = q.hc, A = 200 - q.n, g = q.ny + 46, dark = k.tone(k.L < .25 ? -.5 : -.55), mid = q.hx + 52;
  const front = `M${A} ${q.ny}Q${(A + q.sx) / 2} ${(q.ny + q.sy) / 2 - 1.5} ${q.sx} ${q.sy}C${q.sx + 6} ${q.sy + 34} ${q.ux + 13} ${q.uy - 44} ${q.ux} ${q.uy}C${q.ux + 6} ${q.uy + 80} ${q.hx + 6} ${q.hy - 110} ${q.hx} ${q.hy}Q${q.hx + 40} ${B} ${open ? 158 : 198} ${B}${open ? `C184 ${B} 196 ${B - open} 201 ${v + 60}` : `L201 ${B}`}L201 ${v}C190 ${v - 70} 176 ${q.ny + 60} ${A} ${q.ny}Z`;
  const top = `M${A + 1} ${q.ny - 11}C${A - 7} ${q.ny - 11} ${A - 10} ${q.ny - 3} ${A - 13} ${q.ny + 4}C${A - 20} ${q.ny + 17} ${A - 25} ${g - 10} ${A - 29} ${g + 8}L${A - 15} ${g + 21}L${A + 10} ${g - 2}C${A + 5} ${g - 20} ${A + 1} ${q.ny + 8} ${A + 1} ${q.ny - 11}Z`;
  const lapel = `M${A + 10} ${g - 2}L${A - 15} ${g + 21}L${A - 42} ${g + 26}C${A - 30} ${g + 74} ${A - 4} ${v - 44} 199 ${v + 3}C189 ${v - 60} 180 ${g + 60} ${A + 10} ${g - 2}Z`, flap = `M${q.hx + 24} ${flapY}L${q.hx + 80} ${flapY + 3}L${q.hx + 80} ${flapY + 19}Q${q.hx + 52} ${flapY + 21} ${q.hx + 23} ${flapY + 17}Z`;
  return {
    behind: (open ? fill(`M150 ${v}L250 ${v}L256 ${B - 5}Q200 ${B - 1} 144 ${B - 5}Z`, k.tone(k.L < .2 ? -.35 : -.42), 1, edge(k)) : '') + fill(`M${A} ${q.ny - 11}Q200 ${q.ny - 17} ${W - A} ${q.ny - 11}L${W - A + 6} ${g}L200 ${v + 8}L${A - 6} ${g}Z`, k.tone(k.L < .1 ? .09 : -.3), 1, edge(k, .6))
      + fill(`M${A} ${q.ny - 11}Q200 ${q.ny - 17} ${W - A} ${q.ny - 11}L${W - A + 2} ${q.ny + 4}Q200 ${q.ny + 16} ${A - 2} ${q.ny + 4}Z`, k.tone(-.12), 1, edge(k, .5)) + label(200, q.ny + 21, 24, 12),
    panels: [{ d: front, mid: 150 }, { d: flip(front), mid: 250 }, { d: arm, turn: 11 }, { d: flip(arm), turn: -11 }, { d: lapel, turn: 14, tone: .04, flat: true, under: patch(k, `M241 ${g + 78}L284 ${g + 70}L285 ${g + 79}L242 ${g + 87}Z`) + patch(k, both(flap), .02, .7) }, { d: flip(lapel), turn: -14, tone: .04, flat: true }, { d: top, turn: 30, flat: true }, { d: flip(top), turn: -30, flat: true }],
    folds: [[142, 230, 134, 320, 146, B - 10, 18], [264, 230, 256, 330, 262, B - 10, 18], [178, v + 10, 184, v + 44, 176, v + 90, 6], [226, v + 16, 218, v + 44, 224, v + 84, 5], ...ARM_FOLDS.map(f => f.map((n, i) => i % 2 && i < 6 ? n * (q.sy / 200 + .6) : n) as Fold), [A + 6, g + 34, A + 18, g + 80, 194, v - 10, 5], [W - A - 6, g + 34, W - A - 18, g + 80, 206, v - 10, 5], [100, q.uy + 8, 124, q.uy + 34, 136, q.uy + 90, 5], [300, q.uy + 8, 280, q.uy + 30, 266, q.uy + 76, 5]],
    seams: both(`M${mid - 2} ${q.uy + 16}C${mid + 2} ${flapY - 60} ${mid} ${flapY - 20} ${mid} ${flapY}`), over: buttons(k, at.map(y => [open ? 202 : 206, y]), open ? 5 : 6, dark),
  };
}
function blazer(k: Kit): Look {
  const q: Cut = { ...LONG, n: 34, ny: 54, sx: 107, sy: 78, ux: 92, uy: 178, hx: 88, hy: 416, hc: 430 }, d = tailored(k, q, sleeve(q, 25, 394, 69, 406, 2), 252, [268, 318], 40, 326);
  return { ...d, over: d.over + [392, 381, 370].flatMap(y => [60 + (392 - y) * .08, 340 - (392 - y) * .08].map(x => `<circle cx='${n1(x)}' cy='${y}' r='2.7' fill='${k.tone(k.L < .25 ? -.5 : -.55)}' stroke='#00000080' stroke-width='.7'/>`)).join('') };
}
function coat(k: Kit): Look {
  const q: Cut = { ...LONG, n: 33, ny: 40, sx: 107, sy: 63, ux: 92, uy: 164, hx: 80, hy: 446, hc: 453 };
  return tailored(k, q, sleeve(q, 26, 350, 72, 362, 3), 212, [230, 284, 338], 0, 300);
}
function jacket(k: Kit): Look {
  if (k.tex === 'denim') return trucker(k);
  const q = { ...LONG, n: 41, ny: 56, cf: 101, hx: 105, hy: 402, hc: 408, ux: 93 }, ends = ribEnds(k, q, 28), welt = 'M128 338L160 288L168 293L137 343Z', neck = crewNeck(k, q, 18, .02);
  return {
    ...neck, ...ends, panels: sleeved(torso(q), sleeve(q, 26, 398, 70, 409, 5)), folds: LONG_FOLDS, trim: patch(k, both(welt), .05, .7) + neck.trim,
    seams: ends.seams + 'M193 104L193 380M207 104L207 380', stitches: both('M171 290L140 341'), over: zip(k, 200, 93, 408, 114),
  };
}
function trucker(k: Kit): Look {
  const q = { ...LONG, n: 37, cf: 88, ny: 53, hx: 101, hy: 404, hc: 410, ux: 93 }, c = collar(k, 41, 28, 118, 147), flap = 'M124 164L172 164L172 178L148 192L124 178Z', panels = [...sleeved(torso(q), sleeve(q, 25, 396, 69, 407, 4)), ...c.leaves], low = hemLine(q, 13);
  panels[3] = { ...panels[3], under: patch(k, 'M190 84L210 84L210 410L190 410Z', .04) + line(low, k.ink, 27.5, .5) + line(low, k.tone(.03), 26) + line(low, `url(#${k.id}t)`, 26) + patch(k, both(flap), .06, .7) };
  return {
    behind: c.behind, panels, folds: LONG_FOLDS, thread: '#c88c4e', bands: cuff(k), trim: '', seams: both('M116 160L190 160M128 184L150 384M166 184L178 384'),
    stitches: c.stitch + both('M116 163L190 163M131 184L153 384M163 184L175 384M127 167L127 177L148 188L169 177L169 167M193 102L193 384') + CUFF_STITCH + hemLine(q, 23) + hemLine(q, 4),
    over: buttons(k, [[200, 97], [200, 150], [200, 205], [200, 260], [200, 315], [200, 366], [200, 396], [148, 183], [252, 183], [62, 397], [338, 397]], 4.2, '#b98a52'),
  };
}
function shell(k: Kit): Look[] {
  const q = { ...LONG, n: 44, ny: 63, cf: 110, sx: 107, sy: 83, hx: 88, hy: 436, hc: 443 }, dark = k.L < .25 ? .1 : -.14, pocket = 'M122 352L154 296L163 301L132 357Z', tab = 'M42 388L76 395L75 407L41 402Z', ends = 'M168 106C166 122 170 134 168 150M232 106C234 120 229 132 232 146';
  return [{
    panels: sleeved(torso(q), sleeve(q, 24, 400, 71, 412, 5)), folds: LONG_FOLDS, trim: patch(k, 'M190 106L210 106L210 443L190 443Z', .04) + patch(k, both(pocket), dark, .7), bands: patch(k, both(tab), -dark * .7, .7),
    seams: both('M22 384Q50 394 78 396M113 130Q156 144 190 142'), stitches: hemLine(q, 12), over: zip(k, 200, 112, 442, 136, k.tone(k.L < .4 ? .3 : -.35)),
  }, {
    panels: [{ d: HOOD, turn: false }], trim: hoodInside(k, k.L < .2 ? .1 : -.42), folds: [[154, 40, 146, 66, 168, 100, 7], [248, 40, 254, 68, 232, 102, 7], [170, 22, 200, 12, 232, 24, 6]], seams: both('M196 118C168 102 148 78 152 44'),
    over: line(ends, k.tone(k.L < .4 ? .35 : -.45), 2.6) + `<path d='M165 146h6v9h-6zM229 142h6v9h-6z' fill='#24252a'/>` + [168, 232].map(x => `<circle cx='${x}' cy='106' r='3' fill='#8d8a84' stroke='#00000066'/>`).join(''),
  }];
}
function gilet(k: Kit): Look[] {
  const rows = [150, 196, 242, 288, 334, 380, 424], side = rows.slice(1).map((y, i) => `Q${[82, 80, 80, 80, 81, 84][i]} ${y - 24} ${[92, 91, 91, 91, 92, 96][i]} ${y}`).join('');
  const body = sym(`M200 100C180 96 160 80 156 60Q136 68 120 76C128 110 122 134 104 150${side}Q148 431 200 431`), high = 'M156 68C153 50 155 38 162 31Q200 22 238 31C245 38 247 50 244 68C236 90 218 102 200 104C182 102 164 90 156 68Z';
  const puff = (y: number, a: number): Fold[] => [[a, y, 146, y + 8, 194, y + 4, 9], [206, y + 4, 254, y + 8, W - a, y, 9]], pucker = (x: number, y: number): Fold => [x, y + 3, x + 2, y + 9, x + 1, y + 17, 2.5];
  return [{
    panels: [{ d: body }], folds: [...puff(112, 126), ...rows.slice(0, -1).flatMap((y, i) => [...puff(y + 21, 90), pucker(118 + i * 13 % 50, y), pucker(168 - i * 7 % 30, y), pucker(232 + i * 11 % 40, y), pucker(290 - i * 5 % 20, y)])],
    seams: rows.slice(0, -1).map(y => `M${y < 160 ? 104 : 91} ${y}Q150 ${y + 7} 194 ${y + 6}M206 ${y + 6}Q250 ${y + 7} ${y < 160 ? 296 : 309} ${y}`).join('') + both('M124 78C132 110 127 136 109 152'), over: zip(k, 200, 100, 430, -1),
  }, { panels: [{ d: high }], bands: fill('M165 33Q200 41 235 33Q200 24 165 33Z', k.ink, .75), folds: [[158, 60, 176, 80, 196, 84, 7], [242, 60, 224, 80, 204, 84, 7], [160, 40, 180, 48, 197, 48, 6], [204, 48, 222, 48, 242, 40, 6]], seams: 'M156 58Q176 74 196 76M244 58Q224 74 204 76', over: zip(k, 200, 38, 103, 46) }];
}

// ---------- bottoms ----------
interface Leg { w: number; y: number; hip: number; crotch: number; out: number; inn: number; end: number }
const CUTS: Record<string, Leg> = {
  straight: { w: 80, y: 36, hip: 99, crotch: 162, out: 104, inn: 180, end: 446 },
  slim: { w: 77, y: 36, hip: 92, crotch: 158, out: 121, inn: 178, end: 448 },
  wide: { w: 78, y: 36, hip: 105, crotch: 170, out: 74, inn: 183, end: 446 },
};
const cutOf = (k: Kit): Leg => CUTS[k.o.cut ?? 'straight'] ?? CUTS.straight;
/** One trouser leg from the centre front seam outwards. */
function leg({ w, y, hip, crotch, out, inn, end }: Leg, dip = 8): string {
  const A = 200 - w, h = 200 - hip, t = end - crotch, lean = (h - out) / t * .55;
  return `M200 ${y + dip}Q${200 - w * .5} ${y + dip} ${A} ${y}C${A - 5} ${y + 34} ${n1(h + 52 * lean)} ${crotch - 62} ${h} ${crotch - 10}C${n1(h - t * .2 * lean)} ${n1(crotch + t * .17)} ${n1(out + (h - out) * .3)} ${n1(crotch + t * .57)} ${out} ${end}Q${(out + inn) / 2} ${end + 8} ${inn} ${end + 1}C${inn + 5} ${n1(crotch + t * .64)} 191 ${n1(crotch + t * .3)} 197 ${crotch + 8}Q198 ${crotch} 200 ${crotch - 1}Z`;
}
const legsOf = (g: Leg, dip?: number): Panel[] => { const d = leg(g, dip), mid = (g.out + g.inn) / 2; return [{ d, turn: 2, mid }, { d: flip(d), turn: -2, mid: W - mid }]; };
/** Long soft light down each leg, creases running out from the crotch, and breaks at knee and hem. */
function legFolds(g: Leg): Fold[] {
  const m = (g.out + g.inn) / 2, h = 200 - g.hip, c = g.crotch, k = c + (g.end - c) * .52;
  return [[h + 36, c + 14, m - 4, k, m - 6, g.end - 12, 16], [364 - h, c + 14, 402 - m, k, 404 - m, g.end - 12, 16], [196, c - 4, 172, c - 12, 142, c - 36, 5], [204, c - 2, 230, c - 6, 262, c - 26, 5], [194, c + 12, 176, c + 26, 154, c + 62, 5], [207, c + 14, 222, c + 34, 240, c + 58, 4],
    [g.inn - 1, k - 16, m + 4, k + 4, g.out + 12, k + 8, 4], [g.out + 8, k + 28, m - 6, k + 32, g.inn - 20, k + 16, 3], [401 - g.inn, k - 6, 398 - m, k + 10, 392 - g.out, k + 6, 4], [392 - g.out, k + 34, 404 - m, k + 34, 418 - g.inn, k + 22, 3], [g.out + 8, g.end - 36, m, g.end - 18, g.inn - 10, g.end - 24, 3.5], [390 - g.out, g.end - 24, 400 - m, g.end - 18, 408 - g.inn, g.end - 34, 3.5]];
}
/** Waistband, h deep, following the dip of the front; the back of the band shows behind it. It is lit as a layer of its own. */
function waist(k: Kit, g: Leg, h: number, dip = 8): { behind: string; band: string; mid: string; low: string } {
  const A = 200 - g.w, B = W - A, y = g.y, e = h * .12, half = g.w * .5, top = `M${A} ${y}Q${200 - half} ${y + dip} 200 ${y + dip}Q${200 + half} ${y + dip} ${B} ${y}`, band = `${top}L${n1(B + e)} ${y + h}Q${200 + half} ${y + h + dip} 200 ${y + h + dip}Q${200 - half} ${y + h + dip} ${n1(A - e)} ${y + h}Z`;
  return { behind: fill(`${top}Q200 ${y - 11} ${A} ${y}Z`, k.tone(k.L < .2 ? -.35 : -.3), 1, edge(k, .7)), band, mid: move(top, 0, h / 2), low: `M${n1(A - e)} ${y + h}Q${200 - half} ${y + h + dip} 200 ${y + h + dip}Q${200 + half} ${y + h + dip} ${n1(B + e)} ${y + h}` };
}
const loops = (k: Kit, g: Leg, h: number, xs: number[]) => xs.map(x => { const t = (x - 200) / g.w; return `<path d='M${n1(x - 3.5)} ${n1(g.y + 5 - 8 * t * t)}h7v${h + 7}h-7z' fill='${k.tone(.07)}' ${edge(k, .6)}/>`; }).join('');
const hems = (g: Leg, up: number) => both(`M${g.out - 4} ${g.end - up}Q${(g.out + g.inn) / 2} ${g.end - up + 8} ${g.inn + 3} ${g.end - up + 1}`);
const fly = (y: number, l: number) => `M214 ${y}C215 ${y + l * .55} 212 ${y + l * .82} 201 ${y + l}`;

function jeans(k: Kit): Look[] {
  const g = cutOf(k), b = waist(k, g, 19), y = g.y, A = 200 - g.w, h = 200 - g.hip, m = (g.out + g.inn) / 2, black = k.L < .14, thread = black ? '#8d7a62' : '#c88c4e', c = g.crotch;
  const inner = `M${A + 14} ${y + 23}C${A + 16} ${y + 48} ${A + 34} ${y + 56} ${A + 58} ${y + 52}`, bagEdge = `${inner}L${A + 62} ${y + 24}L${A + 14} ${y + 23}Z`, worn = both(`M${h + 44} ${c - 20}C${m + 2} 220 ${m - 2} 270 ${m} 340`);
  return [{
    behind: b.behind + label(200, y - 4, 22, 9), panels: legsOf(g), thread,
    trim: blurred(k, 'b', worn, k.glow, 34, black ? .1 : .26) + patch(k, both(bagEdge), -.08, .4),
    folds: [...legFolds(g), [h + 8, c - 44, h + 34, c - 30, h + 74, c - 26, 3], [392 - h, c - 40, 364 - h, c - 28, 328 - h, c - 28, 3], [h + 6, c - 22, h + 36, c - 10, h + 70, c - 10, 3]],
    seams: `M200 ${y + 26}L200 ${c}` + both(`${inner}L${A + 62} ${y + 26}`) + `M${352 - A} ${y + 38}L${376 - A} ${y + 35}`, stitches: both(move(inner, 1.5, 3.5) + move(inner, 1, 6)) + fly(y + 27, 80) + move(fly(y + 27, 84), 3, 0) + `M203 ${y + 27}L203 ${c - 2}` + hems(g, 9),
    over: `<path d='${[A + 15, A + 57, 343 - A, 385 - A].map((x, i) => `M${n1(x)} ${y + (i % 3 ? 50 : 28)}h.1`).join('')}' stroke='#7d5a30' stroke-width='4.4' stroke-linecap='round'/><path d='${[A + 15, A + 57, 343 - A, 385 - A].map((x, i) => `M${n1(x)} ${y + (i % 3 ? 49.6 : 27.6)}h.1`).join('')}' stroke='#c79a60' stroke-width='3' stroke-linecap='round'/>`,
  }, { flush: true, panels: [{ d: b.band, tone: .03 }], thread, stitches: move(b.low, 0, -2.5) + move(b.low, 0, -16), over: loops(k, g, 19, [A + 12, 200 - g.w * .42, 200 + g.w * .42, 388 - A]) + buttons(k, [[200, y + 17.5]], 5, '#b98a52') }];
}
function chinos(k: Kit): Look[] {
  const g = cutOf(k), b = waist(k, g, 18), A = 200 - g.w, pocket = `M${A + 28} ${g.y + 24}L${210 - g.hip} ${g.y + 84}`;
  return [{
    behind: b.behind + label(200, g.y - 4, 22, 9), panels: legsOf(g), folds: legFolds(g), seams: `M200 ${g.y + 26}L200 ${g.crotch}` + both(pocket), stitches: both(move(pocket, 4, 1.5)) + fly(g.y + 27, 80) + hems(g, 11),
  }, { flush: true, panels: [{ d: b.band, tone: .03 }], over: loops(k, g, 18, [A + 12, 200 - g.w * .42, 200 + g.w * .42, 388 - A]) + buttons(k, [[200, g.y + 17]], 4.4, k.tone(k.L < .25 ? .25 : -.45)) }];
}
function trousers(k: Kit): Look[] {
  const g = { ...cutOf(k), crotch: cutOf(k).crotch + 4 }, b = waist(k, g, 20), A = 200 - g.w, m = (g.out + g.inn) / 2, a = (A + 200) / 2, crease = `M${a + 2} ${g.y + 30}C${m + 10} ${g.crotch} ${m + 3} 290 ${m} ${g.end + 3}`, pocket = `M${A + 24} ${g.y + 26}L${210 - g.hip} ${g.y + 92}`;
  return [{
    behind: b.behind + label(200, g.y - 4, 24, 9), panels: legsOf(g), folds: [...legFolds(g).slice(2, 6), [a + 8, g.y + 40, m + 16, g.crotch, m + 8, g.end, 15], [392 - a, g.y + 40, 384 - m, g.crotch, 392 - m, g.end, 15]],
    bands: line(both(move(crease, -1.4, 0)), k.glow, 1.8, k.hi * 1.1) + line(both(crease), k.ink, 1.4, k.lo), seams: `M200 ${g.y + 28}L200 ${g.crotch}` + both(pocket + `M${A + 48} ${g.y + 27}L${A + 46} ${g.y + 58}`),
  }, { flush: true, panels: [{ d: b.band, tone: .03 }], over: loops(k, g, 20, [A + 12, 388 - A]) + line(`M214 ${g.y + 8}L214 ${g.y + 27}`, k.ink, 1.2, .55) + `<path d='M203 ${g.y + 16}h7v4h-7z' fill='#a9a69d' stroke='#00000066' stroke-width='.7'/>` }];
}
const drawcord = (k: Kit, y: number, l = 44, c = k.L > .7 ? k.tone(-.16) : k.tone(.6)) => { const d = `M193 ${y}C188 ${y + 16} 191 ${y + 30} 185 ${y + l}M207 ${y}C213 ${y + 14} 208 ${y + 26} 214 ${y + l - 6}`; return line(d, '#000', 4, .25, `transform='translate(1.5 2)' ${ROUND}`) + line(d, c, 3.2, 1, ROUND) + [193, 207].map(x => `<circle cx='${x}' cy='${y}' r='3' fill='#8d8a84' stroke='#00000066'/>`).join(''); };
/** Elastic waist: the band is gathered, so it is ribbed. */
function elastic(k: Kit, g: Leg, h: number, cord: string): { behind: string; layer: Look } { const b = waist(k, g, h); return { behind: b.behind, layer: { flush: true, panels: [{ d: b.band, turn: false }], bands: rib(k, b.mid, h + 12, .02, 5) + line(b.mid, k.ink, 1, .35), over: cord } }; }
const gathers = (g: Leg, h: number): Fold[] => [0, 1, 2, 3, 4, 5].map(i => { const x = 214 - g.w + i * (g.w * 2 - 28) / 5; return [x, g.y + h + 6, x + 1, g.y + h + 22, x + (i - 2.5) * 3, g.y + h + 44, 3.5]; });
function sweats(k: Kit): Look[] {
  const w = cutOf(k), g = { ...w, out: w.out + 5, inn: w.inn - 6 }, b = elastic(k, g, 24, drawcord(k, g.y + 21)), A = 200 - g.w, m = `M${g.out - 7} ${g.end - 12}Q${(g.out + g.inn) / 2} ${g.end - 3} ${g.inn + 7} ${g.end - 11}`, pocket = `M${A + 18} ${g.y + 32}C${A + 14} ${g.y + 56} ${216 - g.hip} ${g.y + 84} ${204 - g.hip} ${g.y + 96}`;
  return [{ behind: b.behind, panels: legsOf(g), bands: rib(k, both(m), 25), seams: `M200 ${g.y + 33}L200 ${g.crotch}` + both(pocket + move(m, 0, -12)), stitches: both(move(pocket, 4.5, 1)), folds: [...legFolds(g), ...gathers(g, 26)] }, b.layer];
}
function leggings(k: Kit): Look[] {
  const g: Leg = { w: 62, y: 38, hip: 82, crotch: 164, out: 143, inn: 181, end: 448 }, b = waist(k, g, 40, 6);
  return [{ behind: b.behind, panels: legsOf(g, 6), seams: `M200 ${g.y + 46}L200 ${g.crotch}`, stitches: both('M129 112C126 190 147 300 156 452') + hems(g, 8), folds: [...legFolds(g).slice(2, 6), [146, 176, 158, 250, 160, 430, 12], [256, 176, 243, 250, 241, 430, 12], [180, 306, 166, 320, 150, 318, 3], [221, 312, 236, 322, 250, 316, 3], [152, 418, 164, 430, 177, 424, 3], [248, 424, 238, 430, 224, 416, 3]] }, { flush: true, panels: [{ d: b.band, tone: .02 }], stitches: move(b.low, 0, -3) + move(b.low, 0, -5.5) }];
}
/** Sporty cloth gets an elastic waist and a cord, woven cloth a waistband and a fly. */
function shorts(k: Kit): Look[] {
  const woven = ['twill', 'denim', 'linen', 'cord', 'oxford', 'check', 'stripe', 'melange'].includes(k.tex), g: Leg = { w: 86, y: 98, hip: 107, crotch: 236, out: 80, inn: 190, end: 340 }, A = 200 - g.w, b = waist(k, g, 20), layer: Look = woven ? { flush: true, panels: [{ d: b.band, tone: .03 }], over: loops(k, g, 20, [A + 12, 164, 236, 388 - A]) + buttons(k, [[200, g.y + 18]], 4.6, k.tex === 'denim' ? '#b98a52' : k.tone(k.L < .25 ? .25 : -.45)) } : elastic(k, g, 26, drawcord(k, g.y + 21)).layer, pocket = `M${A + 24} ${g.y + 30}L${209 - g.hip} ${g.y + 96}`;
  return [{
    behind: b.behind + (woven ? label(200, g.y - 4, 22, 9) : ''), panels: legsOf(g),
    folds: [[120, 190, 116, 270, 128, 334, 17], [282, 190, 280, 270, 272, 334, 17], [196, 232, 170, 226, 138, 204, 5], [204, 233, 232, 228, 264, 210, 5], [193, 248, 174, 264, 148, 296, 5], [208, 250, 226, 272, 250, 292, 4], [92, 250, 112, 272, 118, 306, 4], [310, 256, 294, 274, 288, 300, 4], ...(woven ? [] : gathers(g, 28))],
    seams: `M200 ${g.y + 28}L200 ${g.crotch}` + both(pocket), stitches: both(move(pocket, 4, 1.5)) + hems(g, 10) + (woven ? fly(g.y + 29, 84) : ''),
  }, layer];
}

// ---------- skirts and one-pieces ----------
/** Soft pleats falling from y0 to y1 and spreading to the hem; out is the hem corner. */
const drape = (y0: number, y1: number, out: number, at: [number, number][]): Fold[] => at.map(([x, w]) => { const t = (x - 200) / 100; return [200 + t * 48, y0 + Math.abs(x - 190) % 13, 200 + t * 70, (y0 + y1) / 2, 200 + t * (200 - out) * .92, y1, w]; });
const PLEATS: [number, number][] = [[118, 14], [160, 13], [206, 14], [250, 13], [290, 13], [138, 6], [183, 5], [230, 6], [270, 5]];
function skirt(k: Kit): Look[] {
  const cut = k.o.cut ?? 'straight', out = cut === 'slim' ? 108 : cut === 'wide' ? 54 : 78, end = 420, g: Leg = { w: 66, y: 66, hip: 92, crotch: 170, out: 0, inn: 0, end: 0 }, b = waist(k, g, 18), wave = cut === 'slim' ? 0 : 7;
  const hem = (u: number) => `M${out} ${end - 8 - u}Q${out + 26} ${end + wave - u} ${out + 48} ${end + 2 - u}Q${out + 74} ${end - 4 + wave * 2 - u} 200 ${end + 8 - u}`;
  return [{
    behind: b.behind + label(200, 62, 22, 9), panels: [{ d: sym(`M200 74Q167 74 134 66C126 106 112 136 108 172C${out + 20} 256 ${out + 8} 346 ${hem(0).slice(1)}`), mid: 200 }], seams: 'M263 92L269 146', stitches: both(hem(12)),
    folds: cut === 'slim' ? [[130, 110, 124, 240, 134, 410, 16], [262, 110, 268, 240, 260, 410, 16], [116, 150, 150, 168, 176, 196, 5], [284, 154, 254, 172, 230, 200, 5]] : drape(94, end - 4, out, PLEATS),
  }, { flush: true, panels: [{ d: b.band, tone: .03 }] }];
}
function dress(k: Kit): Look {
  const out = k.o.cut === 'slim' ? 114 : k.o.cut === 'wide' ? 64 : 82, end = 442, hem = (u: number) => `M${out} ${end - 8 - u}Q${out + 26} ${end + 4 - u} ${out + 50} ${end - u}Q${out + 78} ${end + 8 - u} 200 ${end + 6 - u}`, arm = 'M123 48C104 56 84 80 68 118Q86 134 108 140Q113 135 117 128C127 100 127 78 123 48Z';
  const body = sym(`M200 100C190 82 170 60 163 36Q142 40 122 48C127 80 128 100 116 128C120 154 129 170 134 188C122 224 ${out + 14} 344 ${hem(0).slice(1)}`), neck = neckRing(k, 'M163 38C170 60 190 82 200 100C210 82 230 60 237 38', 163, 38, 7, .02, 2.8);
  return {
    ...neck, panels: [{ d: body, mid: 200 }, { d: arm, turn: 26 }, { d: flip(arm), turn: -26 }], seams: 'M132 188Q200 200 268 188' + both('M150 190L152 152'), stitches: both('M68 111Q88 127 112 133' + hem(8)),
    folds: [...drape(200, end - 6, out, PLEATS), [124, 138, 146, 156, 160, 188, 5], [276, 138, 254, 158, 238, 188, 5], [150, 76, 146, 120, 160, 180, 12], [254, 76, 250, 120, 240, 180, 12], [94, 78, 84, 100, 88, 130, 6], [306, 78, 318, 102, 314, 130, 6]],
  };
}
function jumpsuit(k: Kit): Look[] {
  const q: Cut = { ...LONG, n: 30, ny: 34, cf: 68, sx: 127, sy: 48, ux: 121, uy: 116, hx: 128, hy: 202, hc: 208 }, g: Leg = { w: 72, y: 192, hip: 83, crotch: 262, out: k.o.cut === 'slim' ? 130 : 108, inn: 185, end: 448 }, arm = shortSleeve(q, 74, 116, 108, 138), c = collar(k, 24, 22, 80, 158, 66), pocket = 'M136 214L123 252', pouch = 'M142 100L176 100L176 128L159 134L142 128Z', panels = [...sleeved(torso(q), arm, 24), ...c.leaves, { d: 'M126 188Q200 199 274 188L275 207Q200 218 125 207Z', turn: 90, tone: .06, flat: true } as Panel];
  panels[3] = { ...panels[3], under: patch(k, 'M193 64L207 64L207 208L193 208Z' + both(pouch)) };
  return [{
    panels: legsOf(g, 6), seams: `M200 214L200 262` + both(pocket), stitches: both(move(pocket, 4, 1)) + hems(g, 9),
    folds: [[140, 270, 144, 350, 148, 438, 15], [262, 270, 260, 350, 254, 438, 15], [196, 260, 174, 254, 146, 236, 5], [204, 260, 228, 256, 254, 238, 5], [193, 274, 176, 296, 160, 330, 4], [208, 276, 224, 300, 238, 326, 4], [184, 336, 158, 350, 124, 352, 4], [217, 342, 246, 354, 278, 350, 4], ...gathers({ ...g, y: 186 }, 24).slice(2, 4)],
  }, {
    behind: c.behind, panels, trim: '', folds: [[124, 124, 146, 146, 152, 190, 6], [276, 122, 256, 148, 246, 190, 6], [96, 80, 90, 100, 96, 128, 5], [304, 80, 312, 100, 306, 128, 5]], seams: both('M78 108Q94 122 113 130'), stitches: c.stitch + both('M142 107L176 107'),
    over: `<path d='M187 191h26v22h-26z' fill='none' stroke='#00000066' stroke-width='4.5'/><path d='M187 191h26v22h-26z' fill='none' stroke='${k.tone(k.L < .3 ? .4 : -.45)}' stroke-width='3'/>` + buttons(k, [[200, 76], [200, 100], [200, 124], [200, 148], [200, 172]], 3, k.tone(k.L < .25 ? .3 : -.5)),
  }];
}
function sleepwear(k: Kit): Look[] {
  const pipe = k.L > .55 ? k.tone(-.5) : k.tone(.75), g: Leg = { w: 68, y: 250, hip: 80, crotch: 330, out: 113, inn: 187, end: 450 }, q: Cut = { ...LONG, n: 34, ny: 40, sx: 110, sy: 61, ux: 97, uy: 150, hx: 98, hy: 336, hc: 342 };
  const c = 'M170 27C162 27 158 33 155 40C148 54 142 66 139 80L158 88L149 99C162 122 182 140 199.5 152C190 120 177 78 170 27Z', edgeLine = 'M155 40C148 54 142 66 139 80L158 88L149 99C162 122 182 140 199.5 152', panels = [...sleeved(torso(q, 'M200 150C188 116 176 76 166 40'), sleeve(q, 33, 314, 71, 324)), { d: c, turn: 12, tone: .04, flat: true }, { d: flip(c), turn: -12, tone: .04, flat: true }];
  panels[3] = { ...panels[3], under: patch(k, 'M193.5 146L206.5 146L206.5 342L193.5 342ZM232 168L274 168L274 210L232 210Z') };
  return [{ panels: legsOf(g, 0), folds: [[142, 350, 146, 400, 150, 446, 14], [256, 350, 256, 400, 252, 446, 14], [122, 410, 150, 424, 180, 418, 4], [280, 418, 252, 426, 222, 408, 4]], bands: line(hems(g, 13), pipe, 1.8) }, {
    behind: fill('M168 27Q200 21 232 27L238 80L200 156L162 80Z', k.tone(-.12), 1, edge(k, .6)) + fill('M166 42Q200 54 234 42L238 80L200 156L162 80Z', k.tone(-.32), 1, edge(k, .4)) + label(200, 56), panels,
    folds: [[146, 130, 138, 220, 150, 330, 18], [262, 140, 254, 230, 258, 330, 16], [102, 158, 126, 180, 138, 236, 5], [298, 156, 276, 178, 262, 226, 5], [90, 90, 64, 160, 58, 240, 13], [310, 90, 336, 164, 342, 244, 13], [82, 200, 68, 220, 48, 228, 4], [318, 194, 334, 214, 352, 220, 4], [320, 222, 336, 238, 352, 256, 4]],
    over: line(both(edgeLine + 'M33 300Q52 308 72 311') + 'M232 177L274 177M206.5 150L206.5 341', pipe, 1.8, 1, ROUND) + buttons(k, [[200, 164], [200, 207], [200, 250], [200, 293]], 3.8, k.L > .4 ? '#f3efe6' : k.tone(.5)),
  }];
}

// ---------- shoes: low ones from above, boots and heels on their side because from above they would not read ----------
/** A foot shape seen from above, grown or shrunk about its middle. */
const foot = (sx = 1, sy = 1, dy = 0) => 'M122 66C82 66 55 108 52 164C50 214 66 252 67 300C67 346 64 392 82 410C96 423 134 423 148 408C164 390 161 346 163 300C165 252 181 220 180 172C178 112 162 66 122 66Z'.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${r(116 + (+x - 116) * sx)} ${r(242 + dy + (+y - 242) * sy)}`);
const gloss = (k: Kit, d: string, w: number, o: number) => `${blurred(k, 'f', d, '#fff', w, Math.min(.8, k.hi * o))}`;

function sneaker(k: Kit): Look {
  const sole = clean(k.o.sole, '#f3f1ec'), acc = clean(k.o.accent, k.tone(k.L < .3 ? .16 : -.14)), lace = clean(k.o.lace, k.L < .3 ? '#ece9e2' : '#fbfaf7'), rows = [172, 190, 208, 226, 244, 260].map((y, i) => `M${n1(93 - i * .8)} ${y + 3}Q118 ${y - 5} ${n1(143 + i * .6)} ${y + 3}`).join(''), bow = 'M112 258C96 250 84 262 90 278M120 258C138 248 152 260 146 276M110 260C104 282 100 296 104 312M124 260C130 280 134 292 130 308';
  return {
    twin: true, ground: foot(), behind: fill(foot(), sole, 1, `stroke='#00000066'`) + line(foot(.94, .972, 1), '#000', 1, .16), panels: [{ d: foot(.86, .935, 2) }],
    trim: fill('M78 392C82 372 92 384 115 387C138 384 148 372 152 392C150 408 136 413 115 413C96 413 82 408 78 392Z', acc, 1, edge(k, .3)) + patch(k, 'M88 168C94 156 104 151 118 151C132 151 142 156 147 168C152 210 152 250 150 286L138 276C130 268 100 268 92 276L80 286C80 250 82 210 88 168Z', .03, .6) + fill('M103 164Q118 158 133 164L136 296Q115 308 96 296Z', k.tone(-.08), 1, edge(k, .45)) + fill('M114 268C92 268 84 296 85 330C86 366 94 386 115 386C136 386 144 366 145 330C146 296 137 268 114 268Z', k.tone(-.55), 1, edge(k, .8)) + fill('M114 282C98 282 93 304 94 332C95 360 100 376 115 376C130 376 135 360 136 332C137 304 131 282 114 282Z', shade(acc, -.1), .9) + fill('M94 268Q116 258 137 268L136 302Q115 312 96 302Z', k.tone(.05), 1, edge(k, .5)) + fill('M104 274h23v16h-23z', acc, .9),
    folds: [[74, 136, 82, 100, 112, 84, 9], [158, 150, 164, 190, 152, 230, 8], [74, 200, 74, 240, 80, 280, 7], [154, 300, 156, 340, 152, 376, 7]], seams: 'M60 180C78 160 92 142 118 142C146 142 158 156 174 182', stitches: 'M92 172C98 160 106 156 118 156C130 156 139 160 143 172M64 184C82 163 94 146 118 146C143 146 155 160 170 185',
    over: `<path d='${[[118, 98], [106, 104], [130, 104], [96, 113], [118, 111], [140, 113], [106, 118], [130, 118], [118, 125]].map(([x, y]) => `M${x} ${y}h.1`).join('')}' stroke='#000000${k.L < .3 ? 99 : '4d'}' stroke-width='3.4' stroke-linecap='round'/>` + line(rows, '#000', 7.5, .2, `transform='translate(1 2.5)' ${ROUND}`) + line(rows, lace, 6.4, 1, ROUND) + line(bow, '#000', 4.4, .22, `transform='translate(1 2)' ${ROUND}`) + line(bow, lace, 3.6, 1, ROUND) + gloss(k, 'M78 128C86 104 100 92 116 88', 7, 1.2),
  };
}
function loafer(k: Kit): Look {
  const apron = 'M76 188C74 146 88 113 118 112C148 113 160 146 157 188';
  return {
    twin: true, ground: foot(.95, .985), behind: fill(foot(.95, .985), clean(k.o.sole, '#1c1917'), 1, `stroke='#00000080'`), panels: [{ d: foot(.9, .955, 1) }],
    trim: fill('M115 238C94 238 86 262 84 300C82 350 88 392 115 392C142 392 148 350 147 300C145 262 137 238 115 238Z', k.tone(-.6), 1, edge(k, .9)) + fill('M115 252C100 252 95 276 93 304C91 346 96 382 115 382C134 382 139 346 138 304C136 276 130 252 115 252Z', '#a9825a') + line('M97 296C96 340 100 376 115 378', '#000', 5, .14) + fill('M108 346h15v9h-15z', '#fff', .35) + patch(k, 'M88 222Q117 208 146 222C150 246 146 262 138 272Q116 262 93 272C86 262 84 246 88 222Z', .02, .8)
      + patch(k, 'M62 196Q116 172 172 196L170 232Q116 208 64 232Z', .06, .9) + fill('M100 194Q117 190 134 194L130 200Q134 206 130 212Q117 208 104 212Q100 206 104 200Z', k.tone(-.6)),
    folds: [[72, 130, 82, 102, 112, 86, 9], [162, 140, 168, 170, 160, 196, 7], [76, 250, 78, 300, 80, 360, 6], [156, 250, 154, 300, 154, 360, 6]], seams: apron, stitches: 'M80 188C78 150 91 118 118 117C145 118 156 150 152 188M66 201Q116 178 168 201M67 226Q116 203 167 226',
    over: line(move(apron, 0, -1.6), '#fff', 1.4, k.hi * .6) + gloss(k, 'M74 130C82 106 98 92 116 88', 6, 1.8) + gloss(k, 'M100 136Q116 127 132 136', 8, 1.1) + gloss(k, 'M72 280C73 310 74 340 76 366', 3.5, 1.2),
  };
}
function sandal(k: Kit): Look[] {
  const strap = (y: number, l: number) => `M${50 + l} ${y + 16}Q116 ${y - 26} ${183 - l} ${y + 10}Q${185 - l} ${y + 30} ${182 - l} ${y + 50}Q116 ${y + 14} ${52 + l} ${y + 56}Q${48 + l} ${y + 36} ${50 + l} ${y + 16}Z`;
  const buckle = (x: number, y: number) => `<path d='M${x} ${y}h15v19h-15z' fill='none' stroke='#8f8468' stroke-width='4.2'/><path d='M${x} ${y}h15v19h-15zM${x + 1} ${y + 9.5}h17' fill='none' stroke='#cfc4a4' stroke-width='2.6'/>`;
  return [{
    twin: true, panels: [{ d: foot(), fill: '#7d6040', turn: false, flat: true }, { d: foot(.93, .965), fill: '#b79468', turn: false }],
    trim: line('M66 236C70 300 70 360 84 392M88 112C104 100 128 98 144 112', '#6d5030', 7, .18, ROUND) + line('M84 124Q116 104 150 124', '#6d5030', 6, .16, ROUND) + line('M66 146Q116 114 168 140M72 218Q116 188 160 208M72 270Q116 240 160 260', '#000', 9, .14, ROUND), folds: [[90, 280, 88, 330, 96, 396, 12]],
  }, {
    twin: true, panels: [{ d: strap(142, 0) }, { d: strap(214, 7) }],
    folds: [[68, 156, 116, 136, 166, 154, 5], [74, 230, 116, 212, 160, 228, 5]], stitches: 'M52 155Q116 121 181 148M53 193Q116 155 181 187M60 227Q116 194 175 220M60 265Q116 228 174 259', over: buckle(60, 158) + buckle(66, 230) + `<path d='${[84, 94, 104].map(x => `M${x} ${n1(166.5 - (x - 82) * .3)}h.1M${x + 6} ${n1(238.5 - (x - 82) * .3)}h.1`).join('')}' stroke='#00000099' stroke-width='3.4' stroke-linecap='round'/><path d='M102 352h28v14h-28z' fill='none' stroke='#6d503099' stroke-width='1.2'/>`,
  }];
}
function boot(k: Kit): Look {
  const at = (d: string) => move(d, 78, 24), foldAt = (f: Fold): Fold => f.map((v, i) => i < 6 ? v + (i % 2 ? 24 : 78) : v) as Fold, sole = 'M26 222L268 220C275 226 275 234 268 239L116 240L112 254L30 254C24 246 22 234 26 222Z', gore = 'M68 40L104 40C104 80 106 112 114 134Q96 146 80 136C70 108 68 74 68 40Z';
  return {
    again: [-66, 176], ground: at(sole), behind: fill(at(sole), clean(k.o.sole, '#211d1a'), 1, `stroke='#00000080'`) + line(at('M28 227L270 225'), '#fff', 1.2, .18) + fill(at('M38 44C34 20 40 8 47 11Q52 14 56 44Z'), k.tone(-.12), 1, edge(k, .8)),
    panels: [{ d: at('M36 36C62 27 98 27 124 36C122 76 124 104 138 124C160 144 210 146 244 172C264 188 272 204 270 222L27 224C22 200 33 162 35 122C38 90 38 62 36 36Z') }],
    trim: fill(at('M39 36C62 43 98 43 121 36C98 29 62 29 39 36Z'), k.tone(-.62)) + fill(at(gore), k.tone(k.L < .2 ? -.35 : -.45), 1, edge(k, .8)) + line(at([74, 80, 86, 92, 98].map(x => `M${x} 41C${x} 80 ${x + 2} 110 ${x + 8} ${138 - Math.abs(x - 86) * .3}`).join('')), k.L < .2 ? '#fff' : '#000', 1.8, k.L < .2 ? .14 : .35),
    seams: at('M96 142C92 170 91 198 93 226'), stitches: at('M64 38C64 76 66 110 77 140Q96 151 118 137C109 112 108 80 108 38'), folds: ([[48, 60, 42, 130, 40, 206, 10], [126, 60, 124, 106, 140, 134, 6], [140, 134, 160, 158, 158, 196, 5], [154, 146, 178, 166, 182, 196, 4], [66, 160, 74, 186, 70, 214, 5]] as Fold[]).map(foldAt), shine: gloss(k, at('M176 154C212 162 242 178 256 202'), 6, 1.7) + gloss(k, at('M47 56C48 112 38 166 36 206'), 4.5, 1.1),
  };
}
function heel(k: Kit): Look {
  const at = (d: string) => move(d, 58, 40), sole = clean(k.o.sole, shade(k.c, -.55)), spike = 'M29 106C33 146 42 186 46 212L54 212C56 180 66 152 101 134L108 112Z', under = 'M94 124C128 140 160 180 204 204C238 215 290 215 322 207L322 212C290 220 238 220 202 210C156 188 128 150 94 132Z';
  return {
    again: [-46, 186], ground: at(spike) + at(under), behind: fill(at(spike), k.tone(-.1), 1, edge(k, .8)) + line(at('M38 122C41 150 46 186 50 210'), '#fff', 3, k.hi * .8) + fill(at('M45 209L56 209L55 215L46 215Z'), '#1c1917') + fill(at(under), sole) + fill(at('M42 46C60 48 88 62 122 80C162 100 206 114 232 134L200 150L60 90Z'), k.tone(-.45), 1, edge(k, .8)) + fill(at('M50 54C70 60 96 74 124 88C160 106 196 118 218 132L190 140L70 90Z'), '#c9a27c'),
    panels: [{ d: at('M42 46C36 44 32 48 31 56C28 76 24 94 29 114C46 126 70 122 96 126C130 140 160 180 204 204C238 214 290 214 320 208C327 205 322 197 310 188C284 168 256 150 232 134C200 134 164 128 130 108C98 90 74 60 42 46Z') }],
    folds: [[40, 70, 38, 90, 44, 112, 6], [110, 118, 150, 146, 196, 190, 7], [232, 142, 226, 166, 210, 190, 6]], stitches: at('M43 51C74 66 98 95 129 113C164 133 198 139 230 139'), shine: gloss(k, at('M240 152C268 166 292 182 308 198'), 5, 1.8) + gloss(k, at('M39 62C38 80 36 94 40 108'), 4, 1.2),
  };
}

// ---------- everything else ----------
const seven = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7];
function beanie(k: Kit): Look[] {
  const ribs = seven.map(i => `M${n1(200 + i * 14.6)} 290C${200 + i * 15} 200 ${200 + i * 9} 124 ${n1(200 + i * 2.5)} 96`).join(''), fine = ['rib', 'jersey', 'knit'].includes(k.tex);
  return [{ panels: [{ d: 'M94 292C88 170 130 92 200 92C270 92 312 170 306 292Z', turn: false }], bands: fine ? line(ribs, k.ink, 4.6, k.lo * .7) + line(move(ribs, -3.6, 0), '#fff', 3.2, k.hi * .36) : '', folds: [[132, 150, 118, 210, 120, 270, 14], [268, 130, 286, 200, 280, 270, 14], [150, 116, 200, 104, 250, 116, 12], [96, 262, 200, 244, 304, 262, 8]] },
    { panels: [{ d: 'M84 276Q200 254 316 276C322 280 326 320 321 362Q200 386 79 362C74 320 78 280 84 276Z', turn: false }], bands: rib(k, 'M66 320Q200 311 334 320', 116, .03, 8.8), folds: [[90, 288, 200, 266, 310, 288, 7], [96, 352, 200, 374, 304, 352, 7]] }];
}
function cap(k: Kit): Look[] {
  const curve = (y: number, w: number, d: number) => `M${200 - w} ${y}Q200 ${y - d} ${200 + w} ${y}`;
  return [{
    panels: [{ d: 'M88 280C78 176 124 100 200 100C276 100 322 176 312 280Q200 236 88 280Z' }], seams: 'M200 102L200 246M196 101C146 122 124 182 122 262M204 101C254 122 276 182 278 262', stitches: 'M194 102L194 246M206 102L206 246', folds: [[140, 150, 120, 210, 126, 262, 16], [258, 130, 280, 196, 276, 256, 15], [186, 116, 178, 180, 188, 240, 13]],
    over: `<ellipse cx='200' cy='100' rx='9' ry='4.5' fill='${k.tone(.06)}' ${edge(k, .7)}/><path d='M158 154h.1M242 154h.1M126 204h.1M274 204h.1' stroke='${k.tone(.14)}' stroke-width='8' stroke-linecap='round'/><path d='M158 154h.1M242 154h.1M126 204h.1M274 204h.1' stroke='${k.tone(-.6)}' stroke-width='4.6' stroke-linecap='round'/>`,
  }, { panels: [{ d: 'M84 272Q200 218 316 272C342 300 342 330 326 346Q200 302 74 346C58 330 58 300 84 272Z' }], stitches: [282, 294, 306, 318, 330].map((y, i) => curve(y, 150, 58 - i * 3)).join(''), folds: [[96, 286, 200, 236, 304, 286, 14], [90, 336, 200, 292, 310, 336, 8], [82, 300, 80, 318, 84, 334, 7]] }];
}
function scarf(k: Kit): Look[] {
  const fringe = (x0: number, x1: number, y: number, l: number) => { const n = 13; return rep(n, i => { const x = x0 + (x1 - x0) * (i + .5) / n, w = (k.rnd() - .5) * 5; return `M${Math.round(x)} ${y}Q${Math.round(x + w)} ${y + l * .5} ${n1(x + w * .6)} ${Math.round(y + l - k.rnd() * 4)}`; }); };
  const tassels = (d: string) => line(move(d, 2, 4), '#000', 5, .16) + line(d, k.tone(-.3), 5.6, 1, ROUND) + line(d, k.tone(.05), 3.6, 1, ROUND) + (k.o.color2 ? line(d, k.c2, 3.6, .35, ROUND) : '');
  return [{ behind: tassels(fringe(196, 296, 398, 34)), panels: [{ d: 'M170 58Q236 42 282 54Q292 60 291 76C297 180 290 290 298 400Q246 408 194 402C188 290 186 170 170 58Z', turn: 2, mid: 240 }], folds: [[262, 74, 254, 220, 268, 392, 17], [234, 176, 262, 194, 292, 190, 5], [232, 296, 260, 314, 294, 306, 5]] },
    { behind: tassels(fringe(110, 224, 379, 36)), panels: [{ d: 'M103 76Q104 60 116 56Q170 42 214 50Q226 52 227 66C234 170 222 280 226 380Q166 390 108 382C112 270 98 170 103 76Z', turn: -1, mid: 166 }], stitches: 'M106 375Q166 383 230 373', folds: [[132, 70, 124, 200, 138, 376, 18], [190, 64, 202, 210, 186, 376, 18], [108, 78, 150, 62, 222, 70, 8], [106, 158, 140, 180, 176, 184, 5], [226, 244, 190, 268, 150, 270, 5]] }];
}
function gloves(k: Kit): Look {
  const knitted = !['leather', 'satin'].includes(k.tex), band = 'M50 392Q94 401 138 392';
  return {
    twin: true, panels: [{ d: 'M56 420C57 384 56 352 52 324C44 292 38 262 36 236C34 202 30 180 27 160C26 142 47 138 52 154C56 174 60 192 64 210C63 174 60 144 59 120C59 100 84 98 86 118C88 142 89 170 90 204C91 164 91 132 92 104C93 84 117 84 118 104C118 132 118 168 117 206C120 174 124 146 128 124C131 106 153 109 152 128C150 158 147 200 145 238C151 226 160 210 170 202C184 193 197 206 188 221C173 245 161 284 142 314C135 334 131 380 131 420Q94 428 56 420Z' }],
    bands: knitted ? rib(k, band, 60) : '', seams: 'M64 210Q68 220 66 230M90 204Q91 216 90 226M117 206Q115 218 116 228' + (knitted ? 'M46 362Q94 371 142 362' : ''), stitches: knitted ? '' : 'M50 408Q94 416 138 408M72 244L76 300M91 240L92 300M111 244L108 300',
    folds: [[40, 176, 46, 206, 50, 232, 5], [68, 120, 70, 156, 74, 204, 5], [100, 106, 102, 150, 102, 200, 5], [138, 124, 134, 156, 130, 204, 5], [64, 250, 64, 310, 72, 400, 13], [120, 240, 122, 300, 116, 400, 12], [178, 212, 162, 236, 148, 268, 5], [134, 324, 110, 338, 84, 336, 4], [56, 330, 72, 346, 96, 350, 4]], shine: k.tex === 'leather' ? gloss(k, 'M50 240C54 280 62 310 66 340M74 124L78 190M104 110L105 180', 4, 1.2) : '',
  };
}
function belt(k: Kit): Look {
  const frame = 'M169 306h60q5 0 5 5v52q0 5 -5 5h-60q-5 0 -5 -5v-52q0 -5 5 -5z';
  return {
    ground: 'M46 232C50 106 350 106 354 232L354 262C346 150 54 150 46 262Z', behind: fill('M46 232C50 106 350 106 354 232L354 262C346 150 54 150 46 262Z', k.tone(k.L < .2 ? .12 : -.36), 1, edge(k, .8)) + line('M52 222C70 118 330 118 348 222', '#000', 6, .16),
    panels: [{ d: 'M46 230C46 342 354 342 354 230C357 240 357 260 354 274C350 386 50 386 46 274C43 260 43 240 46 230Z' }], trim: patch(k, 'M262 310Q258 332 262 356L250 358Q246 334 250 312Z', -.1, .9), folds: [[70, 276, 130, 340, 210, 342, 14], [340, 284, 300, 334, 244, 346, 11]],
    stitches: 'M46 240C54 348 346 348 354 240M46 268C56 372 344 372 354 268', shine: gloss(k, 'M62 276C82 318 120 334 160 342', 8, 1.3),
    over: `<g fill='none'><path d='${frame}M167 337h64' stroke='#00000059' stroke-width='9' transform='translate(1.5 3)'/><path d='${frame}M167 337h64' stroke='#8f8976' stroke-width='8.5'/><path d='${frame}M167 336h64' stroke='#c9c2ae' stroke-width='5.5'/></g><path d='M168 305h62' stroke='#ffffffcc' stroke-width='1.6'/>` + [[280, 330], [298, 322], [315, 311]].map(([x, y]) => `<ellipse cx='${x}' cy='${y}' rx='2.6' ry='3.2' fill='#000000b2'/>`).join(''),
  };
}
function bag(k: Kit): Look {
  const h = 'M138 196C136 60 264 60 262 196', tab = 'M122 188L154 186L154 238L122 238Z', cord = (d: string, t: number) => line(d, k.ink, 12.5, .7) + line(d, k.tone(t), 11) + line(move(d, -1.5, -1.5), '#fff', 2.5, k.hi * .5);
  return {
    behind: `${blurred(k, 's', move(h, 5, 2), '#000', 11, .3)}` + cord(move(h, 0, -13), -.22) + fill('M82 190Q200 168 318 190L318 200L82 200Z', k.tone(-.5), 1, edge(k)), panels: [{ d: 'M80 190Q78 184 86 184Q200 178 314 184Q322 184 320 190C327 262 334 338 338 412Q338 428 324 428L76 428Q62 428 62 412C66 338 73 262 80 190Z' }],
    seams: 'M60 356Q200 364 340 356M60 212Q200 204 340 212', stitches: 'M60 361Q200 369 340 361M60 191Q200 184 340 191M60 208Q200 200 340 208', folds: [[104, 230, 92, 310, 100, 416, 18], [300, 230, 306, 320, 296, 416, 18], [200, 220, 190, 300, 204, 416, 16], [146, 240, 170, 262, 176, 310, 6], [254, 240, 230, 264, 226, 304, 6], [70, 350, 90, 370, 94, 416, 5], [330, 346, 312, 370, 308, 416, 5]],
    over: patch(k, both(tab), .04, .7) + cord(h, .04) + line(both('M126 198L126 234L150 234L150 197'), k.L < .3 ? k.tone(.4) : k.ink, 1.1, .5, `stroke-dasharray='3 2'`) + `<path d='M138 202h.1M138 226h.1M262 202h.1M262 226h.1' stroke='#6f6650' stroke-width='8' stroke-linecap='round'/><path d='M138 201.5h.1M138 225.5h.1M262 201.5h.1M262 225.5h.1' stroke='#cdbf98' stroke-width='6' stroke-linecap='round'/>`,
  };
}
function swimwear(k: Kit): Look | Look[] {
  if (k.o.cut === 'slim') return swimsuit(k);
  const g: Leg = { w: 84, y: 118, hip: 102, crotch: 244, out: 84, inn: 190, end: 326 }, b = elastic(k, g, 24, drawcord(k, g.y + 20, 52, '#f3f0e8') + `<path d='M183 ${g.y + 66}h4.5v8h-4.5zM212 ${g.y + 60}h4.5v8h-4.5z' fill='#b4b2ab' stroke='#00000066' stroke-width='.7'/>`), A = 200 - g.w, pocket = `M${A + 22} ${g.y + 28}L${209 - g.hip} ${g.y + 86}`;
  return [{
    behind: b.behind, panels: legsOf(g), seams: `M200 ${g.y + 33}L200 ${g.crotch}` + both(pocket), stitches: both(move(pocket, 4, 1.5) + `M${g.out + 12} 296L${g.out + 8} 326`) + hems(g, 9),
    folds: [[122, 200, 116, 270, 128, 320, 16], [280, 200, 280, 270, 270, 320, 16], [196, 240, 170, 234, 140, 214, 5], [204, 241, 232, 236, 262, 218, 5], [193, 256, 176, 270, 152, 300, 5], [208, 258, 226, 278, 248, 296, 4], ...gathers(g, 26)],
  }, b.layer];
}
function swimsuit(k: Kit): Look {
  return { behind: fill('M148 60C166 110 234 110 252 60L262 176L138 176Z', k.tone(-.4), 1, edge(k)), panels: [{ d: sym('M200 164C174 160 154 124 149 60Q140 57 132 60C132 106 126 132 110 158C116 196 128 222 126 248C122 282 108 306 98 326C134 336 168 366 184 404Q192 410 200 410'), mid: 200 }], stitches: both('M145 60C150 134 174 164 200 169M136 60C136 110 130 136 115 160M100 330C138 340 172 370 188 408'), folds: [[140, 180, 152, 236, 142, 306, 15], [256, 180, 246, 236, 258, 306, 15], [200, 180, 192, 270, 204, 390, 14], [128, 236, 156, 246, 182, 232, 4], [272, 238, 246, 250, 220, 238, 4], [118, 162, 142, 180, 156, 206, 5], [282, 162, 260, 182, 246, 204, 5]] };
}

// ---------- choosing and assembling ----------
const DRAW: Record<GarmentType, (k: Kit) => Look | Look[]> = { tee, shirt, polo, roll, knit, cardigan, hoodie, overshirt, blazer, coat, jacket, shell, gilet, jeans, chinos, trousers, sweats, leggings, shorts, skirt, dress, jumpsuit, sneaker, boot, loafer, sandal, heel, beanie, cap, scarf, gloves, belt, bag, sleepwear, swimwear };
/** Words a shop or a model may use for a type we do not have. */
const ALIAS: [RegExp, GarmentType][] = [
  [/swim|bikini/, 'swimwear'], [/pyjama|pajama|sleep|night/, 'sleepwear'],
  [/boot(?!.?(cut|leg))/, 'boot'], [/heel|pump|stiletto/, 'heel'], [/sandal|slide|flip/, 'sandal'], [/loafer|derby|brogue|mocc|oxford shoe/, 'loafer'], [/shoe|trainer|sneak/, 'sneaker'],
  [/polo/, 'polo'], [/cardi/, 'cardigan'], [/hood|sweatshirt/, 'hoodie'], [/turtle|roll/, 'roll'], [/jumper|sweater|knit|pullover/, 'knit'], [/t-?shirt|\btop\b/, 'tee'], [/blouse|shirt/, 'shirt'],
  [/vest|gilet|waistcoat|warmer/, 'gilet'], [/rain|anorak|parka|shell/, 'shell'], [/\bsuit|blazer/, 'blazer'], [/coat|trench/, 'coat'], [/jacket|bomber/, 'jacket'],
  [/jean|denim/, 'jeans'], [/jogger|sweat|track/, 'sweats'], [/legging|tight/, 'leggings'], [/short/, 'shorts'], [/chino/, 'chinos'], [/trouser|pant|slack/, 'trousers'], [/skirt/, 'skirt'], [/dress|gown/, 'dress'], [/overall|playsuit|dungaree/, 'jumpsuit'],
  [/glove|mitten/, 'gloves'], [/scar[fv]|shawl/, 'scarf'], [/belt/, 'belt'], [/beanie/, 'beanie'], [/hat|cap/, 'cap'], [/bag|pack|tote/, 'bag'],
];
const typeOf = (t: unknown): GarmentType => { const s = String(t ?? '').toLowerCase(); return Object.hasOwn(DRAW, s) ? s as GarmentType : ALIAS.find(([re]) => re.test(s))?.[1] ?? 'tee'; };
const LEATHERY = new Set<GarmentType>(['sneaker', 'boot', 'loafer', 'sandal', 'heel', 'belt', 'bag']);
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

function kit(o: Partial<Art>): Kit {
  const type = typeOf(o?.type), key = hash(JSON.stringify([o])), raw = clean(o?.color), v = lum(raw);
  // Pure black and pure white have no room for light and shade, so both are pulled in a little.
  const c = v < .09 ? shade(raw, .1 - v * .5) : v > .97 ? shade(raw, -.03) : raw, L = lum(c), asked = String(o?.tex ?? '').toLowerCase(), tex = Object.hasOwn(WEAVE, asked) ? asked : LEATHERY.has(type) ? 'leather' : 'jersey';
  const c2 = clean(o?.color2, L > .5 ? shade(c, -.62) : shade(c, .72)), wash = TWO_TONE.has(tex) ? 1 - .75 * Math.max(0, L - lum(c2)) : 1;   // light meant for white cloth would bleach its navy stripes
  return { o: { ...o, type, color: c } as Art, id: 'r' + (key % 60466176).toString(36), c, c2, L, hi: Math.max(.17 - .3 * L, .1 + .62 * L * L + .1 * L) * wash, lo: .62 - .4 * L, ink: shade(c, L < .15 ? -.8 : -.7), glow: glowOf(c), tex, sheen: SHEEN[tex] ?? 1, tone: n => shade(c, n), rnd: random(key), turns: new Map() };
}
/** Cloth in the light: brighter in its own hue first, then a little whiter, so blue never turns chalky. */
function glowOf(c: string): string { const n = parseInt(c.slice(1), 16), v = [n >> 16, n >> 8 & 255, n & 255], s = Math.min(2.2, 255 / Math.max(...v, 1)); return '#' + v.map(x => hex2(x * s * .62 + 255 * .38)).join(''); }
const cache = new Map<string, string>();
/** The drawing as a data URI for an <img>. Never throws and never comes back empty: unknown types, textures and colours fall back to something sensible. */
function svg(o: Partial<Art>): string {
  const key = JSON.stringify(o ?? {}), hit = cache.get(key);
  if (hit) return hit;
  const k = kit(o ?? {}), body = [DRAW[k.o.type as GarmentType](k)].flat().map((l, i) => render(k, l, i)).join(''), cloth = WEAVE[k.tex](k);
  const blur = (n: string, s: number) => `<filter id='${k.id}${n}' x='0' y='0' width='${W}' height='${H}' filterUnits='userSpaceOnUse'><feGaussianBlur stdDeviation='${s}'/></filter>`;
  // Weave variants: turned to follow a sleeve, and slid sideways so a cable or a check sits on the middle of its panel.
  const turned = [...k.turns].map(([v, id]) => { const [a, mid] = v.split('|').map((x, i) => i && !x ? NaN : +x), t = a * Math.PI / 180, slide = Number.isNaN(mid) ? 0 : (mid * Math.cos(t) + 250 * Math.sin(t) - (cloth.mid ?? cloth.w / 2)) % cloth.w; return `<pattern id='${k.id}t${id}' href='#${k.id}t'${k.tex === 'colourblock' ? '' : ` patternTransform='rotate(${a}) translate(${n1(slide)} 0)'`}/>`; }).join('');
  // Every panel is rounded by the same gradient; h is the same light on a mirrored piece.
  const form = (id: string, x1: number, x2: number) => `<linearGradient id='${k.id}${id}' x1='${x1}' x2='${x2}' y2='.4'><stop stop-color='${veil(k.glow, k.hi * .4)}'/><stop offset='.28' stop-color='${veil(k.glow, k.hi * .6)}'/><stop offset='.5' stop-color='${k.glow}00'/><stop offset='.56' stop-color='${k.ink}00'/><stop offset='1' stop-color='${veil(k.ink, k.lo * .5)}'/></linearGradient>`;
  const defs = pattern(k.id + 't', cloth) + turned + blur('s', 6) + blur('b', 9) + blur('f', 2.4) + form('g', 0, 1) + (body.includes(k.id + 'h)') ? form('h', 1, 0) : '');
  const out = 'data:image/svg+xml,' + `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' width='${W * 1.5}' height='${H * 1.5}' stroke-linejoin='round' color-interpolation-filters='sRGB'><defs>${defs}</defs>${body}</svg>`.replace(/[%#<>"]/g, encodeURIComponent);
  cache.set(key, out);
  return out;
}
/** One weave as a standalone pattern, at half size, for the to-scale fit drawing. */
function tile(o: Partial<Art>, id: string): string { const k = kit(o ?? {}); return pattern(id, WEAVE[k.tex](k), k.tex === 'colourblock' ? '' : 'scale(.5)'); }
export { svg, shade, lum, tile };
