import { r as ae, n as ie, t as oe, i as re } from './accordion-CwMtDQt4.js';
import { r as E, f as T } from './figure-Bpbd1S1v.js';
import { t as ce, a as se } from './fitcheck-CpO9aEoR.js';
import { t as ue } from './GarmentPicture-DW-3Njxq.js';
import {
  rr as _,
  Yn as a,
  vn as b,
  yn as C,
  cr as c,
  fi as d,
  jt as ee,
  fn as f,
  pi as g,
  on as h,
  Wn as i,
  dr as l,
  jr as m,
  Ot as n,
  xt as ne,
  _r as o,
  gi as p,
  Rn as r,
  xn as S,
  bt as s,
  It as t,
  t as te,
  f as u,
  un as v,
  yt as w,
  wr as x,
  ut as y,
} from './index-BPINVgin.js';
import { t as rt } from './LaundryButton-BZb6Hk8A.js';
import { r as nt, a as tt } from './LookPanel-DJfsPpug.js';
import { o as it } from './loads-BwQdjKnM.js';
import { n as et } from './looks-DwMGs0o4.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { n as de } from './SidePanel-DtH3FYyM.js';
import { t as le } from './StateIcon-C67k4Bhm.js';
import { n as at } from './units-BN8qqY8A.js';

var D = e => {
  try {
    return (
      new Intl.NumberFormat(`en`, { style: `currency`, currency: e }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
};
function O(e, t, n, r) {
  if (t === n) {
    return e;
  }
  const i = e => (e === `EUR` ? 1 : r?.of[e]);
  const a = i(t);
  const o = i(n);
  if (!r || !a || !o) {
    return null;
  }
  const s = 10 ** D(n);
  return Math.round((e / a) * o * s) / s;
}
var k = e(p(), 1);
var A = 2;
var j = 0.9;
var M = 12;
var N = 3;
var P = [`mid`, `top`, `full`, `bottom`, `shoes`];
var F = (e, t) => {
  const n = r(e, t.now, t.settings).k;
  return n === `basket` || n === `washing` || n === `drying`;
};
var I = (e, t, n, r) => {
  const i = C(e);
  return {
    outfit: e,
    ids: i.map(e => e.id),
    style: t,
    timesWorn: n,
    inLaundry: i.filter(e => F(e, r)).map(e => e.id),
  };
};
var L = e => P.map(t => e[t]?.id ?? ``).join();
function ot(e, t) {
  const n = {};
  for (const r of e) {
    const e = t.get(r);
    if (!e) {
      return null;
    }
    n[l(e)] ??= e;
  }
  return n.full || (n.top && n.bottom) || (n.mid && n.bottom) ? n : null;
}
function st(e, t, n) {
  const r = new Map();
  for (const i of e.log) {
    if (!i.ids.includes(t.id) || i.like === -1) {
      continue;
    }
    const e = ot(i.ids, n);
    if (!e || e[l(t)] !== t) {
      continue;
    }
    const a = L(e);
    const o = r.get(a);
    o
      ? (o.times++, i.at > o.last && Object.assign(o, { outfit: e, style: i.occ, last: i.at }))
      : r.set(a, { outfit: e, style: i.occ, times: 1, last: i.at });
  }
  return [...r.values()]
    .sort((e, t) => t.times - e.times || t.last - e.last)
    .slice(0, A)
    .map(t => I(t.outfit, t.style, t.times, e));
}
function ct(e, t, n) {
  const r = l(t);
  return f(t).flatMap(i => {
    var a;
    const o = {
      ...h(e, i),
      temp:
        ((a = t),
        l(a) === `outer` || [`beanie`, `scarf`, `gloves`].includes(a.type)
          ? 8
          : [`shorts`, `sandal`, `swimwear`].includes(a.type)
            ? 24
            : 16),
      rain: !1,
      log: void 0,
    };
    const s = {
      ...(r !== `outer` && { outer: null }),
      ...(r !== `extra` && { extra: null }),
      [r]: t,
    };
    return v(n, o, { n: M, lock: s }).map(e => ({ outfit: e.o, style: i, score: e.score }));
  });
}
function lt(e, t, n, r, i) {
  const a = ct(e, t, n);
  const o = Math.max(...a.map(e => e.score));
  const s = e => e.score > o - N;
  const c = new Map();
  const l = new Map();
  const u = new Set();
  const d = (e, t) => {
    u.add(L(e)), l.set(t, (l.get(t) ?? 0) + 1);
    for (const t of C(e)) {
      c.set(t.id, (c.get(t.id) ?? 0) + 1);
    }
  };
  for (const e of r) {
    d(e.outfit, e.style);
  }
  const f = ({ outfit: e, style: n, score: r }) =>
    r -
    (C(e)
      .filter(e => e !== t)
      .reduce((e, t) => e + (c.get(t.id) ?? 0), 0) +
      (l.get(n) ?? 0)) *
      j;
  const p = [];
  let m = a.filter(s);
  for (; p.length < i && (m = m.filter(e => !u.has(L(e.outfit)))).length; ) {
    const t = m.reduce((e, t) => (f(t) > f(e) ? t : e));
    p.push(I(t.outfit, t.style, 0, e)), d(t.outfit, t.style);
  }
  return p;
}
function ut(e, t, n = 4) {
  if (t.home || l(t) === `base`) {
    return [];
  }
  const r = e.items.filter(e => e.status !== `away` || e.id === t.id);
  const i = st(e, t, new Map(r.map(e => [e.id, e])));
  return [...i, ...lt(e, t, r, i, n - i.length)];
}
var dt = e =>
  `${[S(e.outfit), e.outfit.bottom, e.outfit.shoes]
    .filter(e => !!e)
    .map(e => e.name)
    .join(`, `)}, ${a[e.style].label.toLowerCase()}`;
var R = d();
var en = 5;
var tn = ({ match: e }) =>
  R.jsxs(`span`, {
    className: `text-[13px] leading-[18px]`,
    children: [
      R.jsx(`span`, {
        className: `block text-sm group-hover:underline underline-offset-4`,
        children: a[e.style].label,
      }),
      R.jsx(`span`, {
        className: `block text-muted-foreground`,
        children: e.timesWorn ? `Worn ${e.timesWorn}×` : `New`,
      }),
      e.inLaundry.length > 0 &&
        R.jsxs(`span`, {
          className: `block text-muted-foreground`,
          children: [e.inLaundry.length, ` in laundry`],
        }),
    ],
  });
function nn({ match: e, onOpen: t }) {
  const n = C(e.outfit);
  return R.jsx(`li`, {
    children: R.jsxs(`button`, {
      type: `button`,
      'aria-label': dt(e),
      onClick: () => t({ items: n, occ: e.style }),
      className: `group flex min-h-16 w-full items-center justify-between gap-3 py-1 text-left`,
      children: [
        R.jsx(tn, { match: e }),
        R.jsx(`span`, {
          className: `flex shrink-0 gap-1`,
          children: n.slice(0, en).map(t =>
            R.jsx(
              `span`,
              {
                className: `block h-13 w-10 bg-tile p-0.5 lg:w-11`,
                children: R.jsx(tt, { item: t, width: 160, isFaded: e.inLaundry.includes(t.id) }),
              },
              t.id,
            ),
          ),
        }),
      ],
    }),
  });
}
function z({ item: e, onOpen: t }) {
  const { s: n } = y();
  const r = k.useDeferredValue(!0, !1);
  const i = k.useMemo(() => (r ? ut(n, e) : []), [n.items, n.log, n.settings, e, r]);
  return i.length
    ? R.jsxs(`section`, {
        'aria-label': `Goes with`,
        className: `border-t pt-4`,
        children: [
          R.jsx(`h2`, { className: `mb-1 text-sm font-medium`, children: `Goes with` }),
          R.jsx(`ul`, { children: i.map(e => R.jsx(nn, { match: e, onOpen: t }, e.ids.join())) }),
        ],
      })
    : null;
}
function B(e) {
  const { s: t } = y();
  const n = t.day.findLast(t => t.ids.includes(e.id));
  return n && !n.did[e.id] ? n : void 0;
}
var rn = [`outer`, `shoes`, `extra`];
function an(e) {
  const { s: t, act: n, byId: r } = y();
  const i = t.wearing;
  return () => {
    if (!i && !rn.includes(l(e))) {
      return n(`POST`, `/api/home`, { add: e.id }, `Wearing`);
    }
    const t = i?.ids.flatMap(e => r(e) ?? []) ?? [];
    const a = { ...b(t), [l(e)]: e };
    const o = {
      ids: C(a).map(e => e.id),
      occ: i?.occ ?? `casual`,
      change: !!i,
      ...(i?.planId && { planId: i.planId }),
    };
    return n(`POST`, `/api/wear`, o, `Wearing`);
  };
}
function on(e) {
  const { s: n, act: r } = y();
  const a = i(e);
  return [
    {
      label: a ? `Dropped off` : `Start wash`,
      icon: R.jsx(x, { name: a ? `ok` : `washing` }),
      run: () => it(r, t([e], n.machine, n.settings)[0]),
    },
    {
      label: `Remove`,
      run: () => r(`POST`, `/api/laundry/basket`, { ids: [e.id], on: !1 }, `Removed`),
    },
  ];
}
function sn(e) {
  const { act: t } = y();
  const n = an(e);
  const r = () => t(`POST`, `/api/piece`, { id: e.id, to: `basket` }, `In laundry`);
  const i = { label: `Wear today`, icon: R.jsx(x, { name: `ok` }), run: n };
  const a = { label: `Laundry`, icon: R.jsx(x, { name: `basket`, size: 18 }), run: r };
  return _(e) === `wardrobe` ? [i] : [i, a];
}
function cn(e) {
  const { s: t, act: n } = y();
  const i = on(e);
  const a = sn(e);
  const o = () => n(`POST`, `/api/laundry/dry`, { ids: [e.id] }, `Clean`);
  const s = () => n(`PATCH`, `/api/items/${e.id}`, { status: `ready` }, `Back`);
  switch (r(e, t.now, t.settings).k) {
    case `basket`:
      return i;
    case `washing`:
    case `drying`:
      return [{ label: `Clean`, icon: R.jsx(x, { name: `clean` }), run: o }];
    case `away`:
      return [{ label: `Back`, run: s }];
    default:
      return a;
  }
}
function ln({ item: e }) {
  const t = B(e);
  const n = cn(e);
  return t
    ? t.home
      ? R.jsx(rt, { item: e, outing: t.id, size: `default` })
      : null
    : n.map(({ label: e, icon: t, run: n }, r) =>
        R.jsxs(m, { variant: r ? `outline` : `default`, onClick: n, children: [t, e] }, r),
      );
}
function V({ item: e }) {
  const { s: t } = y();
  return R.jsxs(`div`, {
    role: `group`,
    'aria-label': `Actions`,
    className: `grid gap-2`,
    children: [
      R.jsx(`div`, {
        className: `flex gap-2 *:flex-1 empty:hidden`,
        children: R.jsx(ln, { item: e }),
      }),
      s(t, `tryon`) &&
        l(e) !== `base` &&
        R.jsx(m, {
          asChild: !0,
          variant: `outline`,
          children: R.jsxs(`a`, {
            href: o([e]),
            children: [R.jsx(x, { name: `person`, size: 18 }), `Try on`],
          }),
        }),
    ],
  });
}
var un = [`Clean`, `Worn`];
function H({ item: e }) {
  const { s: t } = y();
  const n = B(e) ? `Wearing` : ee(e, t.settings);
  return R.jsxs(`div`, {
    className: `text-sm [&_p]:min-h-6`,
    children: [
      R.jsx(`p`, { children: [e.brand || e.colour, e.size].filter(Boolean).join(`, `) }),
      R.jsx(`p`, { children: ne(e) }),
      R.jsx(`p`, { className: `text-muted-foreground`, children: et(e) }),
      n && !un.includes(n) && R.jsx(`p`, { children: n }),
    ],
  });
}
var U = ({ item: e }) =>
  R.jsxs(`a`, {
    href: w(e),
    className: `hit inline-flex shrink-0 items-center gap-1 text-sm no-underline underline-offset-4 hover:underline`,
    children: [`Details`, R.jsx(x, { name: `next`, size: 16 })],
  });
var W = ({ item: e }) =>
  R.jsx(`a`, {
    href: w(e),
    ...te(e.id),
    tabIndex: -1,
    'aria-hidden': `true`,
    className: `block press bg-tile p-3 [&:has(.photo)]:p-0`,
    children: R.jsx(ue, {
      item: e,
      width: 960,
      alt: ``,
      isEager: !0,
      className: `size-full object-contain [&.photo]:object-cover`,
    }),
  });
var dn = ({ item: e }) =>
  R.jsxs(`div`, {
    className: `grid grid-cols-[132px_minmax(0,1fr)] gap-4`,
    children: [
      R.jsx(`div`, { className: `h-40 *:size-full`, children: R.jsx(W, { item: e }) }),
      R.jsxs(`div`, {
        className: `grid content-start gap-2`,
        children: [R.jsx(H, { item: e }), R.jsx(U, { item: e })],
      }),
    ],
  });
var er = ({ item: e, hasPicture: t }) =>
  R.jsxs(R.Fragment, {
    children: [
      t && R.jsx(`div`, { className: `h-[300px] *:size-full`, children: R.jsx(W, { item: e }) }),
      R.jsx(H, { item: e }),
    ],
  });
function tr({ item: e, close: t, isBesidePage: n = !1 }) {
  const r = u();
  const [i, o] = k.useState(null);
  return i
    ? R.jsx(nt, {
        look: i,
        title: a[i.occ].label,
        back: { name: e.name, go: () => o(null) },
        close: t,
      })
    : R.jsxs(de, {
        title: e.name,
        link: n ? void 0 : R.jsx(U, { item: e }),
        heading: n ? `h1` : `h2`,
        close: t,
        children: [
          r ? R.jsx(er, { item: e, hasPicture: !n }) : R.jsx(dn, { item: e }),
          R.jsx(V, { item: e }, e.id),
          R.jsx(z, { item: e, onOpen: o }),
        ],
      });
}
var G = `py-2.5 pr-2.5 text-left font-normal whitespace-nowrap`;
var K = ({ caption: e, columns: t, children: n }) =>
  R.jsxs(`table`, {
    className: `w-full border-y text-[13px] sm:text-sm`,
    children: [
      e,
      R.jsx(`thead`, {
        children: R.jsx(`tr`, {
          className: `border-b`,
          children: t.map(e =>
            R.jsx(
              `th`,
              {
                scope: `col`,
                className: `py-2 pr-2.5 text-left font-normal text-muted-foreground last:pr-0`,
                children: e,
              },
              e,
            ),
          ),
        }),
      }),
      R.jsx(`tbody`, { className: `divide-y`, children: n }),
    ],
  });
var q = ({ children: e }) => R.jsx(`th`, { scope: `row`, className: G, children: e });
var J = ({ isNumber: e, children: t }) =>
  R.jsx(`td`, { className: g(G, e && `tabular-nums`), children: t });
var Y = ({ state: e, text: t }) =>
  R.jsx(J, {
    children: R.jsxs(`span`, {
      className: `flex items-center gap-1`,
      children: [R.jsx(le, { state: e }), t],
    }),
  });
var nr = {
  same: { state: `ok`, text: `Same` },
  noticeable: { state: `warn`, text: `Slightly different` },
  size: { state: `bad`, text: `A size apart` },
};
function rr({ best: e, judged: t }) {
  const n = T();
  if (!t.ref) {
    return null;
  }
  const r = t.rows.length > 0;
  const i = R.jsxs(`caption`, {
    className: r ? `sr-only` : `pb-2 text-left text-[13px] text-muted-foreground`,
    children: [`Compared with `, e.name],
  });
  return R.jsx(K, {
    caption: i,
    columns: [`Part`, `Difference`, `Result`],
    children: t.ref.rows.map(e =>
      R.jsxs(
        `tr`,
        {
          children: [
            R.jsx(q, { children: e.part }),
            R.jsx(J, { children: ce(e, n) }),
            R.jsx(Y, { ...nr[e.k] }),
          ],
        },
        e.part,
      ),
    ),
  });
}
var ir = 3.6;
var ar = 9;
var X = 17;
function or(e, t) {
  const n = l(t);
  const r = (t.f ?? c[t.type].f) >= ir ? `smart` : `casual`;
  const i = e.items.filter(e => !e.home && !e.sport && e.status !== `away`);
  const a = i.some(e => e.id === t.id) ? i : [...i, t];
  const o = n === `outer` || n === `mid` ? ar : X;
  const s = { ...h(e, r), temp: o, rain: !1 };
  const u = v(a, s, {
    lock: (function (e, t) {
      const n = { [t]: e };
      return (
        t !== `outer` && (n.outer = null), (t === `top` || t === `full`) && (n.mid = null), n
      );
    })(t, n),
    n: 1,
  })[0]?.o ?? { [n]: t };
  const d = e => n === `bottom` && l(e) === `mid` && !!u.top;
  return Object.values(u).filter(e => !!e && l(e) !== `extra` && !d(e));
}
function sr({ item: e, rows: t }) {
  const { s: n } = y();
  const { body: r, dept: i } = n.settings;
  const a = k.useId();
  const o = T();
  const s = k.useMemo(() => or(n, e), [n.items, e]);
  const c = k.useMemo(
    () => E(s, r, { uid: a, dept: i, rows: t, focus: e.id, unit: o }),
    [s, r, i, t, e.id, o, a],
  );
  return R.jsx(`div`, {
    className: `max-w-md`,
    children: R.jsx(`div`, {
      className: `grid place-items-center bg-tile py-4 [&>svg]:h-auto [&>svg]:max-h-[70vh] [&>svg]:w-full`,
      dangerouslySetInnerHTML: { __html: c },
    }),
  });
}
var cr = {
  Chest: { onBody: e => e.chest, onGarment: e => e.chest && e.chest * 2 },
  Shoulders: { onBody: e => e.shoulder, onGarment: e => e.shoulder },
  Sleeves: { onBody: e => e.arm, onGarment: e => e.sleeve },
  Waist: { onBody: e => e.waist, onGarment: e => e.waist },
  Hips: { onBody: e => e.hip, onGarment: e => e.hip },
  Leg: { onBody: e => e.inseam, onGarment: e => e.inseam },
};
var Z = e => e.k === `tight` || e.k === `loose`;
function lr({ judged: e, body: t, fit: n }) {
  const r = T();
  if (!e.rows.length) {
    return null;
  }
  const i = e => (e === void 0 ? `` : at(e, r));
  const a = e.rows.some(e => Z(e) && e.fix);
  const o = e.k === `warn` ? `warn` : `bad`;
  return R.jsx(K, {
    columns: [`Part`, `You`, `Garment`, `Result`, ...(a ? [`Tailor`] : [])],
    children: e.rows.map(e => {
      const r = cr[e.part];
      return R.jsxs(
        `tr`,
        {
          children: [
            R.jsx(q, { children: e.part }),
            R.jsx(J, { isNumber: !0, children: i(r?.onBody(t)) }),
            R.jsx(J, { isNumber: !0, children: n && i(r?.onGarment(n)) }),
            R.jsx(Y, { state: Z(e) ? o : `ok`, text: e.text }),
            a &&
              R.jsx(`td`, { className: `py-2.5 text-muted-foreground`, children: Z(e) && e.fix }),
          ],
        },
        e.part,
      );
    }),
  });
}
var Q = ({ title: e, children: t }) =>
  R.jsxs(ae, {
    value: e,
    className: `border-b!`,
    children: [
      R.jsx(re, { className: `items-center py-3 font-normal hover:no-underline`, children: e }),
      R.jsx(ie, { className: `grid gap-4`, children: t }),
    ],
  });
function ur({ item: e, judged: t }) {
  const { s: n } = y();
  const r = se(n, e);
  const i = r && t.ref && R.jsx(rr, { best: r, judged: t });
  const a = t.rows.length > 0;
  return R.jsxs(R.Fragment, {
    children: [
      a ? R.jsx(lr, { judged: t, body: n.settings.body, fit: e.fit }) : i,
      R.jsxs(oe, {
        type: `multiple`,
        className: `border-t`,
        children: [
          a && i && R.jsx(Q, { title: `Compared with ${r.name}`, children: i }),
          R.jsx(Q, { title: `Drawing`, children: R.jsx(sr, { item: e, rows: t.rows }) }),
        ],
      }),
    ],
  });
}
function $({ settings: e, rates: t }, r, i) {
  const a = e.currency;
  const o = O(r, i ?? a, a, t);
  return o === null ? n(r, i) : n(o, a);
}
function dr({ settings: e, rates: t }, r, i) {
  return i && i !== e.currency && O(r, i, e.currency, t) !== null ? n(r, i) : ``;
}
function ei() {
  const { s: e } = y();
  return (t, n) => $(e, t, n);
}

export { $ as n, dr as t, ei as r, H as s, O as u, Q as a, tr as o, ur as i, V as c, z as l };
