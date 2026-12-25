var e = e => ({ id: e.id, name: e.name, items: e.items, wash: e.w, run: e });
var t = e => ({ id: e.w.id, name: e.w.name, items: e.w.items, wash: e.w, load: e });
var n = e => e.k === `washing` || e.full;
function r(r, i) {
  const a = r.filter(n);
  const o = r.filter(e => !n(e));
  return [...a.map(e), ...i.map(t), ...o.map(e)];
}

export { n as t, r as n };
