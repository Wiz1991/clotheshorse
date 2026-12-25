import { t as ae } from './EmptyState-BZ37cTmB.js';
import { t as it } from './GarmentPicture-DW-3Njxq.js';
import { n as ce, t as le } from './home-outfit-BKHCSElg.js';
import {
  it as _,
  Pt as a,
  pi as b,
  ut as C,
  Y as c,
  _r as d,
  yn as E,
  wt as ee,
  bt as f,
  gi as g,
  fi as h,
  Mt as i,
  Yn as l,
  f as m,
  Gn as n,
  Qt as o,
  dr as p,
  Jn as r,
  ui as S,
  Xn as s,
  wr as T,
  At as t,
  Zt as u,
  jr as v,
  vn as w,
  sn as x,
  on as y,
} from './index-BPINVgin.js';
import { i as D, n as oe } from './LookPanel-DJfsPpug.js';
import { t as O } from './MovingList-Cq7RDGtd.js';
import { t as te } from './Page-DWNbRQQS.js';
import { t as se } from './PiecePicker-o9VKmuAR.js';
import { n as A, r as de, s as et, a as k, i as ue } from './plan-words-DChp50la.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { n as ne, r as re } from './SidePanel-DtH3FYyM.js';
import { t as j } from './suitcase-6csUvvXf.js';
import { r as tt } from './trip-words-rL4kg-ko.js';
import { t as ie } from './use-arrival-BjjxERNK.js';
import { n as nt, t as rt } from './use-live-state-sbJvjhOB.js';

var M = e(g(), 1);
var N = h();
function at({ plans: e }) {
  const { act: t } = C();
  const n = e => t(`PATCH`, `/api/plans/${encodeURIComponent(e.id)}`, { hidden: !1 }, `Shown`);
  return N.jsxs(`section`, {
    'aria-label': `Hidden`,
    className: `border-t pt-3`,
    children: [
      N.jsx(`h3`, { className: `text-sm text-muted-foreground`, children: `Hidden` }),
      N.jsx(O, {
        children: e.map(e =>
          N.jsxs(
            `li`,
            {
              className: `flex min-h-11 items-center justify-between gap-3 text-sm`,
              children: [
                N.jsxs(`span`, { className: `truncate`, children: [e.title, ` `, i(e.at)] }),
                N.jsx(v, {
                  variant: `outline`,
                  size: `sm`,
                  'aria-label': `Show ${e.title}`,
                  onClick: () => n(e),
                  children: `Show`,
                }),
              ],
            },
            e.id,
          ),
        ),
      }),
    ],
  });
}
var P = (e, t = 0) => {
  const n = new Date(e);
  return (n.setDate(n.getDate() + t), n.setHours(12, 0, 0, 0));
};
var F = e => P(new Date(r(e)).getTime());
function I(e, t = 0) {
  const n = F(e);
  const r = P(n, -((new Date(n).getDay() + 6) % 7) + t * 7);
  return Array.from({ length: 7 }, (e, t) => P(r, t));
}
var L = (e, t) => Math.round((I(P(t))[0] - I(e)[0]) / (7 * n));
var R = (e, t) => new Date(e).toDateString() === new Date(t).toDateString();
var z = (e, t) => R(e, F(t));
var B = (e, t) => t.flatMap(t => e.items.find(e => e.id === t) ?? []);
function ot(e, t) {
  const { state: n, home: r } = t;
  const i = z(e, n.now);
  if (!i && e < n.now) {
    return st(e, n);
  }
  const a = n.trips.some(e => e.state === `away`);
  return [...(i ? ct(n, r) : []).filter(e => !(e.isHome && a)), ...lt(e, t), ...ut(e, t)];
}
function st(e, t) {
  return t.log
    .filter(t => z(e, t.at))
    .sort((e, t) => e.at - t.at)
    .map(e => ({ key: e.id, kind: `past`, title: l[e.occ].label, occ: e.occ, items: B(t, e.ids) }))
    .filter(e => e.items.length > 0);
}
function ct(e, t) {
  const n = e.day.filter(e => !e.home);
  const r = n.findLast(e => !e.end);
  const i = n.map(t => ({
    key: t.id,
    kind: t === r ? `now` : `earlier`,
    title: e.plans.find(e => e.id === t.planId)?.title ?? l[t.occ].label,
    at: t.at,
    occ: t.occ,
    items: B(e, t.ids),
  }));
  return (
    !r &&
      t.length &&
      i.push({ key: `home`, kind: `now`, title: `Home`, occ: `casual`, items: t, isHome: !0 }),
    i
  );
}
function lt(e, { state: t, tripDays: n }) {
  return z(e, t.now) && t.wearing
    ? []
    : t.trips
        .filter(e => e.state !== `done`)
        .flatMap(t =>
          n(t)
            .filter(t => R(t.at, e))
            .map(e => ({
              key: `${t.id}/${e.at}`,
              kind: `trip`,
              title: t.place,
              note: e.what,
              occ: e.occ,
              items: e.items,
              tripId: t.id,
            })),
        );
}
function ut(e, { state: t, upcoming: n }) {
  const r = new Set(z(e, t.now) ? t.day.map(e => e.planId) : []);
  return n
    .filter(({ plan: t }) => R(t.at, e) && !r.has(t.id))
    .map(e => ({
      key: e.plan.id,
      kind: `plan`,
      title: e.plan.title,
      at: e.plan.at,
      occ: e.plan.occ,
      items: e.pick ? E(e.pick.o) : [],
      planned: e,
    }));
}
var dt = (e, t) => e.find(e => e.key === t) ?? e.find(e => e.kind === `now`) ?? e[0];
var V = (e, t) => new Date(e).setHours(t, 0, 0, 0);
function en(e, t, n) {
  const r = V(e, n || z(e, t) ? 19 : 9);
  if (r > t) {
    return r;
  }
  const i = new Date(t + 36e5).setMinutes(0, 0, 0);
  return R(i, e) ? i : V(e, 23);
}
function tn({ day: e, hasOutfit: t, onAdded: n }) {
  const { s: r, act: i } = C();
  const a = async r => {
    const a = en(e, Date.now(), t);
    const o = { title: l[r].label, occ: r, at: a };
    const s = await i(`POST`, `/api/plans`, o, `Planned`);
    s?.data && n(s.data.id);
  };
  const o = s.map(e => {
    const t = ce[e];
    return N.jsxs(
      v,
      {
        variant: `outline`,
        className: `justify-start font-normal`,
        onClick: () => a(e),
        children: [N.jsx(t, { size: 20 }), l[e].label],
      },
      e,
    );
  });
  return N.jsxs(`div`, {
    className: `grid gap-2`,
    children: [
      N.jsx(`h3`, {
        className: `text-sm text-muted-foreground`,
        children: `What do you want to wear?`,
      }),
      r.items.length
        ? o
        : N.jsx(v, {
            asChild: !0,
            children: N.jsxs(`a`, {
              href: `#add`,
              children: [N.jsx(T, { name: `plus` }), `Add clothes`],
            }),
          }),
    ],
  });
}
function nn({ outfits: e, open: t, isAdding: n, onAdd: r, onShow: a }) {
  return e.length
    ? N.jsxs(`div`, {
        role: `group`,
        'aria-label': `Outfits`,
        className: `flex flex-wrap gap-1.5`,
        children: [
          e.map(e => {
            const r = e === t && !n;
            return N.jsxs(
              v,
              {
                variant: r ? `default` : `outline`,
                className: `max-w-full font-normal`,
                'aria-pressed': r,
                onClick: () => a(e.key),
                children: [
                  N.jsx(`span`, { className: `truncate`, children: e.title }),
                  e.at !== void 0 && N.jsx(`span`, { className: `opacity-75`, children: i(e.at) }),
                ],
              },
              e.key,
            );
          }),
          r &&
            N.jsx(v, {
              variant: n ? `default` : `outline`,
              size: `icon`,
              'aria-label': `Add outfit`,
              title: `Add outfit`,
              'aria-pressed': n,
              onClick: r,
              children: N.jsx(T, { name: `plus`, size: 18 }),
            }),
        ],
      })
    : null;
}
function rn({ planned: e }) {
  const { act: t } = C();
  const { plan: n, away: r } = e;
  if (!r) {
    return null;
  }
  const { trip: i, day: a } = r;
  const o = encodeURIComponent(i.id);
  const s = e => i.acts[e] ?? `casual`;
  return N.jsxs(`div`, {
    className: `flex min-h-11 items-center justify-between gap-3 text-sm`,
    children: [
      N.jsxs(`a`, {
        href: `#trip-${o}`,
        className: `hit underline underline-offset-4`,
        children: [`Packed for `, i.place],
      }),
      s(a) !== n.occ &&
        N.jsxs(v, {
          variant: `outline`,
          size: `sm`,
          onClick: () => {
            const e = Array.from({ length: i.days }, (e, t) => s(t));
            e[a] = n.occ;
            const { [a]: r, ...c } = i.swaps ?? {};
            const l = Object.keys(c).length ? c : null;
            return t(`PATCH`, `/api/trips/${o}`, { acts: e, swaps: l }, `Saved`);
          },
          children: [`Pack for `, l[n.occ].label.toLowerCase()],
        }),
    ],
  });
}
var an = { top: `No tops`, bottom: `No trousers`, shoes: `No shoes` };
var H = ({ children: e }) => N.jsx(`span`, { className: `text-destructive`, children: e });
var U = ({ children: e }) =>
  N.jsx(`div`, {
    className: `flex min-h-11 items-center justify-between gap-3 text-sm`,
    children: e,
  });
var W = ({ children: e }) =>
  N.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: e });
var G = ({ href: e, children: t }) =>
  N.jsx(v, {
    asChild: !0,
    variant: `outline`,
    size: `sm`,
    children: N.jsx(`a`, { href: e, children: t }),
  });
function on({ planState: e, onChange: t }) {
  const { s: n } = C();
  const { first: r, washBy: i, nothingClean: a, missing: o, better: s } = e;
  if (r) {
    const e = i.get(r.id);
    const t = A(r, e);
    return N.jsxs(U, {
      children: [
        N.jsxs(`p`, {
          children: [k(e, n.now) ? N.jsx(H, { children: t }) : t, N.jsx(W, { children: r.name })],
        }),
        N.jsx(G, { href: `#laundry`, children: `Laundry` }),
      ],
    });
  }
  return a
    ? N.jsxs(U, {
        children: [
          N.jsx(H, { children: `Nothing clean` }),
          N.jsx(G, { href: `#laundry`, children: `Laundry` }),
        ],
      })
    : o
      ? N.jsxs(U, {
          children: [
            N.jsx(`span`, { children: an[o] ?? `No outfit` }),
            N.jsx(G, { href: `#add`, children: `Add clothes` }),
          ],
        })
      : s
        ? N.jsx(sn, { better: s, onChange: t })
        : null;
}
function sn({ better: e, onChange: n }) {
  const r = e.need.map(e => e.name).join(`, `);
  return N.jsxs(U, {
    children: [
      N.jsxs(`p`, { children: [r, N.jsxs(W, { children: [`Better match, wash by `, t(e.by)] })] }),
      N.jsx(v, {
        variant: `outline`,
        size: `sm`,
        'aria-label': `Use ${r}`,
        onClick: () => n(e.ids),
        children: `Use`,
      }),
    ],
  });
}
function cn({ plan: e }) {
  const { act: t } = C();
  const n = n => {
    const [r, i] = n.split(`:`).map(Number);
    const a = new Date(e.at).setHours(r, i, 0, 0);
    n && a !== e.at && t(`PATCH`, `/api/plans/${encodeURIComponent(e.id)}`, { at: a }, `Saved`);
  };
  return N.jsxs(`label`, {
    className: `flex min-h-11 items-center justify-between gap-4 text-sm`,
    children: [
      N.jsx(`span`, { className: `text-muted-foreground`, children: `Time` }),
      e.source === `calendar`
        ? N.jsx(`span`, { children: i(e.at) })
        : N.jsx(
            c,
            {
              type: `time`,
              required: !0,
              defaultValue: et(e.at),
              className: `h-11 w-34 pointer-fine:h-9`,
              onBlur: e => n(e.target.value),
              onKeyDown: e => {
                e.key === `Enter` && e.currentTarget.blur();
              },
            },
            e.at,
          ),
    ],
  });
}
function K(e, t) {
  const { plan: n, answer: r, pick: i, away: a, clash: o, same: s } = e;
  const c = !!n.ids?.length;
  const l = i ? E(i.o) : [];
  const d = u(t, n.at, n.id);
  const f = r.wash;
  const p = !!f && (c || !r.ready.length);
  const m = p ? f.need : [];
  const h = new Map(m.map(e => [e.id, d(e).by ?? f.by]));
  const g = new Set(c ? l.filter(e => d(e).k === `no`).map(e => e.id) : []);
  const _ = !p && !g.size && !o && !s;
  return {
    items: l,
    washBy: h,
    first: m.find(e => h.get(e.id) === f.by) ?? m[0],
    gone: g,
    missing: i ? void 0 : r.missing[0],
    nothingClean: !i && !r.missing.length && !!r.soonest,
    better: _ && f ? { need: f.need, ids: f.outfit.ids, by: f.by } : void 0,
    canShuffle: !a && !!i && (c || !!s || r.ready.length > 1),
  };
}
var ln = 50;
function un(e, t, n, r) {
  const i = t.washBy.get(e.id);
  if (i !== void 0) {
    const t = A(e, i);
    return k(i, r.now) ? N.jsx(H, { children: t }) : t;
  }
  if (n?.item.id === e.id) {
    const { title: e } = n.with;
    return N.jsx(H, { children: e ? `Worn for ${e}` : `Worn today` });
  }
  return t.gone.has(e.id) ? N.jsx(H, { children: `Not ready` }) : a(e, r);
}
function dn(e, { plan: t }) {
  const { act: n } = C();
  const r = `/api/plans/${encodeURIComponent(t.id)}`;
  const i = t.source === `calendar`;
  const a = t.skip ?? 0;
  return {
    isCalendar: i,
    change: e => n(`PATCH`, r, { ids: e }, `Saved`),
    shuffle: () => {
      const e = a >= ln ? 0 : a + 1;
      return n(`PATCH`, r, t.ids?.length ? { ids: null } : { skip: e }, `Changed`);
    },
    wear: () => {
      const r = e.items.map(e => e.id);
      return n(`POST`, `/api/wear`, { ids: r, occ: t.occ, planId: t.id }, `Wearing`);
    },
    remove: () => n(`DELETE`, r, void 0, i ? `Hidden` : `Removed`),
  };
}
function er({ outfit: e, planned: t, onSwap: n, onLeave: r }) {
  const { s: i } = C();
  const { plan: a, away: o, clash: s, gave: c } = t;
  const { items: l } = e;
  const u = K(t, i);
  const { canShuffle: p, washBy: m, gone: h, better: g, first: y } = u;
  const b = dn(e, t);
  const x = l.length > 0 && !m.size && !h.size;
  const S = c && !l.includes(c.item) && !g && !y;
  return N.jsxs(N.Fragment, {
    children: [
      N.jsxs(`div`, {
        className: `grid gap-2`,
        children: [
          N.jsx(cn, { plan: a }),
          a.place && N.jsx(`p`, { className: `text-sm text-muted-foreground`, children: a.place }),
          N.jsx(rn, { planned: t }),
          N.jsx(on, { planState: u, onChange: b.change }),
          x &&
            z(a.at, i.now) &&
            N.jsxs(v, { onClick: b.wear, children: [N.jsx(T, { name: `ok` }), `Wear now`] }),
          N.jsxs(`div`, {
            className: `flex gap-2 *:flex-1`,
            children: [
              p &&
                N.jsxs(v, {
                  variant: `outline`,
                  onClick: b.shuffle,
                  children: [N.jsx(T, { name: `refresh`, size: 18 }), `Different outfit`],
                }),
              N.jsxs(v, {
                variant: `outline`,
                className: p ? `flex-none!` : ``,
                onClick: b.remove,
                children: [
                  N.jsx(T, { name: b.isCalendar ? `hide` : `trash`, size: 18 }),
                  b.isCalendar ? `Hide` : `Remove`,
                ],
              }),
            ],
          }),
          N.jsxs(`div`, {
            className: `flex gap-2 *:flex-1`,
            children: [
              f(i, `tryon`) &&
                l.length > 0 &&
                N.jsx(v, {
                  asChild: !0,
                  variant: `outline`,
                  children: N.jsxs(`a`, {
                    href: d(l),
                    children: [N.jsx(T, { name: `person`, size: 18 }), `Try on`],
                  }),
                }),
              N.jsxs(v, {
                variant: `outline`,
                onClick: () => {
                  r(), _({ about: a.id });
                },
                children: [N.jsx(T, { name: `edit`, size: 18 }), `Change`],
              }),
            ],
          }),
        ],
      }),
      l.length
        ? N.jsx(D, {
            items: l,
            describe: e => un(e, u, s, i),
            isFaded: e => h.has(e.id),
            onSwap: o ? void 0 : n,
          })
        : N.jsx(v, { variant: `outline`, onClick: () => n(), children: `Choose items` }),
      S &&
        N.jsxs(`p`, {
          className: `text-[13px] text-muted-foreground`,
          children: [c.item.name, ` is for `, c.to.title],
        }),
    ],
  });
}
function tr({ outfit: e }) {
  const { s: t } = C();
  const n = e.kind === `trip`;
  return N.jsxs(N.Fragment, {
    children: [
      N.jsx(v, {
        asChild: !0,
        variant: `outline`,
        children: N.jsxs(`a`, {
          href: n ? `#trip-${encodeURIComponent(e.tripId)}` : `#today`,
          children: [N.jsx(T, { name: n ? `luggage` : `today`, size: 18 }), n ? `Trip` : `Today`],
        }),
      }),
      N.jsx(D, { items: e.items, describe: e => a(e, t) }),
    ],
  });
}
function nr({ outfit: e, close: t, onSwap: n, onLeave: r }) {
  if (!e) {
    return N.jsx(ae, { title: `Nothing worn outside`, drawing: `folded` });
  }
  if (e.kind === `plan`) {
    return N.jsx(er, { outfit: e, planned: e.planned, onSwap: n, onLeave: r }, e.key);
  }
  if (e.kind === `past` || e.kind === `earlier`) {
    const n = { items: e.items, occ: e.occ };
    return N.jsx(oe, { look: n, close: t }, e.key);
  }
  return N.jsx(tr, { outfit: e });
}
function rr({ outfit: e, plan: t, item: n, close: r }) {
  const { s: i, act: a } = C();
  const o = `/api/plans/${encodeURIComponent(t.id)}`;
  return N.jsx(se, {
    title: e.title,
    start: w(e.items),
    firstKind: n && p(n),
    context: y(i, t.occ, Math.max(t.at, i.now), t),
    checkAvailability: u(i, t.at, t.id),
    close: r,
    onSave: e => a(`PATCH`, o, { ids: e }, `Saved`),
  });
}
function ir(e) {
  const { day: t, title: n, outfits: r, open: i, onChoose: a, close: o, startsAdding: s } = e;
  const { s: c } = C();
  const l = m();
  const [u, d] = M.useState(!!s);
  const [f, p] = M.useState(null);
  const h = t < c.now && !z(t, c.now);
  const g = !h && (u || !i);
  const _ = x(c, i?.at ?? t);
  const v = c.plans.filter(e => e.hidden && R(e.at, t));
  const y = e => {
    d(!1), p(null), a(e);
  };
  const b = i?.planned?.plan;
  const S = f && b && N.jsx(rr, { outfit: i, plan: b, item: f.item, close: () => p(null) });
  if (S && !l) {
    return S;
  }
  const w =
    !h &&
    _.known &&
    N.jsx(`span`, { className: `mr-auto text-sm text-muted-foreground`, children: ue(_) });
  return N.jsxs(N.Fragment, {
    children: [
      N.jsxs(ne, {
        title: n,
        close: o,
        link: w,
        children: [
          N.jsx(nn, {
            outfits: r,
            open: i,
            isAdding: g,
            onAdd: h ? void 0 : () => d(!g),
            onShow: y,
          }),
          g
            ? N.jsx(tn, { day: t, hasOutfit: r.length > 0, onAdded: y })
            : N.jsx(nr, {
                outfit: i,
                close: o,
                onSwap: e => p({ item: e }),
                onLeave: () => {
                  l || o();
                },
              }),
          v.length > 0 && N.jsx(at, { plans: v }),
        ],
      }),
      S,
    ],
  });
}
function ar(e, t) {
  if (e.state === `done`) {
    return ``;
  }
  if (e.state === `away`) {
    return `Until ${ee(e.from + (e.days - 1) * n)}`;
  }
  const { tickedCount: r, totalCount: i, loads: a } = j(t, e);
  const [o] = a;
  return o && k(o.by, t.now) ? A(o.wash.items[0], o.by) : `${r} of ${i} packed`;
}
function or({ trips: e, state: t }) {
  return N.jsx(O, {
    'aria-label': `Trips`,
    className: `divide-y border-t`,
    children: e.map(e =>
      N.jsx(
        `li`,
        {
          children: N.jsxs(`a`, {
            href: `#trip-` + encodeURIComponent(e.id),
            className: `flex min-h-14 press-row items-center gap-3 text-sm no-underline`,
            children: [
              N.jsx(`span`, { className: `font-medium`, children: e.place }),
              N.jsx(`span`, {
                className: `mr-auto truncate text-muted-foreground`,
                children: de(e.from, e.days),
              }),
              N.jsx(`span`, { className: `shrink-0 text-muted-foreground`, children: ar(e, t) }),
              N.jsx(T, { name: `next`, size: 18 }),
            ],
          }),
        },
        e.id,
      ),
    ),
  });
}
var q = -8;
var J = 26;
var sr = (e, t) =>
  j(e, t).packing.days.map(e => ({
    at: e.at,
    occ: e.occ,
    items: e.outfit ? E(e.outfit.o) : [],
    what: tt(t, e),
  }));
function cr(e) {
  const t = nt(3e4);
  const r = rt(t);
  return M.useMemo(() => {
    const t = I(r.now, e);
    const i = Math.ceil((t[6] - r.now) / n) + 1;
    const a = {
      state: r,
      upcoming: o(r, Math.max(14, i)),
      home: le(r).items,
      tripDays: e => sr(r, e),
    };
    return { state: r, days: t.map(e => ({ day: e, outfits: ot(e, a) })) };
  }, [r, e]);
}
function lr(e) {
  const { s: t } = C();
  const [n, r] = M.useState(0);
  const [i, a] = M.useState(null);
  const { state: o, days: s } = cr(n);
  M.useEffect(() => {
    const n = t.plans.find(({ id: t }) => t === e);
    if (!n) {
      return;
    }
    const i = L(t.now, n.at);
    r(Math.min(J, Math.max(q, i))), a({ day: new Date(n.at).setHours(12, 0, 0, 0), key: e });
  }, [e]);
  const c = t.plans.filter(e => !e.hidden).map(e => L(t.now, e.at));
  const l = e => {
    r(n + e), a(null);
  };
  const u = () => {
    const e =
      s.find(({ day: e, outfits: t }) => e > o.now && !t.length)?.day ??
      I(o.now, Math.max(0, n) + 1)[0];
    r(L(o.now, e)), a({ day: e, key: ``, isAdding: !0 });
  };
  return {
    state: o,
    days: s,
    offset: n,
    isPastWeek: n < 0,
    canGoBack: n > q,
    canGoOn: n < Math.max(J, ...c),
    moveBy: l,
    addPlan: u,
    open: i,
    setOpen: a,
  };
}
function ur(e, t) {
  const { first: n, washBy: r, gone: i, missing: a, nothingClean: o } = K(e, t);
  if (i.size || e.clash) {
    return { text: `Not ready`, isUrgent: !0 };
  }
  if (n) {
    const e = r.get(n.id);
    return { text: A(n, e), isUrgent: k(e, t.now) };
  }
  return o ? { text: `Nothing clean`, isUrgent: !0 } : a ? { text: `No outfit` } : null;
}
function Y(e, t) {
  if (e.kind === `now`) {
    return { text: `Now` };
  }
  const n = e.planned && ur(e.planned, t);
  if (n) {
    return n;
  }
  const r = e.at === void 0 ? `` : i(e.at);
  return { text: e.note ?? r };
}
var X = 5;
var Z = ({ item: e, className: t }) =>
  N.jsx(`span`, {
    className: b(`block bg-tile p-1`, t),
    children: N.jsx(it, {
      item: e,
      width: 240,
      alt: ``,
      className: `size-full object-contain [&.photo]:object-cover`,
    }),
  });
function dr({ outfit: e, outfitCount: t, state: n, isOpen: r, onOpen: i }) {
  const a = Y(e, n);
  const { columns: o, height: s } =
    t < 2
      ? { columns: ``, height: `h-[102px]` }
      : t < 3
        ? { columns: `grid-cols-2`, height: `h-[76px]` }
        : { columns: `grid-cols-3`, height: `h-12` };
  return N.jsxs(`button`, {
    type: `button`,
    'aria-pressed': r,
    onClick: i,
    className: `group block w-full press-row text-left`,
    children: [
      N.jsx(`span`, {
        className: b(
          `block truncate text-sm font-medium underline-offset-4 group-hover:underline`,
          e.kind === `past` && `text-muted-foreground`,
        ),
        children: e.title,
      }),
      N.jsx(`span`, {
        className: b(
          `mb-1.5 block min-h-5 truncate text-[13px]`,
          a.isUrgent ? `text-destructive` : `text-muted-foreground`,
        ),
        children: a.text,
      }),
      N.jsx(`span`, {
        className: b(`grid gap-1`, o),
        children: e.items.slice(0, X).map(e => N.jsx(Z, { item: e, className: s }, e.id)),
      }),
    ],
  });
}
function ei({ outfit: e, state: t, onOpen: n }) {
  const r = Y(e, t);
  return N.jsxs(`button`, {
    type: `button`,
    onClick: n,
    className: `block w-full press-row text-left`,
    children: [
      N.jsxs(`span`, {
        className: `mb-1.5 flex items-baseline justify-between gap-3`,
        children: [
          N.jsx(`span`, {
            className: b(`truncate text-[15px]`, e.kind === `past` && `text-muted-foreground`),
            children: e.title,
          }),
          N.jsx(`span`, {
            className: b(
              `shrink-0 text-[13px]`,
              r.isUrgent ? `text-destructive` : `text-muted-foreground`,
            ),
            children: r.text,
          }),
        ],
      }),
      N.jsx(`span`, {
        className: `flex gap-1`,
        children: e.items
          .slice(0, X)
          .map(e => N.jsx(Z, { item: e, className: `h-[50px] w-[42px] p-0.5!` }, e.id)),
      }),
    ],
  });
}
var ti = e => new Date(e).toLocaleDateString(`en-GB`, { weekday: `short` });
var Q = e =>
  new Date(e)
    .toLocaleDateString(`en-GB`, { weekday: `short`, day: `numeric`, month: `short` })
    .replace(`,`, ``);
var $ = ({ day: e, isNow: t }) =>
  N.jsx(`span`, { className: t ? `` : `text-muted-foreground`, children: ti(e) });
var ni = ({ day: e, isNow: t }) =>
  N.jsx(`span`, {
    className: b(`tabular-nums`, t && `rounded-sm bg-foreground px-1.5 text-background`),
    children: new Date(e).getDate(),
  });
function ri({ day: e, outfits: t }, n) {
  return !t.length && (z(e, n.now) || e > n.now);
}
function ii({ weekDay: e, state: t, onOpen: n }) {
  const { day: r, outfits: i } = e;
  const a = z(r, t.now);
  const o = ri(e, t);
  return N.jsxs(`li`, {
    'aria-label': Q(r),
    'aria-current': a ? `date` : void 0,
    className: b(`grid grid-cols-[52px_minmax(0,1fr)] py-3`, (i.length > 0 || o) && `min-h-23`),
    children: [
      N.jsxs(`span`, {
        className: `grid content-start justify-items-center gap-0.5 pr-3 text-[13px]`,
        children: [
          N.jsx($, { day: r, isNow: a }),
          N.jsx(`span`, {
            className: `text-[15px] font-medium`,
            children: N.jsx(ni, { day: r, isNow: a }),
          }),
        ],
      }),
      N.jsxs(`div`, {
        className: `grid content-start gap-4`,
        children: [
          i.map(e => N.jsx(ei, { outfit: e, state: t, onOpen: () => n(e.key) }, e.key)),
          o &&
            N.jsxs(v, {
              variant: `ghost`,
              className: `mt-2 -ml-3 justify-self-start font-normal text-muted-foreground`,
              onClick: () => n(``),
              children: [N.jsx(T, { name: `plus`, size: 18 }), `Plan`],
            }),
        ],
      }),
    ],
  });
}
function ai({ weekDay: e, state: t, onOpen: n, isShown: r, chosen: i }) {
  const { day: a, outfits: o } = e;
  const s = z(a, t.now);
  const c = x(t, a);
  const l = c.known && (s || a >= t.now);
  return N.jsxs(`li`, {
    'aria-label': Q(a),
    'aria-current': s ? `date` : void 0,
    className: b(`min-w-0 border-t p-1.5`, r && `bg-card`),
    children: [
      N.jsxs(`button`, {
        type: `button`,
        'aria-label': Q(a),
        'aria-pressed': r,
        onClick: () => n(``),
        className: `flex h-9 w-full pointer-coarse:h-11 items-center gap-2 text-sm`,
        children: [
          N.jsx($, { day: a, isNow: s }),
          N.jsx(ni, { day: a, isNow: s }),
          l &&
            N.jsxs(`span`, {
              className: `ml-auto text-muted-foreground`,
              children: [Math.round(c.temp), `°`],
            }),
        ],
      }),
      N.jsxs(`div`, {
        className: `grid gap-3.5`,
        children: [
          o.map(e =>
            N.jsx(
              dr,
              {
                outfit: e,
                outfitCount: o.length,
                state: t,
                isOpen: r && i === e,
                onOpen: () => n(e.key),
              },
              e.key,
            ),
          ),
          ri(e, t) &&
            N.jsx(`button`, {
              type: `button`,
              'aria-label': `Plan ${Q(a)}`,
              onClick: () => n(``),
              className: `mt-[46px] grid h-[102px] place-items-center border border-dashed text-muted-foreground hover:text-foreground`,
              children: N.jsx(T, { name: `plus` }),
            }),
        ],
      }),
    ],
  });
}
function oi({ days: e, state: t, isWide: n, shownDay: r, chosen: i, onOpen: a }) {
  return n
    ? N.jsx(`ol`, {
        'aria-label': `Week`,
        className: `grid grid-cols-7 gap-x-1 min-h-[calc(100dvh-14rem)]`,
        children: e.map(e =>
          N.jsx(
            ai,
            { weekDay: e, state: t, isShown: e.day === r, chosen: i, onOpen: t => a(e.day, t) },
            e.day,
          ),
        ),
      })
    : N.jsx(`ol`, {
        'aria-label': `Week`,
        className: `divide-y`,
        children: e.map(e => N.jsx(ii, { weekDay: e, state: t, onOpen: t => a(e.day, t) }, e.day)),
      });
}
var si = () => _({ text: `Trip to ` });
var ci = ({ week: e }) =>
  N.jsxs(N.Fragment, {
    children: [
      N.jsx(v, {
        variant: `ghost`,
        size: `icon`,
        className: `-ml-3 shrink-0`,
        'aria-label': `Week before`,
        title: `Week before`,
        disabled: !e.canGoBack,
        onClick: () => e.moveBy(-1),
        children: N.jsx(T, { name: `back` }),
      }),
      N.jsx(`h1`, {
        className: `shrink-0 text-base font-medium tabular-nums`,
        'aria-live': `polite`,
        children: (function (e) {
          const [t, n] = [new Date(e[0]), new Date(e[6])];
          const r = e => e.toLocaleDateString(`en-GB`, { month: `short` });
          const i = r(t) === r(n) ? `` : ` ${r(t)}`;
          return `${t.getDate()}${i} to ${n.getDate()} ${r(n)}`;
        })(e.days.map(({ day: e }) => e)),
      }),
      N.jsx(v, {
        variant: `ghost`,
        size: `icon`,
        className: `mr-auto shrink-0`,
        'aria-label': `Next week`,
        title: `Next week`,
        disabled: !e.canGoOn,
        onClick: () => e.moveBy(1),
        children: N.jsx(T, { name: `next` }),
      }),
    ],
  });
function li({ week: e, isWide: t }) {
  return t
    ? N.jsxs(`div`, {
        className: `mb-3 flex min-h-11 items-center gap-2`,
        children: [
          N.jsx(ci, { week: e }),
          N.jsxs(v, {
            variant: `outline`,
            onClick: si,
            children: [N.jsx(T, { name: `luggage`, size: 18 }), `Trip`],
          }),
          N.jsxs(v, {
            variant: `outline`,
            onClick: e.addPlan,
            children: [N.jsx(T, { name: `plus`, size: 18 }), `Plan`],
          }),
        ],
      })
    : N.jsxs(S, {
        children: [
          N.jsx(ci, { week: e }),
          N.jsx(v, {
            variant: `ghost`,
            size: `icon`,
            className: `shrink-0 max-[359px]:hidden`,
            'aria-label': `Trip`,
            title: `Trip`,
            onClick: si,
            children: N.jsx(T, { name: `luggage` }),
          }),
          N.jsx(v, {
            variant: `ghost`,
            size: `icon`,
            className: `shrink-0`,
            'aria-label': `Plan`,
            title: `Plan`,
            onClick: e.addPlan,
            children: N.jsx(T, { name: `plus` }),
          }),
        ],
      });
}
var ui = e => e.from + e.days * n;
var di = (e, t) => e.state === `done` || (e.state !== `away` && ui(e) <= t);
function ea(e, { days: t, state: n, isPastWeek: r }) {
  const [i, a] = [t[0].day, t[6].day];
  const o = e => e.from <= a && ui(e) > i;
  return e.filter(e => (r ? o(e) : !di(e, n.now))).sort((e, t) => e.from - t.from);
}
function ta({ id: e }) {
  const { s: t } = C();
  const n = m();
  const r = lr(e);
  const { state: i, days: a, open: o, setOpen: s } = r;
  const c = ie(r.offset);
  const l = (function (e, t, n, r) {
    const i = e.find(({ day: e }) => e === n);
    return i || !r ? i : (e.find(({ day: e }) => z(e, t.now)) ?? e[0]);
  })(a, i, o?.day, n);
  const u = l && dt(l.outfits, o?.key);
  const d = ea(t.trips, r);
  return N.jsx(te, {
    children: N.jsxs(`div`, {
      className: n ? re : ``,
      children: [
        N.jsx(li, { week: r, isWide: n }),
        N.jsxs(`div`, {
          className: `min-w-0`,
          children: [
            N.jsx(`h2`, { className: `sr-only`, children: `Week` }),
            N.jsx(`div`, {
              className: `overflow-x-clip`,
              children: N.jsx(`div`, {
                ref: c,
                children: N.jsx(oi, {
                  days: a,
                  state: i,
                  isWide: n,
                  shownDay: l?.day,
                  chosen: u,
                  onOpen: (e, t) => s({ day: e, key: t }),
                }),
              }),
            }),
            d.length > 0 && N.jsx(or, { trips: d, state: i }),
          ],
        }),
        l &&
          N.jsx(`div`, {
            className: n
              ? `sticky top-16 col-start-2 row-start-1 row-span-2 -my-1 max-h-[calc(100dvh-4rem)] -mr-3 overflow-y-auto py-1 pr-3 [scrollbar-width:none]`
              : ``,
            children: N.jsx(
              ir,
              {
                day: l.day,
                title: Q(l.day),
                outfits: l.outfits,
                open: u,
                onChoose: e => s({ day: l.day, key: e, isAdding: o?.isAdding }),
                startsAdding: o?.isAdding,
                close: () => s(null),
              },
              l.day + (o?.isAdding ? `+` : ``),
            ),
          }),
      ],
    }),
  });
}

export { ta as PlanScreen };
