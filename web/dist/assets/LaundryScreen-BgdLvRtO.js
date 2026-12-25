import { t as F } from './Chip-DolyP4Zr.js';
import { n as ar, r as or } from './control-classes-DDazjIby.js';
import { t as ir, r as M, i as nr, n as rr, a as tr } from './dropdown-menu-B91mvWUb.js';
import { t as ut } from './EmptyState-BZ37cTmB.js';
import { t as P } from './Field-CdEbRToS.js';
import { t as N, s as sr } from './FileButton-D-Nm4ZwU.js';
import { t as k } from './GarmentPicture-DW-3Njxq.js';
import {
  V as _,
  Cr as a,
  Ut as ae,
  t as at,
  j as b,
  ut as C,
  Ft as c,
  f as ce,
  zt as ct,
  Ht as d,
  jt as de,
  Mt as ee,
  k as et,
  I as f,
  Lt as g,
  Ln as h,
  Bt as i,
  Sr as ie,
  s as it,
  Gn as l,
  fi as le,
  Kn as m,
  B as n,
  Qt as ne,
  r as nt,
  F as o,
  Vt as oe,
  ui as ot,
  It as p,
  Bn as r,
  Rn as re,
  rr as rt,
  pi as S,
  Fn as s,
  br as se,
  wt as st,
  A as t,
  N as te,
  pr as tt,
  Gt as u,
  gi as ue,
  Y as v,
  wr as w,
  jr as x,
  bt as y,
} from './index-BPINVgin.js';
import { t as ti } from './LaundryButton-BZb6Hk8A.js';
import { n as er, t as j } from './laundry-entries-Bt7i4YLY.js';
import { t as ur } from './list-wOaUS7Sl.js';
import { o as cn, r as ln, a as on, i as sn, t as un } from './loads-BwQdjKnM.js';
import { t as E } from './MovingList-Cq7RDGtd.js';
import { t as A } from './manual-link-BbkvvAeJ.js';
import { t as lr } from './NumberInput-BH412Y7j.js';
import { t as T } from './Page-DWNbRQQS.js';
import { t as dt } from './PickSheet-CLVoRIf2.js';
import { s as dn } from './plan-words-DChp50la.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import {
  t as an,
  r as D,
  a as en,
  i as nn,
  s as O,
  n as rn,
  c as tn,
} from './run-text-DAbXdQX9.js';
import { t as cr } from './SegmentedControl-9NDyjg3V.js';
import { r as lt } from './SidePanel-DtH3FYyM.js';
import { n as dr, t as ei } from './use-live-state-sbJvjhOB.js';

var I = e(ue(), 1);
var L = le();
function ni({ items: e, now: t, settings: n }) {
  const r = e => Number(h(e, t, n));
  return e
    .filter(e => re(e, t, n).k === `ready` && rt(e) !== `wardrobe`)
    .sort((e, t) => r(t) - r(e) || (t.last ?? 0) - (e.last ?? 0));
}
function ri({ state: e, describe: t, close: n }) {
  const { act: r } = C();
  return L.jsx(dt, {
    title: `Add to laundry`,
    items: ni(e),
    describe: e => ({ text: t(e) }),
    close: n,
    onSave: e => r(`POST`, `/api/laundry/basket`, { ids: e, on: !0 }, `In laundry`),
  });
}
var R = ({ item: e, note: t, method: n, isFaded: r, children: i }) =>
  L.jsxs(`li`, {
    className: `flex min-h-[67px] items-center gap-3 border-t py-1.5 text-[15px]`,
    children: [
      L.jsx(`span`, {
        className: S(`block h-[54px] w-11 shrink-0 bg-tile p-0.5`, r && `opacity-40`),
        children: L.jsx(k, {
          item: e,
          width: 160,
          alt: ``,
          className: `size-full object-contain [&.photo]:object-cover`,
        }),
      }),
      L.jsxs(`span`, {
        className: S(`min-w-0 flex-1`, r && `text-muted-foreground`),
        children: [
          L.jsx(`span`, { className: `block truncate`, children: e.name }),
          t && L.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: t }),
        ],
      }),
      n && L.jsx(`span`, { className: `shrink-0 text-sm text-muted-foreground`, children: n }),
      i,
    ],
  });
var z = ({ icon: e, label: t, onClick: n }) =>
  L.jsx(x, {
    variant: `ghost`,
    size: `icon`,
    className: `-mr-3 shrink-0`,
    'aria-label': t,
    title: t,
    onClick: n,
    children: L.jsx(w, { name: e, size: 18 }),
  });
var B = e =>
  e
    .filter(e => !!e)
    .map((e, t) => (t ? e[0].toLowerCase() + e.slice(1) : e))
    .join(`, `);
var ii = e =>
  O(
    i(e)
      .filter(e => !/rpm|spin/i.test(e))
      .join(`, `),
  );
function V(e) {
  return [...Map.groupBy(e.tumble, e => e.programme?.id ?? ``).values()].map(e =>
    O(ae(e[0], e.length).replaceAll(` ·`, `,`)),
  );
}
var ai = [`Do not iron`, `Iron cool`, `Iron medium`];
function oi(e, t) {
  const n = u([e])[0]?.heat;
  const r = t.tips.filter(t => t.ids?.includes(e.id)).map(e => e.text);
  const i = t.because?.id === e.id && t.temp !== void 0;
  return B([...r, i && `Max ${g(t.temp)}`, n !== void 0 && ai[n]]);
}
function si(e, t) {
  if (t.k === `clean` || t.k === `wipe`) {
    return ``;
  }
  const n = t => t.some(t => t.id === e.id);
  const r = t.tumble.find(({ items: e }) => n(e));
  return r ? (V(t).length > 1 && r.programme?.name) || `Dryer` : n(t.flat) ? `Dry flat` : `Hang`;
}
var H = ({ name: e, isSmall: t, isUrgent: n, children: r }) =>
  L.jsxs(`div`, {
    className: `flex min-h-10 items-center justify-between gap-4 py-1.5`,
    children: [
      L.jsx(`dt`, { className: `shrink-0 text-[15px] text-muted-foreground`, children: e }),
      L.jsx(`dd`, {
        className: S(
          `text-right [overflow-wrap:anywhere]`,
          t ? `text-[15px]` : `text-lg leading-snug font-medium`,
          n && `text-destructive`,
        ),
        children: r,
      }),
    ],
  });
function ci({ wash: e }) {
  return e.k === `clean` || e.k === `wipe`
    ? null
    : e.set
      ? L.jsx(li, { setting: e.set })
      : L.jsx(ui, { wash: e });
}
var li = ({ setting: { programme: e, temp: t, spin: n } }) =>
  L.jsxs(L.Fragment, {
    children: [
      L.jsx(H, { name: `Programme`, children: e.name }),
      L.jsx(H, { name: `Temperature`, children: g(t) }),
      n !== void 0 && L.jsx(H, { name: `Spin`, children: n ? `${n} rpm` : `Off` }),
      e.minutes && L.jsx(H, { name: `Time`, children: ct(e.minutes) }),
    ],
  });
function ui({ wash: e }) {
  const t = !!e.none || e.k === `hand`;
  return L.jsxs(L.Fragment, {
    children: [
      L.jsx(H, { name: `Wash`, children: t ? `By hand` : d(e).split(` · `)[0] }),
      L.jsxs(H, { name: `Temperature`, children: [t && `Up to `, g(e.temp ?? 30)] }),
      !t && e.spin && L.jsxs(H, { name: `Spin`, children: [`Up to `, e.spin, ` rpm`] }),
    ],
  });
}
var di = ({ wash: e }) =>
  L.jsx(L.Fragment, {
    children: V(e).map((e, t) => L.jsx(H, { name: t ? `` : `Dryer`, children: e }, e)),
  });
var ea = e => String(Math.round(e * 10) / 10);
function ta({ wash: e }) {
  const { s: t } = C();
  const n = e.tips.filter(e => !e.ids).map(e => e.text.toLowerCase());
  const r = e.set && t.machine?.drawer.main;
  const i = e.detergent && [e.detergent.replaceAll(` · `, `, `), r && `drawer ${r}`, ...n];
  const a = e.also ?? e.both;
  const o = e.set?.max;
  const s = !!o && e.kg > o + 0.01;
  return L.jsxs(L.Fragment, {
    children: [
      i && L.jsx(H, { name: `Detergent`, isSmall: !0, children: i.filter(Boolean).join(`, `) }),
      o &&
        L.jsxs(H, {
          name: `Weight`,
          isSmall: !0,
          isUrgent: s,
          children: [ea(e.kg), ` of `, ea(o), ` kg`, s && `, too full`],
        }),
      a && L.jsx(H, { name: `Or`, isSmall: !0, children: O(oe(a).join(`, `)) }),
    ],
  });
}
var U = 6e4;
var W = `at`;
var na = [
  [`0`, `Now`],
  [`30`, `30 min ago`],
  [`60`, `1 h ago`],
  [`120`, `2 h ago`],
  [`240`, `4 h ago`],
  [W, `Set time`],
];
function ra() {
  const [e, t] = I.useState(`0`);
  const [n, r] = I.useState(() => dn(Date.now() - m));
  const i = () =>
    e === W
      ? (function (e) {
          const [t, n] = e.split(`:`).map(Number);
          const r = new Date().setHours(t || 0, n || 0, 0, 0);
          return r > Date.now() ? r - l : r;
        })(n)
      : Date.now() - Number(e) * U;
  return {
    choice: e,
    setChoice: t,
    clock: n,
    setClock: r,
    getStartedAt: i,
    countMinutesAgo: () => {
      const e = Math.round((Date.now() - i()) / U);
      return Math.min(l / U, Math.max(0, e));
    },
  };
}
var ia = ({ startTime: { choice: e, setChoice: n, clock: r, setClock: i } }) =>
  L.jsx(H, {
    name: `Started`,
    isSmall: !0,
    children: L.jsxs(`span`, {
      className: `flex items-center gap-2`,
      children: [
        e === W &&
          L.jsx(v, {
            type: `time`,
            'aria-label': `Start time`,
            className: `h-11! w-28`,
            value: r,
            onChange: e => i(e.target.value),
          }),
        L.jsxs(t, {
          value: e,
          onValueChange: n,
          children: [
            L.jsx(o, {
              'aria-label': `Started`,
              className: `h-11! border-0 bg-transparent! pr-0 text-[15px]`,
              children: L.jsx(f, {}),
            }),
            L.jsx(b, {
              align: `end`,
              children: na.map(([e, t]) => L.jsx(te, { value: e, children: t }, e)),
            }),
          ],
        }),
      ],
    }),
  });
var G = ({ children: e, names: t, button: n }) =>
  L.jsxs(`div`, {
    className: `flex items-center gap-3 border-t py-2.5 text-sm`,
    children: [
      L.jsx(w, { name: `warn`, size: 18, stroke: `var(--warn)` }),
      L.jsxs(`p`, {
        className: `min-w-0 flex-1`,
        children: [
          e,
          t && L.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: t }),
        ],
      }),
      n,
    ],
  });
function aa({ wash: e }) {
  const { s: t } = C();
  if (!e.check) {
    return null;
  }
  const n = e.set?.programme.page;
  const r = t.role === `owner` ? A(t.machine, n) : void 0;
  const i =
    r &&
    L.jsx(x, {
      asChild: !0,
      variant: `outline`,
      children: L.jsx(`a`, {
        href: r,
        target: `_blank`,
        rel: `noreferrer`,
        children: n ? `Page ${n}` : `Manual`,
      }),
    });
  return L.jsx(G, { button: i, children: `Check in the manual` });
}
var oa = e => e.map(e => e.name).join(`, `);
function sa({ wash: e, pieceCount: t, onLeaveOut: n }) {
  const r = e =>
    e.length < t && L.jsx(x, { variant: `outline`, onClick: () => n(e), children: `Leave out` });
  return L.jsxs(L.Fragment, {
    children: [
      e.none && L.jsx(G, { children: e.none }),
      L.jsx(aa, { wash: e }),
      e.dye.length > 0 &&
        L.jsx(G, { names: oa(e.dye), button: r(e.dye), children: `Colours may run` }),
      !!e.cls &&
        e.blind.length > 0 &&
        L.jsx(G, { names: oa(e.blind), button: r(e.blind), children: `No care label` }),
    ],
  });
}
function ca(e, t, { machine: n, settings: i, now: a }) {
  return e.cls
    ? t.filter(t => h(t, a, i) && r(t) === e.k && p([...e.items, t], n, i).length === 1)
    : [];
}
function la(e) {
  const { s: t } = C();
  const [n, r] = I.useState([]);
  const i = e.items.filter(e => !n.includes(e.id));
  return {
    items: i,
    wash: n.length ? c(e, i, t.machine, t.settings) : e,
    isLeftOut: e => n.includes(e.id),
    leaveOut: e => r([...n, ...e.map(e => e.id)]),
    putBack: e => r(n.filter(t => t !== e.id)),
  };
}
function ua({ load: e, due: t, worn: n, machineFreeAt: r, onDone: i }) {
  const { s: a, act: o } = C();
  const { items: c, wash: l, isLeftOut: u, leaveOut: d, putBack: f } = la(e);
  const p = ra();
  const m = e.k === `wipe`;
  return L.jsxs(`div`, {
    className: `grid gap-4`,
    children: [
      t &&
        L.jsx(`p`, {
          className: `-mt-4 lg:mt-0`,
          children: L.jsx(tn, { load: e, by: t.by, reason: t.for }),
        }),
      L.jsx(da, {
        load: e,
        machineFreeAt: r,
        isEmpty: !c.length,
        onStart: async () => {
          (await cn(o, l, p.countMinutesAgo())) && i();
        },
      }),
      L.jsxs(`div`, {
        children: [
          L.jsxs(`dl`, {
            className: `divide-y border-t`,
            children: [
              L.jsx(ci, { wash: l }),
              L.jsx(di, { wash: l }),
              L.jsx(ta, { wash: l }),
              !m &&
                c.length > 0 &&
                L.jsx(H, {
                  name: e.k === `clean` ? `Back` : `Dry`,
                  isSmall: !0,
                  children: (function (e, t, n, r) {
                    const i = t.map(t => ({
                      ...t,
                      status: `washing`,
                      washAt: n,
                      washMin: e.set?.programme.minutes,
                    }));
                    return s(i, r.now, r.settings).replace(/^(All dry|Dry|Back) /, ``);
                  })(l, c, p.getStartedAt(), a),
                }),
              !m && L.jsx(ia, { startTime: p }),
            ],
          }),
          L.jsx(sa, { wash: l, pieceCount: c.length, onLeaveOut: d }),
          L.jsx(E, {
            'aria-label': `Pieces`,
            children: e.items.map(e =>
              L.jsx(
                eo,
                {
                  item: e,
                  wash: l,
                  isLeftOut: u(e),
                  onLeaveOut: () => d([e]),
                  onPutBack: () => f(e),
                },
                e.id,
              ),
            ),
          }),
          L.jsx(to, { items: ca(e, n, a) }),
        ],
      }),
    ],
  });
}
function da({ load: e, machineFreeAt: t, isEmpty: n, onStart: r }) {
  const [i, a] = I.useState(!1);
  const o = !!e.cls && !e.none && e.k !== `hand` && t !== void 0;
  const s = en(e.k);
  return L.jsxs(`div`, {
    className: `grid gap-2`,
    children: [
      o && L.jsxs(`p`, { className: `text-lg font-medium`, children: [`Machine free `, ee(t)] }),
      L.jsxs(x, {
        variant: o ? `outline` : `default`,
        className: `h-12 text-base lg:h-11 lg:text-[15px]`,
        'aria-label': `${s}, ${e.name}`,
        disabled: n || i,
        onClick: async () => {
          a(!0), await r(), a(!1);
        },
        children: [L.jsx(w, { name: nn(e.k), size: 18 }), s],
      }),
    ],
  });
}
function eo({ item: e, wash: t, isLeftOut: n, onLeaveOut: r, onPutBack: i }) {
  const { takeOut: a } = D();
  return n
    ? L.jsxs(R, {
        item: e,
        note: `Stays in the laundry`,
        isFaded: !0,
        children: [
          L.jsx(x, {
            variant: `ghost`,
            className: `font-normal`,
            'aria-label': `Remove ${e.name}`,
            onClick: () => a([e]),
            children: `Remove`,
          }),
          L.jsx(z, { icon: `undo`, label: `Put back ${e.name}`, onClick: i }),
        ],
      })
    : L.jsx(R, {
        item: e,
        note: oi(e, t),
        method: si(e, t),
        children: L.jsx(z, { icon: `close`, label: `Leave out ${e.name}`, onClick: r }),
      });
}
function to({ items: e }) {
  const { putInLaundry: t } = D();
  const [n, r] = I.useState(!1);
  return e.length
    ? L.jsxs(`div`, {
        className: `border-t`,
        children: [
          L.jsxs(`button`, {
            type: `button`,
            'aria-expanded': n,
            onClick: () => r(!n),
            className: `flex min-h-12 w-full press-row items-center gap-2 text-left text-[15px]`,
            children: [
              `Worn, fits in`,
              L.jsx(`span`, { className: `mr-auto text-muted-foreground`, children: e.length }),
              L.jsx(w, { name: n ? `minus` : `plus`, size: 18 }),
            ],
          }),
          L.jsx(nt, {
            children:
              n &&
              L.jsx(E, {
                'aria-label': `Worn, fits in`,
                children: e.map(e =>
                  L.jsx(
                    R,
                    {
                      item: e,
                      note: e.colour,
                      children: L.jsx(z, {
                        icon: `plus`,
                        label: `Add ${e.name}`,
                        onClick: () => t([e], `Added`),
                      }),
                    },
                    e.id,
                  ),
                ),
              }),
          }),
        ],
      })
    : null;
}
function no({ run: e, state: t, onEmptied: n, onDone: r }) {
  const i = e.k === `washing`;
  return L.jsxs(`div`, {
    className: `grid gap-4`,
    children: [
      L.jsx(`p`, {
        className: `text-[28px] leading-9 font-medium tabular-nums`,
        children: an(e, t),
      }),
      L.jsx(ro, { run: e, onEmptied: n, onDone: r }),
      L.jsxs(`div`, {
        children: [
          L.jsxs(`dl`, {
            className: `divide-y border-t`,
            children: [
              i && L.jsx(ci, { wash: e.w }),
              L.jsx(di, { wash: e.w }),
              i && L.jsx(ta, { wash: e.w }),
            ],
          }),
          L.jsx(io, { run: e }),
        ],
      }),
    ],
  });
}
function ro({ run: e, onEmptied: t, onDone: n }) {
  const { putInLaundry: r, putAway: i, emptyMachine: a } = D();
  const o = e.w.k === `clean`;
  const s = !o && j(e);
  const c = async () => {
    (await a(e.id)) && t();
  };
  const l = async () => {
    (await i(e.items)) && n();
  };
  const u = async () => {
    (await r(e.items, `In laundry`)) && n();
  };
  const d = s ? `Emptied` : o ? `Picked up` : `Put away`;
  return L.jsxs(`div`, {
    className: `flex gap-2`,
    children: [
      L.jsxs(x, {
        className: `h-12 flex-1 text-base lg:h-11 lg:text-[15px]`,
        'aria-label': `${d}, ${e.name}`,
        onClick: s ? c : l,
        children: [L.jsx(w, { name: `ok`, size: 18 }), d],
      }),
      L.jsxs(x, {
        variant: `outline`,
        className: `h-12 lg:h-11`,
        'aria-label': `Back to laundry, ${e.name}`,
        onClick: u,
        children: [L.jsx(w, { name: `undo`, size: 18 }), `Undo`],
      }),
    ],
  });
}
function io({ run: e }) {
  const { putAway: t } = D();
  const { w: n, items: r } = e;
  const i = { ...n, tips: e.k === `washing` ? n.tips : [], because: void 0 };
  const a = !j(e) && n.k !== `clean` && r.length > 1;
  return L.jsx(E, {
    'aria-label': `Pieces`,
    children: r.map(e =>
      L.jsx(
        R,
        {
          item: e,
          note: oi(e, i),
          method: si(e, n),
          children:
            a && L.jsx(z, { icon: `ok`, label: `Put away ${e.name}`, onClick: () => t([e]) }),
        },
        e.id,
      ),
    ),
  });
}
function ao({ entry: e, laundry: t, onDone: n, onEmptied: r }) {
  return e.run
    ? L.jsx(no, { run: e.run, state: t.state, onEmptied: r, onDone: n }, e.id)
    : L.jsx(
        ua,
        { load: e.wash, due: e.load.due, worn: t.worn, machineFreeAt: t.machineFreeAt, onDone: n },
        e.id,
      );
}
var oo = (e, t, n) => `${e} ${e === 1 ? t : n}`;
var so = ({ heading: e, isWashDay: t, hasClothes: n, onAdd: r }) =>
  L.jsxs(`div`, {
    className: `mb-3 flex min-h-11 items-center gap-2`,
    children: [
      L.jsx(`h1`, { className: `text-base font-medium`, children: e }),
      t && L.jsx(`p`, { className: `text-sm text-muted-foreground`, children: `Wash day` }),
      L.jsx(x, {
        asChild: !0,
        variant: `outline`,
        className: `ml-auto`,
        children: L.jsxs(`a`, {
          href: `#laundry-settings`,
          children: [L.jsx(w, { name: `sliders`, size: 18 }), `Machine`],
        }),
      }),
      L.jsxs(x, {
        variant: `outline`,
        'aria-label': `Add clothes`,
        disabled: !n,
        onClick: r,
        children: [L.jsx(w, { name: `plus`, size: 18 }), `Add`],
      }),
    ],
  });
var co = ({ heading: e, hasClothes: t, onAdd: n }) =>
  L.jsxs(ot, {
    children: [
      L.jsx(`h1`, { className: `mr-auto truncate text-base font-medium`, children: e }),
      L.jsx(x, {
        asChild: !0,
        variant: `ghost`,
        size: `icon`,
        className: `shrink-0`,
        children: L.jsx(`a`, {
          href: `#laundry-settings`,
          'aria-label': `Machine`,
          title: `Machine`,
          children: L.jsx(w, { name: `sliders` }),
        }),
      }),
      L.jsx(x, {
        variant: `ghost`,
        size: `icon`,
        className: `shrink-0`,
        'aria-label': `Add clothes`,
        title: `Add clothes`,
        disabled: !t,
        onClick: n,
        children: L.jsx(w, { name: `plus` }),
      }),
    ],
  });
function lo({ laundry: { state: e, loads: t }, isWide: n, onAdd: r }) {
  return L.jsx(n ? so : co, {
    heading: t.length
      ? `${oo(
          t.reduce((e, t) => e + t.w.items.length, 0),
          `piece`,
          `pieces`,
        )}, ${oo(t.length, `wash`, `washes`)}`
      : `Laundry`,
    isWashDay: e.settings.washDays.includes(new Date(e.now).getDay()),
    hasClothes: e.items.length > 0,
    onAdd: r,
  });
}
var uo = 0.5;
var es = [`touchstart`, `wheel`, `keydown`];
function ts(e) {
  const t = Number.parseFloat(getComputedStyle(e).scrollMarginTop);
  const n = e.getBoundingClientRect().top;
  const r = a(ie.move);
  const i = performance.now();
  let o = 0;
  const s = () => {
    cancelAnimationFrame(o);
    for (const e of es) {
      removeEventListener(e, s);
    }
  };
  const c = () => {
    const a = (performance.now() - i) / 1e3;
    const l = n + (t - n) * (a < uo ? r(a) : 1);
    scrollBy({ top: e.getBoundingClientRect().top - l, behavior: `instant` }),
      a < uo ? (o = requestAnimationFrame(c)) : s();
  };
  for (const e of es) {
    addEventListener(e, s, { passive: !0 });
  }
  return ((o = requestAnimationFrame(c)), s);
}
function ns(e) {
  const t = I.useRef(null);
  const n = I.useRef(e);
  return (
    I.useLayoutEffect(() => {
      const r = e && !n.current;
      if (((n.current = e), r && t.current)) {
        if (se()) {
          t.current.scrollIntoView({ block: `start` });
        } else {
          return ts(t.current);
        }
      }
    }, [e]),
    t
  );
}
function rs({ entries: e, open: t, state: n, isWide: r, onChoose: i, renderDetails: a }) {
  return L.jsxs(E, {
    className: S(`divide-y`, r ? `border-y` : `border-b`),
    'aria-label': `Loads`,
    children: [
      e.map(e => {
        const o = e === t;
        const s = { entry: e, isOpen: o, status: L.jsx(as, { entry: e, state: n }) };
        return r
          ? L.jsx(ss, { ...s, onOpen: () => i(e.id) }, e.id)
          : L.jsx(cs, { ...s, onToggle: () => i(o ? `` : e.id), children: o && a(e) }, e.id);
      }),
      !n.machine && L.jsx(is, {}),
    ],
  });
}
var is = () =>
  L.jsxs(`li`, {
    className: `flex min-h-15 items-center gap-3 py-2 text-sm`,
    children: [
      L.jsx(w, { name: `washing` }),
      L.jsx(`span`, { className: `flex-1`, children: `Washing machine` }),
      L.jsx(x, {
        asChild: !0,
        variant: `outline`,
        children: L.jsx(`a`, {
          href: `#laundry-machine`,
          'aria-label': `Add washing machine`,
          children: `Add`,
        }),
      }),
    ],
  });
function as({ entry: e, state: t }) {
  return e.run
    ? L.jsx(`span`, { className: `text-[13px]`, children: an(e.run, t) })
    : L.jsx(tn, { load: e.wash, by: e.load.due?.by });
}
var os = ({ items: e, max: t, className: n }) =>
  L.jsxs(`span`, {
    className: `flex min-w-0 gap-1`,
    children: [
      e.slice(0, t).map(e =>
        L.jsx(
          `span`,
          {
            title: e.name,
            className: S(`block shrink-0 bg-tile p-1`, n),
            children: L.jsx(k, {
              item: e,
              width: 240,
              alt: ``,
              className: `size-full object-contain [&.photo]:object-cover`,
            }),
          },
          e.id,
        ),
      ),
      e.length > t &&
        L.jsxs(`span`, {
          className: `grid w-7 shrink-0 place-items-center text-[13px] text-muted-foreground`,
          children: [`+`, e.length - t],
        }),
    ],
  });
var ss = ({ entry: e, isOpen: t, status: n, onOpen: r }) =>
  L.jsx(`li`, {
    children: L.jsxs(`button`, {
      type: `button`,
      'aria-pressed': t,
      onClick: r,
      className: S(
        `grid min-h-[103px] w-full press-row grid-cols-[minmax(150px,240px)_minmax(0,1fr)_auto] items-center gap-x-4 px-3 py-3 text-left hover:bg-card`,
        t && `bg-card`,
      ),
      children: [
        L.jsxs(`span`, {
          className: `min-w-0`,
          children: [
            L.jsx(`span`, {
              className: `block truncate text-[15px] font-medium`,
              children: e.name,
            }),
            L.jsx(`span`, {
              className: `block text-sm text-muted-foreground`,
              children: ii(e.wash),
            }),
          ],
        }),
        L.jsx(os, { items: e.items, max: 4, className: `h-[78px] w-16` }),
        L.jsx(`span`, { className: `max-w-32 text-right`, children: n }),
      ],
    }),
  });
function cs({ entry: e, isOpen: t, status: n, onToggle: r, children: i }) {
  const a = ns(t);
  const o = !(t && e.load);
  return L.jsxs(`li`, {
    ref: a,
    className: S(`scroll-mt-16`, t && `pb-5`),
    children: [
      L.jsxs(`button`, {
        type: `button`,
        'aria-expanded': t,
        onClick: r,
        className: `flex min-h-[72px] w-full press-row items-center justify-between gap-3 py-2 text-left`,
        children: [
          L.jsxs(`span`, {
            className: `min-w-0 flex-1`,
            children: [
              L.jsx(`span`, {
                className: `block truncate text-base font-medium`,
                children: e.name,
              }),
              o && n,
            ],
          }),
          !t && L.jsx(os, { items: e.items, max: 3, className: `h-14 w-11 p-0.5!` }),
        ],
      }),
      L.jsx(nt, { children: i }),
    ],
  });
}
function K({ children: e }) {
  const t = I.useContext(_);
  return L.jsx(`div`, { className: t ? `flex justify-end gap-2` : or, children: e });
}
var q = `-my-2 -mr-3 font-normal text-muted-foreground`;
var J = `h-11 md:text-base pointer-fine:h-9 md:pointer-fine:text-sm`;
var Y = { machine: `Washing machine`, dryer: `Tumble dryer` };
var ls = { iron: `Iron dry`, cupboard: `Cupboard dry`, extra: `Extra dry`, time: `Timed` };
var X = (e, t = ``) => `/api/machine${t}${e === `dryer` ? `?of=dryer` : ``}`;
var us = ({ brand: e, model: t }) => `${e} ${t}`.trim();
function ds({ temps: e }) {
  if (!e.length) {
    return ``;
  }
  const t = e[0];
  const n = g(e.at(-1));
  return e.length === 1 ? n : t ? `${t} to ${n}` : `Up to ${n}`;
}
function ec(e) {
  const { name: t, use: n, level: r, action: i, spin: a, kg: o } = e;
  const s = o && `${o} kg`;
  if (n === `other`) {
    return `Not a wash`;
  }
  if (n === `dry`) {
    const e = r && ls[r];
    return B([
      e?.toLowerCase() !== t.toLowerCase() && e,
      i === `normal` ? `Normal heat` : `Low heat`,
      s,
    ]);
  }
  return B([ds(e), a && `${a} rpm`, s]);
}
var tc = 4;
var nc = 2;
var rc = {
  machine: { brand: `Bosch`, model: `WAN28282GB` },
  dryer: { brand: `Miele`, model: `TWC220WP` },
};
async function ic(e, t) {
  const n = new FormData();
  for (const e of t.slice(0, tc)) {
    n.append(`file`, await sr(e), `photo.jpg`);
  }
  return (await tt(`POST`, X(e, `/photo`), n)).data;
}
function ac(e, t, n) {
  const { s: r, act: i } = C();
  const [a, o] = I.useState(t?.brand ?? ``);
  const [s, c] = I.useState(t?.model ?? ``);
  const [l, u] = I.useState(t?.kg);
  const [d, f] = I.useState(null);
  const [p, m] = I.useState(``);
  const h = async t => {
    f(`photo`), m(``);
    try {
      const n = await ic(e, t);
      o(n.brand), c(n.model), n.kg && u(n.kg);
    } catch (e) {
      m(e.message.replace(/\.$/, ``));
    }
    f(null);
  };
  const g = async (e, t, r, a) => {
    f(e);
    const o = await i(`POST`, t, r, a);
    f(null), o && n?.();
  };
  return {
    brand: a,
    setBrand: o,
    model: s,
    setModel: c,
    task: d,
    error: p,
    readPhotos: h,
    save: t => {
      t.preventDefault();
      const n = { brand: a.trim(), model: s.trim(), ...(l && { kg: l }) };
      return g(`save`, X(e), n, y(r, `search`) ? void 0 : `Saved`);
    },
    takeOver: t => g(`use`, X(e, `/home`), t, `Added`),
    takeExample: () => g(`use`, `/api/sample`, void 0, `Added`),
  };
}
function oc({ of: e, machine: t, onDone: n }) {
  const { s: r } = C();
  const i = ac(e, t, n);
  const a = (function (e, t) {
    const [n, r] = I.useState([]);
    return (
      I.useEffect(() => {
        t &&
          tt(`GET`, X(e, `/home`)).then(
            e => r(e.data),
            () => {},
          );
      }, []),
      n
    );
  })(e, !t);
  const o = i.task !== null;
  const s = !t && e === `machine` && r.items.some(e => e.sample);
  return L.jsxs(`form`, {
    className: `grid gap-5`,
    onSubmit: i.save,
    children: [
      s &&
        L.jsx(`div`, {
          className: `flex items-center gap-4 border-y py-3 text-sm`,
          children: L.jsx(sc, {
            name: `Example machine`,
            label: `Use example machine`,
            isBusy: o,
            onUse: i.takeExample,
          }),
        }),
      a.length > 0 &&
        L.jsx(`ul`, {
          className: `divide-y border-y`,
          children: a.map(e =>
            L.jsx(
              `li`,
              {
                className: `flex items-center gap-4 py-3 text-sm`,
                children: L.jsx(sc, {
                  name: us(e),
                  label: `Use ${e.brand} ${e.model}`,
                  isBusy: o,
                  onUse: () => i.takeOver(e),
                }),
              },
              e.brand + e.model,
            ),
          ),
        }),
      y(r, `read`) && L.jsx(cc, { isReading: i.task === `photo`, onChoose: i.readPhotos }),
      i.error &&
        L.jsx(`p`, { className: `text-sm text-destructive`, role: `alert`, children: i.error }),
      L.jsx(lc, { of: e, ...i }),
      L.jsx(K, {
        children: L.jsx(x, {
          disabled: o || i.model.trim().length < nc,
          children: y(r, `search`) ? `Find manual` : `Save`,
        }),
      }),
    ],
  });
}
var sc = ({ name: e, label: t, isBusy: n, onUse: r }) =>
  L.jsxs(L.Fragment, {
    children: [
      L.jsx(w, { name: `washing` }),
      L.jsx(`span`, { className: `flex-1`, children: e }),
      L.jsx(x, {
        type: `button`,
        size: `sm`,
        variant: `outline`,
        disabled: n,
        'aria-label': t,
        onClick: r,
        children: `Use`,
      }),
    ],
  });
var cc = ({ isReading: e, onChoose: t }) =>
  L.jsx(`div`, {
    className: `flex min-h-11 items-center gap-4`,
    children: e
      ? L.jsx(it, { label: `Reading photo` })
      : L.jsxs(L.Fragment, {
          children: [
            L.jsxs(N, {
              onFiles: t,
              isCamera: !0,
              variant: `outline`,
              children: [L.jsx(w, { name: `camera`, size: 18 }), `Take photo`],
            }),
            L.jsx(N, { onFiles: t, isMultiple: !0, variant: `outline`, children: `Choose photo` }),
          ],
        }),
  });
var lc = ({ of: e, brand: t, setBrand: n, model: r, setModel: i }) =>
  L.jsxs(`div`, {
    className: `grid gap-4 sm:grid-cols-2`,
    children: [
      L.jsx(P, {
        label: `Brand`,
        children: L.jsx(v, {
          className: J,
          value: t,
          onChange: e => n(e.target.value),
          maxLength: 60,
          placeholder: rc[e].brand,
          autoComplete: `off`,
        }),
      }),
      L.jsx(P, {
        label: `Model`,
        hint: `On the inside of the door`,
        children: L.jsx(v, {
          className: J,
          value: r,
          onChange: e => i(e.target.value),
          maxLength: 80,
          required: !0,
          minLength: nc,
          placeholder: rc[e].model,
          autoComplete: `off`,
          autoCapitalize: `characters`,
          spellCheck: !1,
        }),
      }),
    ],
  });
var uc = `application/pdf,.pdf`;
var dc = 12;
var el = e => e.type === `application/pdf` || /\.pdf$/i.test(e.name);
async function tl(e) {
  const t = new FormData();
  for (const n of e.slice(0, dc)) {
    t.append(`file`, el(n) ? n : await sr(n), n.name);
  }
  return t;
}
function nl(e, { brand: t }, n) {
  const { act: r } = C();
  const [i, a] = I.useState(!1);
  const o = async t => {
    a(!0);
    const i = await r(`POST`, X(e, `/manual`), t);
    a(!1), i && n?.();
  };
  return {
    isBusy: i,
    send: o,
    sendFiles: async e => o(await tl(e)),
    chooseModel: async n => {
      a(!0), await r(`POST`, X(e), { brand: t, model: n }), a(!1);
    },
  };
}
function rl({ of: e, machine: t, onDone: n, onChangeModel: r }) {
  const { act: i } = C();
  const { isBusy: a, send: o, sendFiles: s, chooseModel: c } = nl(e, t, n);
  const l = t.state === `failed`;
  return L.jsxs(`div`, {
    className: `grid gap-5`,
    children: [
      l &&
        L.jsxs(`p`, {
          className: `flex items-center gap-3 text-sm`,
          role: `alert`,
          children: [L.jsx(w, { name: `warn`, size: 18, stroke: `var(--warn)` }), t.error],
        }),
      !!t.models?.length && L.jsx(il, { models: t.models, isBusy: a, onChoose: c, onPhoto: r }),
      !!t.found?.length && L.jsx(al, { manuals: t.found, isBusy: a, onUse: o }),
      L.jsx(ol, { isBusy: a, onSend: e => o({ url: e }) }),
      L.jsxs(`div`, {
        className: `flex flex-wrap gap-2`,
        children: [
          L.jsx(N, { onFiles: s, accept: uc, variant: `outline`, children: `Choose PDF` }),
          L.jsxs(N, {
            onFiles: s,
            isMultiple: !0,
            variant: `outline`,
            children: [L.jsx(w, { name: `camera`, size: 18 }), `Photos of pages`],
          }),
        ],
      }),
      L.jsx(K, {
        children: l
          ? L.jsxs(L.Fragment, {
              children: [
                L.jsx(x, { variant: `outline`, onClick: r, children: `Change model` }),
                L.jsx(x, {
                  variant: `outline`,
                  onClick: () => i(`PATCH`, X(e), {}),
                  children: `Enter by hand`,
                }),
              ],
            })
          : L.jsx(x, { variant: `outline`, onClick: n, children: `Cancel` }),
      }),
    ],
  });
}
var il = ({ models: e, isBusy: t, onChoose: n, onPhoto: r }) =>
  L.jsxs(`div`, {
    className: `grid gap-3`,
    children: [
      L.jsx(`div`, {
        className: `flex flex-wrap gap-2`,
        role: `group`,
        'aria-label': `Model`,
        children: e.map(e =>
          L.jsx(x, { variant: `outline`, disabled: t, onClick: () => n(e), children: e }, e),
        ),
      }),
      L.jsx(`p`, {
        className: `text-[13px] text-muted-foreground`,
        children: `The number is on a sticker inside the door`,
      }),
      L.jsxs(x, {
        className: `justify-self-start`,
        variant: `outline`,
        onClick: r,
        children: [L.jsx(w, { name: `camera`, size: 18 }), `Photo of the sticker`],
      }),
    ],
  });
var al = ({ manuals: e, isBusy: t, onUse: n }) =>
  L.jsx(`ul`, {
    className: `divide-y border-y`,
    children: e.map(({ url: e, title: r, exact: i }) =>
      L.jsxs(
        `li`,
        {
          className: `flex items-center gap-4 py-3`,
          children: [
            L.jsxs(`p`, {
              className: `min-w-0 flex-1 text-sm`,
              children: [
                L.jsx(`a`, {
                  href: e,
                  target: `_blank`,
                  rel: `noreferrer`,
                  className: `line-clamp-2`,
                  children: r,
                }),
                L.jsxs(`span`, {
                  className: `block truncate text-[13px] text-muted-foreground`,
                  children: [
                    (function (e) {
                      try {
                        return new URL(e).hostname.replace(/^www\./, ``);
                      } catch {
                        return e;
                      }
                    })(e),
                    !i && `, other model`,
                  ],
                }),
              ],
            }),
            L.jsx(x, {
              variant: `outline`,
              size: `sm`,
              disabled: t,
              'aria-label': `Use ${r}`,
              onClick: () => n({ url: e, title: r }),
              children: `Use`,
            }),
          ],
        },
        e,
      ),
    ),
  });
function ol({ isBusy: e, onSend: t }) {
  const [n, r] = I.useState(``);
  return L.jsxs(`form`, {
    className: `flex items-end gap-2`,
    onSubmit: e => {
      e.preventDefault(), t(n.trim());
    },
    children: [
      L.jsx(`div`, {
        className: `flex-1`,
        children: L.jsx(P, {
          label: `Link`,
          children: L.jsx(v, {
            className: J,
            type: `url`,
            inputMode: `url`,
            value: n,
            onChange: e => r(e.target.value),
            placeholder: `https://`,
            required: !0,
          }),
        }),
      }),
      L.jsx(x, { variant: `outline`, disabled: e || !n.trim(), children: `Read` }),
    ],
  });
}
var sl = (e, { kg: t, dryKg: n, sample: r }) =>
  [t && `${e === `dryer` ? `Dries` : `Washes`} ${t} kg`, n && `dries ${n} kg`, r && `example`]
    .filter(Boolean)
    .join(`, `);
function cl({ of: e, onOpen: t }) {
  const { s: n } = C();
  const r = n[e];
  const i = r && sl(e, r);
  return L.jsxs(`section`, {
    className: `grid gap-2`,
    'aria-label': Y[e],
    children: [
      L.jsxs(`div`, {
        className: `flex min-h-7 items-center justify-between gap-3`,
        children: [
          L.jsx(`h2`, { className: `font-medium`, children: Y[e] }),
          r && r.state !== `working` && L.jsx(ll, { of: e, onOpen: t }),
        ],
      }),
      r &&
        L.jsxs(`p`, {
          className: `text-sm`,
          children: [
            us(r),
            i && L.jsx(`span`, { className: `block text-muted-foreground`, children: i }),
          ],
        }),
      L.jsxs(_, {
        value: !0,
        children: [
          !r && L.jsx(oc, { of: e }),
          r?.state === `working` && L.jsx(ul, { of: e, machine: r }),
          r?.state === `failed` &&
            L.jsx(rl, { of: e, machine: r, onChangeModel: () => t(`which`) }),
        ],
      }),
    ],
  });
}
function ll({ of: e, onOpen: t }) {
  const { s: n, act: r } = C();
  return L.jsxs(ir, {
    children: [
      L.jsx(tr, {
        asChild: !0,
        children: L.jsx(x, {
          variant: `ghost`,
          className: q,
          'aria-label': `Change ${Y[e].toLowerCase()}`,
          children: `Change`,
        }),
      }),
      L.jsxs(rr, {
        align: `end`,
        children: [
          L.jsx(M, { className: ar, onSelect: () => t(`which`), children: `Model` }),
          y(n, `read`) &&
            L.jsx(M, {
              className: `min-h-11 pointer-fine:min-h-9`,
              onSelect: () => t(`manual`),
              children: `Manual`,
            }),
          L.jsx(nr, {}),
          L.jsx(M, {
            className: ar,
            variant: `destructive`,
            onSelect: () => r(`DELETE`, X(e), void 0, `Deleted`),
            children: `Delete`,
          }),
        ],
      }),
    ],
  });
}
function ul({ of: e, machine: t }) {
  const { act: n } = C();
  return L.jsxs(`div`, {
    className: `grid gap-5`,
    children: [
      L.jsx(`div`, {
        className: `grid min-h-28 place-items-center`,
        children: L.jsx(it, { label: t.step ?? `Reading` }),
      }),
      L.jsx(K, {
        children: L.jsx(x, {
          variant: `outline`,
          onClick: () => n(`POST`, X(e, `/stop`), void 0, `Stopped`),
          children: `Stop`,
        }),
      }),
    ],
  });
}
function dl({ onOpen: e }) {
  const { s: t, act: n } = C();
  const [r, i] = I.useState(!1);
  const a = !!t.machine?.programmes.some(e => e.use === `dry`);
  const o = t.settings.dryer;
  const s = !!t.dryer || r;
  return L.jsxs(L.Fragment, {
    children: [
      L.jsxs(`div`, {
        className: `flex min-h-11 items-center gap-3`,
        children: [
          L.jsx(`h2`, { className: `font-medium`, children: `Dryer` }),
          a && L.jsx(`span`, { className: `text-sm text-muted-foreground`, children: `Built in` }),
          L.jsxs(`label`, {
            className: `-my-1 ml-auto flex h-11 cursor-pointer items-center pl-4`,
            children: [
              L.jsx(`span`, { className: `sr-only`, children: Y.dryer }),
              L.jsx(et, {
                checked: o,
                onCheckedChange: e => n(`PATCH`, `/api/settings`, { dryer: e }, `Saved`),
              }),
            ],
          }),
        ],
      }),
      o && s && L.jsx(cl, { of: `dryer`, onOpen: e }),
      o &&
        !s &&
        !a &&
        L.jsxs(x, {
          variant: `outline`,
          className: `-mt-4 justify-self-start`,
          'aria-label': `Add tumble dryer`,
          onClick: () => i(!0),
          children: [L.jsx(w, { name: `plus`, size: 18 }), `Add model`],
        }),
    ],
  });
}
var eu = [0, 20, 30, 40, 60, 90];
var tu = [0, 400, 600, 800, 1e3, 1200, 1400, 1600];
var nu = e => [...new Set(e)].sort((e, t) => e - t);
var Z = ({ use: e }) => e !== `dry`;
var ru = ({ use: e }) => e === `dry` || e === `washdry`;
var iu = e => ({
  id: `p${Date.now().toString(36)}`,
  name: ``,
  use: e === `dryer` ? `dry` : `wash`,
  fabrics: [],
  action: `normal`,
  temps: [],
  unsure: [],
  by: `you`,
});
var Q = (e, t) => (e.includes(t) ? e.filter(e => e !== t) : [...e, t]);
var au = ({ temps: e }) => nu([...eu, ...e]);
function ou({ spins: e }, { spin: t }) {
  const n = e.length ? e : tu;
  return nu(t === void 0 ? n : [...n, t]);
}
var su = e => ({
  ...e,
  name: e.name.trim(),
  temps: Z(e) ? [...e.temps].sort((e, t) => e - t) : [],
  spin: Z(e) ? e.spin : void 0,
  level: ru(e) ? e.level : void 0,
  unsure: [],
});
var cu = {
  cotton: `Cotton`,
  synthetic: `Synthetics`,
  mixed: `Mixed`,
  delicate: `Delicates`,
  wool: `Wool`,
  silk: `Silk`,
  hand: `Hand wash`,
  denim: `Jeans`,
  dark: `Darks`,
  shirts: `Shirts`,
  sport: `Sportswear`,
  outdoor: `Rainwear`,
  down: `Down`,
  towels: `Towels`,
};
var lu = { wash: `Wash`, dry: `Dry`, washdry: `Wash and dry`, other: `Other` };
var uu = [
  [`normal`, `Normal`],
  [`mild`, `Gentle`],
  [`verymild`, `Very gentle`],
];
var du = [
  [`mild`, `Low`],
  [`normal`, `Normal`],
];
var $ = ({ value: e, onChange: n, options: r, placeholder: i }) =>
  L.jsxs(t, {
    value: e,
    onValueChange: n,
    children: [
      L.jsx(o, {
        className: `h-11! w-full pointer-fine:h-9!`,
        children: L.jsx(f, { placeholder: i }),
      }),
      L.jsx(b, { children: r.map(([e, t]) => L.jsx(te, { value: e, children: t }, e)) }),
    ],
  });
var ed = ({ label: e, isUnsure: t, children: n }) =>
  L.jsxs(`div`, {
    className: `grid gap-2`,
    role: `group`,
    'aria-label': e,
    children: [
      L.jsxs(`p`, {
        className: `flex justify-between text-sm font-medium`,
        children: [
          e,
          t && L.jsx(`span`, { className: `font-normal text-warn`, children: `Check` }),
        ],
      }),
      L.jsx(`div`, { className: `flex flex-wrap gap-2`, children: n }),
    ],
  });
var td = ({ draft: e, change: t }) =>
  L.jsx(P, {
    label: `Name`,
    isUnsure: e.unsure.includes(`name`),
    children: L.jsx(v, {
      className: J,
      value: e.name,
      onChange: e => t({ name: e.target.value }),
      required: !0,
      maxLength: 60,
      placeholder: Z(e) ? `Cottons` : `Cupboard dry`,
      autoComplete: `off`,
    }),
  });
var nd = ({ draft: e, change: t }) =>
  L.jsx(P, {
    label: `Does`,
    children: L.jsx($, { value: e.use, onChange: e => t({ use: e }), options: Object.entries(lu) }),
  });
var rd = ({ draft: e, change: t }) =>
  L.jsx(ed, {
    label: `For`,
    isUnsure: e.unsure.includes(`fabrics`),
    children: Object.keys(cu).map(n =>
      L.jsx(
        F,
        {
          isOn: e.fabrics.includes(n),
          onClick: () => t({ fabrics: Q(e.fabrics, n), special: void 0 }),
          children: cu[n],
        },
        n,
      ),
    ),
  });
function id({ draft: e, change: t }) {
  const n = Z(e);
  const r = n ? `Movement` : `Heat`;
  return L.jsxs(`div`, {
    className: `grid justify-items-start gap-2`,
    children: [
      L.jsx(`p`, { className: `text-sm font-medium`, children: r }),
      n
        ? L.jsx(cr, { label: r, value: e.action, onChange: e => t({ action: e }), options: uu })
        : L.jsx(cr, {
            label: r,
            value: e.action === `normal` ? `normal` : `mild`,
            onChange: e => t({ action: e }),
            options: du,
          }),
    ],
  });
}
var ad = ({ draft: e, change: t }) =>
  L.jsx(P, {
    label: `Dryness`,
    isUnsure: e.unsure.includes(`level`),
    children: L.jsx($, {
      value: e.level ?? ``,
      onChange: e => t({ level: e }),
      options: Object.entries(ls),
      placeholder: `Cupboard dry`,
    }),
  });
var od = ({ draft: e, change: t }) =>
  L.jsx(ed, {
    label: `Temperatures`,
    isUnsure: e.unsure.includes(`temps`),
    children: au(e).map(n =>
      L.jsx(
        F,
        { isOn: e.temps.includes(n), onClick: () => t({ temps: Q(e.temps, n) }), children: g(n) },
        n,
      ),
    ),
  });
var sd = ({ draft: e, change: t, machine: n }) =>
  L.jsx(P, {
    label: `Top spin`,
    isUnsure: e.unsure.includes(`spin`),
    children: L.jsx($, {
      value: e.spin === void 0 ? `` : String(e.spin),
      onChange: e => t({ spin: Number(e) }),
      options: ou(n, e).map(e => [String(e), e ? String(e) : `Off`]),
      placeholder: `rpm`,
    }),
  });
var cd = ({ draft: e, change: t }) =>
  L.jsx(P, {
    label: `Load, kg`,
    isUnsure: e.unsure.includes(`kg`),
    children: L.jsx(lr, { value: e.kg, onChange: e => t({ kg: e || void 0 }), placeholder: `4` }),
  });
var ld = ({ draft: e, change: t }) =>
  L.jsx(P, {
    label: `Minutes`,
    children: L.jsx(lr, {
      value: e.minutes,
      onChange: e => t({ minutes: e || void 0 }),
      placeholder: `60`,
    }),
  });
function ud({ of: e, machine: t, programme: r, close: i }) {
  var a;
  const [o, s] = I.useState(() => r ?? iu(e));
  const { isBusy: c, save: l, remove: u } = dd({ of: e, machine: t, programme: r, close: i });
  const d = { draft: o, change: e => s({ ...o, ...e }) };
  const f = r?.page;
  const p = f ? A(t, f, e) : void 0;
  const m = Z(o);
  return L.jsx(n, {
    title: r?.name ?? `Programme`,
    close: i,
    children: L.jsxs(`form`, {
      className: `grid gap-5`,
      onSubmit: e => {
        e.preventDefault(), l(o);
      },
      children: [
        p &&
          L.jsxs(`a`, {
            href: p,
            target: `_blank`,
            rel: `noreferrer`,
            className: `-mt-3 justify-self-start text-sm`,
            children: [`Manual, page `, f],
          }),
        L.jsx(td, { ...d }),
        e === `machine` && L.jsx(nd, { ...d }),
        L.jsx(rd, { ...d }),
        L.jsx(id, { ...d }),
        ru(o) && L.jsx(ad, { ...d }),
        m && L.jsx(od, { ...d }),
        L.jsxs(`div`, {
          className: S(`grid gap-3`, m ? `grid-cols-3` : `grid-cols-2`),
          children: [
            m && L.jsx(sd, { ...d, machine: t }),
            L.jsx(cd, { ...d }),
            L.jsx(ld, { ...d }),
          ],
        }),
        L.jsxs(K, {
          children: [
            r &&
              L.jsx(x, {
                type: `button`,
                variant: `ghost`,
                className: `mr-auto -ml-4 text-destructive`,
                disabled: c,
                onClick: u,
                children: `Delete`,
              }),
            L.jsx(x, { type: `button`, variant: `outline`, onClick: i, children: `Cancel` }),
            L.jsx(x, {
              disabled:
                c ||
                !(
                  (a = o).name.trim() &&
                  (a.use === `other` || (a.fabrics.length > 0 && (!Z(a) || a.temps.length > 0)))
                ),
              children: `Save`,
            }),
          ],
        }),
      ],
    }),
  });
}
function dd({ of: e, machine: t, programme: n, close: r }) {
  const { act: i } = C();
  const [a, o] = I.useState(!1);
  const s = async (t, n) => {
    o(!0);
    const a = await i(`PATCH`, X(e), { programmes: t }, n);
    o(!1), a && r();
  };
  return {
    isBusy: a,
    save: e => {
      const r = su(e);
      const i = n ? t.programmes.map(e => (e.id === n.id ? r : e)) : [...t.programmes, r];
      return s(i, `Saved`);
    },
    remove: () =>
      s(
        t.programmes.filter(e => e.id !== n?.id),
        `Deleted`,
      ),
  };
}
function ef({ of: e, machine: t, onEdit: n, onAddManual: r }) {
  const { act: i } = C();
  const a = (...e) => t.programmes.filter(({ use: t }) => e.includes(t));
  const o = a(`wash`, `washdry`);
  const s = a(`dry`);
  const c = a(`other`);
  const l = e === `dryer` ? `Dryer programmes` : `Programmes`;
  const u = n => {
    const r = t.programmes.map(e => (e.id === n ? { ...e, unsure: [] } : e));
    return i(`PATCH`, X(e), { programmes: r }, `Saved`);
  };
  const d = e =>
    e.map(e => L.jsx(af, { programme: e, onEdit: () => n(e), onConfirm: () => u(e.id) }, e.id));
  return L.jsxs(`section`, {
    className: `grid gap-3`,
    'aria-label': l,
    children: [
      L.jsxs(`div`, {
        className: `flex min-h-7 items-center justify-between gap-3`,
        children: [
          L.jsx(`h2`, { className: `font-medium`, children: l }),
          L.jsx(tf, { of: e, machine: t, onAdd: r }),
        ],
      }),
      L.jsx(nf, { machine: t }),
      o.length > 0 &&
        L.jsx(`ul`, { className: `divide-y border-y`, 'aria-label': `Programmes`, children: d(o) }),
      s.length > 0 &&
        L.jsxs(L.Fragment, {
          children: [
            o.length > 0 &&
              L.jsx(`h3`, { className: `mt-3 text-sm font-medium`, children: `Drying` }),
            L.jsx(`ul`, {
              className: `divide-y border-y`,
              'aria-label': `Drying programmes`,
              children: d(s),
            }),
          ],
        }),
      c.length > 0 &&
        L.jsx(rf, {
          title: `Other programmes`,
          count: c.length,
          children: L.jsx(`ul`, { className: `divide-y border-t`, children: d(c) }),
        }),
      t.notes.length > 0 &&
        L.jsx(rf, {
          title: `From the manual`,
          children: L.jsx(`ul`, {
            className: `grid gap-2 pb-4 text-muted-foreground`,
            children: t.notes.map(e => L.jsx(`li`, { children: e.text }, e.text)),
          }),
        }),
      L.jsxs(x, {
        variant: `outline`,
        className: `justify-self-start`,
        onClick: () => n(null),
        children: [L.jsx(w, { name: `plus`, size: 18 }), `Add programme`],
      }),
    ],
  });
}
function tf({ of: e, machine: t, onAdd: n }) {
  const { s: r } = C();
  const i = A(t, void 0, e);
  return i
    ? L.jsx(x, {
        asChild: !0,
        variant: `ghost`,
        className: q,
        children: L.jsx(`a`, { href: i, target: `_blank`, rel: `noreferrer`, children: `Manual` }),
      })
    : t.manual || !y(r, `read`)
      ? null
      : L.jsx(x, { variant: `ghost`, className: q, onClick: n, children: `Add manual` });
}
function nf({ machine: { manual: e, model: t, programmes: n } }) {
  const r = n.filter(e => e.unsure.length).length;
  const i = [e && `From the manual`, r > 0 && `${r} to check`].filter(Boolean).join(`, `);
  return L.jsxs(L.Fragment, {
    children: [
      i && L.jsx(`p`, { className: `-mt-2 text-sm text-muted-foreground`, children: i }),
      e?.other &&
        L.jsxs(`p`, {
          className: `flex items-center gap-3 text-sm`,
          children: [
            L.jsx(w, { name: `warn`, size: 18, stroke: `var(--warn)` }),
            `Manual does not mention `,
            t,
          ],
        }),
    ],
  });
}
var rf = ({ title: e, count: t, children: n }) =>
  L.jsxs(`details`, {
    className: `border-b text-sm`,
    children: [
      L.jsxs(`summary`, {
        className: `flex min-h-11 cursor-pointer items-center`,
        children: [
          e,
          t !== void 0 && L.jsx(`span`, { className: `ml-2 text-muted-foreground`, children: t }),
        ],
      }),
      n,
    ],
  });
function af({ programme: e, onEdit: t, onConfirm: n }) {
  return L.jsxs(`li`, {
    className: `flex flex-wrap items-center gap-x-2 py-1.5`,
    children: [
      L.jsxs(`button`, {
        type: `button`,
        className: `group flex min-h-11 min-w-0 flex-1 items-center gap-4 text-left text-sm max-sm:basis-full`,
        onClick: t,
        children: [
          L.jsxs(`span`, {
            className: `min-w-0 flex-1`,
            children: [
              L.jsx(`span`, {
                className: `block underline-offset-4 group-hover:underline`,
                children: e.name,
              }),
              L.jsx(`span`, {
                className: `block text-[13px] text-muted-foreground`,
                children: ec(e),
              }),
            ],
          }),
          e.minutes && L.jsx(`span`, { className: `shrink-0`, children: ct(e.minutes) }),
        ],
      }),
      e.unsure.length > 0 &&
        L.jsxs(`span`, {
          className: `flex gap-2 max-sm:pb-1.5`,
          children: [
            L.jsxs(x, {
              variant: `outline`,
              'aria-label': `Change ${e.name}`,
              onClick: t,
              children: [L.jsx(w, { name: `edit`, size: 18 }), `Change`],
            }),
            L.jsxs(x, {
              variant: `outline`,
              'aria-label': `${e.name} is right`,
              onClick: n,
              children: [L.jsx(w, { name: `ok`, size: 18 }), `Right`],
            }),
          ],
        }),
    ],
  });
}
var of = [1, 2, 3, 4, 5, 6, 0];
var sf = (e, t) => new Date(2026, 0, 4 + e).toLocaleDateString(`en-GB`, { weekday: t });
function cf() {
  const { s: e, act: t } = C();
  const [n, r] = ur(e.settings.washDays, e =>
    t(`PATCH`, `/api/settings`, { washDays: e }, `Saved`),
  );
  const i = e => r(t => (t.includes(e) ? t.filter(t => t !== e) : [...t, e]));
  return L.jsxs(`section`, {
    className: `grid gap-3`,
    'aria-label': `Wash days`,
    children: [
      L.jsxs(`h2`, {
        className: `flex justify-between font-medium`,
        children: [
          `Wash days`,
          !n.length &&
            L.jsx(`span`, {
              className: `text-sm font-normal text-muted-foreground`,
              children: `Any day`,
            }),
        ],
      }),
      L.jsx(`div`, {
        className: `flex flex-wrap gap-1.5`,
        role: `group`,
        'aria-label': `Wash days`,
        children: of.map(e =>
          L.jsx(
            F,
            {
              isOn: n.includes(e),
              label: sf(e, `long`),
              onClick: () => i(e),
              children: sf(e, `short`),
            },
            e,
          ),
        ),
      }),
    ],
  });
}
function lf({ of: e }) {
  const { s: t } = C();
  const n = ce();
  const [r, i] = I.useState(null);
  {
    const t = e;
    I.useEffect(() => {
      t === `dryer` &&
        document.querySelector(`[aria-label="${Y.dryer}"]`)?.scrollIntoView({ block: `center` });
    }, [t]);
  }
  const a = [`machine`, `dryer`].filter(
    e => t[e]?.state === `ready` && (e === `machine` || t.settings.dryer),
  );
  return L.jsxs(T, {
    children: [
      L.jsx(uf, { isWide: n }),
      L.jsxs(`div`, {
        className: S(
          `grid items-start gap-8`,
          n && `grid-cols-[minmax(0,480px)_minmax(0,1fr)] gap-x-14`,
        ),
        children: [
          L.jsxs(`div`, {
            className: `grid gap-6`,
            children: [
              L.jsx(cl, { of: `machine`, onOpen: e => i({ of: `machine`, view: e }) }),
              L.jsx(dl, { onOpen: e => i({ of: `dryer`, view: e }) }),
              L.jsx(cf, {}),
            ],
          }),
          a.length > 0 &&
            L.jsx(`div`, {
              className: `grid min-w-0 gap-8`,
              children: a.map(e =>
                L.jsx(
                  ef,
                  {
                    of: e,
                    machine: t[e],
                    onEdit: t => i({ of: e, view: `edit`, programme: t }),
                    onAddManual: () => i({ of: e, view: `manual` }),
                  },
                  e,
                ),
              ),
            }),
        ],
      }),
      r && L.jsx(df, { open: r, setOpen: i }),
    ],
  });
}
function uf({ isWide: e }) {
  const t = L.jsxs(L.Fragment, {
    children: [
      L.jsx(x, {
        asChild: !0,
        variant: `ghost`,
        size: `icon`,
        className: `-ml-3 shrink-0`,
        children: L.jsx(`a`, {
          href: `#laundry`,
          'aria-label': `Laundry`,
          title: `Laundry`,
          children: L.jsx(w, { name: `back` }),
        }),
      }),
      L.jsx(`h1`, { className: `text-base font-medium`, children: `Machine` }),
    ],
  });
  return e
    ? L.jsx(`div`, { className: `mb-3 flex min-h-11 items-center`, children: t })
    : L.jsx(ot, { isAlone: !0, children: t });
}
function df({ open: e, setOpen: t }) {
  const { s: r } = C();
  const { of: i } = e;
  const a = r[i];
  const o = () => t(null);
  return e.view === `which`
    ? L.jsx(
        n,
        { title: Y[i], close: o, children: L.jsx(oc, { of: i, machine: a, onDone: o }) },
        `which`,
      )
    : a
      ? e.view === `manual`
        ? L.jsx(
            n,
            {
              title: `Manual`,
              close: o,
              children: L.jsx(rl, {
                of: i,
                machine: a,
                onDone: o,
                onChangeModel: () => t({ of: i, view: `which` }),
              }),
            },
            `manual`,
          )
        : L.jsx(
            ud,
            { of: i, machine: a, programme: e.programme, close: o },
            e.programme?.id ?? `new`,
          )
      : null;
}
var ep = 10;
var tp = e => ![`clean`, `hand`, `wipe`].includes(e.w.k);
function np() {
  const e = dr();
  const t = ei(e);
  const n = Math.max(e, t.now);
  const r = I.useMemo(() => ({ ...t, now: n }), [t, n]);
  const { due: i, neededAt: a } = I.useMemo(() => {
    const e = ne(r, ep);
    const t = e.flatMap(e => e.reserve.map(t => [t, e.plan.at]));
    return { due: un(r, e), neededAt: new Map(t.reverse()) };
  }, [r]);
  const o = I.useMemo(() => on(r, i), [r, i]);
  const s = I.useMemo(() => ln(r, n), [r, n]);
  const c = I.useMemo(() => sn(r), [r]);
  const l = s.filter(e => e.k === `washing` && tp(e)).map(e => rn(e, r));
  return {
    state: r,
    loads: o,
    worn: c,
    neededAt: a,
    entries: er(s, o),
    machineFreeAt: l.length ? Math.max(...l) : void 0,
  };
}
var rp = 6;
function ip({ items: e, describe: t }) {
  const [n, r] = I.useState(!1);
  const i = n ? e : e.slice(0, rp);
  return L.jsxs(`section`, {
    'aria-label': `Worn, not in the laundry`,
    children: [
      L.jsx(`h2`, {
        className: `mb-3 text-base font-medium`,
        children: `Worn, not in the laundry`,
      }),
      L.jsx(E, {
        className: `grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-4 lg:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]`,
        children: i.map(e => L.jsx(ap, { item: e, note: t(e) }, e.id)),
      }),
      e.length > rp &&
        !n &&
        L.jsx(x, {
          variant: `outline`,
          className: `mt-5`,
          onClick: () => r(!0),
          children: `Show all`,
        }),
    ],
  });
}
var ap = ({ item: e, note: t }) =>
  L.jsxs(`li`, {
    className: `min-w-0 text-[13px] leading-[18px]`,
    children: [
      L.jsxs(`a`, {
        href: `#item-${encodeURIComponent(e.id)}`,
        className: `block press-picture no-underline`,
        children: [
          L.jsx(`span`, {
            ...at(e.id),
            className: `mb-2 block h-32 bg-tile p-2.5 lg:h-[150px]`,
            children: L.jsx(k, {
              item: e,
              width: 480,
              alt: ``,
              className: `size-full object-contain [&.photo]:object-cover`,
            }),
          }),
          L.jsx(`span`, { className: `block truncate lg:text-sm`, children: e.name }),
        ],
      }),
      L.jsx(`span`, { className: `mb-2 block truncate text-muted-foreground`, children: t }),
      L.jsx(ti, { item: e, size: `default`, className: `w-full px-0!` }),
    ],
  });
function op({ id: e }) {
  return e === `settings` || e === `machine`
    ? L.jsx(lf, {})
    : e === `dryer`
      ? L.jsx(lf, { of: `dryer` })
      : L.jsx(cp, { first: e }, e);
}
function sp(e, { state: t, neededAt: n }) {
  const r = n.get(e.id);
  return r === void 0 ? (e.wears > 0 ? `Worn ${e.wears}×` : de(e, t.settings)) : `Needed ${st(r)}`;
}
function cp({ first: e }) {
  const t = ce();
  const n = np();
  const [r, i] = I.useState(e || null);
  const [a, o] = I.useState(!1);
  const { state: s, entries: c, worn: l } = n;
  const u = (function (e, t) {
    if (t !== ``) {
      return e.find(e => e.id === t) ?? e[0];
    }
  })(c, r);
  const d = e =>
    L.jsx(ao, { entry: e, laundry: n, onDone: () => i(null), onEmptied: () => i(e.id) });
  return L.jsxs(T, {
    children: [
      L.jsxs(`div`, {
        className: t && u ? lt : ``,
        children: [
          L.jsx(lo, { laundry: n, isWide: t, onAdd: () => o(!0) }),
          L.jsxs(`div`, {
            className: `grid min-w-0 gap-8`,
            children: [
              !c.length && !l.length && L.jsx(lp, { state: s }),
              c.length > 0 &&
                L.jsx(rs, {
                  entries: c,
                  open: u,
                  state: s,
                  isWide: t,
                  onChoose: i,
                  renderDetails: d,
                }),
              l.length > 0 && L.jsx(ip, { items: l, describe: e => sp(e, n) }),
            ],
          }),
          t &&
            u &&
            L.jsxs(`section`, {
              className: S(
                `sticky top-16 col-start-2 row-start-1 row-span-2 -my-1 max-h-[calc(100dvh-4rem)] -mr-3 overflow-y-auto py-1 pr-3 [scrollbar-width:none]`,
                `grid gap-3`,
              ),
              'aria-label': u.name,
              children: [
                L.jsx(`h2`, {
                  className: `flex min-h-11 items-center text-lg font-medium`,
                  children: u.name,
                }),
                d(u),
              ],
            }),
        ],
      }),
      a &&
        L.jsx(ri, {
          state: s,
          describe: e => (n.neededAt.has(e.id) ? sp(e, n) : de(e, s.settings)),
          close: () => o(!1),
        }),
    ],
  });
}
function lp({ state: e }) {
  const t = e.items.length > 0;
  return L.jsx(ut, {
    title: t ? `All clean` : `No clothes yet`,
    drawing: t ? `folded` : `empty`,
    children:
      !t &&
      L.jsx(x, {
        asChild: !0,
        children: L.jsxs(`a`, {
          href: `#add`,
          children: [L.jsx(w, { name: `plus` }), `Add clothes`],
        }),
      }),
  });
}

export { op as LaundryScreen };
