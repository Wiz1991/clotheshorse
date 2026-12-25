import { $n as e, dr as n, ir as r, Dt as t } from './index-BPINVgin.js';
import { t as i } from './units-BN8qqY8A.js';

var a = {
  tee: [2, 6, 16, 24],
  polo: [2, 6, 16, 24],
  shirt: [4, 8, 18, 26],
  roll: [-4, 0, 10, 18],
  knit: [2, 6, 18, 28],
  cardigan: [2, 6, 18, 28],
  hoodie: [8, 14, 26, 34],
  overshirt: [8, 12, 24, 32],
  blazer: [6, 9, 15, 20],
  gilet: [6, 10, 22, 30],
  coat: [10, 16, 28, 36],
  jacket: [10, 14, 28, 36],
  shell: [10, 16, 30, 40],
  dress: [0, 4, 12, 20],
  jumpsuit: [2, 6, 16, 24],
};
var o = [`hoodie`, `tee`, `coat`];
var s = { tight: `Too tight`, snug: `Snug`, good: `Good`, roomy: `Relaxed`, loose: `Too wide` };
var c = {
  tight: `Too short`,
  snug: `Slightly short`,
  good: `Good`,
  roomy: `Slightly long`,
  loose: `Too long`,
};
var l = {
  tight: `Too narrow`,
  snug: `Slightly narrow`,
  good: `Good`,
  roomy: `Dropped`,
  loose: `Too wide`,
};
function u(e, [t, n, r, i]) {
  return e < t ? `tight` : e < n ? `snug` : e <= r ? `good` : e <= i ? `roomy` : `loose`;
}
function d(e, t, n, r, i) {
  const a = u(t, n);
  return {
    part: e,
    diff: Math.round(t * 10) / 10,
    k: a,
    band: n,
    text: r[a],
    fix: a === `good` ? `` : (i[a] ?? ``),
  };
}
var f = ([e, t, n, r], i) => [e - i, t - i, n, r];
function p({ type: e, garment: t, body: n, give: r }) {
  const i = a[e];
  return !t.chest || !n.chest || !i
    ? null
    : d(`Chest`, t.chest * 2 - n.chest, f(i, r), s, {
        tight: `Size up`,
        roomy: `Can be taken in`,
        loose: `Size down`,
      });
}
function m({ type: e, garment: t, body: n }) {
  if (!t.shoulder || !n.shoulder) {
    return null;
  }
  const r = `Not alterable`;
  return d(`Shoulders`, t.shoulder - n.shoulder, [-2, -1, o.includes(e) ? 4 : 2, 6], l, {
    tight: r,
    snug: r,
    roomy: r,
    loose: r,
  });
}
function h({ garment: e, body: t }) {
  if (!(e.sleeve && e.sleeve > 40) || !t.arm || e.sleeve <= t.arm - 9) {
    return null;
  }
  const n = Math.max(0, ((e.shoulder ?? t.shoulder ?? 0) - (t.shoulder ?? 0)) / 2);
  return d(`Sleeves`, e.sleeve - t.arm + n, [-4, -1.5, 2, 4], c, {
    roomy: `Can be shortened`,
    loose: `Can be shortened`,
    tight: `Not alterable`,
  });
}
function g({ garment: e, body: t, isWholeBody: n, give: r }) {
  if (!e.waist || !t.waist) {
    return null;
  }
  const i = e.waist - t.waist;
  return n
    ? d(`Waist`, i, f([0, 3, 14, 22], r), s, {
        tight: `Size up`,
        roomy: `Can be taken in`,
        loose: `Can be taken in`,
      })
    : d(
        `Waist`,
        i,
        f([-2, 0, 3, 6], r),
        { ...s, roomy: `Needs a belt` },
        {
          tight: t.waist - e.waist <= 2.5 ? `Can be let out` : `Size up`,
          roomy: `Can be taken in`,
          loose: i <= 6.8 ? `Can be taken in` : `Size down`,
        },
      );
}
function _({ type: e, garment: t, body: n, isWholeBody: r, give: i }) {
  return !t.hip || !n.hip
    ? null
    : d(
        `Hips`,
        t.hip - n.hip,
        f([-1, 2, 9, r || e === `skirt` ? 40 : 16], i),
        { ...s, loose: `Very wide` },
        { tight: `Size up` },
      );
}
function v({ type: e, garment: t, body: n }) {
  return !t.inseam || t.inseam <= 40 || !n.inseam
    ? null
    : d(`Leg`, t.inseam - n.inseam, e === `leggings` ? [-18, -12, 2, 5] : [-5, -2, 2, 4], c, {
        roomy: `Can be hemmed`,
        loose: `Can be hemmed`,
        tight: `Can be let down up to 2.5 cm`,
      });
}
function y(e, t) {
  if (!e.fit || !t) {
    return null;
  }
  const i = {
    type: e.type,
    garment: e.fit,
    body: t,
    isWholeBody: n(e) === `full`,
    give: e.type === `leggings` ? 14 : r(e) ? 3 : 0,
  };
  const a = [p, m, h, g, _, v].map(e => e(i)).filter(e => e !== null);
  if (!a.length) {
    return null;
  }
  const o = a.filter(e => e.k === `tight` || e.k === `loose`);
  const s = o.every(e => /shorten|hem|can be taken in|can be let/i.test(e.fix));
  let c = `Fits`;
  return (
    o.length && (c = s ? `Needs altering` : `Does not fit`),
    { rows: a, verdict: c, ok: !o.length, fixable: !!o.length && s }
  );
}
var b = [
  [`chest`, `Chest`, 2],
  [`waist`, `Waist`, 1],
  [`hip`, `Hips`, 1],
  [`shoulder`, `Shoulders`, 1],
  [`sleeve`, `Sleeves`, 1],
  [`length`, `Length`, 1],
  [`inseam`, `Leg`, 1],
  [`rise`, `Rise`, 1],
  [`hem`, `Hem`, 2],
];
function x(e, t) {
  const [n, r] = [e.fit, t?.fit];
  if (!n || !r) {
    return null;
  }
  const i = e => ![`sleeve`, `inseam`].includes(e) || n[e] > 40 == r[e] > 40;
  const a = b
    .filter(([e]) => n[e] && r[e] && i(e))
    .map(([e, t, i]) => {
      const a = (n[e] - r[e]) * i;
      return {
        part: t,
        d: Math.round(a * 10) / 10,
        k: (function (e) {
          const t = Math.abs(e);
          return t <= 2 ? `same` : t <= 5 ? `noticeable` : `size`;
        })(a),
      };
    });
  if (!a.length) {
    return null;
  }
  let o = `Same`;
  return (
    a.some(e => e.k === `size`)
      ? (o = `A size apart`)
      : a.some(e => e.k === `noticeable`) && (o = `Nearly the same`),
    { rows: a, text: o }
  );
}
var S = { ok: 0, warn: 100, bad: 200 };
var C = 1e6;
var w = { ok: `Fits`, warn: `Nearly the same`, bad: `Does not fit` };
function T(e, t, n) {
  const r = y(e, t);
  const i = x(e, n);
  return r
    ? (function (e, t) {
        const n = e.ok ? `ok` : e.fixable ? `warn` : `bad`;
        const r = e.rows.filter(E).length;
        return {
          k: n,
          text: e.verdict,
          by: `body`,
          rows: e.rows,
          ref: t,
          off:
            S[n] +
            10 * r +
            (t
              ? O(t)
              : (function (e) {
                  const t = ({ diff: e, band: [t, n, r, i] }) =>
                    Math.abs(e - (n + r) / 2) / Math.max(4, i - t);
                  return e.reduce((e, n) => e + t(n), 0) / e.length;
                })(e.rows) * 10),
        };
      })(r, i)
    : i
      ? (function (e, t, n) {
          const r = D(e, !!n?.type && n.type !== t.type);
          return { k: r, text: w[r], by: `ref`, rows: [], ref: e, off: S[r] + O(e) };
        })(i, e, n)
      : {
          k: `unknown`,
          text: `Unknown`,
          by: null,
          why: e.fit && Object.values(e.fit).some(Boolean) ? `body` : `garment`,
          rows: [],
          ref: null,
          off: C,
        };
}
var E = e => e.k === `tight` || e.k === `loose`;
function D({ rows: e }, t) {
  const n = t ? e.filter(e => ![`Length`, `Hem`, `Rise`].includes(e.part)) : e;
  const r = n.length ? n : e;
  return r.some(e => e.k === `size`) ? `bad` : r.some(e => e.k === `noticeable`) ? `warn` : `ok`;
}
var O = ({ rows: e }) => e.reduce((e, t) => e + Math.abs(t.d), 0) / e.length;
function k(e, t, n, r, i) {
  const a = t
    .map((t, a) => {
      const o = T({ type: e, fit: t.fit, comp: i }, n, r);
      return { at: a, size: t.size, judged: o };
    })
    .filter(({ judged: e }) => e.k !== `unknown`)
    .sort((e, t) => e.judged.off - t.judged.off);
  if (!a.length) {
    return null;
  }
  const [o, s] = a;
  return { at: o.at, text: A(o, s) };
}
function A(e, t) {
  const { judged: n, size: r } = e;
  const i = n.rows.filter(E);
  if (n.k === `bad`) {
    const e = i[0] ? `, ${M(i[0])}` : ``;
    return t ? `None fits. ${r} is closest${e}.` : `${r} does not fit${e}.`;
  }
  return n.k === `warn` && n.by === `body`
    ? `${r}, altered at the ${i.map(e => e.part.toLowerCase()).join(` and `)}.`
    : `${r} fits.${t ? j(e, t) : ``}`;
}
function j(e, t) {
  if (t.judged.k !== `ok` && t.judged.rows.length) {
    const e = t.judged.rows.find(E);
    return e ? ` ${t.size} is ${M(e)}.` : ``;
  }
  return e.judged.ref && t.judged.ref ? `` : ` ${t.size} also fits.`;
}
var M = e => `${e.text.toLowerCase()} at the ${e.part.toLowerCase()}`;
var N = [`top`, `mid`, `outer`, `full`, `bottom`];
var P = e => N.includes(n(e));
function F(e, t) {
  const r = e.settings.body.refs?.[n(t)];
  if (r && r !== t.id) {
    return e.items.find(e => e.id === r);
  }
}
function I(e, t) {
  if (Math.abs(e.d) < 0.3) {
    return `The same`;
  }
  const [n, r] = /Length|Leg|Sleeves|Rise/.test(e.part)
    ? [`longer`, `shorter`]
    : [`wider`, `narrower`];
  return `${i(e.d, t).replace(/^[+−]/, ``)} ${e.d > 0 ? n : r}`;
}
function L(r, i, a) {
  const o = e({ type: r });
  const s = /[^s]s$/.test(o) ? `measure` : `measures`;
  const c = i.length ? ` in ${i.length > 1 ? `sizes` : `size`} ${t(i)}` : ``;
  return `Hello, could you tell me what the ${a?.trim() || o} ${s} laid flat${c}? I need ${(function (
    e,
  ) {
    const t = n({ type: e });
    return e === `skirt`
      ? `the waist, the hips and the length`
      : t === `bottom`
        ? `the waist, the hips and the inside leg`
        : t === `full`
          ? `the chest, the waist, the hips and the length`
          : `the chest from armpit to armpit, the shoulders, the sleeve and the length`;
  })(r)}, in centimetres. I mean the garment itself, not the body size it is made for. Thank you.`;
}

export { F as a, I as t, k as o, L as n, N as r, P as i, T as s, x as c, y as l };
