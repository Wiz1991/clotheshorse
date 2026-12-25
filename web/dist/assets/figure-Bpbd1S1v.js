import { qt as a, gi as i, Kt as n, dr as r, Jt as t } from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as o } from './units-BN8qqY8A.js';

var s = e(i(), 1);
var c = `dresser.unit`;
var l = new Set();
var u = null;
function d() {
  return (u ??= (function () {
    try {
      return localStorage.getItem(c) === `in` ? `in` : `cm`;
    } catch {
      return `cm`;
    }
  })());
}
function f(e) {
  u = e;
  try {
    localStorage.setItem(c, e);
  } catch {}
  for (const e of l) {
    e();
  }
}
function p(e) {
  return (l.add(e), () => l.delete(e));
}
var m = () => s.useSyncExternalStore(p, d);
var h = e => String(Math.round(e * 100) / 100);
var g = (e, t, n) => e + (t - e) * n;
var _ = (e, t, n) => Math.max(t, Math.min(n, e));
var v = (e, t = `#8a8d94`) => (/^#[0-9a-f]{6}$/i.test(e ?? ``) ? e : t);
var ee = 0.36;
function y(e, t = !0) {
  const n = e.length;
  const r = r => e[t ? (r + n) % n : _(r, 0, n - 1)];
  const i = e => {
    const t = r(e - 1);
    const n = r(e + 1);
    const i = Math.hypot(n[0] - t[0], n[1] - t[1]) || 1;
    return r(e)[2] ? [0, 0] : [(n[0] - t[0]) / i, (n[1] - t[1]) / i];
  };
  let a = `M${h(e[0][0])} ${h(e[0][1])}`;
  for (let e = 0; e < (t ? n : n - 1); e++) {
    const t = r(e);
    const n = r(e + 1);
    const o = `${h(n[0])} ${h(n[1])}`;
    if (t[2] && n[2]) {
      a += `L${o}`;
      continue;
    }
    const s = Math.hypot(n[0] - t[0], n[1] - t[1]) * ee;
    const c = i(e);
    const l = i(e + 1);
    const u = `${h(t[0] + c[0] * s)} ${h(t[1] + c[1] * s)}`;
    const d = `${h(n[0] - l[0] * s)} ${h(n[1] - l[1] * s)}`;
    a += `C${u} ${d} ${o}`;
  }
  return a + (t ? `Z` : ``);
}
var b = e => e.map(([e, t, n]) => [-e, t, n]);
function x(e) {
  const t = b(e)
    .reverse()
    .filter(([e]) => e !== 0);
  return y([...e, ...t]);
}
var S = e => `${e}<g transform="scale(-1 1)">${e}</g>`;
function C(e, t = 0.35, n = 0.4, r = `#000`, i = ``) {
  const a = i && ` stroke-dasharray="${i}"`;
  return `<path d="${y(e, !1)}" fill="none" stroke="${r}" stroke-width="${t}" stroke-opacity="${n}" stroke-linecap="round"${a}/>`;
}
var w = (e, t, n = 0.3) =>
  `<path d="${y(e)}" fill="${t}" stroke="#000" stroke-opacity="${n}" stroke-width=".3"/>`;
var T = (e, t, n, r) =>
  `<circle cx="${h(e)}" cy="${h(t)}" r="${n}" fill="${r}" stroke="#000" stroke-opacity=".4" stroke-width=".2"/>`;
var E = `1 .7`;
var te = `#RIB`;
var D = `url(${te})`;
var ne = {
  women: { height: 166, chest: 91, waist: 75, hip: 100, shoulder: 39, arm: 57.5, inseam: 76 },
  men: { height: 178, chest: 98, waist: 84, hip: 99, shoulder: 45, arm: 63, inseam: 81 },
  any: { height: 172, chest: 95, waist: 80, hip: 100, shoulder: 42, arm: 60, inseam: 78 },
};
function O(e = {}, t = `any`) {
  const n = ne[t] ?? ne.any;
  const r = [`chest`, `waist`, `hip`].filter(t => e[t]).map(t => e[t] / n[t]);
  const i = r.length ? r.reduce((e, t) => e + t, 0) / r.length : 1;
  const a = (e.height ?? n.height) / n.height;
  return {
    height: e.height ?? n.height,
    chest: e.chest ?? Math.round(n.chest * i),
    waist: e.waist ?? Math.round(n.waist * i),
    hip: e.hip ?? Math.round(n.hip * i),
    shoulder: e.shoulder ?? n.shoulder * a * (1 + (i - 1) * 0.4),
    arm: e.arm ?? n.arm * a,
    inseam: e.inseam ?? n.inseam * a,
  };
}
function re(e) {
  const { height: t, inseam: n } = e;
  const r = Math.max(t * 0.818, n + 42);
  const i = e => g(n, r, e);
  const a = {
    height: t,
    crotch: n,
    shoulder: r,
    neck: r + t * 0.024,
    chin: t * 0.872,
    armpit: i(0.8),
    chest: i(0.73),
    waist: i(0.475),
    hip: i(0.11),
    knee: t * 0.283,
    calf: t * 0.2,
    ankle: t * 0.046,
    chestHalf: e.chest * 0.163,
    waistHalf: e.waist * 0.171,
    hipHalf: e.hip * 0.176,
    neckHalf: _(e.chest * 0.061, 5, 7.6),
    shoulderHalf: e.shoulder / 2,
    armLength: e.arm,
    upperArm: e.chest * 0.05,
    elbow: e.chest * 0.042,
    wrist: Math.min(3.3, e.chest * 0.029),
  };
  return { ...a, torsoAt: ie(a), legAt: ae(a, e.hip), armAt: oe(a) };
}
function ie(e) {
  const t = [
    [e.chestHalf * 0.98, e.armpit],
    [e.chestHalf, e.chest],
    [e.waistHalf, e.waist],
    [e.hipHalf, e.hip],
    [e.hipHalf * 0.985, e.crotch],
  ];
  return e => {
    if (e >= t[0][1]) {
      return t[0][0];
    }
    const n = t.findIndex(([, t]) => e >= t);
    if (n < 0) {
      return t[4][0];
    }
    const [r, i] = t[n - 1];
    const [a, o] = t[n];
    const s = (i - e) / (i - o);
    return g(r, a, s * s * (3 - 2 * s));
  };
}
function ae(e, t) {
  const n = (t / 99) ** 0.6;
  const r = [
    { centre: e.hipHalf * 0.5, half: e.hipHalf * 0.475, y: e.crotch - 3 },
    { centre: 9.2 * n, half: 6 * n, y: e.knee + 5 },
    { centre: 9.3 * n, half: 5.4 * n, y: e.knee - 3 },
    { centre: 9.8 * n, half: 5.8 * n, y: e.calf },
    { centre: 10 * n, half: 3.6, y: e.ankle },
  ];
  return e => {
    if (e >= r[0].y) {
      return r[0];
    }
    const t = r.findIndex(t => e >= t.y);
    if (t < 0) {
      return r[4];
    }
    const n = r[t - 1];
    const i = r[t];
    const a = (n.y - e) / (n.y - i.y);
    return { centre: g(n.centre, i.centre, a), half: g(n.half, i.half, a) };
  };
}
function oe(e) {
  const { armLength: t, elbow: n, wrist: r } = e;
  const i = e.shoulderHalf - 4;
  const a = e.shoulder - 1;
  const o = (e.chestHalf + 1.2 + n - i) / (0.42 * t);
  const s = (e.hipHalf + 3 + r - i) / t;
  const c = Math.asin(_(Math.max(o, s), 0.15, 0.45));
  return (e, t = 0, n) => [
    i + Math.sin(c) * e + Math.cos(c) * t,
    a - Math.cos(c) * e + Math.sin(c) * t,
    n,
  ];
}
function k(e) {
  return [...se(e), ...ce(e)];
}
function se(e) {
  const { armLength: t, upperArm: n, elbow: r, wrist: i, neckHalf: a, armAt: o } = e;
  return [
    [0, e.chin + 3],
    [a * 0.94, e.chin + 2.5],
    [a * 0.96, e.neck + 2],
    [a * 1.9, e.shoulder + 2.6],
    [e.shoulderHalf - 3, e.shoulder + 0.5],
    o(6, n - 0.2),
    o(t * 0.28, n),
    o(t * 0.52, r),
    o(t * 0.68, r),
    o(t - 1, i),
    o(t + 5, 3.9),
    o(t + 11, 3.3),
    o(t + 17.5, 1.2),
    o(t + 18, -0.8),
    o(t + 12, -2.6),
    o(t + 8, -4.4),
    o(t + 3, -3.4),
    o(t - 1, -i),
    o(t * 0.7, -r * 0.98),
    o(t * 0.46, -r),
  ];
}
function ce(e) {
  const t = (e.chest + e.waist) / 2;
  const n = (e.hip + e.waist) / 2;
  const r = e.crotch - 14;
  const i = e.legAt(r);
  const a = e.legAt(e.knee);
  const o = e.legAt(e.calf);
  const s = e.legAt(e.ankle);
  return [
    [e.chestHalf + 0.5, e.armpit - 1, 1],
    [e.chestHalf, e.chest - 1],
    [e.torsoAt(t), t],
    [e.waistHalf, e.waist],
    [e.torsoAt(n) + 0.3, n],
    [e.hipHalf, e.hip],
    [i.centre + i.half + 0.8, r],
    [a.centre + a.half, e.knee],
    [o.centre + o.half, e.calf],
    [s.centre + s.half, e.ankle + 2],
    [s.centre + 5.4, 2.4],
    [s.centre + 5.2, 0.2],
    [s.centre - 2.6, 0.2],
    [s.centre - 3.4, 2.6],
    [s.centre - s.half, e.ankle + 2],
    [o.centre - o.half * 0.95, e.calf],
    [a.centre - a.half, e.knee],
    [i.centre - i.half, r],
    [0.5, e.crotch - 3],
    [0, e.crotch, 1],
  ];
}
function le({ chin: e, height: t }) {
  const n = t - e;
  const r = t * 0.0425;
  return x([
    [0, t],
    [r * 0.72, t - n * 0.1],
    [r, t - n * 0.42],
    [r * 0.86, e + n * 0.26],
    [r * 0.42, e + n * 0.03],
    [0, e],
  ]);
}
var ue = `'Helvetica Neue',Helvetica,Arial,sans-serif`;
var de = 5;
var A = 15;
var et = 10;
var j = ({ x: e, y: t, text: n, size: r, colour: i, weight: a = 500 }, o) =>
  `<text x="${h(e)}" y="${o.toScreen(t)}" font-size="${r}" font-weight="${a}" fill="${i}" text-anchor="start" font-family="${ue}">${n}</text>`;
function tt(e, t, n) {
  const r = n === `in` ? 50.8 : 50;
  const i = e => (e ? (n === `in` ? `${e * 20} in` : `${e * 50} cm`) : `Floor`);
  return [0, 1, 2, 3]
    .filter(t => t * r < e.height - 6)
    .map(e => {
      const n = e * r;
      return (
        `<path d="M${h(-t.half + 1)} ${t.toScreen(n)}h4" stroke="#111" stroke-opacity=".45" stroke-width=".4"/>` +
        j({ x: -t.half + 6, y: n - 1.5, text: i(e), size: 4.4, colour: `#6b6b6b` }, t)
      );
    })
    .join(``);
}
function nt(e, t, n, r) {
  const i = e
    .filter(e => e.k !== `good`)
    .flatMap(e => {
      const n = t[e.part];
      return n ? [{ row: e, target: n, y: n[1] }] : [];
    })
    .sort((e, t) => t.y - e.y);
  return (rt(i), i.map(e => it(e, n, r)).join(``));
}
function rt(e) {
  for (let t = 1; t < e.length; t++) {
    const n = e[t - 1].y;
    n - e[t].y < A && (e[t].y = n - A);
  }
  for (let t = e.length - 1; t >= 0; t--) {
    const n = et + (e.length - 1 - t) * A;
    e[t].y < n && (e[t].y = n);
  }
}
function it({ row: e, target: t, y: n }, r, i) {
  const a = e.k === `tight` || e.k === `loose` ? `#c81e1e` : `#111`;
  const [s, c] = t;
  const l = r.notesX + 1.6;
  const u = `<path d="M${h(s)} ${r.toScreen(c)}L${h(r.notesX - 1.5)} ${r.toScreen(n)}h1.8" fill="none" stroke="${a}" stroke-width=".5"/>`;
  const d = `<circle cx="${h(s)}" cy="${r.toScreen(c)}" r="1.5" fill="${a}" stroke="#fff" stroke-width=".5"/>`;
  const f = { x: l, y: n + 0.5, text: e.part, size: 4.7, colour: a, weight: 600 };
  const p = o(e.diff, i);
  return u + d + j(f, r) + j({ x: l, y: n - 4.7, text: p, size: 4.7, colour: a }, r);
}
var at = e => ({
  base: e,
  dark: t(e, -0.14),
  light: t(e, 0.07),
  button: a(e) > 0.6 ? `#f3efe5` : t(e, -0.5),
});
var ot = 40;
var st = e => e <= ot;
var M = (e, t, n) => e * Math.max(0.985, t / n);
var ct = e => e.map(([e, t]) => [e, t]);
var N = `1 .6`;
var lt = e =>
  [
    ut(e),
    e.isTight ? `` : dt(e),
    (function (e) {
      const { type: t } = e;
      return t === `sweats` || t === `shorts` ? en(e) : e.isTight || t === `jumpsuit` ? `` : tn(e);
    })(e),
    nn(e),
    e.type === `trousers` && !e.isShort ? rn(e) : ``,
    an(e),
    e.isTight ? `` : on(e),
    sn(e),
    e.isTightAtHips && !e.isTight ? cn(e) : ``,
  ].join(``);
var P = ({ type: e }) =>
  e === `jeans` ? { thread: `#d29a5c`, opacity: 0.9 } : { thread: `#000`, opacity: 0.3 };
function ut({ type: e, colour: n, top: r, waistHalf: i, hipHalf: a, isTight: o }) {
  if (e === `jumpsuit`) {
    return ``;
  }
  const s = e === `sweats`;
  const c = x([
    [0, r - 0.9],
    [i, r, 1],
    [g(i, a, 0.14), r - 3.8, 1],
    [0, r - 4.7],
  ]);
  return `<path d="${c}" fill="${t(n, s || o ? -0.12 : 0.05)}" stroke="#000" stroke-opacity=".38" stroke-width=".3"/>${s ? `<path d="${c}" fill="${D}"/>` : ``}`;
}
function dt({ top: e, crotch: t }) {
  return C(
    [
      [0, e - 4.7],
      [0, t],
    ],
    0.4,
    0.45,
  );
}
function en({ colour: e, top: n }) {
  const r = t(e, 0.5);
  const i = [
    [-0.8, n - 3],
    [-1.6, n - 9],
    [-1, n - 14],
  ];
  const a = [
    [0.8, n - 3],
    [1.8, n - 8],
    [1.3, n - 12],
  ];
  return C(i, 0.7, 1, r) + C(a, 0.7, 1, r);
}
function tn(e) {
  const { type: n, colour: r, top: i, waistHalf: a, crotch: o } = e;
  const { thread: s, opacity: c } = P(e);
  const l = n === `jeans`;
  const u = e => [
    [e - 0.5, i + 0.3, 1],
    [e + 0.5, i + 0.3, 1],
    [e + 0.5, i - 4.6, 1],
    [e - 0.5, i - 4.6, 1],
  ];
  const d = [a * 0.46, a * 0.86].map(e => w(u(e), t(r, -0.04), 0.4)).join(``);
  const f = [
    [2.8, i - 5],
    [2.9, i - 14],
    [0, o + 3],
  ];
  return S(d) + T(0, i - 2.7, 0.8, l ? `#b9824a` : t(r, -0.4)) + C(f, 0.24, c, s, l ? N : ``);
}
function nn(e) {
  const { type: t, top: n, waistHalf: r, hipHalf: i, isTight: a } = e;
  if (a) {
    return ``;
  }
  if (t !== `jeans`) {
    return S(
      C(
        [
          [r * 0.68, n - 4],
          [g(r, i, 0.7), n - 15],
        ],
        0.4,
        0.4,
      ),
    );
  }
  const { thread: o, opacity: s } = P(e);
  const c = [
    [r * 0.52, n - 4.4],
    [r * 0.66, n - 9],
    [g(r, i, 0.6), n - 10.5],
  ];
  const l = [
    [r * 0.46, n - 4.6],
    [r * 0.62, n - 9.8],
    [g(r, i, 0.62), n - 11.5],
  ];
  return S(C(c, 0.3, 0.5) + C(l, 0.24, s, o, N));
}
function rn({ marks: e, top: t, waistHalf: n, kneeCentre: r, hemCentre: i, hem: a }) {
  const o = [
    [n * 0.54, t - 5],
    [r + 0.4, e.knee],
    [i + 0.2, a + 0.6],
  ];
  const s = [
    [n * 0.54 + 0.7, t - 5],
    [r + 1, e.knee],
    [i + 0.8, a + 0.6],
  ];
  return S(C(o, 0.8, 0.2, `#fff`) + C(s, 0.35, 0.3));
}
function an(e) {
  const { type: n, colour: r, hem: i, hemHalf: a, hemCentre: o, kneeHalf: s } = e;
  if (n === `sweats`) {
    const e = g(a, s, 0.1);
    const n = [
      [o - e, i + 5.5, 1],
      [o + e, i + 5.5, 1],
      [o + a - 0.1, i, 1],
      [o, i - 0.4],
      [o - a + 0.1, i, 1],
    ];
    return S(w(n, t(r, -0.14), 0.3) + w(n, D, 0));
  }
  if (e.isTight) {
    return ``;
  }
  const { thread: c, opacity: l } = P(e);
  return S(
    C(
      [
        [o - a, i + 2.4],
        [o, i + 2],
        [o + a, i + 2.4],
      ],
      0.24,
      l,
      c,
      N,
    ),
  );
}
function on({ hipHalf: e, crotch: t }) {
  return S(
    C(
      [
        [0.8, t - 1],
        [e * 0.26, t - 0.2],
        [e * 0.48, t + 2.6],
      ],
      0.5,
      0.17,
    ),
  );
}
function sn({ hem: e, hangsTo: t, hemCentre: n, hemHalf: r }) {
  const i = Math.min(5, (e - t - 2.2) / 1.3);
  let a = ``;
  for (let t = 0; t < i; t++) {
    const i = t * 2.8;
    const o = [
      [n - r, e + 4 + i],
      [n - 1, e + 5.2 + i],
      [n + r, e + 3.6 + i],
    ];
    a += S(C(o, 0.55, 0.28));
  }
  return a;
}
function cn({ hipHalf: e, crotch: t, marks: n }) {
  const r = r => [
    [0.6, t + 5 + r],
    [e * 0.5, t + 7.4 + r],
    [e * 0.95, n.hip + 3 + r],
  ];
  return [0, 4].map(e => S(C(r(e), 0.4, 0.26))).join(``);
}
function ln(e) {
  const t = un(e);
  const { waistHalf: n, hipHalf: r, hemHalf: i, hemCentre: a, hem: o, top: s, marks: c } = t;
  return {
    cloth: [x(dn(t))],
    details: lt(t),
    notes: { Waist: [n, s - 1.5], Hips: [r, c.hip], Leg: [a + i, Math.max(2, o)] },
  };
}
function un({ item: e, fit: t, body: n, marks: r, colour: i }) {
  const { type: a } = e;
  const o = t.inseam < 40;
  const s = a === `leggings`;
  const c = r.crotch - 0.8;
  const l = a === `jumpsuit` ? r.waist - 1.4 : Math.min(c + t.rise - 3.5, r.waist + 5);
  const u = c + 0.8 - t.inseam + (o ? 0 : 2.2);
  const d = Math.max(o ? 0.7 : 4.2, u);
  const f = M(r.hipHalf, t.hip, n.hip) + 0.2;
  const p = r.legAt(d);
  const m = r.legAt(r.knee);
  const h = o ? Math.max(p.half + 0.4, t.hem * 0.345) : Math.max(p.half + 0.5, t.hem * 0.4);
  const _ = s ? p.half + 0.15 : h;
  const v = s ? m.half + 0.15 : Math.max(m.half + 0.5, g(f * 0.49, _, 0.62));
  return {
    type: a,
    marks: r,
    colour: i,
    isShort: o,
    isTight: s,
    isTightAtHips: t.hip / n.hip < 1.01,
    top: l,
    crotch: c,
    hangsTo: u,
    hem: d,
    waistHalf: M(r.torsoAt(l), t.waist, n.waist) + 0.35,
    hipHalf: f,
    hemHalf: _,
    hemCentre: Math.max(p.centre, _ + 0.5),
    kneeHalf: v,
    kneeCentre: Math.max(m.centre, v + 0.4),
  };
}
function dn(e) {
  const { marks: t, isShort: n, top: r, crotch: i, hem: a, waistHalf: o, hipHalf: s } = e;
  const { hemHalf: c, hemCentre: l, kneeHalf: u, kneeCentre: d } = e;
  const f = t.hip + 8;
  const p = [d + u, t.knee];
  const m = [d - u, t.knee];
  return [
    [0, r - 0.9],
    [o, r, 1],
    [Math.max(g(o, s, 0.66), t.torsoAt(f) + 0.2), f],
    [s, t.hip],
    [s - 0.1, i - 3],
    ...(n ? [] : [p]),
    [l + c, a + (n ? 0.1 : 0.9), +!!n],
    [l + c - 0.1, a, 1],
    [l, a - 0.4],
    [l - c + 0.1, a, 1],
    ...(n ? [] : [m]),
    [0.7, i - (n ? 3 : 8)],
    [0, i, 1],
  ];
}
function er({ item: e, marks: n, colour: r }) {
  const i = {
    x: n.legAt(n.ankle).centre + 0.6,
    colour: r,
    sole: v(e.art?.sole, e.type === `sneaker` ? `#f3f1ec` : `#221d1a`),
    dark: t(r, -0.3),
    lace: v(e.art?.lace, a(r) > 0.6 ? `#ffffff` : t(r, 0.5)),
  };
  switch (e.type) {
    case `heel`:
      return tr(i);
    case `sandal`:
      return nr(i);
    case `boot`:
      return rr(i);
    case `loafer`:
      return ir(i);
    default:
      return ar(i);
  }
}
var F = e => [y(e), y(b(e))];
function I({ x: e, sole: t }, n, r = 0) {
  return w(
    [
      [e - 4.9 - r, n, 1],
      [e + 5.9 + r, n, 1],
      [e + 5.7 + r, 0, 1],
      [e - 4.7 - r, 0, 1],
    ],
    t,
    0.3,
  );
}
function L({ x: e, colour: t }, n, r = 0) {
  return w(
    [
      [e - 4.6 - r, 0.9, 1],
      [e - 4.3 - r, n * 0.62],
      [e - 1.4, n],
      [e + 2.2, n],
      [e + 5.3 + r, n * 0.62],
      [e + 5.6 + r, 0.9, 1],
    ],
    t,
    0.4,
  );
}
function tr({ x: e }) {
  return {
    cloth: F([
      [e - 2.8, 6.6, 1],
      [e, 3.8],
      [e + 3, 6.6, 1],
      [e + 4.4, 4],
      [e + 3, 0.5],
      [e + 0.4, 0, 1],
      [e - 2.4, 0.7],
      [e - 3.6, 4],
    ]),
    details: ``,
    notes: {},
  };
}
function nr(e) {
  const { x: t, colour: n } = e;
  const r = [
    [t - 3.9, 9.4, 1],
    [t + 0.4, 8.4],
    [t + 4.4, 9.4, 1],
    [t + 4.4, 8],
    [t + 0.4, 7],
    [t - 3.9, 8, 1],
  ];
  const i = [
    [t - 4.2, 2.4],
    [t + 0.4, 4.8],
    [t + 5, 2.4],
  ];
  return { cloth: F(r), details: ``, front: S(I(e, 1.2) + C(i, 1.7, 1, n)), notes: {} };
}
function rr(e) {
  const { x: t, dark: n } = e;
  const r = [
    [t - 4.6, 17, 1],
    [t + 0.2, 16.4],
    [t + 4.6, 17, 1],
    [t + 4.6, 9],
    [t + 5.6, 4.6],
    [t + 5.7, 1.4, 1],
    [t - 4.7, 1.4, 1],
    [t - 4.6, 5],
    [t - 4.4, 10],
  ];
  const i = (e, t) => [
    [e, 16.6],
    [t, 9.5],
  ];
  return {
    cloth: F(r),
    details: S(C(i(t - 2.6, t - 2.4), 1.5, 0.5, n) + C(i(t + 3, t + 3.2), 1.5, 0.5, n)),
    front: S(L(e, 5.8) + I(e, 1.6)),
    notes: {},
  };
}
function ir(e) {
  const { x: t, dark: n } = e;
  const r = [
    [t - 3.6, 7.4, 1],
    [t + 0.4, 6],
    [t + 4.4, 7.4, 1],
    [t + 5.4, 4],
    [t + 5.6, 1.2, 1],
    [t - 4.6, 1.2, 1],
    [t - 4.5, 3.8],
  ];
  const i = [
    [t - 3.4, 3.7],
    [t + 0.5, 4.6],
    [t + 4.3, 3.7],
  ];
  return {
    cloth: F(r),
    details: ``,
    front: S(L(e, 5.4) + C(i, 0.8, 0.7, n) + I(e, 1.3)),
    notes: {},
  };
}
function ar(e) {
  const { x: t, lace: n } = e;
  const r = [
    [t - 3.6, 9, 1],
    [t + 0.3, 8],
    [t + 4.2, 9, 1],
    [t + 5.4, 5],
    [t + 5.7, 2, 1],
    [t - 4.8, 2, 1],
    [t - 4.7, 4.8],
  ];
  const i = e => [
    [t - 1.8, e],
    [t + 2.4, e],
  ];
  const a = [0, 1.5].map(e => C(i(7.4 - e), 0.7, 1, n) + C(i(7 - e), 0.2, 0.3));
  return {
    cloth: F(r),
    details: S(a.join(``)),
    front: S(L(e, 5, 0.2) + I(e, 2.3, 0.3)),
    notes: {},
  };
}
function or({ fit: e, body: n, marks: r, colour: i }) {
  const a = r.waist - 1;
  const o = Math.max(1, a - e.length);
  const s = M(r.waistHalf, e.waist, n.waist) + 0.35;
  const c = M(r.hipHalf, e.hip, n.hip) + 0.2;
  const l = o > r.hip ? 0 : r.torsoAt(r.crotch) * 0.96;
  const u = Math.max(l, e.hem * 0.47);
  const d = r.torsoAt(g(a, o, 0.18)) + 0.2;
  const f = [
    [0, a - 0.8],
    [s, a, 1],
    [Math.max(g(s, c, 0.72), d), g(a, r.hip, 0.6)],
    [c, r.hip],
    [u, o + 0.6, 1],
    [u - 0.2, o, 1],
    [0, o - 0.9],
  ];
  const p = x([
    [0, a - 0.8],
    [s, a, 1],
    [g(s, c, 0.12), a - 3.4, 1],
    [0, a - 4.2],
  ]);
  const m = e => [
    [s * e, a - 5],
    [c * e, r.hip],
    [u * e * 1.02, o + 2.6],
  ];
  const h = [0.2, 0.5, 0.8].map(e => S(C(m(e), 0.55, 0.17))).join(``);
  const _ = [
    [-u, o + 2],
    [0, o + 1.4],
    [u, o + 2],
  ];
  return {
    cloth: [x(f)],
    details: `${h}<path d="${p}" fill="${t(i, 0.05)}" stroke="#000" stroke-opacity=".38" stroke-width=".3"/>${C(_, 0.24, 0.4, `#000`, E)}`,
    notes: { Waist: [s, a - 1.5], Hips: [c, r.hip] },
  };
}
function R(e, t, n) {
  const { top: r, neckHalf: i, isOpen: a, shades: o } = e;
  return S(
    w(
      [
        [i - 1.4, r + 2.2, 1],
        [a ? i - 1.6 : 0.4, r - (a ? 4 : 4.6), 1],
        [a ? i + 1.5 : n, r - t, 1],
        [i + 2.4, r - 0.8, 1],
      ],
      o.light,
      0.42,
    ),
  );
}
function z(e, t) {
  const { hem: n, hemHalf: r, marks: i, shades: a, gapAt: o } = e;
  const s = g(r, n < i.hip - 3 ? e.hipHalf : e.waistHalf, 0.12);
  if (e.isOpen) {
    const e = [
      [o(n), n - 0.3, 1],
      [r - 0.15, n, 1],
      [s, n + t, 1],
      [o(n) - 0.2, n + t - 0.3, 1],
    ];
    return S(w(e, a.dark, 0.2) + w(e, D, 0));
  }
  const c = x([
    [0, n + t - 0.5],
    [s, n + t, 1],
    [r - 0.15, n, 1],
    [0, n - 0.5],
  ]);
  const l = [
    [-s, n + t],
    [0, n + t - 0.5],
    [s, n + t],
  ];
  return `<path d="${c}" fill="${a.dark}"/><path d="${c}" fill="${D}"/>${C(l, 0.3, 0.4)}`;
}
function B({ sleeves: e, shades: t }, n) {
  if (!e) {
    return ``;
  }
  const { outline: r, line: i } = e.cuffAt(n);
  return S(w(r, t.dark, 0.15) + w(r, D, 0) + C(i, 0.3, 0.4));
}
var V = ({ sleeves: e }, t) => (e ? S(C(e.cuffAt(t).line, 0.35, 0.42)) : ``);
function H({ neck: e, shades: t }, n) {
  const r = ct([...b(e).reverse(), ...e.slice(1)]);
  const i = r.map(([e, t]) => [e * 1.05, t - n * 0.55]);
  return C(r, n, 1, t.dark) + C(i, 0.25, 0.38);
}
function U(e, t, n, r = 8.6) {
  const i = (e, r) =>
    C(
      [
        [e, t],
        [e, n],
      ],
      0.25,
      r,
    );
  let a = i(1.5, 0.3) + i(-1.5, 0.22);
  for (let i = t - 1; i > n + 3; i -= r) {
    a += T(0, i, 0.55, e.shades.button);
  }
  return a;
}
var W = ({ hem: e, marks: t }) => g(e, t.chest, 0.5);
var sr = ({ marks: e, hem: t }) => _(e.hip + 8, t + 9, e.waist - 6);
function cr(e) {
  const { hem: t, top: n, marks: r, chestHalf: i, isOpen: a } = e;
  const o = a ? t + (n - t) * 0.5 : e.neckline;
  const s = [
    [0.2, o],
    [0.5, t + 8],
    [3.4, t + 0.4],
  ];
  const c = [
    [i * 0.42, r.chest + 1.6],
    [i * 0.42 + 7, r.chest + 2.4],
  ];
  return {
    details:
      lr(e, o) +
      ur(e, o) +
      (a ? `` : C(s, 0.35, 0.5)) +
      dr(e) +
      (e.type === `blazer` ? C(c, 0.7, 0.4) : ``) +
      V(e, 1.2),
  };
}
function lr(e, t) {
  const { top: n, neckHalf: r, marks: i, isOpen: a, shades: o, gapAt: s } = e;
  const c = e.type === `coat` ? 10.5 : 9;
  const l = g(n, t, 0.34);
  const u = [
    [r - 1, n + 1.6, 1],
    [r + 2.8, n - 0.2, 1],
    [r + 3.4, l + 3.4, 1],
    [c * 0.72, l + 1.8, 1],
    [c + 1.4, l - 0.6, 1],
    [(a ? s(t) : 0) + 0.3, t, 1],
    a ? [s(i.chest) - 0.6, g(n, t, 0.4)] : [r * 0.5, l],
  ];
  const d = [
    [c * 0.72, l + 1.8],
    [r - 1, l + 5],
  ];
  return S(w(u, o.light, 0.5) + C(d, 0.3, 0.5));
}
function ur(e, t) {
  const { hem: n, shades: r, gapAt: i } = e;
  return e.isOpen
    ? [0, 12, 24]
        .map(e => t - 2 - e)
        .filter(e => e > n + 6)
        .map(e => T(i(e) + 2.4, e, 1, r.button))
        .join(``)
    : (e.type === `coat` ? [0, 11, 22] : [0, 10])
        .map(e => T(1.2, t - 1.6 - e, 0.9, r.button))
        .join(``);
}
function dr(e) {
  const t = sr(e);
  const n = e.chestHalf * 0.5;
  return S(
    w(
      [
        [n, t + 6, 1],
        [n + 11, t + 6.6, 1],
        [n + 11, t + 3, 1],
        [n, t + 2.4, 1],
      ].map(([t, n, r]) => [Math.min(t, e.hipHalf - 1.6), n, r]),
      e.shades.dark,
      0.45,
    ),
  );
}
function G(e, t, n) {
  const { top: r, neckHalf: i, chestHalf: a, isOpen: o } = e;
  const s = [
    [i - 0.8, r + t, 1],
    [i + 1.6, r + 1.4],
    [i + 2.4, r - 1.6, 1],
    [o ? i - 2.2 : 0.1, r - 7.4, 1],
    [o ? i - 3 : 0.1, r - 3.4, 1],
  ];
  const c = sr(e);
  const l = [
    [a * 0.55, c + 9],
    [a * 0.84, c - 1],
  ];
  return S(w(s, n, 0.4)) + ei(e) + S(C(l, 0.8, 0.5));
}
function ei(e) {
  const { top: n, neckHalf: r, hem: i, marks: a, shades: o, gapAt: s } = e;
  if (!e.isOpen) {
    return C(
      [
        [0, n - 6],
        [0, i],
      ],
      0.8,
      0.7,
      t(o.base, -0.5),
    );
  }
  const c = W(e);
  return S(
    C(
      [
        [r - 2.5, n - 7],
        [s(a.chest), a.chest],
        [s(c), c],
        [s(i), i],
      ],
      0.7,
      0.75,
      t(o.base, -0.45),
    ),
  );
}
var ti = {
  tee: e => ({ details: H(e, 2) + ri(e) }),
  polo: e => ({ details: U(e, e.top - 5, e.top - 17, 5) + R(e, 8.5, 6.2) + ri(e) }),
  shirt: function (e) {
    const { top: n, hem: r, marks: i, chestHalf: a, shades: o } = e;
    const s = [
      [5.4, i.chest + 3, 1],
      [14, i.chest + 3, 1],
      [14, i.chest - 6.5, 1],
      [9.7, i.chest - 8.2, 1],
      [5.4, i.chest - 6.5, 1],
    ].map(([e, t, n]) => [Math.min(e, a - 3), t, n]);
    return { details: U(e, n - 7, r + 1) + R(e, 9.6, 7) + w(s, t(o.base, 0.03), 0.26) + V(e, 6) };
  },
  roll: function (e) {
    const { top: t, neckHalf: n, marks: r, shades: i } = e;
    const a = x([
      [0, r.chin - 0.3],
      [r.neckHalf + 1, r.chin - 0.1, 1],
      [r.neckHalf + 1.5, g(r.chin, t, 0.5)],
      [n + 0.6, t - 0.4, 1],
      [0, t - 3.6],
    ]);
    const o = g(r.chin, t, 0.55);
    const s = [
      [-r.neckHalf - 1.3, o],
      [0, o - 1.4],
      [r.neckHalf + 1.3, o],
    ];
    return {
      details:
        `<path d="${a}" fill="${i.light}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/><path d="${a}" fill="${D}"/>` +
        C(s, 0.3, 0.45) +
        z(e, 5) +
        B(e, 6),
    };
  },
  knit: e => ({ details: H(e, 2.4) + z(e, 6) + B(e, 6.5) }),
  cardigan: function (e) {
    const { top: t, neckHalf: n, hem: r, marks: i, shades: a, gapAt: o } = e;
    const s = z(e, 6) + B(e, 6.5);
    if (e.isOpen) {
      const c = W(e);
      return {
        details:
          S(
            C(
              [
                [n - 1.2, t - 1],
                [n - 2.6, t - 7],
                [o(i.chest) + 1, i.chest],
                [o(c) + 1, c],
                [o(r) + 1, r],
              ],
              2,
              1,
              a.dark,
            ),
          ) + s,
      };
    }
    let c = ``;
    for (let t = e.neckline - 3; t > r + 3; t -= 8) {
      c += T(0, t, 0.8, a.button);
    }
    return { details: H(e, 2.2) + c + s };
  },
  hoodie: function (e) {
    const { top: n, neckHalf: r, hem: i, marks: a, chestHalf: o, shades: s } = e;
    const c = x([
      [0, a.chin + 5],
      [8.5, a.chin + 3.5],
      [12.2, a.chin - 2],
      [12, n - 1],
      [6, n - 5],
      [0, n - 6],
    ]);
    const l = [
      [r + 3.6, n + 1.2],
      [r - 0.6, n + 4],
      [3, n - 5.4],
      [0, n - 7.4, 1],
      [0, n - 9.8, 1],
      [6, n - 7],
    ];
    const u = t(s.base, 0.5);
    const d = [
      [-2.4, n - 8],
      [-3, n - 15],
      [-2.4, n - 23],
    ];
    const f = [
      [2.6, n - 8],
      [3.2, n - 14],
      [2.8, n - 20],
    ];
    const p = _(a.waist - 4, i + 24, a.waist + 6);
    const m = Math.min(13, o - 4);
    const h = [
      [-m * 0.62, p, 1],
      [m * 0.62, p, 1],
      [m, p - 11, 1],
      [m, p - 17, 1],
      [-m, p - 17, 1],
      [-m, p - 11, 1],
    ];
    return {
      back: `<path d="${c}" fill="${t(s.base, -0.2)}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/>`,
      details:
        S(w(l, s.light, 0.34)) +
        C(d, 0.8, 1, u) +
        C(f, 0.8, 1, u) +
        w(h, t(s.base, 0.02), 0.4) +
        z(e, 6) +
        B(e, 6.5),
    };
  },
  overshirt: function (e) {
    const { top: t, neckHalf: n, hem: r, marks: i, isOpen: a, gapAt: o } = e;
    const s = [
      [o(r) + 2.6, r],
      [o(i.chest) + 2.6, i.chest],
      [n - 0.6, t - 9],
    ];
    const c = a ? S(C(s, 0.25, 0.35)) : U(e, t - 9, r + 1, 11);
    return { details: R(e, 10.5, 8) + c + V(e, 5.5) };
  },
  blazer: cr,
  coat: cr,
  jacket: e => ({ details: G(e, 3.4, e.shades.dark) + z(e, 5) + B(e, 5) }),
  gilet: function (e) {
    const { armpit: t, hem: n, chestHalf: r, waistHalf: i, isOpen: a, gapAt: o } = e;
    let s = ``;
    for (let e = t; e > n + 4; e -= 7.5) {
      const t = [
        [a ? o(e) : 0, e - 0.8],
        [r * 0.5, e - 1.6],
        [Math.max(i, r) * 0.985, e],
      ];
      s += S(C(t, 0.4, 0.34));
    }
    return { details: G(e, 3.4, e.shades.light) + s };
  },
  shell: function (e) {
    const { top: n, neckHalf: r, marks: i, shades: a, isOpen: o, gapAt: s } = e;
    const [c, l] = e.seam;
    const u = x([
      [0, i.chin + 4.5],
      [9, i.chin + 3],
      [12.6, i.chin - 3],
      [12.4, n - 1],
      [6, n - 5],
      [0, n - 6],
    ]);
    const d = [
      [c - 1, l - 2],
      [r + 1, n - 12],
      [o ? s(i.chest) : 0, i.chest + 3],
    ];
    return {
      back: `<path d="${u}" fill="${t(a.base, -0.22)}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/>`,
      details: G(e, 4.6, a.light) + V(e, 4) + S(C(d, 0.3, 0.3)),
    };
  },
  dress: function (e) {
    const { waistHalf: t, hipHalf: n, hemHalf: r, hem: i, marks: a, sleeves: o } = e;
    const s = [
      [-t, a.waist - 0.3],
      [0, a.waist - 1.1],
      [t, a.waist - 0.3],
    ];
    const c = e => [
      [t * e, a.waist - 2],
      [n * e * 1.03, a.hip],
      [r * e * 1.02, i + 3],
    ];
    const l = [0.22, 0.55, 0.84].map(e => S(C(c(e), 0.5, 0.15))).join(``);
    const u = [
      [-r, i + 2],
      [0, i + 1.5],
      [r, i + 2],
    ];
    const d = e.isShortSleeved && o ? S(C(o.cuffAt(1.6).line, 0.22, 0.45)) : ``;
    return {
      details:
        H(e, 1.1) +
        C(s, 0.4, 0.45) +
        l +
        C(u, 0.22, 0.4, `#000`, E) +
        (e.isShortSleeved ? d : V(e, 4)),
    };
  },
  jumpsuit: e => ({
    details: H(e, 1.4) + U(e, e.neckline - 1, e.marks.waist, 8) + V(e, e.isShortSleeved ? 2 : 5),
  }),
};
var ni = e => ti[e.type]?.(e) ?? { details: `` };
function ri(e) {
  const { sleeves: t, hem: n, hemHalf: r } = e;
  return (
    (e.isShortSleeved && t ? S(C(t.cuffAt(2.2).line, 0.22, 0.5, `#000`, E)) : B(e, 4)) +
    C(
      [
        [-r, n + 2.2],
        [0, n + 1.7],
        [r, n + 2.2],
      ],
      0.22,
      0.45,
      `#000`,
      E,
    )
  );
}
function K({ marks: e, upperArm: t, layer: n }, r, i = 0) {
  const a = e.shoulder + 0.9 + n * 0.5;
  if (r < 0 && !i) {
    return [e.shoulderHalf + r, a - r * 0.28];
  }
  const [o, s] = e.armAt(9, t + 0.3);
  const c = e.shoulderHalf;
  const l = g(c, o, 0.8);
  const u = a - 0.8;
  const d = _(g(Math.max(0, r) / 11, 1, i), 0, 1);
  return [g(g(c, l, d), g(l, o, d), d), g(g(a, u, d), g(u, s, d), d)];
}
function ii(e, t, n) {
  const { marks: r, seam: i, chestHalf: a, armpit: o, upperArm: s } = e;
  const { armAt: c } = r;
  const [l, u] = i;
  const d = t.shoulder / 2 - r.shoulderHalf;
  const f = t.sleeve + Math.max(-3, d);
  const p = st(t.sleeve);
  const m = p ? s : g(s, n, 0.55);
  const h = p ? s * 1.02 : n;
  const _ = [
    [l - 5, u - 0.4],
    [l, u],
    ...(d < 0 ? [K(e, 0)] : []),
    K(e, d, 0.5),
    c(Math.min(9, f * 0.5), s + 0.3),
    c(f * 0.55, m + 0.2),
    c(f, h, 1),
    c(f + 0.5, 0),
    c(f, -h, 1),
    c(f * 0.6, -m),
    [a + 0.4, o - 2.5],
    [a - 4, o + 6],
  ];
  return {
    length: f,
    endHalf: h,
    paths: [y(_), y(b(_))],
    cuffAt: e => {
      const t = f - e;
      const n = g(h, m, e / Math.max(10, f * 0.45));
      return {
        outline: [c(t, n + 0.1, 1), c(f, h, 1), c(f + 0.5, 0), c(f, -h, 1), c(t, -n - 0.1, 1)],
        line: [c(t, n), c(t + 0.4, 0), c(t, -n)],
      };
    },
  };
}
var ai = { blazer: 0.93, coat: 0.965 };
var oi = { blazer: 0.98, coat: 1.02 };
var si = { jacket: 0.95, knit: 0.95, hoodie: 0.95, coat: 1.09 };
var ci = { coat: 6.2, jacket: 6.2, shell: 6.2, blazer: 5.4, overshirt: 5, shirt: 4.5 };
var li = { shirt: 6.5, polo: 6.5, overshirt: 8, dress: 9, jumpsuit: 14, roll: 2.4 };
var ui = [`blazer`, `coat`, `cardigan`, `shirt`, `jumpsuit`];
function di(e) {
  const { fit: t, body: n, marks: i, isOpen: a } = e;
  const { type: o } = e.item;
  const s = (function (e) {
    const t = r({ type: e });
    return t === `outer` ? 1.3 : t === `mid` ? 0.6 : 0;
  })(o);
  const c = t.sleeve < 4;
  const l = (t.chest * 2) / n.chest;
  const u = i.chestHalf * Math.max(0.985, l) + s * 0.5;
  const d = i.neck + 0.4 + s * 0.4;
  const f = i.armpit - 1.2 - s - Math.max(0, l - 1) * 13;
  const p = Math.max(1, o === `jumpsuit` ? i.waist - 2 : d - t.length);
  const m = i.upperArm * (1 + (l - 1) * 0.55) + 1 + s;
  const h = K({ marks: i, upperArm: m, layer: s }, ea(e, c));
  const v = ta(e, u, p);
  const ee = ra(o, i, d);
  const y = { marks: i, seam: h, chestHalf: u, armpit: f, upperArm: m, layer: s };
  return {
    type: o,
    marks: i,
    shades: at(e.colour),
    isOpen: a,
    isBare: c,
    isShortSleeved: st(t.sleeve),
    looseness: l,
    chestHalf: u,
    ...v,
    top: d,
    armpit: f,
    hem: p,
    seam: h,
    ...ee,
    side: na({ type: o, marks: i, isBare: c, seam: h, chestHalf: u, armpit: f, hem: p, ...v }),
    sleeves: c ? null : ii(y, t, ci[o] ?? 4.1),
    gapAt: e => g(3.4, 6.2, _((d - e) / Math.max(20, d - p), 0, 1)),
  };
}
function ea({ item: e, fit: t, marks: n }, r) {
  const i = t.shoulder / 2 - n.shoulderHalf;
  return r ? Math.min(i, e.type === `dress` ? -3.5 : 1) : i;
}
function ta({ item: e, fit: t, body: n, marks: r }, i, a) {
  const { type: o } = e;
  const s = (e, t) => Math.max(t, r.torsoAt(Math.max(e, r.crotch)) + 0.35);
  const c = o === `dress` || o === `jumpsuit`;
  const l = s(r.waist, c ? M(r.waistHalf, t.waist, n.waist) : i * (ai[o] ?? 0.985));
  const u = s(r.hip, o === `dress` ? M(r.hipHalf, t.hip, n.hip) : i * (oi[o] ?? 0.985));
  let d = s(a, i * (si[o] ?? 1));
  return (
    o === `jumpsuit`
      ? (d = l + 0.3)
      : o === `dress` && (d = Math.max(a > r.hip ? u : t.hem * 0.47, s(a, 0))),
    { waistHalf: l, hipHalf: u, hemHalf: d }
  );
}
function na(e) {
  const { type: t, marks: n, seam: r, armpit: i, hem: a, hemHalf: o } = e;
  const [s, c] = r;
  const l = [
    [s, c, 1],
    [s - (e.isBare ? 1.4 : 2.1), g(c, i, 0.55)],
    [e.chestHalf, i, 1],
  ];
  return (
    (a < n.waist - 3 || t === `jumpsuit`) && l.push([e.waistHalf, n.waist]),
    a < n.hip - 3 && l.push([e.hipHalf, n.hip]),
    l.push([o, a + 1, +(t === `dress`)], [o - 0.15, a, 1]),
    l
  );
}
function ra(e, t, n) {
  const r = (function (e, t, n) {
    return e === `coat`
      ? n - (t.waist + 8)
      : e === `blazer` || e === `cardigan`
        ? n - (t.waist + 3)
        : (li[e] ?? 5.2);
  })(e, t, n);
  const i = (function (e, t) {
    return e === `roll` ? t.neckHalf + 0.8 : e === `dress` ? 9.5 : 7.9;
  })(e, t);
  const a = n - r;
  return {
    neck: ui.includes(e)
      ? [
          [0, a, 1],
          [i * 0.74, n - r * 0.4],
          [i, n, 1],
        ]
      : [
          [0, a],
          [i * 0.66, n - r * 0.74],
          [i, n, 1],
        ],
    neckHalf: i,
    neckline: a,
  };
}
function ia(e) {
  const t = di(e);
  const { sleeves: n, marks: r, seam: i } = t;
  const { back: a, details: o } = ni(t);
  const [s, c] = n ? r.armAt(n.length, 0) : i;
  return {
    back: a,
    cloth: [...(n?.paths ?? []), ...aa(t)],
    details: oa(t) + o + sa(t) + (n && !t.isShortSleeved ? la(n, t) : ``),
    notes: {
      Chest: [t.chestHalf, r.chest],
      Shoulders: [i[0], i[1]],
      Sleeves: [s, c],
      ...(t.type === `dress` && { Waist: [t.waistHalf, r.waist], Hips: [t.hipHalf, r.hip] }),
    },
  };
}
function aa(e) {
  const { neckHalf: t, top: n, neck: r, side: i, hem: a, marks: o, gapAt: s } = e;
  if (!e.isOpen) {
    return [x([...r, ...i, [0, a - 0.5]])];
  }
  const c = W(e);
  const l = [
    [t, n, 1],
    ...i,
    [s(a), a - 0.3, 1],
    [s(c), c],
    [s(o.chest), o.chest],
    [t - 2.6, n - 7],
  ];
  return [y(l), y(b(l))];
}
function oa({ isBare: e, seam: t, armpit: n, chestHalf: r }) {
  if (e) {
    return ``;
  }
  const [i, a] = t;
  return S(
    C(
      [
        [i, a],
        [i - 2.1, g(a, n, 0.55)],
        [r, n],
      ],
      0.4,
      0.32,
    ),
  );
}
function sa(e) {
  const { type: t, looseness: n, chestHalf: r, armpit: i, marks: a } = e;
  if (n < 1.025 && t !== `roll`) {
    return ca(e);
  }
  if (t === `dress` || t === `gilet`) {
    return ``;
  }
  const o = [
    [r - 0.6, i - 1],
    [r * 0.72, i - 9],
    [r * 0.7, i - 15],
  ];
  const s = [
    [r * 0.92, a.waist + 5],
    [r * 0.74, a.waist - 1],
    [r * 0.7, a.waist - 7],
  ];
  const c = Math.max(e.hem, a.crotch - 1) < a.waist;
  const l = n > 1.13 && c;
  return S(C(o, 0.7, 0.08)) + (l ? S(C(s, 0.9, 0.13)) : ``);
}
function ca({ chestHalf: e, marks: t }) {
  const n = n => [
    [e * 0.96, t.chest + 3 - n],
    [e * 0.62, t.chest + 1.8 - n],
    [e * 0.3, t.chest + 2.4 - n],
  ];
  return [0, 4.5, 9].map(e => S(C(n(e), 0.4, 0.28))).join(``);
}
function la({ length: e, endHalf: t }, { marks: n }) {
  const { armAt: r } = n;
  let i = S(C([r(e * 0.49, -t), r(e * 0.515, -t * 0.3), r(e * 0.5, t * 0.4)], 0.5, 0.15));
  const a = e - n.armLength;
  if (a <= 2.5) {
    return i;
  }
  for (let n = 0; n < Math.min(4, a / 1.6); n++) {
    const a = n * 2.6;
    const o = [r(e - 7 - a, t + 0.6), r(e - 6 - a, 0), r(e - 7.4 - a, -t - 0.4)];
    i += S(C(o, 0.5, 0.26));
  }
  return i;
}
function ua(e) {
  const { type: t } = e.item;
  const n = r(e.item);
  return n === `shoes`
    ? er(e)
    : t === `skirt`
      ? or(e)
      : n === `bottom`
        ? ln(e)
        : t === `jumpsuit`
          ? (function (e) {
              const { waist: t, waistHalf: n } = e.marks;
              const r = ia({ ...e, isOpen: !1 });
              const i = ln(e);
              const a = [
                [-n - 1, t - 1.4],
                [0, t - 2.2],
                [n + 1, t - 1.4],
              ];
              return {
                cloth: [...i.cloth, ...r.cloth],
                details: i.details + r.details + C(a, 0.5, 0.5),
                notes: { ...r.notes, ...i.notes },
              };
            })(e)
          : ia(e);
}
var da = 178;
var eo = {
  tee: 70,
  polo: 70,
  shirt: 75,
  roll: 67,
  knit: 66,
  cardigan: 67,
  hoodie: 69,
  overshirt: 74,
  blazer: 73,
  gilet: 67,
  coat: 104,
  jacket: 65,
  shell: 74,
  dress: 102,
  jumpsuit: 64,
  skirt: 62,
};
var to = {
  tee: 10,
  polo: 10,
  shirt: 13,
  roll: 4,
  knit: 11,
  cardigan: 12,
  hoodie: 20,
  overshirt: 18,
  blazer: 12,
  gilet: 16,
  coat: 21,
  jacket: 20,
  shell: 22,
  dress: 7,
  jumpsuit: 11,
};
var no = [`hoodie`, `tee`, `coat`, `overshirt`];
function ro(e, t) {
  var n;
  const { type: r } = e;
  const i = e.art?.cut;
  const a = t.height / da;
  return {
    chest: (t.chest + (to[r] ?? 12)) / 2,
    shoulder: t.shoulder + (no.includes(r) ? 2.5 : 0.5),
    length: (eo[r] ?? 68) * a,
    sleeve: io(e, t, a),
    waist: t.waist + ((n = r) === `dress` ? 9 : n === `jumpsuit` ? 12 : 1),
    hip:
      t.hip +
      (function (e, t) {
        return e === `leggings` ? -2 : e === `dress` ? 8 : t === `wide` ? 11 : t === `slim` ? 3 : 6;
      })(r, i),
    rise:
      (function (e, t) {
        return e === `jumpsuit` ? 32 : t === `wide` ? 31 : 28;
      })(r, i) * a,
    inseam: r === `shorts` ? 18 * a : t.inseam + (r === `sweats` ? -3 : 0),
    hem: (function (e, t) {
      return (
        ao[e] ||
        (t === `wide` ? 26 : t === `slim` || e === `sweats` ? 15.5 : e === `leggings` ? 11 : 19)
      );
    })(r, i),
  };
}
function io(e, t, n) {
  switch (e.type) {
    case `gilet`:
    case `dress`:
      return 0;
    case `tee`:
    case `polo`:
      return 21 * n;
    default:
      return t.arm + (r(e) === `outer` ? 1.5 : 0.5);
  }
}
var ao = { skirt: 50, dress: 56, shorts: 29 };
var oo = [`shoes`, `bottom`, `top`, `full`, `mid`, `outer`];
var so = [`top`, `full`, `mid`, `outer`];
var co = [`coat`, `jacket`, `shell`, `overshirt`, `cardigan`, `gilet`];
var lo = [`blazer`, `cardigan`, `overshirt`];
function uo(e, t) {
  const n = oo.map(t => e.find(e => r(e) === t)).filter(e => e !== void 0);
  if (!es(n, t)) {
    return n;
  }
  const i = n.filter(e => r(e) === `shoes`);
  const a = n.filter(e => r(e) === `top`);
  return [...i, ...a, ...n.filter(e => !i.includes(e) && !a.includes(e))];
}
function es(e, t) {
  const n = e.some(e => r(e) === `bottom` && e.type !== `jeans`);
  const i = e.some(e => r(e) === `mid` && !lo.includes(e.type));
  const a = e.some(e => r(e) === `top` && e.id !== t && (e.type === `roll` || e.type === `shirt`));
  return n && a && !i;
}
function ts(e, t, n) {
  const i = ns(e, n);
  const a = so.indexOf(r(e));
  if (a < 0) {
    return i;
  }
  for (const e of t.filter(e => so.indexOf(r(e)) > a)) {
    const t = ns(e, n);
    (i.chest = Math.min(i.chest, t.chest - 1.5)),
      (i.shoulder = Math.min(i.shoulder, t.shoulder - 0.6)),
      t.sleeve > 4 && (i.sleeve = 0);
  }
  return i;
}
var ns = (e, t) => ({ ...ro(e, t), ...e.fit });
var rs = (e, t) =>
  co.includes(e.type) && t.some(t => t !== e && [`top`, `full`, `mid`].includes(r(t)));
function is(e, t, n) {
  const r = O(t, n.dept);
  const i = re(r);
  const a = n.unit ?? `cm`;
  const o = n.uid.replace(/[^\w-]/g, ``);
  const s = (function (e) {
    const t = e.armAt(e.armLength, 5)[0] + 3;
    return {
      half: Math.max(62, t + 22),
      height: e.height + 6 + de,
      floor: 6 + e.height,
      notesX: t,
      toScreen: t => h(6 + e.height - t),
    };
  })(i);
  const c = uo(e, n.focus);
  const l = c.map((e, t) => ls(e, c, { body: r, marks: i, prefix: o, focus: n.focus, index: t }));
  const u = l.find(e => e.item.id === n.focus);
  const d = t.height || t.chest ? `your measurements` : `a standard figure`;
  const f = e => l.map(t => t[e]).join(``);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${h(-s.half)} 0 ${h(s.half * 2)} ${h(s.height)}" role="img" aria-label="Clothes drawn to scale on ${d}"><defs>${f(`weave`)}${os(o)}${ss(o)}</defs>
${as(i, s)}${n.ruler === !1 ? `` : tt(i, s, a)}<g transform="translate(0 ${h(s.floor)}) scale(1 -1)">${f(`back`)}${cs(i, o)}${f(`markup`)}${f(`front`)}${
    n.outline === !1
      ? ``
      : (
          function (e) {
            const t = k(e).slice(3);
            const n = y([...t, ...b(t.slice(0, -1)).reverse()], !1);
            return `<path d="${n}" fill="none" stroke="#111" stroke-opacity=".28" stroke-width=".7"/><path d="${n}" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.8 1.5"/>`;
          }
        )(i)
  }</g>${nt(n.rows ?? [], u?.notes ?? {}, s, a)}</svg>`;
}
var as = (e, t) =>
  `<ellipse cx="0" cy="${t.toScreen(0.4)}" rx="${h(e.hipHalf * 1.9)}" ry="3" fill="#000" opacity=".12"/>`;
var os = e =>
  `<pattern id="${e}-r" width="1.1" height="4" patternUnits="userSpaceOnUse"><rect width=".45" height="4" fill="#000" opacity=".22"/><rect x=".6" width=".25" height="4" fill="#fff" opacity=".14"/></pattern>`;
var ss = e =>
  `<linearGradient id="${e}-s"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".2" stop-color="#000" stop-opacity=".03"/><stop offset=".42" stop-color="#fff" stop-opacity=".07"/><stop offset=".75" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>`;
var cs = (e, t) =>
  [x(k(e)), le(e)]
    .map(
      e =>
        `<path d="${e}" fill="#d9d9d9" stroke="#a3a3a3" stroke-width=".5"/><path d="${e}" fill="url(#${t}-s)" opacity=".5"/>`,
    )
    .join(``);
function ls(e, t, n) {
  const { body: i, marks: o, prefix: s, index: c } = n;
  const l = v(e.hex);
  const u = ua({ item: e, fit: ts(e, t, i), body: i, marks: o, colour: l, isOpen: rs(e, t) });
  const d = `${s}-t${c}`;
  const f = ds(e, l, d);
  const p = !e.fit && r(e) !== `shoes` && e.id === n.focus;
  const m = u.cloth
    .map(e =>
      (function (e, t, n, r) {
        const i = a(t) < 0.2;
        return `<path d="${e}" fill="${t}"/>${r ? `<path d="${e}" fill="url(#${r})"/>` : ``}<path d="${e}" fill="url(#${n}-s)"/><path d="${e}" fill="none" stroke="${i ? `#fff` : `#000`}" stroke-opacity="${i ? 0.2 : 0.34}" stroke-width=".35"/>`;
      })(e, l, s, f ? d : null),
    )
    .join(``);
  const h = u.details.replaceAll(te, `#${s}-r`);
  return {
    item: e,
    weave: f,
    back: u.back ?? ``,
    markup: `<g${p ? ` opacity=".5"` : ``}>${m}${h}</g>`,
    front: u.front ?? ``,
    notes: u.notes,
  };
}
var us = [`jersey`, `oxford`];
function ds(e, i, o) {
  const s = [`stripe`, `check`, `print`].includes(e.pattern);
  const c = e.art?.tex ?? (s ? e.pattern : e.texture);
  return !c || us.includes(c)
    ? ``
    : n(
        {
          ...e.art,
          tex: r(e) === `shoes` ? `leather` : c,
          color: i,
          color2: v(e.art?.color2, t(i, a(i) > 0.5 ? -0.45 : 0.5)),
        },
        o,
      ).replace(`scale(.5)`, `scale(.13)`);
}
var q = { k: `waist`, label: `Waist`, how: `Across the waistband, closed.`, twice: !0 };
var J = { k: `hip`, label: `Hips`, how: `Across the seat, at the bottom of the fly.`, twice: !0 };
var Y = { k: `chest`, label: `Chest`, how: `Armpit to armpit.` };
var X = { k: `shoulder`, label: `Shoulders`, how: `Seam to seam, across the back.` };
var Z = {
  k: `length`,
  label: `Length`,
  how: `From the top of the shoulder by the collar to the hem.`,
};
var ec = { k: `sleeve`, label: `Sleeve`, how: `Shoulder seam to the end of the cuff.` };
var tc = { k: `rise`, label: `Rise`, how: `Crotch seam to the top of the waistband.` };
var nc = { k: `inseam`, label: `Inside leg`, how: `Crotch seam to the hem.` };
var rc = { k: `hem`, label: `Hem`, how: `Across the bottom of one leg.` };
var ic = { ...rc, how: `Across the bottom.` };
var ac = {
  skirt: [q, J, { ...Z, how: `Waistband to hem.` }, ic],
  dress: [
    Y,
    X,
    Z,
    { ...q, how: `Across the narrowest part.` },
    { ...J, how: `Across the widest part of the seat.` },
    ec,
    ic,
  ],
  jumpsuit: [Y, X, ec, { ...q, how: `Across the waist seam.` }, J, nc],
  gilet: [Y, X, Z],
};
function oc(e) {
  const t = ac[e];
  if (t) {
    return t;
  }
  switch (r({ type: e })) {
    case `bottom`:
      return [q, J, tc, nc, rc];
    case `top`:
    case `mid`:
    case `outer`:
      return [Y, X, Z, ec];
    default:
      return [];
  }
}
function sc(e, t) {
  var n;
  if (e === `skirt`) {
    return cc(t);
  }
  if (r({ type: e }) === `bottom`) {
    return (
      (n = lc(t, 0)),
      {
        path: x([[0, 1], ...n.outline]),
        height: t.rise + t.inseam,
        half: Math.max(t.hip / 4, t.hem + 4),
        dimensions: n.dimensions,
      }
    );
  }
  const i = uc(t);
  return e === `jumpsuit`
    ? (function (e, t) {
        const n = lc(e, 44);
        const { rise: r, ...i } = n.dimensions;
        return {
          path: x([...t.outline, ...n.outline]),
          height: 44 + e.rise + e.inseam,
          half: Math.max(t.reach, e.hem + 4),
          dimensions: { ...t.dimensions, ...i },
        };
      })(t, i)
    : e === `dress`
      ? el(t, i)
      : tl(e, t, i);
}
var Q = (e, t) => [
  [-e, t],
  [e, t],
];
function cc(e) {
  const t = e.waist / 4;
  const n = e.hip / 4;
  const r = e.hem / 2;
  return {
    path: x([
      [0, 1],
      [t, 0, 1],
      [n, 20],
      [r, e.length, 1],
      [0, e.length + 1.4],
    ]),
    height: e.length,
    half: Math.max(r, n),
    dimensions: {
      waist: Q(t, 0),
      hip: Q(n, 20),
      length: [
        [0, 0],
        [0, e.length],
      ],
      hem: Q(r, e.length),
    },
  };
}
function lc(e, t) {
  const n = e.waist / 4;
  const r = e.hip / 4;
  const i = t + e.rise;
  const a = i + e.inseam;
  const o = 1.2 + r * 0.12;
  const s = o + e.hem;
  const c = [g(r, s, 0.55), i + e.inseam * 0.45];
  return {
    outline: [
      [n, t, 1],
      [r - 0.3, i - 12],
      [r, i - 3],
      ...(e.inseam > 40 ? [c] : []),
      [s, a, 1],
      [o, a, 1],
      [0, i, 1],
    ],
    dimensions: {
      waist: Q(n, t),
      hip: Q(r, i - 7),
      rise: [
        [0, t],
        [0, i],
      ],
      inseam: [
        [0, i],
        [o, a],
      ],
      hem: [
        [o, a],
        [s, a],
      ],
    },
  };
}
var $ = 4.5;
function uc(e) {
  const t = e.shoulder / 2;
  const n = e.chest / 2;
  const r = 22 + n * 0.12;
  const i = e.sleeve > 40;
  const a = e.sleeve > 4;
  const o = i ? 0.4 : 0.95;
  const s = i ? 5.5 : 9;
  const c = t + Math.sin(o) * e.sleeve;
  const l = $ + Math.cos(o) * e.sleeve;
  const u = [
    [c + Math.cos(o) * s * 0.35, l - Math.sin(o) * s * 0.35, 1],
    [c - Math.cos(o) * s * 1.65, l + Math.sin(o) * s * 1.65, 1],
  ];
  const d = [t - 3, g($, r, 0.6)];
  const f = { chest: Q(n, r), shoulder: Q(t, $) };
  return (
    a &&
      (f.sleeve = [
        [t, $],
        [c, l],
      ]),
    {
      outline: [[0, 8], [5.5, 5.4], [8, 0, 1], [t, $, 1], ...(a ? u : [d]), [n, r, 1]],
      dimensions: f,
      reach: c + 3,
      chestHalf: n,
    }
  );
}
var dc = e => [
  [8, 0],
  [8, e.length],
];
function el(e, t) {
  const n = e.waist / 4;
  const r = e.hip / 4;
  const i = Math.max(e.hem / 2, r);
  const a = [r, 63];
  return {
    path: x([
      ...t.outline,
      [n, 42],
      ...(e.length > 66 ? [a] : []),
      [i, e.length, 1],
      [0, e.length + 1.4],
    ]),
    height: e.length,
    half: Math.max(t.reach, i),
    dimensions: {
      ...t.dimensions,
      length: dc(e),
      waist: Q(n, 42),
      hip: Q(r, 63),
      hem: Q(i, e.length),
    },
  };
}
function tl(e, t, n) {
  const { chestHalf: r } = n;
  return {
    path: x([
      ...n.outline,
      [r - (e === `blazer` ? 1.5 : 0), 44],
      [r, t.length, 1],
      [0, t.length + 0.8],
    ]),
    height: t.length,
    half: Math.max(n.reach, r),
    dimensions: { ...n.dimensions, length: dc(t) },
  };
}
function nl(e, t) {
  const { type: n } = e;
  const { ref: r, guide: i } = t;
  const a = rl(e, t);
  const o = sc(n, a);
  const s = r ? sc(n, { ...a, ...r.fit }) : null;
  const c = Math.max(o.half, s?.half ?? 0) + 6;
  const l = Math.max(o.height, s?.height ?? 0) + 9;
  const u = r
    ? `Outline laid over your best-fitting one`
    : `Where to measure the garment, laid flat`;
  const d = `<path d="${o.path}" fill="${i ? `#d9d9d9` : v(e.hex)}" stroke="#000" stroke-opacity=".35" stroke-width=".5"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${h(-c)} -6 ${h(c * 2)} ${h(l + 2)}" role="img" aria-label="${u}">${d}${s ? il(s) : ``}${i ? ol(n, o, t.active) : ``}</svg>`;
}
function rl(e, { ref: t, body: n }) {
  const r = ro(e, O(n));
  const i = e => (e?.sleeve ?? 0) > 40;
  const a = i(r) !== i(t?.fit) && { sleeve: r.sleeve };
  return { ...r, ...t?.fit, ...a, ...e.fit };
}
var il = ({ path: e }) =>
  `<path d="${e}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.9"/><path d="${e}" fill="none" stroke="#111" stroke-width="1.1" stroke-dasharray="3 1.900"/>`;
var al = { waist: 0.24, hip: 0.8, length: 0.72, rise: 0.5 };
var ol = (e, t, n) =>
  oc(e)
    .map((e, r) => sl(t, e.k, r + 1, n))
    .join(``);
function sl({ dimensions: e }, t, n, r) {
  const i = e[t];
  if (!i) {
    return ``;
  }
  const [a, o] = i;
  const s = r === t;
  const c = s || !r ? `#111` : `#8a8a8a`;
  const l = al[t] ?? 0.5;
  const u = g(a[0], o[0], l);
  const d = g(a[1], o[1], l);
  const f = `<path d="M${h(a[0])} ${h(a[1])}L${h(o[0])} ${h(o[1])}" stroke="${c}" stroke-width="${s ? 1.3 : 0.6}" stroke-dasharray="${s ? `none` : `1.6 1.2`}"/>`;
  const p = i
    .map(e => `<circle cx="${h(e[0])}" cy="${h(e[1])}" r="${s ? 1.6 : 1}" fill="${c}"/>`)
    .join(``);
  const m = `<circle cx="${h(u)}" cy="${h(d)}" r="${s ? 4.4 : 3.7}" fill="${c}"/><text x="${h(u)}" y="${h(d + 1.6)}" font-size="4.8" font-weight="600" fill="#fff" text-anchor="middle" font-family="${ue}">${n}</text>`;
  return f + p + m;
}

export {
  f as d,
  h as u,
  is as r,
  k as c,
  le as o,
  m as f,
  nl as t,
  O as a,
  oc as n,
  re as s,
  ue as i,
  x as l,
};
