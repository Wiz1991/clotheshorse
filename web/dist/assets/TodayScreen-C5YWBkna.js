import { t as ar } from './control-classes-DDazjIby.js';
import { t as ir, n as nr, r as rr, a as tr } from './dropdown-menu-B91mvWUb.js';
import { t as F } from './GarmentPicture-DW-3Njxq.js';
import { t as ut } from './GarmentThumbnails-CoSK827N.js';
import { t as I } from './home-outfit-BKHCSElg.js';
import {
  ft as _,
  Mt as a,
  t as ae,
  i as b,
  m as C,
  V as c,
  wr as D,
  _n as d,
  ut as E,
  kt as ee,
  _r as f,
  fi as g,
  f as h,
  Jn as i,
  rr as ie,
  yn as k,
  Yn as l,
  dr as m,
  Bt as n,
  p as ne,
  wt as O,
  Pt as o,
  bt as p,
  In as r,
  pn as re,
  jt as S,
  Rt as s,
  sr as T,
  B as t,
  mn as te,
  Zn as u,
  gi as v,
  pi as w,
  jr as x,
  hr as y,
} from './index-BPINVgin.js';
import { t as sr } from './LaundryButton-BZb6Hk8A.js';
import { t as dt } from './laundry-entries-Bt7i4YLY.js';
import { a as en, r as nn, t as rn, o as tn } from './loads-BwQdjKnM.js';
import { t as lt } from './MovingList-Cq7RDGtd.js';
import { t as er } from './Page-DWNbRQQS.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import {
  a as an,
  o as cn,
  t as dn,
  r as ln,
  c as on,
  i as sn,
  s as un,
} from './run-text-DAbXdQX9.js';
import { t as or } from './SaveOutfitButton-cGa6_xRt.js';
import { t as L } from './SegmentedControl-9NDyjg3V.js';
import {
  b as A,
  r as at,
  c as ce,
  v as ct,
  h as de,
  i as et,
  p as it,
  g as j,
  d as le,
  u as M,
  x as N,
  n as nt,
  _ as oe,
  s as ot,
  y as P,
  o as rt,
  a as se,
  t as st,
  m as tt,
  f as ue,
} from './use-suggestion-CYgg3qJe.js';

var R = e(v(), 1);
var z = g();
var B = ({ words: e, items: t, children: n }) =>
  z.jsxs(z.Fragment, {
    children: [
      z.jsx(`div`, { className: `mb-3 text-[15px] leading-[22px]`, children: e }),
      z.jsxs(`div`, {
        className: `flex items-end justify-between gap-3`,
        children: [z.jsx(ut, { items: t }), n],
      }),
    ],
  });
var V = `flex items-center gap-1 text-base font-medium`;
var H = ({ children: e, className: t }) =>
  z.jsxs(`span`, {
    className: w(V, `underline-offset-4`, t, `group-hover:underline`),
    children: [e, z.jsx(D, { name: `next`, size: 16 })],
  });
function cr({ coming: e, shownId: t }) {
  const { s: n } = E();
  const r = e => e === t || n.day.some(({ planId: t }) => t === e);
  const [i, a] = e
    .filter(({ plan: { id: e, at: t } }) => t > n.now && !r(e))
    .sort((e, t) => e.plan.at - t.plan.at);
  const [o] = n.trips
    .filter(({ state: e, from: t }) => (e ?? `planned`) === `planned` && t > n.now)
    .sort((e, t) => e.from - t.from);
  return i && (!o || i.plan.at <= o.from)
    ? z.jsx(U, {
        href: `#plan-${encodeURIComponent(i.plan.id)}`,
        name: u(i.plan.title),
        when: lr(i, a),
        items: i.pick ? k(i.pick.o) : [],
      })
    : o
      ? z.jsx(U, { href: `#trip-${o.id}`, name: o.place, when: ur(o), items: [] })
      : null;
}
function lr({ plan: e }, t) {
  const n = `${O(e.at)} ${a(e.at)}`;
  return t && O(t.plan.at) === O(e.at) ? `${n}, then ${u(t.plan.title)} ${a(t.plan.at)}` : n;
}
var ur = e => `${O(e.from)}, ${ee(e.days, `day`)}`;
function U({ href: e, name: t, when: n, items: r }) {
  return z.jsx(`li`, {
    children: z.jsx(`a`, {
      href: e,
      className: `group block py-4 no-underline`,
      children: z.jsx(B, {
        words: z.jsxs(z.Fragment, {
          children: [
            z.jsx(H, { className: `[overflow-wrap:anywhere]`, children: t }),
            z.jsx(`span`, { className: `text-muted-foreground`, children: n }),
          ],
        }),
        items: r,
      }),
    }),
  });
}
function dr({ load: e }) {
  const t = s(e);
  return z.jsxs(z.Fragment, {
    children: [
      z.jsx(`span`, { className: `block text-sm`, children: n(e).map(cn).join(`\xA0· `) }),
      t.length > 0 &&
        z.jsx(`span`, {
          className: `flex flex-wrap gap-x-3 text-[13px] text-muted-foreground`,
          children: t.map(e => z.jsx(`span`, { children: un(e) }, e)),
        }),
      e.none && z.jsx(`span`, { className: `block text-[13px] text-warn`, children: e.none }),
    ],
  });
}
function ei({ coming: e }) {
  const { s: t } = E();
  const n = R.useMemo(() => rn(t, e), [t, e]);
  const r = R.useMemo(() => en(t, n).find(e => e.due), [t, n]);
  const i = R.useMemo(() => nn(t), [t]);
  const a = i.find(G);
  const o = !!r && r.w.k !== `clean` && r.w.k !== `wipe`;
  const s = ti({ urgent: a && o ? void 0 : r, run: a ?? i[0] });
  return s
    ? z.jsx(`li`, {
        className: `py-4`,
        children: z.jsx(B, {
          words: z.jsxs(`a`, {
            href: `#laundry-${s.id}`,
            className: `group block no-underline`,
            children: [z.jsx(H, { children: s.name }), s.lines],
          }),
          items: s.items,
          children: z.jsxs(x, {
            variant: `outline`,
            'aria-label': `${s.action}, ${s.name}`,
            onClick: s.onAction,
            children: [z.jsx(D, { name: s.icon }), s.action],
          }),
        }),
      })
    : null;
}
var W = e => e.w.k === `clean`;
var G = e => dt(e) && !W(e);
function ti({ urgent: e, run: t }) {
  const { s: n, act: r } = E();
  const { emptyMachine: i, putAway: a } = ln();
  if (e) {
    const { w: t, due: n } = e;
    return {
      id: t.id,
      name: t.name,
      lines: z.jsxs(z.Fragment, {
        children: [z.jsx(dr, { load: t }), z.jsx(on, { load: t, by: n.by, reason: n.for })],
      }),
      items: t.items,
      icon: sn(t.k),
      action: an(t.k),
      onAction: () => tn(r, t),
    };
  }
  if (!t) {
    return null;
  }
  const o = G(t);
  const s = W(t) ? `Picked up` : `Put away`;
  return {
    id: t.id,
    name: t.name,
    lines: dn(t, n),
    items: t.items,
    icon: `ok`,
    action: o ? `Emptied` : s,
    onAction: () => (o ? i(t.id) : a(t.items)),
  };
}
var K = ({ today: e, isWide: t }) =>
  z.jsxs(lt, {
    className: w(`divide-y border-b empty:hidden`, !t && `border-t`),
    'aria-label': `Next`,
    children: [
      e.left.map(t => z.jsx(ni, { outing: t, onOpen: () => e.openBackHome(t) }, t.id)),
      z.jsx(ei, { coming: e.suggestion.coming }),
      z.jsx(cr, { coming: e.suggestion.coming, shownId: e.shownPlanId }),
    ],
  });
function ni({ outing: e, onOpen: t }) {
  const { s: n, byId: r } = E();
  const i = j(e, n.day)
    .map(r)
    .filter(e => !!e);
  const o = z.jsxs(z.Fragment, {
    children: [
      z.jsx(`span`, { className: V, children: l[e.occ].label }),
      z.jsxs(`span`, { className: `text-muted-foreground`, children: [a(e.at), ` – `, a(e.end)] }),
    ],
  });
  return z.jsx(`li`, {
    className: `py-4`,
    children: z.jsx(B, {
      words: o,
      items: i,
      children: z.jsxs(x, {
        variant: `outline`,
        onClick: t,
        children: [z.jsx(D, { name: `ok` }), `Put away`],
      }),
    }),
  });
}
function ri() {
  const { s: e, act: t } = E();
  const n = h();
  return z.jsx(er, {
    children: z.jsxs(`div`, {
      className: `grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]`,
      children: [
        z.jsxs(`div`, {
          className: `grid justify-items-center gap-4 pt-[6vh]`,
          children: [
            z.jsx(y, { name: `empty`, className: `w-64` }),
            z.jsx(`h1`, { className: `text-base font-medium`, children: `No clothes yet` }),
            z.jsxs(`div`, {
              className: `flex flex-wrap justify-center gap-2`,
              children: [
                z.jsx(x, {
                  asChild: !0,
                  children: z.jsxs(`a`, {
                    href: `#add`,
                    children: [z.jsx(D, { name: `plus` }), `Add clothes`],
                  }),
                }),
                z.jsxs(x, {
                  variant: `outline`,
                  onClick: () => t(`POST`, `/api/sample`, void 0, `Sample added`),
                  children: [z.jsx(D, { name: `wardrobe`, size: 18 }), `Sample wardrobe`],
                }),
              ],
            }),
          ],
        }),
        n &&
          e.forecast &&
          z.jsx(`div`, { children: z.jsx(C, { forecast: e.forecast, now: e.now }) }),
      ],
    }),
  });
}
var q = ({ view: e, outfit: t, outside: n }) => (e === `suggestion` ? !!t : !!n);
var J = ({ today: e }) =>
  e.view === `suggestion`
    ? z.jsxs(z.Fragment, {
        children: [
          z.jsxs(x, {
            variant: `outline`,
            className: `flex-1`,
            onClick: e.takeAnother,
            children: [z.jsx(D, { name: `refresh` }), `Different outfit`],
          }),
          z.jsxs(x, {
            className: `flex-1`,
            onClick: e.wear,
            children: [z.jsx(D, { name: `ok` }), `Wear this`],
          }),
        ],
      })
    : z.jsxs(z.Fragment, {
        children: [
          z.jsxs(x, {
            className: `flex-1`,
            onClick: () => e.openBackHome(e.outside),
            children: [z.jsx(D, { name: `house` }), `Back home`],
          }),
          e.view === `worn` && z.jsx(ii, { onCancel: e.cancelWearing }),
        ],
      });
var ii = ({ onCancel: e }) =>
  z.jsxs(ir, {
    children: [
      z.jsx(tr, {
        asChild: !0,
        children: z.jsx(x, {
          variant: `ghost`,
          size: `icon`,
          className: ar,
          'aria-label': `More`,
          title: `More`,
          children: z.jsx(D, { name: `more` }),
        }),
      }),
      z.jsx(nr, {
        align: `end`,
        children: z.jsx(rr, { onSelect: e, children: `Not wearing this` }),
      }),
    ],
  });
var Y = ({ worn: e, outfit: t }) => (t ? k(t) : e);
var X = e => Y(e).length > 0;
function ai({ today: e }) {
  const { s: t } = E();
  const n = Y(e);
  return z.jsxs(`div`, {
    className: `flex gap-2 *:flex-1`,
    children: [
      p(t, `tryon`) &&
        z.jsx(x, {
          asChild: !0,
          variant: `outline`,
          children: z.jsxs(`a`, {
            href: f(n),
            children: [z.jsx(D, { name: `person`, size: 18 }), `Try on`],
          }),
        }),
      z.jsx(or, { items: n }, n.map(e => e.id).join()),
    ],
  });
}
function Z({ children: e }) {
  const t = b();
  return z.jsx(`div`, {
    ref: t,
    className: `grid grid-cols-6 items-start gap-x-2 gap-y-2.5 sm:gap-y-4`,
    children: e,
  });
}
var oi = `col-span-3 [--h:186px]`;
var si = `col-span-3 [--h:176px]`;
var ci = `col-span-2 [--h:122px]`;
function Q(e) {
  const { item: t, count: n, index: r, onOpen: i, isOpen: a } = e;
  const o = `min-w-0 text-left ${(function (e, t) {
    return e < 5 ? oi : e === 5 && t < 2 ? si : ci;
  })(n, r)} sm:col-span-2 sm:[--h:clamp(220px,30vw,306px)]`;
  return i
    ? z.jsx(`button`, {
        type: `button`,
        className: `press-picture ${o}`,
        'aria-label': `Change ${t.name}`,
        'aria-expanded': a,
        onClick: i,
        children: z.jsx(li, { ...e }),
      })
    : z.jsx(`div`, { className: o, children: z.jsx(li, { ...e }) });
}
var li = ({ item: e, note: t, isFaded: n, isOpen: r }) =>
  z.jsxs(z.Fragment, {
    children: [
      z.jsx(`span`, {
        ...ae(e.id),
        className: w(
          `block h-(--h) bg-tile p-2.5 sm:p-4 [&:has(.photo)]:p-0`,
          r && `outline-2 outline-offset-2 outline-foreground`,
        ),
        children: z.jsx(F, {
          item: e,
          width: 640,
          alt: ``,
          isEager: !0,
          className: w(
            `size-full object-contain transition-opacity duration-300 [&.photo]:object-cover`,
            n && `opacity-40`,
          ),
        }),
      }),
      z.jsx(`span`, {
        className: `mt-2 block truncate text-sm leading-[18px] sm:text-[15px] sm:leading-5`,
        children: e.name,
      }),
      z.jsx(`span`, {
        className: `block min-h-[18px] truncate text-[13px] leading-[18px] text-muted-foreground sm:text-sm`,
        children: t,
      }),
    ],
  });
var ui = ({ onOpen: e }) =>
  z.jsxs(`button`, {
    type: `button`,
    onClick: e,
    className: `col-span-6 flex min-h-12 press items-center justify-center gap-2 rounded-md border text-sm font-medium hover:bg-accent sm:col-span-2 sm:min-h-[clamp(220px,30vw,306px)] sm:rounded-none sm:border-dashed sm:font-normal sm:text-muted-foreground`,
    children: [z.jsx(D, { name: `plus`, size: 18 }), `Add`],
  });
var $ = ({ text: e, drawing: t, children: n }) =>
  z.jsxs(`div`, {
    className: `grid justify-items-center gap-4 pt-4 pb-10 text-center`,
    children: [
      z.jsx(y, { name: t }),
      z.jsx(`p`, { className: `text-base font-medium`, children: e }),
      n,
    ],
  });
function di({ suggestion: e }) {
  const { s: t } = E();
  const { title: n, drawing: i, toWash: a, link: o } = tt(t, e, e => r(e, t.now));
  return a?.length
    ? z.jsx($, {
        text: n,
        drawing: i,
        children: z.jsx(x, {
          asChild: !0,
          size: `sm`,
          children: z.jsxs(`a`, {
            href: `#laundry`,
            children: [z.jsx(D, { name: `basket` }), `Laundry`],
          }),
        }),
      })
    : z.jsx($, {
        text: n,
        drawing: i,
        children:
          o &&
          z.jsx(x, {
            asChild: !0,
            variant: `outline`,
            size: `sm`,
            children: z.jsx(`a`, { href: o[0], children: o[1] }),
          }),
      });
}
function ea({ today: e }) {
  const { list: t, selected: n, current: r, select: i } = e.tabs;
  const a = ta[e.view];
  const o = b();
  return z.jsxs(`section`, {
    'aria-label': `What to wear`,
    className: `min-w-0`,
    children: [
      z.jsx(de, { tabs: t, chosenKey: n, currentKey: r, onChoose: i }),
      z.jsx(`div`, {
        ref: o,
        className: `mt-3 lg:mt-4`,
        children: z.jsx(`div`, { children: z.jsx(a, { today: e }) }, n),
      }),
    ],
  });
}
var ta = {
  worn: function ({ today: e }) {
    const { s: t } = E();
    const { did: n } = e.outside;
    return z.jsx(Z, {
      children: e.worn.map((r, i) => {
        const a = !!n[r.id];
        return z.jsx(
          Q,
          {
            item: r,
            count: e.worn.length,
            index: i,
            isFaded: a,
            note: a ? _(r, t) : o(r, t),
            isOpen: e.isChanging(r),
            onOpen: a ? void 0 : () => e.openSwap(r),
          },
          r.id,
        );
      }),
    });
  },
  home: function ({ today: e }) {
    const { s: t } = E();
    const { items: n, on: r } = e.atHome;
    if (!n.length) {
      return z.jsx($, {
        text: `What do you wear at home?`,
        drawing: `hangers`,
        children: z.jsxs(x, {
          size: `sm`,
          onClick: e.openHomeClothes,
          children: [z.jsx(D, { name: `wardrobe` }), `Choose`],
        }),
      });
    }
    const i = t => !e.outside && (!r?.ids.includes(t.id) || !!r.did[t.id]);
    return z.jsxs(Z, {
      children: [
        n.map((r, a) =>
          z.jsx(
            Q,
            {
              item: r,
              count: n.length,
              index: a,
              isFaded: i(r),
              note: i(r) ? _(r, t) : o(r, t),
              isOpen: e.isChanging(r),
              onOpen: () => e.openHomePiece(r),
            },
            r.id,
          ),
        ),
        z.jsx(ui, { onOpen: () => e.openHomePiece() }),
      ],
    });
  },
  suggestion: function ({ today: e }) {
    const { s: t } = E();
    const { outfit: n, suggestion: r } = e;
    if (!n) {
      return z.jsx(di, { suggestion: r });
    }
    const { needs: i, context: a } = r;
    const s = k(n);
    const c = [re(n, a), te(n, a)[0]].filter(e => !!e);
    return z.jsxs(`div`, {
      role: `region`,
      'aria-label': d(n),
      children: [
        z.jsx(Z, {
          children: s.map((n, r) =>
            z.jsx(
              Q,
              {
                item: n,
                count: s.length,
                index: r,
                isFaded: i.includes(n),
                note: i.includes(n) ? S(n, t.settings) : o(n, t),
                isOpen: e.isChanging(n),
                onOpen: () => e.openSwap(n),
              },
              n.id,
            ),
          ),
        }),
        c.length > 0 &&
          z.jsx(`div`, {
            className: `mt-3 grid gap-1 text-sm text-muted-foreground`,
            children: c.map(e => z.jsx(`p`, { children: e }, e)),
          }),
      ],
    });
  },
};
function na({ current: e, close: n }) {
  const { s: r } = E();
  const { on: i } = I(r);
  const { ready: a, unavailable: o, pick: s, takeOff: c } = it(e, n);
  const l = !!e && !r.wearing && i?.ids.includes(e.id) && !i.did[e.id];
  const u = e => S(e, r.settings);
  return z.jsxs(t, {
    title: e ? T[m(e)] : `Add`,
    close: n,
    isWide: !0,
    children: [
      e &&
        z.jsxs(P, {
          children: [
            r.role !== `tablet` && z.jsx(A, { item: e }),
            l && z.jsx(sr, { item: e, outing: i?.id, size: `default`, onSent: n }),
            c && z.jsx(x, { variant: `outline`, onClick: c, children: `Take off` }),
          ],
        }),
      z.jsx(N, {
        ready: a,
        unavailable: o,
        currentId: e?.id,
        describe: e => u(e) || e.colour,
        describeUnavailable: u,
        onPick: s,
      }),
    ],
  });
}
function ra({ place: e, outfit: n, context: r, items: i, planned: a, onPick: o, close: s }) {
  const { s: c } = E();
  const l = n[e];
  const { ready: u, unavailable: d, used: f } = ue(e, n, r, i);
  const p = e => {
    e !== (l?.id ?? null) && o(e), s();
  };
  return z.jsxs(t, {
    title: T[e],
    close: s,
    isWide: !0,
    children: [
      l &&
        z.jsxs(P, {
          children: [
            c.role !== `tablet` && z.jsx(A, { item: l }),
            le.includes(e) &&
              z.jsx(x, { variant: `outline`, onClick: () => p(null), children: `Take off` }),
          ],
        }),
      z.jsx(N, {
        ready: u,
        unavailable: d,
        currentId: l?.id,
        describe: e => {
          const t = a?.get(e.id);
          return t ? `Planned ${O(t.at)}` : S(e, c.settings) || e.colour;
        },
        describeUnavailable: e => (f.has(e.id) ? `Worn` : S(e, c.settings)),
        onPick: e => p(e.id),
      }),
    ],
  });
}
function ia({ outing: e, close: n, onSaved: r }) {
  const i = oe(e, () => {
    n(), r?.();
  });
  return z.jsxs(t, {
    title: e.end ? l[e.occ].label : `Back home`,
    close: n,
    children: [
      z.jsx(`ul`, {
        className: `divide-y border-y`,
        children: i.items.map(e =>
          z.jsx(
            aa,
            { item: e, destination: i.getDestination(e), onChoose: t => i.choose(e, t) },
            e.id,
          ),
        ),
      }),
      z.jsx(L, {
        label: `Weather`,
        value: i.feeling,
        onChange: i.toggleFeeling,
        options: [
          [`cold`, `Too cold`],
          [`warm`, `Too warm`],
        ],
      }),
      z.jsxs(x, {
        disabled: i.isBusy,
        className: `w-full`,
        onClick: i.save,
        children: [z.jsx(D, { name: `ok` }), `Done`],
      }),
    ],
  });
}
var aa = ({ item: e, destination: t, onChoose: n }) =>
  z.jsxs(`li`, {
    className: `flex min-h-18 items-center gap-3 py-2`,
    children: [
      z.jsx(`span`, {
        className: `block h-14 w-11 shrink-0 bg-tile p-0.5`,
        children: z.jsx(F, {
          item: e,
          width: 160,
          alt: ``,
          className: `size-full object-contain [&.photo]:object-cover`,
        }),
      }),
      z.jsx(`span`, { className: `min-w-0 flex-1 text-[15px]`, children: e.name }),
      ie(e) === `wardrobe`
        ? z.jsx(`span`, { className: `text-sm text-muted-foreground`, children: `Keep` })
        : z.jsx(L, {
            label: e.name,
            value: t,
            onChange: n,
            options: [
              [`worn`, `Keep`],
              [`basket`, `Laundry`],
            ],
          }),
    ],
  });
function oa({ panel: e, today: t }) {
  const { suggestion: n, close: r } = t;
  return e.kind === `back-home`
    ? z.jsx(ia, { outing: e.outing, close: r, onSaved: () => M(n.session) }, e.outing.id)
    : e.kind === `home-piece`
      ? z.jsx(na, { current: e.item, close: r }, e.item?.id)
      : z.jsx(
          ra,
          {
            place: e.place,
            outfit: e.outfit,
            context: e.context,
            items: n.items,
            planned: e.planned,
            onPick: e.onPick,
            close: r,
          },
          e.place,
        );
}
function sa({ isWide: e }) {
  const { s: t } = E();
  return t.forecast
    ? e
      ? z.jsx(C, { forecast: t.forecast, now: t.now })
      : null
    : t.settings.place
      ? null
      : z.jsx(ne, {});
}
function ca() {
  const { s: e } = E();
  const t = R.useMemo(() => e.day.filter(t => i(t.at) === i(e.now)), [e]);
  const n = t.filter(t => t.end && !t.home && j(t, e.day).length);
  return { day: t, outside: t.findLast(e => !e.end && !e.home), left: n.reverse() };
}
var la = (e, t, n) => (e && t === n ? `worn` : t === `home` ? `home` : `suggestion`);
function ua() {
  const { s: e, act: t, say: n, byId: r } = E();
  const i = et(e);
  const [a, o] = R.useState(null);
  const s = () => o(null);
  const { day: c, outside: l, left: u } = ca();
  const d = ot(e, i, l);
  const f = se(e, i, d, l).key;
  const p = rt(e, l);
  const h = la(l, f, p);
  const g = h === `suggestion` ? i.outfit : null;
  const _ = h === `worn` ? l.ids.map(r).filter(e => !!e) : [];
  const v = Object.fromEntries(_.map(e => [m(e), e]));
  const y = async () => {
    const { session: e, context: n, planned: r } = i;
    const a = { ids: k(g).map(e => e.id), occ: n.occ, ...(r && { planId: r.plan.id }) };
    (await t(`POST`, `/api/wear`, a, `Wearing`)) && (s(), M(e));
  };
  const b = (e, n) => {
    const i = { ...v, [e]: n ? r(n) : void 0 };
    const { occ: a, planId: o } = l;
    const s = k(i).map(e => e.id);
    t(`POST`, `/api/wear`, { ids: s, occ: a, change: !0, ...(o && { planId: o }) }, `Changed`);
  };
  const x = () => {
    s(), st(g);
    const e = nt(i);
    e && n(e);
  };
  const S = e => {
    if (h === `worn`) {
      const t = { ...i.context, occ: l.occ, at: void 0 };
      return { kind: `swap`, place: e, outfit: v, context: t, onPick: t => b(e, t) };
    }
    return (
      g && {
        kind: `swap`,
        place: e,
        outfit: g,
        context: i.context,
        planned: i.kept,
        onPick: t => at(i, e, t),
      }
    );
  };
  return {
    suggestion: i,
    view: h,
    outside: l,
    left: u,
    outfit: g,
    shownPlanId: h === `suggestion` ? i.planned?.plan.id : void 0,
    worn: _,
    atHome: I(e),
    tabs: {
      list: d,
      selected: f,
      current: p,
      select: t => {
        s(), ce(e, t, l);
      },
    },
    panel: (() => {
      if (a?.kind === `back-home`) {
        const e = c.find(({ id: e }) => e === a.outingId);
        return e ? { kind: `back-home`, outing: e } : null;
      }
      return a?.kind === `swap` ? S(a.place) : a?.kind === `home-piece` && h === `home` ? a : null;
    })(),
    isChoosingHomeClothes: a?.kind === `home-clothes`,
    isChanging: e =>
      a?.kind === `swap` ? a.place === m(e) : a?.kind === `home-piece` && a.item?.id === e.id,
    openSwap: e => o({ kind: `swap`, place: m(e) }),
    openHomePiece: e => o({ kind: `home-piece`, item: e }),
    openHomeClothes: () => o({ kind: `home-clothes` }),
    openBackHome: e => o({ kind: `back-home`, outingId: e.id }),
    close: s,
    wear: y,
    takeAnother: x,
    cancelWearing: () => {
      s(), t(`POST`, `/api/wear/cancel`, void 0, `Cancelled`);
    },
  };
}
var da = `home`;
function eo({ id: e }) {
  const { s: t, act: n } = E();
  return (
    R.useEffect(() => {
      e === da &&
        (n(`POST`, t.wearing ? `/api/return` : `/api/home`, {}, `At home`),
        location.replace(`#today`));
    }, [e]),
    t.items.length ? z.jsx(to, {}) : z.jsx(ri, {})
  );
}
function to() {
  const e = ua();
  const t = h();
  return z.jsxs(`div`, {
    className: `mx-auto max-w-[1440px] px-4 pt-3 pb-3 lg:px-8 lg:pt-5 lg:pb-16`,
    children: [
      z.jsx(`h1`, { className: `sr-only`, children: `Today` }),
      t ? z.jsx(no, { today: e }) : z.jsx(ro, { today: e }),
      e.isChoosingHomeClothes && z.jsx(ct, { close: e.close }),
    ],
  });
}
var no = ({ today: e }) =>
  z.jsxs(`div`, {
    className: `grid grid-cols-[minmax(0,1fr)_380px] items-start gap-10`,
    children: [
      z.jsx(ea, { today: e }),
      z.jsx(`div`, {
        className: `grid gap-4`,
        children: e.panel
          ? z.jsx(c, { value: !0, children: z.jsx(oa, { panel: e.panel, today: e }) })
          : z.jsxs(z.Fragment, {
              children: [
                q(e) && z.jsx(`div`, { className: `flex gap-2`, children: z.jsx(J, { today: e }) }),
                X(e) && z.jsx(ai, { today: e }),
                z.jsxs(`div`, {
                  children: [z.jsx(sa, { isWide: !0 }), z.jsx(K, { today: e, isWide: !0 })],
                }),
              ],
            }),
      }),
    ],
  });
var ro = ({ today: e }) =>
  z.jsxs(z.Fragment, {
    children: [
      z.jsx(`div`, { className: `mb-4 empty:hidden`, children: z.jsx(sa, {}) }),
      z.jsx(ea, { today: e }),
      X(e) && z.jsx(`div`, { className: `mt-4 grid`, children: z.jsx(ai, { today: e }) }),
      z.jsx(`div`, { className: `mt-6`, children: z.jsx(K, { today: e }) }),
      q(e) && z.jsx(io, { children: z.jsx(J, { today: e }) }),
      e.panel && z.jsx(oa, { panel: e.panel, today: e }),
    ],
  });
var io = ({ children: e }) =>
  z.jsx(`div`, {
    id: `dock`,
    className: `sticky bottom-[calc(54px+env(safe-area-inset-bottom,0px))] z-10 -mx-4 mt-6 -mb-[calc(4.5rem-54px+.75rem)] flex gap-2 border-t bg-background px-4 py-2.5 lg:bottom-0`,
    children: e,
  });

export { eo as TodayScreen };
