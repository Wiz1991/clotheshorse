import {
  pi as a,
  zn as c,
  At as e,
  fi as i,
  Mt as n,
  ut as o,
  Rn as r,
  wt as s,
  Fn as t,
} from './index-BPINVgin.js';
import { a as l } from './plan-words-DChp50la.js';

var u = i();
var d = e => `Wash ${/^To/.test(e) ? e.toLowerCase() : e}`;
function f({ load: t, by: n, reason: r, isBig: i }) {
  const { s: f } = o();
  const p = Date.now();
  if (n === void 0 || n === 1 / 0) {
    return null;
  }
  const m = t.k !== `clean` && t.k !== `wipe` ? c(n, p, f.settings.washDays) : void 0;
  const h = m !== void 0 && s(m) !== s(n);
  const g = l(n, p) || (m !== void 0 && m <= p);
  return u.jsxs(`span`, {
    className: a(
      `line-clamp-2`,
      i ? `text-base` : `text-[13px]`,
      g ? `text-destructive` : `text-muted-foreground`,
    ),
    children: [h ? d(s(m)) : `By ${e(n)}`, r && ` for ${r}`],
  });
}
var p = e => (e === `clean` || e === `wipe` ? `ok` : `washing`);
function m(e) {
  return e === `clean` ? `Dropped off` : e === `wipe` ? `Done` : `Start wash`;
}
var h = e => e.replaceAll(` `, `\xA0`);
var g = e => e.replace(/\d+ (h|min)( \d+)?/g, h).replaceAll(` ·`, `\xA0·`);
var _ = e => e.map(e => e.id);
function v() {
  const { act: e } = o();
  const t = (t, n, r) => e(`POST`, `/api/laundry/basket`, { ids: _(t), on: n }, r);
  return {
    putInLaundry: (e, n) => t(e, !0, n),
    takeOut: e => t(e, !1, `Removed`),
    putAway: t => e(`POST`, `/api/laundry/dry`, { ids: _(t) }, `Clean`),
    emptyMachine: t => e(`POST`, `/api/laundry/empty`, { load: t }, `Emptied`),
  };
}
var y = (e, t) => Math.max(...e.items.map(e => r(e, t.now, t.settings).until ?? t.now));
function b(e, r) {
  return e.w.k === `clean`
    ? t(e.items, r.now, r.settings)
    : e.k === `washing`
      ? `Ready ${n(y(e, r))}`
      : e.full
        ? `Finished`
        : t(e.items, r.now, r.settings);
}

export { b as t, f as c, g as s, h as o, m as a, p as i, v as r, y as n };
