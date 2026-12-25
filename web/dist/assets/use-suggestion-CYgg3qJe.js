import { t as N } from './EmptyState-BZ37cTmB.js';
import { t as ae } from './GarmentPicture-DW-3Njxq.js';
import { r as ie, t as M } from './home-outfit-BKHCSElg.js';
import {
  gi as _,
  yn as A,
  Kn as a,
  jr as b,
  ln as C,
  Qt as c,
  un as D,
  Xn as d,
  rr as E,
  on as ee,
  Yn as f,
  fi as g,
  dr as h,
  Jn as i,
  yr as j,
  wr as k,
  Rn as l,
  dn as m,
  B as n,
  xn as ne,
  ut as O,
  Mt as o,
  bn as p,
  Gn as r,
  yt as re,
  li as S,
  Pn as s,
  pr as T,
  $t as t,
  sn as te,
  V as u,
  gn as v,
  or as w,
  jt as x,
  hn as y,
} from './index-BPINVgin.js';
import { n as ce, s as le } from './loads-BwQdjKnM.js';
import { r as oe } from './looks-DwMGs0o4.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as se } from './use-save-rVYJcPF2.js';

var P = e(_(), 1);
var F = g();
function ue(e) {
  switch (l(e).k) {
    case `basket`:
      return `Laundry`;
    case `washing`:
      return `Washing`;
    case `drying`:
      return `Drying`;
    case `away`:
      return de(e);
    default:
      return ``;
  }
}
function de(e) {
  return e.status === `packed` ? `Packed` : e.status === `repair` ? `Repair` : `Away`;
}
function et({ item: e }) {
  const t = ue(e);
  return t
    ? F.jsx(`span`, {
        className: `absolute top-2 left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900`,
        children: t,
      })
    : null;
}
var I = `grid grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-4`;
function L({ item: e, line: t, isOn: n = !1, onPick: r }) {
  const i = F.jsxs(F.Fragment, {
    children: [
      F.jsxs(`span`, {
        className: `relative mb-2 grid aspect-[4/5] place-items-center overflow-hidden bg-tile`,
        children: [
          F.jsx(ae, {
            item: e,
            width: 480,
            alt: ``,
            isTile: !0,
            className: r ? void 0 : `opacity-40`,
          }),
          !r && F.jsx(et, { item: e }),
          r &&
            n &&
            F.jsx(`span`, {
              className: `absolute top-2 left-2 grid size-7 place-items-center rounded-full bg-neutral-900 text-white`,
              children: F.jsx(k, { name: `ok`, size: 16 }),
            }),
        ],
      }),
      F.jsx(`span`, { className: `block truncate text-sm`, children: e.name }),
      F.jsx(`span`, { className: `block truncate text-[13px] text-muted-foreground`, children: t }),
    ],
  });
  return r
    ? F.jsx(`button`, {
        type: `button`,
        'aria-pressed': n,
        onClick: r,
        className: `block w-full text-left`,
        children: i,
      })
    : F.jsx(`div`, { children: i });
}
function tt({
  ready: e,
  unavailable: t,
  currentId: n,
  describe: r,
  describeUnavailable: i,
  onPick: a,
}) {
  const o = P.useContext(u) ? `grid grid-cols-3 gap-x-2 gap-y-4` : I;
  return !e.length && !t.length
    ? F.jsx(N, { title: `Nothing here`, drawing: `empty` })
    : F.jsxs(F.Fragment, {
        children: [
          e.length > 0 &&
            F.jsx(`div`, {
              className: o,
              children: e.map(e =>
                F.jsx(L, { item: e, isOn: e.id === n, line: r(e), onPick: () => a(e) }, e.id),
              ),
            }),
          t.length > 0 &&
            F.jsxs(`section`, {
              children: [
                F.jsx(`h3`, { className: `mb-3 text-sm font-medium`, children: `Not available` }),
                F.jsx(`div`, {
                  className: o,
                  children: t.map(e => F.jsx(L, { item: e, line: i(e) }, e.id)),
                }),
              ],
            }),
        ],
      });
}
var nt = ({ children: e }) =>
  F.jsx(`div`, { className: `flex flex-wrap gap-2 empty:hidden`, children: e });
var rt = ({ item: e }) =>
  F.jsx(b, {
    asChild: !0,
    variant: `outline`,
    children: F.jsx(`a`, { href: re(e), children: `Details` }),
  });
var R = [`sweats`, `sleepwear`, `tee`, `hoodie`, `leggings`, `shorts`, `cardigan`, `knit`];
var z = e => e.status !== `away` && e.status !== `packed`;
function B(e) {
  return e.home ? 0 : R.includes(e.type) && !e.sport ? 1 + R.indexOf(e.type) : 50;
}
function it(e, t, n) {
  const r = e => e.id === n?.id || ((n ? h(e) === h(n) : h(e) !== `extra`) && !t.includes(e.id));
  const i = e => +(e.id === n?.id);
  const a = e => +(e.type === n?.type);
  return e.filter(e => r(e) && z(e)).sort((e, t) => i(t) - i(e) || a(t) - a(e) || B(e) - B(t));
}
function at(e) {
  const { s: t, act: n } = O();
  const r = M(t).items;
  const i = r.map(e => e.id);
  const [a, o] = P.useState(i);
  const [s] = P.useState(() => oe(r, t).map(e => e.id));
  const [c, l] = P.useState([]);
  const u = e => {
    l(t => [...t, e]), o(a.includes(e) ? a.filter(t => t !== e) : [...a, e].slice(-8));
  };
  const { isBusy: d, run: f } = se(() => {
    const e = a.filter(e => !s.includes(e) || c.includes(e));
    return n(`POST`, `/api/home`, { ids: e, set: a }, `At home`);
  }, e);
  return { wornIds: i, chosenIds: a, isBusy: d, toggle: u, save: f };
}
function ot({ close: e }) {
  const { s: t } = O();
  const { wornIds: r, chosenIds: i, isBusy: a, toggle: o, save: s } = at(e);
  const c = P.useMemo(
    () =>
      (function (e, t) {
        const n = e =>
          t.includes(e.id) ? 0 : e.home ? 1 : R.includes(e.type) ? 2 + R.indexOf(e.type) : 99;
        return e.filter(e => h(e) !== `extra` && z(e)).sort((e, t) => n(e) - n(t));
      })(t.items, r),
    [t.items],
  );
  const l = e => x(e, t.settings) || e.colour;
  return c.length
    ? F.jsxs(n, {
        title: `At home`,
        close: e,
        isWide: !0,
        children: [
          F.jsx(`div`, {
            className: I,
            children: c.map(e =>
              F.jsx(
                L,
                { item: e, isOn: i.includes(e.id), line: l(e), onPick: () => o(e.id) },
                e.id,
              ),
            ),
          }),
          F.jsxs(`div`, {
            className: `sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-background px-5 py-3 max-sm:-bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))]`,
            children: [
              F.jsx(b, { variant: `outline`, onClick: e, children: `Cancel` }),
              F.jsxs(b, {
                disabled: a || !i.length,
                onClick: s,
                children: [F.jsx(k, { name: `wardrobe` }), `Wear`],
              }),
            ],
          }),
        ],
      })
    : F.jsx(n, {
        title: `At home`,
        close: e,
        isWide: !0,
        children: F.jsx(N, {
          title: `No clothes yet`,
          drawing: `empty`,
          children: F.jsx(b, {
            asChild: !0,
            children: F.jsxs(`a`, {
              href: `#add`,
              children: [F.jsx(k, { name: `plus` }), `Add clothes`],
            }),
          }),
        }),
      });
}
function V(e, t) {
  const n = new Set(t.filter(t => t.at > e.at && i(t.at) === i(e.at)).flatMap(e => e.ids));
  return e.ids.filter(t => !e.did[t] && !n.has(t));
}
var H = e => (E(e) === `laundry` ? `basket` : `worn`);
function st(e, t) {
  const { s: n, act: r, byId: i } = O();
  const [a, o] = P.useState({});
  const [s, c] = P.useState(``);
  const [l, u] = P.useState(!1);
  return {
    items: V(e, n.day)
      .map(i)
      .filter(e => !!e),
    getDestination: e => a[e.id] ?? H(e),
    choose: (e, t) => o(({ [e.id]: n, ...r }) => (t === H(e) ? r : { ...r, [e.id]: t })),
    feeling: s,
    toggleFeeling: e => c(s === e ? `` : e),
    isBusy: l,
    save: async () => {
      u(!0);
      const n = { outing: e.id, to: a, ...(s && { feel: s }) };
      (await r(`POST`, `/api/return`, n, e.end ? `Put away` : `At home`)) ? t() : u(!1);
    },
  };
}
var ct = S(
  `flex flex-auto flex-col items-center gap-1 rounded-md px-0.5 text-center text-muted-foreground transition-[color,scale] duration-200 [-webkit-tap-highlight-color:transparent] hover:text-foreground active:scale-95 aria-pressed:text-background`,
  {
    variants: {
      size: {
        default: `min-h-15 pt-1.5 pb-1 text-[11px] leading-[1.15] min-[390px]:text-xs @min-[800px]:min-h-11 @min-[800px]:flex-row @min-[800px]:justify-center @min-[800px]:gap-2 @min-[800px]:px-2.5 @min-[800px]:py-0 @min-[800px]:text-[15px]`,
        big: `min-h-19 justify-center text-[11px] leading-tight min-[390px]:text-[13px] sm:text-lg sm:leading-[22px]`,
      },
    },
  },
);
var lt = { default: 20, big: 28 };
var ut = ({ tabs: e, chosenKey: t, currentKey: n, onChoose: r, size: i }) =>
  F.jsx(`div`, {
    className: `@container`,
    children: F.jsxs(`div`, {
      role: `group`,
      'aria-label': `What to wear`,
      className: `relative isolate grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-0.5 sm:gap-1 @min-[800px]:flex`,
      style: { '--n': e.length },
      children: [
        e.map(e =>
          F.jsx(
            dt,
            {
              tab: e,
              isChosen: e.key === t,
              isCurrent: e.key === n,
              onChoose: () => r(e),
              size: i,
            },
            e.key,
          ),
        ),
        F.jsx(j, { chosen: `[aria-pressed=true]`, className: `rounded-md bg-foreground` }),
      ],
    }),
  });
function dt(e) {
  const { tab: t, isChosen: n, isCurrent: r, onChoose: i, size: a = `default` } = e;
  const o = ie(t);
  const s = [t.label, t.note, r && `on now`].filter(Boolean).join(`, `);
  return F.jsxs(`button`, {
    type: `button`,
    'aria-pressed': n,
    'aria-label': s,
    onClick: i,
    className: ct({ size: a }),
    children: [
      F.jsxs(`span`, {
        className: `relative shrink-0`,
        children: [
          F.jsx(o, { size: lt[a] }),
          r &&
            !n &&
            F.jsx(`span`, {
              className: `absolute -top-0.5 -right-2 size-1.5 rounded-full bg-foreground`,
            }),
        ],
      }),
      F.jsx(`span`, {
        className: `line-clamp-2 ${t.planId ? `[overflow-wrap:anywhere]` : ``}`,
        children: t.label,
      }),
    ],
  });
}
var U = [`#add`, `Add clothes`];
var en = { top: `top`, bottom: `bottoms`, shoes: `shoes` };
var W = e => e.map(e => en[e]).join(` or `);
function tn(e, t, n) {
  const { items: r, context: i, answer: a, locked: o, trip: s } = t;
  if (!r.length) {
    return { title: `No clothes yet`, drawing: `empty`, link: U };
  }
  const c = s ? [`#trip-${s.id}`, `Open trip`] : void 0;
  if (s && !r.some(e => s.packed.includes(e.id))) {
    return { title: `Nothing packed`, drawing: `suitcase`, link: c };
  }
  const l = a.missing.filter(e => !r.some(t => h(t) === e && !t.home));
  if (l.length) {
    return { title: `No ${W(l)} yet`, drawing: `missing`, link: U };
  }
  if (o.length) {
    return { title: `No match`, drawing: `searched` };
  }
  if (a.missing.length) {
    const e = f[i.occ].label.toLowerCase();
    return { title: `No ${W(a.missing)} for ${e}`, drawing: `searched`, link: U };
  }
  return (
    nn(e, t, n) ?? {
      title: `Nothing clean`,
      drawing: `all-worn`,
      link: c ?? [`#wardrobe`, `Wardrobe`],
    }
  );
}
function nn(e, { items: t, context: n }, r) {
  const i = n.at ?? e.now;
  const a = new Map(t.map(t => [t.id, s(t, i, e.now, e.settings)]));
  const o = e => a.get(e.id);
  const [c] = D(t, n, { n: 1, usable: e => o(e).k !== `no` || !!o(e).from });
  if (!c) {
    return null;
  }
  const l = A(c.o).filter(e => o(e).k !== `yes`);
  const u = l.filter(e => e.status === `basket`);
  return {
    title: `Nothing clean until ${r(Math.max(...l.map(t => o(t).from ?? e.now)))}`,
    drawing: `all-worn`,
    toWash: [...u, ...ce(t, u)],
  };
}
function rn(e, t) {
  const { s: n, act: r } = O();
  const i = M(n).items.map(e => e.id);
  const a = P.useMemo(() => it(n.items, i, e), [n.items]);
  const o = new Set(oe(n.items, n).map(e => e.id));
  const s = t => !o.has(t.id) || t.id === e?.id;
  return {
    ready: a.filter(s),
    unavailable: a.filter(e => !s(e)),
    pick: async n => {
      t(), n.id !== e?.id && (await r(`POST`, `/api/home`, { add: n.id }, `At home`));
    },
    takeOff:
      e && i.length > 1
        ? async () => {
            t();
            const a = i.filter(t => t !== e?.id);
            const s = a.filter(e => n.items.some(t => t.id === e) && !o.has(e));
            await r(`POST`, `/api/home`, { ids: s, set: a }, `At home`);
          }
        : void 0,
  };
}
var an = [`outer`, `mid`, `extra`];
function on(e, n, r, i) {
  const { s: a } = O();
  const o = r.at ?? r.now;
  return P.useMemo(() => {
    const c = t(a, o);
    if (!e) {
      return { ready: [], unavailable: [], used: c };
    }
    const l = n[e]?.id;
    const u = i.filter(t => h(t) === e && m(t, r.occ));
    const d = e => {
      const t = c.get(e.id)?.end;
      const n = s(e, o, r.now, a.settings, t);
      return e.id === l || n.k === `yes`;
    };
    const f = new Map(u.map(t => [t.id, y({ ...n, [e]: t }, r)]));
    const p = (e, t) => +(t.id === l) - (e.id === l) || f.get(t.id) - f.get(e.id);
    return { ready: u.filter(d).sort(p), unavailable: u.filter(e => !d(e)).sort(p), used: c };
  }, [i, e, n, r, o, a]);
}
var G = e => ({ day: e, occ: null, planId: null, lock: {}, seen: [], pin: null });
var K = G(``);
var q = new Set();
var sn = () => K;
var cn = e => (q.add(e), () => q.delete(e));
function J(e) {
  (K = { ...K, ...e }), q.forEach(e => e());
}
var Y = (e = {}) => J({ lock: {}, seen: [], pin: null, ...e });
function ln(e) {
  K.occ === e.occ &&
    K.planId === e.planId &&
    !!K.home == !!e.home &&
    Y({ occ: null, planId: null, home: !1 });
}
function un(e) {
  const t = P.useSyncExternalStore(cn, sn);
  const n = P.useMemo(() => G(e), [e]);
  return (
    P.useEffect(() => {
      K.day !== e && J(G(e));
    }, [e]),
    t.day === e ? t : n
  );
}
function dn(e, t) {
  K.day === e && J({ pin: t });
}
var X = { key: `home`, label: `Home` };
var er = 2;
var tr = 2 * a;
var Z = e => `plan:${e}`;
function Q(e, t) {
  if (!t) {
    return X.key;
  }
  const { planId: n } = t;
  return n && e.plans.some(e => e.id === n) ? Z(n) : t.occ;
}
function nr(e, t, n) {
  const r = new Set(e.day.map(({ planId: e }) => e));
  const a = t.coming
    .map(({ plan: e }) => e)
    .filter(t => i(t.at) === i(e.now) && t.at > e.now - tr && !r.has(t.id));
  return [...(n?.planId ? e.plans.filter(({ id: e }) => e === n.planId) : []), ...a].slice(0, er);
}
function rr(e, t, n) {
  const r = nr(e, t, n).map(e => ({ key: Z(e.id), label: e.title, note: o(e.at), planId: e.id }));
  const i = d.map(e => ({ key: e, label: f[e].label, occ: e }));
  return [X, ...r, ...i];
}
function ir(e, { session: t }, n) {
  return t.home ? X.key : t.occ ? t.occ : t.planId ? Z(t.planId) : Q(e, n);
}
function ar(e, t, n, r) {
  const i = ir(e, t, r);
  return n.find(e => e.key === i) ?? n[0];
}
function or({ occ: e, planId: t }) {
  return e ? { occ: e } : t ? { planId: t } : { home: !0 };
}
function sr(e, t, n) {
  Y({ occ: null, planId: null, home: !1, ...(t.key === Q(e, n) ? {} : or(t)) });
}
var cr = 12;
var lr = 4 * a;
var ur = 4 * r;
var dr = 3;
function ei(e, t) {
  const n = new Date(t).getDay();
  const r = e.filter(e => new Date(e.at).getDay() === n);
  const i = e => r.filter(t => t.occ === e).length;
  const [a] = [...d].sort((e, t) => i(t) - i(e));
  return i(a) >= 2 && i(a) > r.length / 2 ? a : `casual`;
}
var ti = (e, t) =>
  e.map(e =>
    t.packed.includes(e.id)
      ? e.status === `packed`
        ? { ...e, status: `ready` }
        : e
      : { ...e, status: `away` },
  );
function ni(e, t, n, r) {
  const i = new Map();
  const a = t.filter(({ plan: t }) => t.id !== r && t.at > e.now && t.at < n + ur);
  for (const { plan: e, reserve: t } of a) {
    for (const n of t) {
      i.has(n) || i.set(n, e);
    }
  }
  return i;
}
function ri(e, t) {
  const { wearing: n } = e;
  if (!n) {
    return { spent: new Set(), items: t, log: e.log };
  }
  const r = new Set(n.ids.filter(t => !e.again.includes(t)));
  const i = t.filter(e => r.has(e.id) && E(e) === `laundry`);
  return {
    spent: new Set(i.map(e => e.id)),
    items: t.map(e => (r.has(e.id) ? { ...e, last: n.since } : e)),
    log: [...e.log, { id: `now`, at: n.since, ids: n.ids, occ: n.occ }],
  };
}
function ii(e, { session: t, planned: n, trip: i }) {
  const a = i?.acts[Math.floor((e.now - i.from) / r)];
  return t.occ ?? n?.plan.occ ?? a ?? ei(e.log, e.now);
}
function ai(e, t, n) {
  const r = {};
  for (const [i, a] of Object.entries(e)) {
    const e = a ? t.get(a) : null;
    a === null ? (r[i] = null) : n(e) && (r[i] = e);
  }
  return r;
}
function oi(e, t) {
  const { pick: n, answer: r } = e;
  if (!n || !A(n.o).every(t)) {
    return r;
  }
  const i = r.ready.filter(({ o: e }) => v(e) !== v(n.o));
  return { ...r, ready: [n, ...i] };
}
function si({ items: e, kept: t, spent: n, locked: r }, i, a) {
  const o = (...t) => e.filter(e => r.includes(e) || !t.some(t => t.has(e.id)));
  let s = C(o(t, n), i, a);
  return (
    !s.ready.length && t.size && (s = C(o(n), i, a)),
    !s.ready.length && n.size && (s = C(e, i, a)),
    s
  );
}
function ci({ wearing: e }, t) {
  if (!e) {
    return ``;
  }
  const n = e.ids.map(e => t.get(e)).filter(e => !!e);
  return v(Object.fromEntries(n.map(e => [h(e), e])));
}
function li(e, t, n) {
  const r = {};
  for (const [i, a] of Object.entries(e)) {
    if (!a) {
      continue;
    }
    const e = t.get(a);
    if (!n(e)) {
      return null;
    }
    r[i] = e;
  }
  return ne(r) ? r : null;
}
var ui = (e, t) => Math.abs(e.temp - t.temp) < dr && e.rain === t.rain;
var $ = e => Object.fromEntries(w.filter(t => e[t]).map(t => [t, e[t].id]));
function di(e, t, n) {
  const r = le(e);
  const { items: a, spent: o, log: c } = ri(e, r ? ti(e.items, r) : e.items);
  const l = new Map(a.map(e => [e.id, e]));
  const u = t.filter(({ plan: t }) => i(t.at) === i(e.now));
  const d = (function (e, t, n) {
    return t.occ
      ? null
      : ((t.planId ? e.find(e => e.plan.id === t.planId) : e.find(e => e.plan.at < n + lr)) ??
          null);
  })(u, n, e.now);
  const f = ii(e, { session: n, planned: d, trip: r });
  const m = d && d.plan.at > e.now ? d.plan.at : void 0;
  const h = m ?? e.now;
  const g = d?.plan ?? r ?? void 0;
  const _ = { ...ee(e, f, m, g), log: c };
  const y = t => !!t && s(t, h, e.now, e.settings).k === `yes`;
  const b = ai(n.lock, l, y);
  const x = Object.values(b).filter(e => !!e);
  const S = Object.keys(b).length > 0;
  const C = r ? new Map() : ni(e, t, h, d?.plan.id);
  const w =
    d && !r && !S
      ? oi(d, y)
      : si({ items: a, kept: C, spent: o, locked: x }, _, { n: cr, lock: b });
  const T = S
    ? w
    : (function (e, t) {
        const n = p(t);
        const r = e.ready.filter(e => !n(e.o));
        return r.length && r.length < e.ready.length ? { ...e, ready: r } : e;
      })(w, e);
  const E = ci(e, l);
  const D = n.pin && (S || ui(n.pin, _)) ? li(n.pin.o, l, y) : null;
  const O = D && (S || v(D) !== E) ? D : null;
  const k = E ? [...n.seen, E] : n.seen;
  const ne = T.ready.find(({ o: e }) => !k.includes(v(e))) ?? T.ready[0];
  const j = O ?? ne?.o ?? T.wash?.outfit.o ?? null;
  return {
    outfit: j,
    context: _,
    isWeatherKnown: te(e, h, g).known,
    items: a,
    ready: T.ready,
    answer: T,
    kept: C,
    planned: d,
    plansToday: u,
    trip: r,
    locked: x,
    needs: j ? A(j).filter(e => !y(e)) : [],
  };
}
function ea(e) {
  const t = un(i(e.now));
  const n = P.useMemo(() => c(e), [e]);
  const r = P.useMemo(() => di(e, n, t), [e, n, t]);
  return (
    P.useEffect(() => {
      const { outfit: e, needs: n, context: i } = r;
      !t.pin && e && !n.length && dn(t.day, { o: $(e), temp: i.temp, rain: i.rain });
    }, [t, r]),
    { ...r, session: t, coming: n }
  );
}
function ta({ outfit: e, ready: t, session: n }) {
  const r = e ? v(e) : ``;
  const i = t.filter(e => v(e.o) !== r);
  if (!i.length) {
    return `No other outfit`;
  }
  const a = i.some(e => !n.seen.includes(v(e.o)));
  return (J({ pin: null, seen: a ? [...n.seen, r] : [r] }), a ? null : `Back to the first`);
}
function na({ outfit: e, context: t, session: n }, r, i) {
  J({
    lock: { ...n.lock, [r]: i },
    pin: { o: { ...(e ? $(e) : {}), [r]: i }, temp: t.temp, rain: t.rain },
  });
}
function ra(e) {
  T(`POST`, `/api/skip`, { ids: A(e).map(e => e.id) }).catch(() => {});
}

export {
  an as d,
  ar as a,
  ea as i,
  ln as u,
  na as r,
  nt as y,
  on as f,
  ot as v,
  Q as o,
  ra as t,
  rn as p,
  rr as s,
  rt as b,
  sr as c,
  st as _,
  ta as n,
  tn as m,
  tt as x,
  ut as h,
  V as g,
  Y as l,
};
