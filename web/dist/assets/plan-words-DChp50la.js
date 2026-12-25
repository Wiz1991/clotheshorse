import { qn as a, At as e, Wn as i, Gn as n, In as r, Bn as t } from './index-BPINVgin.js';

var o =
  /^(oxford|breton|chelsea|cuban|harris|aran|harrington|fair isle|bermuda|panama|derby|chesterfield)\b/i;
var s = /^(T-|[A-Z]{2}|[A-Z]\d)/;
function c(e) {
  return !e || o.test(e) || s.test(e) ? e : e[0].toLowerCase() + e.slice(1);
}
function l(e) {
  const t = (e.colour ?? ``).trim().toLowerCase();
  const n = e.name || `item`;
  return !t || n.toLowerCase().includes(t) ? c(n) : `${t} ${c(n)}`;
}
function u(e, t) {
  const n = { weekday: `short`, day: `numeric` };
  return (t && (n.month = `short`), e.toLocaleDateString(`en-GB`, n).replace(`,`, ``));
}
function d(e, t) {
  const r = new Date(e);
  const i = new Date(e + (t - 1) * n);
  return t === 1 ? u(r, !0) : `${u(r, r.getMonth() !== i.getMonth())} – ${u(i, !0)}`;
}
function f(e) {
  const t = new Date(e);
  return `${String(t.getHours()).padStart(2, `0`)}:${String(t.getMinutes()).padStart(2, `0`)}`;
}
var p = e => `${Math.round(e.temp)}°${e.rain ? `, rain` : ``}`;
var m = (e, t) => e < t + n;
var h = { clean: `Dry clean`, wipe: `Wipe clean` };
var g = (n, r) => `${h[t(n)] ?? `Wash`} by ${e(r)}`;
function _(e, t) {
  const { k: n, by: o, from: s } = e;
  return n === `wash`
    ? g(t, o)
    : n === `no`
      ? s
        ? `Not ready`
        : `Away`
      : s
        ? i(t)
          ? `Back ${a(s)}`
          : `Dry ${r(s)}`
        : ``;
}

export { _ as t, d as r, f as s, g as n, l as o, m as a, p as i };
