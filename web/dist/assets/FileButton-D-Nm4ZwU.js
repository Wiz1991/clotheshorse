import { fi as e, lt as n, pi as r, jr as t } from './index-BPINVgin.js';

var i = Float32Array.from({ length: 256 }, (e, t) => {
  const n = t / 255;
  return n > 0.04045 ? ((n + 0.055) / 1.055) ** 2.4 : n / 12.92;
});
var a = e => (e > 0.008856 ? Math.cbrt(e) : 7.787 * e + 16 / 116);
function o(e, t, n) {
  const r = i[e];
  const o = i[t];
  const s = i[n];
  const c = a(r * 0.2126 + o * 0.7152 + s * 0.0722);
  const l = a((r * 0.4124 + o * 0.3576 + s * 0.1805) / 0.95047);
  const u = a((r * 0.0193 + o * 0.1192 + s * 0.9505) / 1.08883);
  return [116 * c - 16, 500 * (l - c), 200 * (c - u)];
}
function s({ data: e, width: t, height: n }, r) {
  const i = new Map();
  for (let a = 0; a < t * n; a += 3) {
    if (r && !r.mask[a]) {
      continue;
    }
    const t = e[a * 4];
    const n = e[a * 4 + 1];
    const o = e[a * 4 + 2];
    const s = ((t >> 4) << 8) | ((n >> 4) << 4) | (o >> 4);
    const c = i.get(s) ?? [0, 0, 0, 0];
    c[0]++, (c[1] += t), (c[2] += n), (c[3] += o), i.set(s, c);
  }
  const [a, ...o] = [...i.values()]
    .sort((e, t) => t[0] - e[0])
    .slice(0, 5)
    .reduce((e, t) => e.map((e, n) => e + t[n]), [0, 0, 0, 0]);
  return `#${o
    .map(e => Math.round(e / Math.max(1, a)))
    .map(e => e.toString(16).padStart(2, `0`))
    .join(``)}`;
}
var c = (e, t, n) => Math.min(n, Math.max(t, e));
function l(e) {
  const t = e.width >> 1;
  const n = e.height >> 1;
  const r = e.data;
  const i = e.width * 4;
  const a = new Uint8ClampedArray(t * n * 4);
  for (let e = 0; e < n; e++) {
    for (let n = 0; n < t; n++) {
      const o = e * 2 * i + n * 8;
      const s = (e * t + n) * 4;
      for (let e = 0; e < 3; e++) {
        const t = o + e;
        const n = t + i;
        a[s + e] = (r[t] + r[t + 4] + r[n] + r[n + 4] + 2) >> 2;
      }
      a[s + 3] = 255;
    }
  }
  return { data: a, width: t, height: n };
}
function u({ data: e, width: t, height: n }) {
  const r = new Float32Array(t * n);
  for (let t = 0, n = 0; t < r.length; t++, n += 4) {
    r[t] = 0.299 * e[n] + 0.587 * e[n + 1] + 0.114 * e[n + 2];
  }
  return { values: r, width: t, height: n };
}
var d = 9;
var f = 2;
var p = (e, t) => e - t;
function m(e) {
  const { width: t, height: n } = e;
  const r = new h(e);
  const { background: i, tolerance: a, plain: o, same: s } = g(r);
  const c = te(
    ee(r, e => r.distanceTo(e, i) < a),
    t,
    n,
  );
  const { area: l, middle: u, box: d, touching: f } = ne(c, t, n);
  const [p, m, _, v] = d;
  return {
    mask: c,
    w: t,
    h: n,
    box: d,
    share: l / (t * n),
    solid: l / Math.max(1, (_ - p) * (v - m)),
    bg: i,
    plain: o,
    same: s,
    sides: f,
    centre: u / Math.max(1, Math.floor(t * 0.2) * Math.floor(n * 0.2)),
  };
}
var h = class {
  width;
  height;
  values;
  constructor({ data: e, width: t, height: n }) {
    (this.width = t), (this.height = n), (this.values = new Float32Array(t * n * 3));
    for (let r = 0; r < t * n; r++) {
      const t = r * 4;
      this.values.set(o(e[t], e[t + 1], e[t + 2]), r * 3);
    }
  }
  distanceTo(e, [t, n, r]) {
    const i = e * 3;
    return Math.hypot((this.values[i] - t) * 0.7, this.values[i + 1] - n, this.values[i + 2] - r);
  }
  distanceBetween(e, t) {
    const n = e * 3;
    const r = t * 3;
    return Math.hypot(
      this.values[n] - this.values[r],
      this.values[n + 1] - this.values[r + 1],
      this.values[n + 2] - this.values[r + 2],
    );
  }
  findMedian(e) {
    const t = t => {
      const n = e.map(e => this.values[e * 3 + t]).sort(p);
      return n[n.length >> 1] ?? 0;
    };
    return [t(0), t(1), t(2)];
  }
};
function g(e) {
  const t = _(e.width, e.height);
  const n = e.findMedian(t);
  const r = t.map(t => e.distanceTo(t, n)).sort(p);
  const i = c(r[Math.floor(r.length * 0.45)] * 2.6, 8, 18);
  const a = t.filter(t => e.distanceTo(t, n) >= i);
  const o = e.findMedian(a);
  const s = a.filter(t => e.distanceTo(t, o) < 14);
  return {
    background: n,
    tolerance: i,
    plain: r.filter(e => e < i).length / r.length,
    same: a.length ? s.length / a.length : 1,
  };
}
function _(e, t) {
  const n = Math.max(2, Math.round(Math.min(e, t) * 0.025));
  const r = [];
  for (let i = 0; i < e; i += 2) {
    for (let a = 0; a < n; a += 2) {
      r.push(a * e + i, (t - 1 - a) * e + i);
    }
  }
  for (let i = 0; i < t; i += 2) {
    for (let t = 0; t < n; t += 2) {
      r.push(i * e + t, i * e + e - 1 - t);
    }
  }
  return r;
}
function v(e, t, n, r) {
  const i = e % t;
  i > 0 && r(e - 1), i < t - 1 && r(e + 1), e - t >= 0 && r(e - t), e + t < n && r(e + t);
}
function ee(e, t) {
  const { width: n, height: r } = e;
  const i = n * r;
  const a = new Uint8Array(i);
  const o = [];
  const s = e => {
    !a[e] && t(e) && ((a[e] = 1), o.push(e));
  };
  for (let e = 0; e < n; e++) {
    s(e), s((r - 1) * n + e);
  }
  for (let e = 0; e < r; e++) {
    s(e * n), s(e * n + n - 1);
  }
  for (; o.length; ) {
    const t = o.pop();
    v(t, n, i, n => {
      e.distanceBetween(t, n) < d && s(n);
    });
  }
  return a;
}
function te(e, t, n) {
  const r = t * n;
  const i = new Int32Array(r);
  const a = [0];
  for (let n = 0; n < r; n++) {
    if (e[n] || i[n]) {
      continue;
    }
    const o = a.length;
    const s = [n];
    let c = 0;
    for (i[n] = o; s.length; ) {
      c++,
        v(s.pop(), t, r, t => {
          !e[t] && !i[t] && ((i[t] = o), s.push(t));
        });
    }
    a.push(c);
  }
  const o = a.reduce((e, t) => Math.max(e, t), 0);
  return Uint8Array.from(i, e => (e && a[e] > o * 0.3 ? 1 : 0));
}
function ne(e, t, n) {
  const r = [t, n, 0, 0];
  const i = { left: 0, right: 0, top: 0, bottom: 0 };
  let a = 0;
  let o = 0;
  for (let s = 0; s < e.length; s++) {
    if (!e[s]) {
      continue;
    }
    const c = s % t;
    const l = Math.trunc(s / t);
    a++,
      (r[0] = Math.min(r[0], c)),
      (r[1] = Math.min(r[1], l)),
      (r[2] = Math.max(r[2], c)),
      (r[3] = Math.max(r[3], l)),
      (i.left += Number(c === f)),
      (i.right += Number(c === t - 1 - f)),
      (i.top += Number(l === f)),
      (i.bottom += Number(l === n - 1 - f)),
      c > t * 0.4 && c < t * 0.6 && l > n * 0.4 && l < n * 0.6 && o++;
  }
  const s = [
    i.left > n * 0.025 && `left`,
    i.right > n * 0.025 && `right`,
    i.top > t * 0.025 && `top`,
    i.bottom > t * 0.025 && `bottom`,
  ].filter(e => e !== !1);
  return { area: a, middle: o, box: r, touching: s };
}
function re({ data: e, width: t, height: n }, r) {
  const i = new Uint32Array(256);
  const a = new Uint32Array(256);
  let o = 0;
  let s = 0;
  let c = 0;
  const l = (e, r) => e > t * 0.15 && e < t * 0.85 && r > n * 0.15 && r < n * 0.85;
  for (let u = 0; u < t * n; u++) {
    const n = e[u * 4];
    const d = e[u * 4 + 1];
    const f = e[u * 4 + 2];
    const p = Math.round(0.299 * n + 0.587 * d + 0.114 * f);
    i[p]++,
      (o += p),
      (r ? r.mask[u] : l(u % t, Math.trunc(u / t))) && (a[p]++, s++, (c += Number(ie(n, d, f))));
  }
  const u = t * n;
  return { mean: o / u, top: y(i, u, 0.95), glare: c / Math.max(1, s), cloth: y(a, s, 0.9) };
}
function ie(e, t, n) {
  const r = Math.max(e, t, n);
  const i = e + t + n - r - Math.min(e, t, n);
  return r >= 253 && i >= 238;
}
function y(e, t, n) {
  let r = 0;
  for (let i = 0; i < 256; i++) {
    if ((r += e[i]) >= t * n) {
      return i;
    }
  }
  return 255;
}
var b = ({ top: e, mean: t }, n) => (n === `texture` ? e < 46 : e < 72 || (e < 105 && t < 40));
var x = ({ top: e, mean: t }, n) => (n === `texture` ? e < 60 : e < 118 && t < 72);
function S(e, t, n, r) {
  const i = n === `front` || n === `back`;
  b(t, n)
    ? e(`light`, `bad`, `Too dark`, `Move next to a window or turn the lights on.`)
    : t.glare > (i ? 0.08 : 0.3)
      ? e(
          `light`,
          `bad`,
          `Too bright, the detail is gone`,
          `Move out of direct sun and turn the flash off.`,
        )
      : x(t, n)
        ? e(`light`, `warn`, `A bit dark`, `More light shows the true colour.`)
        : r && t.cloth < 26
          ? e(`light`, `warn`, `The dark cloth shows no detail`, `Put it nearer to a window.`)
          : t.glare > (i ? 0.03 : 0.15) && n !== `label`
            ? e(
                `light`,
                `warn`,
                `A bit bright`,
                `A step away from the window keeps the pale parts.`,
              )
            : e(`light`, `ok`, `Light is good`);
}
function C(e, { bg: [t, n, r] }) {
  t <= 60 ||
    (Math.hypot(n, r) <= 12
      ? e(`cast`, `ok`, `Colours look true`)
      : e(
          `cast`,
          `warn`,
          (function (e, t) {
            return Math.abs(e) > Math.abs(t)
              ? e > 0
                ? `Pinkish light`
                : `Greenish light`
              : t > 0
                ? `Yellowish light`
                : `Bluish light`;
          })(n, r),
          `Daylight with the lamps off gives the true colour. Fine if the sheet has that colour itself.`,
        ));
}
var w = 4;
var ae = 5;
var oe = 14;
var se = 45;
var ce = 60;
var le = 4e4;
var T = 60;
var E = 50;
function D(e, t) {
  const [n, r, i, a] = t;
  const { width: o, height: s } = e;
  const c = {
    step: 1,
    lineStep: o,
    length: o,
    lines: [Math.max(0, r), Math.min(s, a)],
    range: [n, i],
  };
  const l = {
    step: o,
    lineStep: 1,
    length: s,
    lines: [Math.max(0, n), Math.min(o, i)],
    range: [r, a],
  };
  const u = [];
  const d = O(e.values, c, u);
  const f = O(e.values, l, null);
  const p = [d, f]
    .filter(({ count: e }) => e >= T)
    .map(A)
    .filter(e => e !== null);
  return (
    u.sort((e, t) => e - t),
    {
      sharp: p.length ? Math.min(...p) : 0,
      edges: d.count + f.count,
      gap: u[u.length >> 1] ?? 0,
      pairs: u.length,
    }
  );
}
function O(e, t, n) {
  const { step: r } = t;
  const i = new Uint32Array(1300);
  const a = Math.max(5, t.range[0]);
  const o = Math.min(t.length - w - 1, t.range[1]);
  let s = 0;
  for (let c = t.lines[0]; c < t.lines[1]; c++) {
    let l = -1;
    for (let u = a; u < o; u++) {
      const a = c * t.lineStep + u * r;
      const o = Math.abs(e[a + r] - e[a - r]);
      if (o < ae || !ue(e, a, r, o)) {
        continue;
      }
      const d = k(e, a, r);
      if (d < oe) {
        continue;
      }
      const f = Math.min(25, Math.trunc(d / 10));
      const p = Math.min(49, Math.trunc((o / d) * E));
      i[f * E + p]++,
        s++,
        n && d > se && (l >= 0 && u - l < ce && n.length < le && n.push(u - l), (l = u));
    }
  }
  return { histogram: i, count: s };
}
var ue = (e, t, n, r) => r >= Math.abs(e[t] - e[t - 2 * n]) && r > Math.abs(e[t + 2 * n] - e[t]);
function k(e, t, n) {
  let r = 255;
  let i = 0;
  for (let a = -4; a <= w; a++) {
    const o = e[t + a * n];
    o < r && (r = o), o > i && (i = o);
  }
  return i - r;
}
function A({ histogram: e, count: t }) {
  const n = Math.max(T, t * 0.12);
  const r = new Uint32Array(E);
  let i = 0;
  for (let t = 25; t >= 0 && i < n; t--) {
    for (let n = 0; n < E; n++) {
      const a = e[t * E + n];
      (r[n] += a), (i += a);
    }
  }
  let a = 0;
  for (let e = 49; e >= 0; e--) {
    if ((a += r[e]) >= i * 0.25) {
      return (e + 0.5) / E;
    }
  }
  return null;
}
function j(e, t) {
  const { values: n, width: r, height: i } = u(e);
  const a = M(n, r, i);
  const o = 2 * t + 1;
  const s = new Float32Array(r * i);
  let l = 0;
  for (let e = t; e < i - t; e++) {
    for (let i = t; i < r - t; i++) {
      const u = e * r + i;
      const d = (e - t) * (r + 1);
      const f = (e + t + 1) * (r + 1);
      const p = a[f + i + t + 1] - a[f + i - t] - a[d + i + t + 1] + a[d + i - t];
      (s[u] = c(n[u] - p / o ** 2, -40, 40)), (l += n[u]);
    }
  }
  let d = 0;
  let f = 0;
  for (let e = t; e < i - t - 1; e++) {
    for (let n = t; n < r - t - 1; n++) {
      const t = e * r + n;
      (d += (s[t] * (s[t + 1] + s[t + r])) / 2), f++;
    }
  }
  return (Math.sqrt(Math.max(0, d / f - 0.3)) / (l / f + 12)) * 100;
}
function M(e, t, n) {
  const r = new Float64Array((t + 1) * (n + 1));
  for (let i = 0; i < n; i++) {
    let n = 0;
    for (let a = 0; a < t; a++) {
      (n += e[i * t + a]), (r[(i + 1) * (t + 1) + a + 1] = r[i * (t + 1) + a + 1] + n);
    }
  }
  return r;
}
function N(e, t, n, r) {
  const i = [];
  const a = (e, t, n, r) => i.push({ id: e, state: t, label: n, ...(r && { tip: r }) });
  const o = I(e, 1300);
  const c = I(o, 640);
  const d = R(c, t);
  const { found: f, garment: p } = d;
  const m = re(c, p);
  const h = b(m, t);
  S(a, m, t, !!p);
  const g = D(u(o), z(o, c, p));
  const _ =
    t === `texture`
      ? (function (e) {
          const t = l(l(e));
          const n = j(t, 2);
          return { any: Math.max(n, j(t, 4), j(l(t), 4)), thread: n };
        })(r ?? e)
      : null;
  const v =
    t === `texture` && r
      ? (function (e, t) {
          const n = D(u(l(t)), [0, 0, t.width, t.height]);
          return Math.max(e.sharp, n.sharp);
        })(g, r)
      : g.sharp;
  return (
    _
      ? (function (e, t, n) {
          t.any >= 1.3 && t.thread >= 0.7
            ? e(`weave`, `ok`, `The weave shows clearly`)
            : n ||
              e(
                `weave`,
                `bad`,
                `The weave does not show`,
                `One hand away, light from the side, hold still.`,
              );
        })(a, _, h)
      : t === `label`
        ? B(a, g, o, n, h)
        : (function (e, t, n) {
            t.edges < 150
              ? n ||
                e(
                  `sharp`,
                  `warn`,
                  `Hard to tell if it is sharp`,
                  `Look at it yourself, or take it in better light.`,
                )
              : t.sharp < 0.44
                ? e(
                    `sharp`,
                    `bad`,
                    `Blurred`,
                    `Hold still, tap the garment to focus, take it again.`,
                  )
                : e(`sharp`, `ok`, `Sharp`);
          })(a, g, h),
    f && V(a, f, d, h),
    p && C(a, p),
    Math.min(n.w, n.h) < 600 &&
      a(`size`, `warn`, `A small picture`, `The original from the camera shows more.`),
    {
      ok: !i.some(e => e.state === `bad`),
      results: i,
      colour: s(c, p),
      metrics: P({ sharp: v, edges: g, threads: _, light: m, found: f, full: n }),
      ...(p && { box: L(p.box, c) }),
    }
  );
}
function P({ sharp: e, edges: t, threads: n, light: r, found: i, full: a }) {
  return {
    sharp: e,
    edges: t.edges,
    fine: n?.any ?? 0,
    thread: n?.thread ?? 0,
    ...r,
    gap: t.gap,
    share: i?.share ?? 0,
    plain: i?.plain ?? 0,
    same: i?.same ?? 0,
    solid: i?.solid ?? 0,
    pairs: t.pairs,
    centre: i?.centre ?? 0,
    sides: i?.sides.length ?? 0,
    w: a.w,
    h: a.h,
  };
}
var F = e => e?.results.find(e => e.state === `bad`) ?? e?.results.find(e => e.state === `warn`);
var I = (e, t) => (Math.max(e.width, e.height) > t ? l(e) : e);
var L = ([e, t, n, r], { width: i, height: a }) => [e / i, t / a, n / i, r / a];
function R(e, t) {
  if (t !== `front` && t !== `back`) {
    return { found: null, garment: null, isLost: !1, isHidden: !1 };
  }
  const n = m(e);
  const r = n.share < 0.008;
  const i = n.plain < 0.5 || (n.plain < 0.85 && n.same < 0.6);
  const a = !r && (i || n.solid < 0.26);
  return { found: n, garment: r || a ? null : n, isLost: r, isHidden: a };
}
function z(e, t, n) {
  const { width: r, height: i } = e;
  if (!n) {
    return [0.12 * r, 0.12 * i, 0.88 * r, 0.88 * i].map(Math.round);
  }
  const a = r / t.width;
  const [o, s, c, l] = n.box;
  return [o - 4, s - 4, c + 4, l + 4].map(e => Math.round(e * a));
}
function B(e, t, n, r, i) {
  const a = (t.pairs / (n.width * n.height)) * 1e3;
  const o = (t.gap * r.w) / n.width;
  t.sharp < 0.44 && a > 0.05
    ? e(`read`, `bad`, `The text is blurred`, `Tap the label on the screen to focus, hold still.`)
    : a < 1.6
      ? i ||
        e(`read`, `warn`, `No text to read here`, `Fill the picture with the label, text side up.`)
      : o && o < 5
        ? e(
            `read`,
            `warn`,
            `The text is very small`,
            `Go closer until the label fills the picture.`,
          )
        : e(`read`, `ok`, `The text is sharp enough to read`);
}
function V(e, t, n, r) {
  const { isLost: i, isHidden: a } = n;
  if (r && (i || a)) {
    return;
  }
  const { sides: o } = t;
  const s = t.centre < 0.1 && o.length > 1;
  i
    ? e(
        `frame`,
        `warn`,
        `The garment is hard to find`,
        `Lay it on a plain sheet in a different colour.`,
      )
    : s && t.plain >= 0.5
      ? e(
          `frame`,
          `bad`,
          `Not all of it is in the picture`,
          `Step back until there is space all round it.`,
        )
      : a
        ? e(
            `frame`,
            `warn`,
            `Hard to tell from the background`,
            `Lay it on a plain sheet in a different colour, with space all round.`,
          )
        : o.length
          ? e(
              `frame`,
              `bad`,
              o.length > 1 ? `Cut off at the edges` : `Cut off at the ${o[0]}`,
              `Step back until all of it is in the picture.`,
            )
          : t.share < 0.07
            ? e(
                `frame`,
                `warn`,
                `Small in the picture`,
                `Go closer until it nearly fills the picture.`,
              )
            : e(`frame`, `ok`, `All of it is in the picture`);
}
var H = class extends Error {};
var U = `This browser cannot open HEIC pictures. Add it from the iPhone itself, or save it as JPEG first.`;
var de = `That file is not a picture this app can open. JPEG, PNG and WebP work.`;
async function W(e) {
  const t = URL.createObjectURL(e);
  const n = new Image();
  n.src = t;
  try {
    return (await n.decode(), n);
  } catch {
    throw new H(/hei[cf]/i.test(e.type + e.name) ? U : de);
  } finally {
    setTimeout(() => URL.revokeObjectURL(t), 2e4);
  }
}
function G(e, t, n) {
  const r = n ?? { x: 0, y: 0, w: e.naturalWidth, h: e.naturalHeight };
  const i = Math.min(1, t / Math.max(r.w, r.h));
  const a = document.createElement(`canvas`);
  (a.width = Math.max(1, Math.round(r.w * i))), (a.height = Math.max(1, Math.round(r.h * i)));
  const { width: o, height: s } = a;
  const c = K(a);
  return (
    (c.imageSmoothingQuality = `high`),
    (c.fillStyle = `#fff`),
    c.fillRect(0, 0, o, s),
    c.drawImage(e, r.x, r.y, r.w, r.h, 0, 0, o, s),
    a
  );
}
var K = e => e.getContext(`2d`, { willReadFrequently: !0 });
var q = e => K(e).getImageData(0, 0, e.width, e.height);
function J(e) {
  (e.height = 0), (e.width = 0);
}
var Y = (e, t) =>
  new Promise((n, r) => {
    e.toBlob(
      t => {
        J(e), t ? n(t) : r(new H(`This picture could not be saved. Try another one.`));
      },
      `image/jpeg`,
      t,
    );
  });
async function et(e, t) {
  const n = await W(e);
  const r = G(n, 2e3);
  const i = q(r);
  const a =
    t === `texture`
      ? (function (e) {
          const { naturalWidth: t, naturalHeight: n } = e;
          const r = Math.min(1200, t, n);
          const i = G(e, r, { x: (t - r) / 2, y: (n - r) / 2, w: r, h: r });
          const a = q(i);
          return (J(i), a);
        })(n)
      : void 0;
  const o = N(i, t, { w: n.naturalWidth, h: n.naturalHeight }, a);
  return (J(r), { check: o, thumb: await Y(G(n, 720), 0.82) });
}
var tt = [`image/jpeg`, `image/png`, `image/webp`];
var nt = 24e6;
var rt = async (e, t = 1400) => Y(G(await W(e), t), 0.88);
async function it(e) {
  return tt.includes(e.type) && e.size < nt ? e : Y(G(await W(e), 4e3), 0.93);
}
var X = null;
async function at() {
  const [e, t] = await Promise.all([
    n(() => import(`./reader-BLjZdLbm.js`), []),
    n(() => import(`./zxing_reader-Bz6vYTvz.js`), []),
  ]);
  return (
    e.prepareZXingModule({
      overrides: { locateFile: (e, n) => (e.endsWith(`.wasm`) ? t.default : n + e) },
    }),
    e
  );
}
async function ot(e) {
  const t = Z(await W(e));
  try {
    return (await st(t)) ?? (await ct(t));
  } finally {
    t.forEach(J);
  }
}
function Z(e) {
  const { naturalWidth: t, naturalHeight: n } = e;
  const r = [G(e, 1800)];
  if (Math.max(t, n) > 2400) {
    const i = { x: t * 0.2, y: n * 0.2, w: t * 0.6, h: n * 0.6 };
    r.push(G(e, 1800, i));
  }
  return r;
}
async function st(e) {
  if (!(`BarcodeDetector` in globalThis)) {
    return null;
  }
  try {
    for (const t of e) {
      const e = (await new BarcodeDetector().detect(t)).find(({ rawValue: e }) => e);
      if (e) {
        return { text: e.rawValue, format: e.format };
      }
    }
  } catch {}
  return null;
}
async function ct(e) {
  const t = await (X ??= at().catch(e => {
    throw ((X = null), e);
  }));
  for (const n of e) {
    const e = (
      await t.readBarcodes(q(n), {
        tryHarder: !0,
        tryRotate: !0,
        tryInvert: !0,
        tryDownscale: !0,
        maxNumberOfSymbols: 4,
      })
    ).find(({ isValid: e, text: t }) => e && t);
    if (e) {
      return { text: e.text, format: e.format };
    }
  }
  return null;
}
var Q = e();
var lt = `image/jpeg,image/png,image/webp`;
function $({ onFiles: e, isCamera: t, isMultiple: n, accept: r = lt, label: i }) {
  const a = t => {
    const n = [...(t.target.files ?? [])];
    (t.target.value = ``), n.length && e(n);
  };
  return Q.jsx(`input`, {
    type: `file`,
    className: `absolute inset-0 size-full min-h-0 cursor-pointer opacity-0`,
    accept: r,
    multiple: n,
    'aria-label': i,
    ...(t && { capture: `environment` }),
    onChange: a,
  });
}
var ut = ({ children: e, variant: n, size: i, className: a, ...o }) =>
  Q.jsx(t, {
    asChild: !0,
    variant: n,
    size: i,
    className: r(
      `relative has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50`,
      a,
    ),
    children: Q.jsxs(`label`, { children: [e, Q.jsx($, { ...o })] }),
  });

export { $ as n, et as a, F as c, H as i, it as s, ot as r, rt as o, u as l, ut as t };
