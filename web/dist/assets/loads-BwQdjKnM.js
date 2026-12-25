import {
  Rn as a,
  zn as c,
  Bn as e,
  Pn as i,
  It as n,
  Vn as o,
  Ln as r,
  Yt as s,
  Gn as t,
} from './index-BPINVgin.js';

var l = e => e.trips.find(t => t.state === `away` && e.now < t.from + (t.days + 1) * 864e5) ?? null;
var u = 10;
function d(t, n) {
  const r = new Set(n.map(e));
  const i = new Set(n.map(e => e.id));
  return r.has(`clean`) ? [] : t.filter(t => t.status === `basket` && !i.has(t.id) && r.has(e(t)));
}
function f(e) {
  const t = e.day.filter(e => !e.end);
  const n = new Set(t.flatMap(e => e.ids.filter(t => !e.did[t])));
  return e.items
    .filter(t => r(t, e.now, e.settings) && !n.has(t.id))
    .sort((e, t) => (t.last ?? 0) - (e.last ?? 0));
}
function p(e, t, n = 0) {
  const r = t.items.map(e => e.id);
  if (t.k === `wipe`) {
    return e(`POST`, `/api/laundry/dry`, { ids: r }, `Clean`);
  }
  const i = t.set?.programme.minutes;
  return e(
    `POST`,
    `/api/laundry/start`,
    { ids: r, ...(n && { minutesAgo: n }), ...(i && { minutes: i }) },
    t.k === `clean` ? `At the cleaner` : `Washing`,
  );
}
function m(e, n, r = u * t) {
  const { now: a, settings: o } = e;
  const l = a + r;
  const d = e => e < l || (c(e, a, o.washDays) ?? 1 / 0) < l;
  const f = new Map();
  for (const t of s(e, u, n)) {
    for (const e of t.items) {
      const n = i(e, t.at, a, o).by ?? t.by;
      !f.has(e.id) && d(n) && f.set(e.id, { by: n, for: t.title });
    }
  }
  return f;
}
var h = (e, t) => {
  const n = e?.by ?? 1 / 0;
  const r = t?.by ?? 1 / 0;
  return n === r ? 0 : n - r;
};
var g = (e, t) => a(e, t.now, t.settings).k === `basket`;
function _(e, t, r = e.items.filter(t => g(t, e))) {
  const i = [...r].sort((e, n) => h(t.get(e.id), t.get(n.id)));
  const a = e =>
    e.items
      .map(e => t.get(e.id))
      .filter(e => !!e)
      .sort(h)[0];
  return n(i, e.machine, e.settings)
    .map(e => ({ w: e, due: a(e) }))
    .sort((e, t) => h(e.due, t.due) || t.w.items.length - e.w.items.length);
}
function v(e, t = e.now) {
  const r = n => a(n, t, e.settings).k;
  const i = e.items.filter(e => [`washing`, `drying`].includes(r(e)));
  return [...Map.groupBy(i, e => e.load ?? String(e.washAt))]
    .sort(([, [e]], [, [t]]) => e.washAt - t.washAt)
    .map(([t, i]) => {
      const a = i.some(e => r(e) === `washing`);
      return {
        id: t,
        items: i,
        ...(function (e, t) {
          const r = n(t, e.machine, e.settings);
          const [i] = r;
          return r.length > 1
            ? { w: { ...i, items: t, ...o(t, e.settings) }, name: `Mixed` }
            : { w: i, name: i.name.replace(/ \d+$/, ``) };
        })(e, i),
        k: a ? `washing` : `drying`,
        full: !a && !e.emptied?.includes(t),
      };
    });
}

export { _ as a, d as n, f as i, l as s, m as t, p as o, v as r };
