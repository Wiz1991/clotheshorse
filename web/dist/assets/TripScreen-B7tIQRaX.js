import { t as O } from './checkbox-294Kpm8B.js';
import { n as A, a as ae, o as j, r as oe } from './control-classes-DDazjIby.js';
import { t as rt } from './copy-text-Dy1yKMYT.js';
import { n as B, a as de, t as H, r as V } from './dropdown-menu-B91mvWUb.js';
import { t as D } from './EmptyState-BZ37cTmB.js';
import { t as M } from './GarmentPicture-DW-3Njxq.js';
import { t as nt } from './GarmentStrip-BlHNe66j.js';
import {
  jr as _,
  Pt as a,
  pi as b,
  wt as C,
  bt as c,
  f as d,
  rr as ee,
  fi as f,
  it as g,
  hi as h,
  Gn as i,
  dr as l,
  gr as m,
  B as n,
  tn as ne,
  Zt as o,
  gi as p,
  Et as r,
  ui as re,
  wr as S,
  _r as s,
  At as t,
  sr as te,
  en as u,
  on as v,
  yn as w,
  ut as x,
  or as y,
} from './index-BPINVgin.js';
import { t as k } from './MovingList-Cq7RDGtd.js';
import { t as T } from './Page-DWNbRQQS.js';
import { t as et } from './PickSheet-CLVoRIf2.js';
import { t as tt } from './PiecePicker-o9VKmuAR.js';
import { r as F, t as I, a as N, o as P, i as se } from './plan-words-DChp50la.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as E, r as ie } from './SidePanel-DtH3FYyM.js';
import { r as ce, n as L, t as le } from './suitcase-6csUvvXf.js';
import { t as ue } from './TripDayWeather-B0zN8cUF.js';
import { r as R, t as z } from './trip-words-rL4kg-ko.js';
import { t as at, n as it } from './use-live-state-sbJvjhOB.js';

var U = e(p(), 1);
var W = f();
function ot({ item: e, note: t, isPacked: n, onTick: r }) {
  const i = !!r && n;
  return W.jsx(`li`, {
    children: W.jsxs(`label`, {
      className: b(
        `flex min-h-14 items-center gap-3 py-1 text-sm font-normal`,
        r && `cursor-pointer`,
      ),
      children: [
        r &&
          W.jsx(O, {
            className: `relative size-5 after:absolute after:-inset-[13px]`,
            'aria-label': e.name,
            checked: n,
            onCheckedChange: e => r(!!e),
          }),
        W.jsx(`span`, {
          className: b(`block h-[46px] w-[38px] shrink-0 bg-tile p-0.5`, i && `opacity-40`),
          children: W.jsx(M, {
            item: e,
            width: 160,
            alt: ``,
            className: `size-full object-contain [&.photo]:object-cover`,
          }),
        }),
        W.jsx(`span`, {
          className: b(`min-w-0 flex-1 truncate`, i && `text-muted-foreground`),
          children: e.name,
        }),
        W.jsx(`span`, {
          className: b(
            `shrink-0 text-[13px]`,
            t.isUrgent ? `text-destructive` : `text-muted-foreground`,
          ),
          children: t.text,
        }),
      ],
    }),
  });
}
var st = [`coat`, `jacket`, `boot`, `hoodie`];
var ct = [`knit`, `cardigan`];
var lt = [`cable`, `waffle`, `fleece`];
var ut = ({ type: e, texture: t }) => st.includes(e) || (ct.includes(e) && lt.includes(t));
function dt(e, t) {
  const { suitcase: n, state: r, now: i, isPlanned: o, isPacked: s, getAvailability: c } = t;
  if (o && !s(e)) {
    const t = c(e);
    const { k: n, by: r } = t;
    const a = I(t, e);
    if (a) {
      return { text: a, isUrgent: n === `no` || (n === `wash` && N(r, i)) };
    }
  }
  const l = n.packing.days[0]?.outfit;
  return ut(e) && l?.ids.includes(e.id)
    ? { text: `Wear to travel` }
    : { text: n.addedIds.has(e.id) ? `Added` : a(e, r) };
}
var G = `flex min-h-14 items-center justify-between gap-3 py-2 text-sm`;
var en = ({ load: { wash: e, by: n }, isFirst: r, now: i }) =>
  W.jsxs(`li`, {
    className: G,
    children: [
      W.jsxs(`span`, {
        className: `min-w-0`,
        children: [
          W.jsx(`span`, { className: `block`, children: r ? `Wash first` : e.name }),
          W.jsxs(`span`, {
            className: j(N(n, i)),
            children: [e.items.map(e => e.name).join(`, `), `, by `, t(n)],
          }),
        ],
      }),
      r &&
        W.jsx(_, {
          asChild: !0,
          variant: `outline`,
          children: W.jsxs(`a`, {
            href: `#laundry`,
            children: [W.jsx(S, { name: `washing`, size: 18 }), `Laundry`],
          }),
        }),
    ],
  });
var tn = ({ item: e, onSwap: t }) =>
  W.jsxs(`li`, {
    className: G,
    children: [
      W.jsxs(`span`, {
        children: [e.name, W.jsx(`span`, { className: j(!0), children: `Not ready` })],
      }),
      W.jsx(_, {
        variant: `outline`,
        size: `sm`,
        'aria-label': `Swap ${e.name}`,
        onClick: t,
        children: `Swap`,
      }),
    ],
  });
var nn = ({ basics: e, tickedIds: t, onTick: n }) =>
  W.jsxs(W.Fragment, {
    children: [
      W.jsx(`h3`, { className: `mt-5 mb-1 text-sm font-medium`, children: `Basics` }),
      W.jsx(k, {
        className: `divide-y border-t`,
        children: e.map(({ what: e, name: r }) =>
          W.jsx(
            `li`,
            {
              children: W.jsxs(`label`, {
                className: `flex min-h-11 cursor-pointer items-center gap-3 text-sm font-normal`,
                children: [
                  W.jsx(O, {
                    className: ae,
                    checked: t.has(L(e)),
                    onCheckedChange: t => n([L(e)], !!t),
                  }),
                  r,
                ],
              }),
            },
            e,
          ),
        ),
      }),
    ],
  });
var rn = ({ hasClothes: e }) =>
  W.jsx(D, {
    title: `Nothing to pack`,
    drawing: `suitcase`,
    children:
      !e &&
      W.jsx(_, {
        asChild: !0,
        children: W.jsxs(`a`, {
          href: `#add`,
          children: [W.jsx(S, { name: `plus` }), `Add clothes`],
        }),
      }),
  });
function an({ view: e, onPackAll: t }) {
  const { tickedCount: n, totalCount: r, items: i } = e.suitcase;
  const a = e.isPlanned && n < r && i.length > 0;
  return W.jsxs(`div`, {
    className: `flex min-h-11 items-center justify-between gap-3`,
    children: [
      W.jsxs(`h2`, {
        className: `font-medium`,
        children: [
          `Packed `,
          W.jsx(`span`, {
            className: `font-normal text-muted-foreground`,
            children: e.isPlanned ? `${n} of ${r}` : e.packedItems.length,
          }),
        ],
      }),
      a &&
        W.jsx(_, {
          variant: `ghost`,
          className: `-mr-3 font-normal text-muted-foreground`,
          onClick: t,
          children: `Pack all`,
        }),
    ],
  });
}
function on({ view: e, actions: t, className: n, onSwap: r, onAdd: i }) {
  const { suitcase: a, state: o, now: s, isPlanned: c, isPacked: u, tickItems: d } = e;
  const { items: f, basics: p, tickedIds: m, notReady: h, loads: g, packing: v } = a;
  const y = e => {
    const t = v.days.find(({ outfit: t }) => t?.ids.includes(e.id));
    t && r(t.d, l(e));
  };
  return W.jsxs(`section`, {
    'aria-label': c ? `Packing list` : `Packed`,
    className: n,
    children: [
      W.jsx(an, { view: e, onPackAll: t.packAll }),
      W.jsxs(k, {
        className: `divide-y border-t`,
        children: [
          g.map((e, t) => W.jsx(en, { load: e, isFirst: t === 0, now: s }, e.wash.id)),
          h.map(e => W.jsx(tn, { item: e, onSwap: () => y(e) }, e.id)),
          (c ? f : e.packedItems).map(t =>
            W.jsx(
              ot,
              { item: t, note: dt(t, e), isPacked: u(t), onTick: c ? e => d([t.id], e) : void 0 },
              t.id,
            ),
          ),
        ],
      }),
      c && !f.length && W.jsx(rn, { hasClothes: o.items.length > 0 }),
      c &&
        W.jsxs(W.Fragment, {
          children: [
            W.jsxs(_, {
              variant: `outline`,
              className: `mt-2 w-full`,
              onClick: i,
              children: [W.jsx(S, { name: `plus`, size: 18 }), `Add`],
            }),
            W.jsx(nn, { basics: p, tickedIds: m, onTick: d }),
          ],
        }),
    ],
  });
}
var sn = e(h(), 1);
function cn({ name: e, colour: t, brand: n }) {
  return [e, !e.toLowerCase().includes((t ?? ``).toLowerCase()) && t.toLowerCase(), n]
    .filter(Boolean)
    .join(`, `);
}
function K({ items: e, basics: t }) {
  const n = [...Map.groupBy(e, l)].map(([e, t]) => ({
    name: te[e],
    lines: t.map(e => ({ id: e.id, text: cn(e) })),
  }));
  const r = t.map(e => ({ id: L(e.what), text: e.name }));
  return [...n, { name: `Basics`, lines: r }];
}
var q = ({ outfit: e }) => (e ? w(e.o).map(P).join(`, `) : `No outfit`);
function ln(e, t) {
  const { temp: n, rain: r } = e;
  const i = n === void 0 ? `` : `, ${se({ temp: n, rain: r })}`;
  const a = K(t).flatMap(({ name: e, lines: n }) => [
    e,
    ...n.map(({ id: e, text: n }) => `[${t.tickedIds.has(e) ? `x` : ` `}] ${n}`),
    ``,
  ]);
  const o = t.packing.days.map(t => `${C(t.at)}, ${R(e, t).toLowerCase()}: ${q(t)}`);
  return [`${e.place}, ${F(e.from, e.days)}${i}`, ``, ...a, `Days`, ...o].join(`
`);
}
var J = `print:[&>*:not([data-paper])]:hidden!`;
function un({ children: e }) {
  return (
    U.useEffect(
      () => (document.body.classList.add(J), () => document.body.classList.remove(J)),
      [],
    ),
    sn.createPortal(
      W.jsx(`div`, {
        'data-paper': !0,
        'aria-hidden': `true`,
        className: `hidden bg-white text-[11pt] leading-snug text-black print:block`,
        children: e,
      }),
      document.body,
    )
  );
}
var dn = ({ isTicked: e }) =>
  W.jsx(`span`, {
    className: `mt-[2pt] grid size-[10pt] shrink-0 place-items-center border border-black text-[8pt] leading-none`,
    children: e ? `✓` : ``,
  });
var er = ({ suitcase: e }) =>
  W.jsx(`div`, {
    className: `mt-5 columns-2 gap-10`,
    children: K(e).map(({ name: t, lines: n }) =>
      W.jsxs(
        `section`,
        {
          className: `mb-4 break-inside-avoid`,
          children: [
            W.jsx(`h2`, { className: `mb-1 font-medium`, children: t }),
            W.jsx(`ul`, {
              children: n.map(({ id: t, text: n }) =>
                W.jsxs(
                  `li`,
                  {
                    className: `flex gap-2 py-0.5`,
                    children: [W.jsx(dn, { isTicked: e.tickedIds.has(t) }), n],
                  },
                  t,
                ),
              ),
            }),
          ],
        },
        t,
      ),
    ),
  });
function tr({ trip: e, suitcase: t }) {
  const n = z(e);
  return W.jsxs(un, {
    children: [
      W.jsx(`h1`, { className: `text-[20pt] font-medium`, children: e.place }),
      W.jsxs(`p`, { children: [F(e.from, e.days), n && `, ${n}`] }),
      W.jsx(er, { suitcase: t }),
      W.jsx(`h2`, { className: `mt-4 mb-1 font-medium`, children: `Days` }),
      W.jsx(`table`, {
        className: `w-full`,
        children: W.jsx(`tbody`, {
          children: t.packing.days.map(t =>
            W.jsxs(
              `tr`,
              {
                className: `break-inside-avoid border-t border-neutral-300 align-top`,
                children: [
                  W.jsx(`th`, {
                    className: `py-1 pr-4 text-left font-normal whitespace-nowrap`,
                    children: C(t.at),
                  }),
                  W.jsx(`td`, { className: `py-1 pr-4 whitespace-nowrap`, children: R(e, t) }),
                  W.jsx(`td`, { className: `py-1`, children: q(t) }),
                ],
              },
              t.d,
            ),
          ),
        }),
      }),
    ],
  });
}
var Y = `block h-18 min-w-0 max-w-15 flex-1 bg-tile p-1 sm:h-[102px] sm:max-w-21`;
function nr({ item: e, onSwap: t }) {
  const n = W.jsx(M, {
    item: e,
    width: 240,
    alt: ``,
    className: `size-full object-contain [&.photo]:object-cover`,
  });
  return t
    ? W.jsx(`button`, {
        type: `button`,
        className: b(Y, `hover:opacity-70`),
        'aria-label': `Swap ${e.name}`,
        title: e.name,
        onClick: t,
        children: n,
      })
    : W.jsx(`span`, { className: Y, title: e.name, children: n });
}
var rr = ({ items: e, dayDate: t }) =>
  W.jsx(_, {
    asChild: !0,
    variant: `outline`,
    className: `max-sm:size-11 max-sm:border-0 max-sm:bg-transparent max-sm:p-0`,
    children: W.jsxs(`a`, {
      href: s(e),
      'aria-label': `Try on, ${t}`,
      children: [
        W.jsx(S, { name: `person`, size: 18 }),
        W.jsx(`span`, { className: `max-sm:hidden`, children: `Try on` }),
      ],
    }),
  });
function ir({ trip: e, day: t, isToday: n, canEdit: r, staleItems: i, onSwap: a }) {
  const { s: o } = x();
  const s = C(t.at);
  const u = t.outfit ? w(t.outfit.o) : [];
  return W.jsxs(`li`, {
    className: `grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[172px_minmax(0,1fr)_auto]`,
    children: [
      W.jsxs(`div`, {
        className: `col-span-2 flex items-baseline justify-between gap-3 sm:col-span-1 sm:block`,
        children: [
          W.jsx(`h3`, { className: `text-[15px] font-medium`, children: n ? `Today` : s }),
          W.jsxs(`p`, {
            className: `flex items-center gap-2 text-sm text-muted-foreground`,
            children: [
              W.jsx(ue, { trip: e, day: t.d }),
              W.jsx(`span`, { className: `truncate`, children: R(e, t) }),
            ],
          }),
        ],
      }),
      u.length
        ? W.jsx(`div`, {
            role: `group`,
            'aria-label': `Outfit, ${s}`,
            className: `flex gap-1`,
            children: u.map(e => W.jsx(nr, { item: e, onSwap: r ? () => a(l(e)) : void 0 }, e.id)),
          })
        : W.jsx(`p`, { className: `text-sm text-muted-foreground`, children: `No outfit` }),
      u.length > 0 && c(o, `tryon`) && W.jsx(rr, { items: u, dayDate: s }),
      i.length > 0 &&
        W.jsxs(`p`, {
          className: `col-span-full text-[13px] text-warn sm:col-start-2`,
          children: [`Not fresh: `, i.map(P).join(`, `)],
        }),
      r &&
        !u.length &&
        W.jsx(_, {
          variant: `outline`,
          size: `sm`,
          'aria-label': `Choose items, ${s}`,
          onClick: () => a(),
          children: `Choose items`,
        }),
    ],
  });
}
var ar = () => setTimeout(() => print(), 50);
function or({ view: e, actions: t }) {
  const { trip: n, isPlanned: r } = e;
  const i = r && !!n.swaps && !n.packed.length;
  return W.jsxs(H, {
    children: [
      W.jsx(de, {
        asChild: !0,
        children: W.jsx(_, {
          variant: `ghost`,
          size: `icon`,
          className: `shrink-0`,
          'aria-label': `More`,
          title: `More`,
          children: W.jsx(S, { name: `more` }),
        }),
      }),
      W.jsxs(B, {
        align: `end`,
        children: [
          i &&
            W.jsx(V, {
              className: `min-h-11 pointer-fine:min-h-9`,
              onSelect: t.resetOutfits,
              children: `Reset outfits`,
            }),
          W.jsx(V, { className: A, onSelect: t.copyList, children: `Copy list` }),
          W.jsx(V, { className: A, onSelect: ar, children: `Print` }),
          W.jsx(V, {
            className: A,
            variant: `destructive`,
            onSelect: t.remove,
            children: `Delete`,
          }),
        ],
      }),
    ],
  });
}
var X = ({ className: e }) =>
  W.jsx(_, {
    asChild: !0,
    variant: `ghost`,
    size: `icon`,
    className: e,
    children: W.jsx(`a`, {
      href: `#plan`,
      'aria-label': `Plan`,
      title: `Plan`,
      children: W.jsx(S, { name: `back` }),
    }),
  });
function sr({ view: e, actions: t, isWide: n, nextStep: r }) {
  const { trip: i, isDone: a } = e;
  const o = () => g({ about: i.id });
  const s = W.jsx(or, { view: e, actions: t });
  return n
    ? W.jsxs(`div`, {
        className: `flex min-h-11 items-center gap-2`,
        children: [
          W.jsx(X, { className: `-ml-3` }),
          W.jsx(`h1`, { className: `mr-auto truncate text-lg font-medium`, children: i.place }),
          !a &&
            W.jsxs(_, {
              variant: `outline`,
              onClick: o,
              children: [W.jsx(S, { name: `edit`, size: 18 }), `Change`],
            }),
          r,
          s,
        ],
      })
    : W.jsxs(re, {
        isAlone: !0,
        children: [
          W.jsx(X, { className: `-ml-3 shrink-0` }),
          W.jsx(`h1`, { className: `mr-auto truncate text-base font-medium`, children: i.place }),
          !a &&
            W.jsx(_, {
              variant: `ghost`,
              size: `icon`,
              className: `shrink-0`,
              'aria-label': `Change`,
              title: `Change`,
              onClick: o,
              children: W.jsx(S, { name: `edit` }),
            }),
          s,
        ],
      });
}
var Z = e => `/api/trips/` + encodeURIComponent(e.id);
function Q(e) {
  const { act: t } = x();
  const [n, r] = U.useState(null);
  const i = U.useRef({ last: Promise.resolve(), openCount: 0, packed: e.packed });
  i.current.openCount || (i.current.packed = e.packed);
  const a = U.useMemo(() => (n ? { ...e, packed: n } : e), [e, n]);
  return {
    trip: a,
    tick: (e, n, { swaps: o, toast: s } = {}) => {
      const { current: c } = i;
      const l = n ? [...new Set([...c.packed, ...e])] : c.packed.filter(t => !e.includes(t));
      (c.packed = l), c.openCount++, r(l);
      const u = c.last.then(async () => {
        const e = await t(`PATCH`, Z(a), { packed: l, ...(o && { swaps: o }) }, s);
        return (c.openCount--, c.openCount || r(null), e);
      });
      return ((c.last = u), u);
    },
    waitForTicks: () => i.current.last,
  };
}
var $ = ({ packing: e }) =>
  Object.fromEntries(e.days.flatMap(e => (e.outfit ? [[e.d, e.outfit.ids]] : [])));
function cr(e) {
  const { trip: t, tick: n, waitForTicks: i } = Q(e);
  const a = it(3e4);
  const s = at(a);
  const c = U.useMemo(() => le(s, t), [s, t]);
  const l = U.useMemo(() => o(s, t.from, t.id), [s, t]);
  const { items: u, basics: d, tickedIds: f } = c;
  const p = e => f.has(e.id);
  const m = ce(t);
  return {
    trip: t,
    state: s,
    now: a,
    suitcase: c,
    getAvailability: l,
    stage: m,
    isPlanned: m === `planned`,
    isDone: m === `done`,
    today: m === `away` ? Math.max(0, Math.min(t.days - 1, -r(t.from))) : -1,
    isPacked: p,
    packedItems: u.filter(p),
    unpackedItems: u.filter(e => !p(e)),
    unpackedBasics: d.filter(e => !f.has(L(e.what))),
    tickItems: (e, r, i) => {
      const a = !t.swaps && r ? $(c) : void 0;
      return n(e, r, { swaps: a, toast: i });
    },
    waitForTicks: i,
  };
}
function lr(e) {
  const { act: t, say: n } = x();
  const { trip: r, suitcase: i, waitForTicks: a, tickItems: o } = e;
  const { items: s, basics: c, tickedIds: l } = i;
  const u = [...s.map(e => e.id), ...c.map(e => L(e.what))];
  const d = (e, n) => t(`PATCH`, Z(r), e, n);
  return {
    leave: async e => {
      await a();
      const t = e ? [...new Set([...r.packed, ...u])] : r.packed;
      const n = Object.fromEntries(
        Object.entries($(i)).filter(([, t]) => e || t.every(e => l.has(e))),
      );
      return d({ state: `away`, packed: t, swaps: n }, `Packed`);
    },
    finish: () => {
      const e = s.some(e => e.status === `packed` && ee(e) === `laundry`);
      return d({ state: `done` }, e ? `In laundry` : `Trip finished`);
    },
    packAll: () => o(u, !0, `Packed`),
    chooseOutfit: (e, t) => d({ swaps: { ...$(i), [e]: t } }, `Saved`),
    resetOutfits: () => d({ swaps: null }, `Shuffled`),
    copyList: async () => {
      (await rt(ln(r, i))) ? n(`Copied`) : n(`Copying blocked, use Print`, { bad: !0 });
    },
    remove: async () => {
      (await t(`DELETE`, Z(r), void 0, `Deleted`)) && m(`plan`);
    },
  };
}
var ur = ({ state: e, suitcase: t, getAvailability: n }) =>
  e.items
    .filter(e => !t.items.some(({ id: t }) => t === e.id))
    .filter(e => n(e).k !== `no`)
    .sort((e, t) => y.indexOf(l(e)) - y.indexOf(l(t)));
var dr = { temp: 15 };
function ei({ view: e, actions: t, dayIndex: n, kind: r, close: i }) {
  const { trip: a, state: o, stage: s, suitcase: c, getAvailability: l } = e;
  const d = c.packing.days[n];
  const f = a.temp === void 0 ? null : { temp: a.temp, rain: !!a.rain };
  const p = u(a, n) ?? f ?? dr;
  const m = e => e.status === `packed`;
  return W.jsx(tt, {
    title: C(d.at),
    start: d.outfit?.o ?? {},
    firstKind: r,
    context: v(o, d.occ, d.at, p),
    checkAvailability: e => (s === `away` ? { k: m(e) ? `yes` : `no` } : l(e)),
    close: i,
    onSave: e => t.chooseOutfit(n, e),
  });
}
function ti({ view: e, close: t }) {
  return W.jsx(et, {
    title: `Add to packing list`,
    items: ur(e),
    describe: t => {
      const n = e.getAvailability(t);
      return { text: I(n, t), isRed: n.k === `wash` && N(n.by, e.now) };
    },
    close: t,
    onSave: t => e.tickItems(t, !0),
  });
}
function ni({ view: e, actions: t, close: r }) {
  const { unpackedItems: i, unpackedBasics: a, suitcase: o } = e;
  const s = async e => {
    (await t.leave(e)) && r();
  };
  return W.jsxs(n, {
    title: `${i.length + a.length} not packed`,
    close: r,
    children: [
      i.length > 0 && W.jsx(nt, { items: i, isBig: !0 }),
      a.length > 0 && W.jsx(`p`, { className: `text-sm`, children: a.map(e => e.name).join(`, `) }),
      W.jsxs(`div`, {
        className: oe,
        children: [
          o.tickedCount > 0 &&
            W.jsx(_, { variant: `outline`, onClick: () => s(!1), children: `Leave out` }),
          W.jsxs(_, { onClick: () => s(!0), children: [W.jsx(S, { name: `all` }), `Pack all`] }),
        ],
      }),
    ],
  });
}
function ri({ id: e }) {
  const { s: t } = x();
  const n = t.trips.find(t => t.id === e);
  return n
    ? W.jsx(si, { saved: n })
    : W.jsx(T, {
        children: W.jsx(D, {
          title: `Trip not found`,
          drawing: `missing`,
          children: W.jsx(_, {
            asChild: !0,
            variant: `outline`,
            children: W.jsx(`a`, { href: `#plan`, children: `Plan` }),
          }),
        }),
      });
}
function ii(e) {
  const t = ne(e).map(t => C(e.from + t * i).split(` `)[0]);
  return [
    F(e.from, e.days),
    z(e),
    e.how?.bag === `hand` && `Hand luggage`,
    t.length > 0 && `Washing on ${t.join(`, `)}`,
  ]
    .filter(Boolean)
    .join(`. `);
}
var ai = ({ view: e, onLeave: t, onFinish: n }) =>
  e.isPlanned
    ? W.jsxs(_, {
        className: `shrink-0`,
        onClick: t,
        children: [W.jsx(S, { name: `luggage`, size: 18 }), `Done packing`],
      })
    : W.jsxs(_, {
        className: `shrink-0`,
        onClick: n,
        children: [W.jsx(S, { name: `house`, size: 18 }), `Finish trip`],
      });
function oi({ view: e, onSwap: t }) {
  const { trip: n, suitcase: r, today: i, isDone: a } = e;
  const { days: o, stale: s } = r.packing;
  return W.jsxs(`div`, {
    className: `min-w-0`,
    children: [
      W.jsx(`p`, { className: `mb-3 text-sm text-muted-foreground`, children: ii(n) }),
      W.jsx(`h2`, { className: `sr-only`, children: `Days` }),
      W.jsx(`ul`, {
        className: `divide-y border-t`,
        children: o.map(e =>
          W.jsx(
            ir,
            {
              trip: n,
              day: e,
              isToday: e.d === i,
              canEdit: !a,
              staleItems: s.filter(({ d: t }) => t === e.d).map(({ item: e }) => e),
              onSwap: n => t(e.d, n),
            },
            e.d,
          ),
        ),
      }),
    ],
  });
}
function si({ saved: e }) {
  const t = d();
  const n = cr(e);
  const r = lr(n);
  const [i, a] = U.useState(null);
  const [o, s] = U.useState(!1);
  const [c, l] = U.useState(!1);
  const { trip: u, suitcase: f, isDone: p, unpackedItems: m, unpackedBasics: h } = n;
  const g = (e, t) => a({ day: e, kind: t });
  const _ =
    !p &&
    W.jsx(ai, {
      view: n,
      onLeave: () => {
        m.length || h.length ? s(!0) : r.leave(!0);
      },
      onFinish: r.finish,
    });
  return W.jsxs(T, {
    children: [
      W.jsxs(`div`, {
        className: t ? ie : ``,
        children: [
          W.jsx(sr, { view: n, actions: r, isWide: t, nextStep: _ }),
          W.jsx(oi, { view: n, onSwap: g }),
          W.jsx(on, {
            view: n,
            actions: r,
            className: t ? E : `mt-4`,
            onSwap: g,
            onAdd: () => l(!0),
          }),
        ],
      }),
      !t &&
        _ &&
        W.jsx(`div`, {
          id: `dock`,
          className: `sticky bottom-[calc(54px+env(safe-area-inset-bottom,0px))] z-10 -mx-4 mt-6 -mb-[calc(4.5rem-54px+4rem)] grid border-t bg-background px-4 py-3`,
          children: _,
        }),
      i && W.jsx(ei, { view: n, actions: r, dayIndex: i.day, kind: i.kind, close: () => a(null) }),
      o && W.jsx(ni, { view: n, actions: r, close: () => s(!1) }),
      c && W.jsx(ti, { view: n, close: () => l(!1) }),
      W.jsx(tr, { trip: u, suitcase: f }),
    ],
  });
}

export { ri as TripScreen };
