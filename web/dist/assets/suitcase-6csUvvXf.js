import { It as e, nn as i, Zn as n, Zt as r, Xt as t } from './index-BPINVgin.js';

var a = e => e.state ?? `planned`;
var o = e => `basic:` + e;
function s(t, n) {
  const r = new Map(n.wash.map(e => [e.i.id, e.by]));
  const i = n.wash.map(e => e.i);
  return e(i, t.machine, t.settings)
    .map(e => ({ wash: e, by: Math.min(...e.items.map(e => r.get(e.id))) }))
    .sort((e, t) => e.by - t.by);
}
function c(e, c) {
  const l = t(e, c);
  const u = r(e, c.from, c.id);
  const d = new Set(l.list.map(e => e.id));
  const f = new Set(c.packed);
  const p = c.packed.filter(e => !d.has(e)).flatMap(t => e.items.filter(e => e.id === t));
  const m = [...l.list, ...p];
  const h = [
    ...l.basics.map(e => ({ ...e, name: n(i(e)) })),
    { what: `Toiletries`, name: `Toiletries`, n: 1 },
  ];
  const g = a(c) === `planned`;
  return {
    packing: l,
    items: m,
    basics: h,
    addedIds: new Set(p.map(e => e.id)),
    tickedIds: f,
    tickedCount: m.filter(e => f.has(e.id)).length + h.filter(e => f.has(o(e.what))).length,
    totalCount: m.length + h.length,
    notReady: g ? l.list.filter(e => !f.has(e.id) && u(e).k === `no`) : [],
    loads: g ? s(e, l) : [],
  };
}

export { a as r, c as t, o as n };
