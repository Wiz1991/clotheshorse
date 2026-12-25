import {
  fn as a,
  xn as c,
  $n as e,
  dr as i,
  Xn as n,
  kt as o,
  Zn as r,
  vn as s,
  Rn as t,
} from './index-BPINVgin.js';

var l = [`outer`, `mid`, `top`, `full`, `bottom`, `shoes`, `extra`, `base`];
var u = [`basket`, `washing`, `drying`];
var d = (e, n) => t(e, n.now, n.settings).k;
var f = (e, t) => u.includes(d(e, t));
var p = (e, t) => e.filter(e => d(e, t) !== `ready`);
function m(e, t) {
  const n = p(e, t);
  if (!n.length) {
    return `All clean`;
  }
  const r = n.every(e => f(e, t)) ? `in laundry` : `not here`;
  return n.length === 1 ? `${n[0].name} ${r}` : `${n.length} ${r}`;
}
function h(e) {
  const t = t => e.filter(e => a(e).includes(t)).length;
  return [...n].sort((e, n) => t(n) - t(e))[0];
}
var g = (e, t) => e.length === t.length && e.every(e => t.includes(e));
function _(e) {
  if (!e.total) {
    return `Never worn`;
  }
  const t = e.status === `washing`;
  const n = e.wears && !t ? `, ${e.wears} since washing` : ``;
  return `Worn ${o(e.total, `time`)}${n}`;
}
var v = t => r(e(c(s(t)) ?? t[0]));
var y = e => [...e].sort((e, t) => l.indexOf(i(e)) - l.indexOf(i(t)));

export { _ as n, f as a, g as o, h as i, m as t, p as r, v as c, y as s };
