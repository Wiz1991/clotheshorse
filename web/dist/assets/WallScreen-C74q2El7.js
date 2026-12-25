import { t as rr } from './CareSign-DLV_9MGT.js';
import { t as cr } from './checkbox-294Kpm8B.js';
import { a as or, r as sr } from './control-classes-DDazjIby.js';
import { t as A } from './GarmentPicture-DW-3Njxq.js';
import { t as ir } from './GarmentStrip-BlHNe66j.js';
import { t as tr } from './home-outfit-BKHCSElg.js';
import {
  dr as _,
  Ft as a,
  hr as ae,
  mi as b,
  wr as C,
  Ht as c,
  rr as ce,
  Mt as d,
  yn as de,
  Yn as ee,
  zt as et,
  Pt as f,
  Wt as g,
  Vt as h,
  Fn as i,
  h as ie,
  In as l,
  sr as le,
  Ut as m,
  B as n,
  ft as ne,
  Gn as o,
  jt as oe,
  Rt as p,
  Bt as r,
  gi as re,
  ut as S,
  Gt as s,
  o as se,
  At as t,
  fi as te,
  Jn as u,
  wt as ue,
  g as v,
  pr as x,
  jr as y,
} from './index-BPINVgin.js';
import { r as cn, s as ln, a as sn, o as T, t as un } from './loads-BwQdjKnM.js';
import { t as ar } from './MachineSettings-DMnQwBH2.js';
import { a as lr } from './plan-words-DChp50la.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { i as D, c as dn, a as E, n as er, s as k, r as O } from './run-text-DAbXdQX9.js';
import { t as nr } from './SegmentedControl-9NDyjg3V.js';
import {
  t as an,
  f as at,
  i as ct,
  n as dt,
  o as en,
  d as it,
  l as lt,
  r as nn,
  a as nt,
  v as on,
  g as ot,
  s as rn,
  c as rt,
  h as st,
  p as tn,
  _ as tt,
  m as ut,
  u as w,
} from './use-suggestion-CYgg3qJe.js';

var j = e(re(), 1);
var M = te();
var N = 3;
var P = ({ items: e, className: t }) =>
  M.jsxs(`span`, {
    className: `flex min-w-0 gap-1 overflow-hidden`,
    children: [
      e.slice(0, N).map(e =>
        M.jsx(
          `span`,
          {
            className: b(`block min-w-0 bg-tile p-1`, t),
            title: e.name,
            children: M.jsx(A, { item: e, width: 240, className: `size-full object-contain` }),
          },
          e.id,
        ),
      ),
      e.length > N &&
        M.jsxs(`span`, {
          className: `grid w-9 shrink-0 place-items-center text-lg`,
          children: [`+`, e.length - N],
        }),
    ],
  });
function ur({ wash: e, firstClassName: t }) {
  const [n, ...i] = r(e);
  const a = i.length > 2 ? i.pop() : void 0;
  return M.jsxs(M.Fragment, {
    children: [
      M.jsx(`span`, { className: b(`block`, t), children: n }),
      i.length > 0 && M.jsx(`span`, { className: `block`, children: i.join(`, `) }),
      a && M.jsx(`span`, { className: `block`, children: a }),
      e.none &&
        M.jsx(`span`, { className: `block text-base text-warn sm:text-xl`, children: e.none }),
    ],
  });
}
function dr(e, { coming: t }) {
  const n = j.useMemo(() => cn(e), [e]);
  const r = j.useMemo(() => un(e, t), [e, t]);
  return { runs: n, due: r, loads: j.useMemo(() => sn(e, r), [e, r]) };
}
var ei = (e, t) => (e.w.k === `clean` ? i(e.items, t.now, t.settings) : d(er(e, t)));
var ti = `text-base sm:h-20 sm:gap-3 sm:text-2xl sm:pointer-fine:h-20 sm:[&_svg]:size-6.5!`;
var F = `h-14 flex-1 ${ti}`;
var I = `h-14 ${ti}`;
var L = `max-sm:px-3 sm:h-14 sm:px-6 sm:text-base sm:pointer-fine:h-14 [&_svg]:size-5!`;
var R = `text-muted-foreground`;
var z = `text-2xl font-medium sm:text-4xl sm:leading-[42px]`;
var B = e => (e ? `grid gap-3.5` : `flex items-center gap-x-5 gap-y-3 max-sm:flex-wrap`);
var ni = e => b(I, e ? `w-full` : `ml-auto shrink-0`);
function ri({ wall: e, isBeside: t }) {
  const { state: n, suggestion: r } = e;
  const { runs: i, loads: a } = dr(n, r);
  const o = a.reduce((e, t) => e + t.w.items.length, 0);
  return M.jsxs(`section`, {
    'aria-label': `Laundry`,
    className: `shrink-0`,
    children: [
      M.jsxs(`button`, {
        type: `button`,
        'aria-expanded': e.open?.kind === `laundry`,
        onClick: () => e.toggle(`laundry`),
        className: `flex h-14 w-full items-center justify-between border-t text-lg sm:h-16 sm:text-2xl`,
        children: [
          M.jsxs(`span`, {
            children: [
              `Laundry`,
              o > 0 && M.jsxs(`span`, { className: `text-muted-foreground`, children: [` `, o] }),
            ],
          }),
          M.jsx(C, { name: `next`, size: 26 }),
        ],
      }),
      M.jsx(ii, { runs: i, next: a[0], state: n, isBeside: t }),
    ],
  });
}
function ii({ runs: e, next: n, state: r, isBeside: i }) {
  const { act: a } = S();
  const { putInLaundry: o } = O();
  const s = e.find(({ full: e }) => e) ?? e.find(({ k: e }) => e === `washing`);
  if (s?.full) {
    return M.jsx(oi, { run: s, isBeside: i });
  }
  if (s) {
    const e = s.w.k === `clean`;
    return M.jsx(ai, {
      isBeside: i,
      title: M.jsxs(M.Fragment, { children: [s.name, `, `, e ? `at the cleaner` : `ready`] }),
      items: s.items,
      action: { icon: `undo`, word: `Undo`, onClick: () => o(s.items, `In laundry`) },
      children: M.jsx(`span`, {
        className: b(
          `block font-medium tabular-nums`,
          e ? z : `text-5xl sm:text-7xl sm:leading-20`,
        ),
        children: ei(s, r),
      }),
    });
  }
  if (n) {
    const e = n.w;
    const r = E(e.k);
    return M.jsx(ai, {
      isBeside: i,
      title: M.jsxs(M.Fragment, { children: [e.name, n.due && ` by ${t(n.due.by)}`] }),
      items: e.items,
      action: { icon: D(e.k), word: r, label: `${r}, ${e.name}`, onClick: () => T(a, e) },
      children: M.jsx(ur, { wash: e, firstClassName: z }),
    });
  }
  return M.jsx(`p`, { className: b(z, `pt-2 pb-5`), children: `All clean` });
}
var ai = ({ isBeside: e, title: t, items: n, action: r, children: i }) =>
  M.jsxs(`div`, {
    className: B(e),
    children: [
      M.jsxs(`p`, {
        className: b(
          `min-w-0 text-lg leading-snug sm:text-[26px] sm:leading-[34px]`,
          !e && `flex-1 max-sm:basis-full`,
        ),
        children: [
          M.jsx(`span`, {
            className: b(`text-base sm:text-[22px] sm:leading-[30px]`, R),
            children: t,
          }),
          i,
        ],
      }),
      M.jsx(P, { items: n, className: `h-28 w-[102px]` }),
      M.jsxs(y, {
        variant: `outline`,
        className: ni(e),
        'aria-label': r.label,
        onClick: r.onClick,
        children: [M.jsx(C, { name: r.icon }), r.word],
      }),
    ],
  });
function oi({ run: e, isBeside: t }) {
  const { emptyMachine: n } = O();
  const { tumble: r, hang: i, flat: a } = e.w;
  return M.jsxs(`div`, {
    className: b(`rounded-md bg-foreground p-4 text-background`, B(t)),
    children: [
      M.jsxs(`p`, { className: b(z, !t && `flex-1`), children: [e.name, ` finished`] }),
      r.map((e, t) => M.jsx(V, { title: m(e), items: e.items }, t)),
      i.length > 0 && M.jsx(V, { title: `Hang`, items: i }),
      a.length > 0 && M.jsx(V, { title: `Lay flat`, items: a }),
      M.jsxs(y, {
        variant: `secondary`,
        className: b(ni(t), `bg-background text-foreground hover:bg-background/90`),
        onClick: () => n(e.id),
        children: [M.jsx(C, { name: `ok` }), `Emptied`],
      }),
    ],
  });
}
var V = ({ title: e, items: t }) =>
  M.jsxs(`div`, {
    className: `min-w-0 text-base sm:text-[22px] sm:leading-7`,
    children: [
      M.jsx(`p`, { className: `mb-1.5`, children: k(e) }),
      M.jsx(P, { items: t, className: `h-[88px] w-[72px]` }),
    ],
  });
var H = 6e4;
var si = 20;
var ci = () => H - (Date.now() % H) + si;
function li() {
  const [e, t] = j.useState(Date.now);
  return (
    j.useEffect(() => {
      let e = 0;
      const n = () => {
        t(Date.now()), (e = window.setTimeout(n, ci()));
      };
      e = window.setTimeout(n, ci());
      const r = () => {
        document.hidden || t(Date.now());
      };
      return (
        document.addEventListener(`visibilitychange`, r),
        () => {
          clearTimeout(e), document.removeEventListener(`visibilitychange`, r);
        }
      );
    }, []),
    e
  );
}
var ui = [
  [0, 0],
  [3, 1],
  [5, 4],
  [2, 5],
  [-2, 4],
  [-5, 2],
  [-4, -2],
  [-1, -5],
  [3, -4],
  [5, -1],
];
function di(e) {
  const [t, n] = ui[Math.floor(e / (3 * H)) % ui.length];
  return { transform: `translate(${t}px, ${n}px)` };
}
function ea({ state: e, onWake: t }) {
  const n = e.forecast && v(e.forecast, e.now);
  return M.jsx(`button`, {
    type: `button`,
    'aria-label': `${d(e.now)}. Wake the screen`,
    onClick: t,
    className: `fixed inset-0 z-[70] grid size-full animate-fade [animation-duration:1s]! cursor-default place-items-center bg-black text-neutral-500`,
    children: M.jsxs(`span`, {
      className: `grid justify-items-center gap-6`,
      style: di(e.now),
      children: [
        M.jsx(`span`, {
          className: `text-[min(26vw,38vh)] leading-none tabular-nums`,
          children: d(e.now),
        }),
        n &&
          M.jsxs(`span`, {
            className: `text-2xl sm:text-[32px]`,
            children: [n.temperature, `, `, n.word.toLowerCase()],
          }),
      ],
    }),
  });
}
function ta() {
  j.useEffect(() => {
    let e = null;
    let t = !1;
    const n = async () => {
      if (!(t || document.hidden || (e && !e.released))) {
        try {
          const n = await navigator.wakeLock?.request(`screen`);
          t ? n?.release() : (e = n ?? null);
        } catch {}
      }
    };
    return (
      n(),
      document.addEventListener(`visibilitychange`, n),
      document.addEventListener(`pointerdown`, n),
      () => {
        (t = !0),
          document.removeEventListener(`visibilitychange`, n),
          document.removeEventListener(`pointerdown`, n),
          e?.release().catch(() => {});
      }
    );
  }, []);
}
var na = () =>
  matchMedia(`(display-mode: standalone), (display-mode: fullscreen)`).matches ||
  !!navigator.standalone;
function ra() {
  const e = document.documentElement;
  try {
    const t = e.requestFullscreen ?? e.webkitRequestFullscreen;
    Promise.resolve(t?.call(e, { navigationUI: `hide` })).catch(() => {});
  } catch {}
}
function ia() {
  j.useEffect(() => {
    if (na()) {
      return;
    }
    const e = document;
    const t = n => {
      n.target.closest?.(`a`) ||
        (document.removeEventListener(`click`, t),
        !e.fullscreenElement && !e.webkitFullscreenElement && ra());
    };
    return (
      document.addEventListener(`click`, t),
      () => {
        document.removeEventListener(`click`, t),
          document.fullscreenElement && document.exitFullscreen?.().catch(() => {});
      }
    );
  }, []);
}
var aa = e =>
  [...e.querySelectorAll(`script[type=module][src]`)]
    .map(e => e.getAttribute(`src`))
    .find(e => /\/assets\//.test(e));
async function oa() {
  const e = await fetch(`/`, { cache: `no-store` });
  if (e.ok) {
    return aa(new DOMParser().parseFromString(await e.text(), `text/html`));
  }
}
function sa(e) {
  j.useEffect(() => {
    const t = aa(document);
    if (!t) {
      return;
    }
    const n = setInterval(async () => {
      if (e() && !document.hidden) {
        try {
          const e = await oa();
          e && e !== t && location.reload();
        } catch {}
      }
    }, 15 * H);
    return () => clearInterval(n);
  }, []);
}
var ca = 2 * H;
var la = 5 * H;
function ua() {
  const [e] = performance.getEntriesByType(`navigation`);
  return e?.type === `reload` ? 0 : Date.now();
}
function da(e) {
  j.useEffect(() => {
    const { dataset: t } = document.documentElement;
    if (e && !t.theme) {
      return (
        (t.theme = `dark`),
        () => {
          delete t.theme;
        }
      );
    }
  }, [e]);
}
function eo({ now: e, minute: t, startOver: n }) {
  const [r, i] = j.useState(ua);
  const [a, o] = j.useState(!1);
  const s = j.useRef(0);
  const c = new Date(e).getHours();
  const l = c >= 22 || c < 6;
  const d = Date.now() - r > ca;
  const f = a || (l && d);
  da(l),
    j.useEffect(() => {
      if (f) {
        return;
      }
      const e = () => {
        (s.current = Date.now()), l && i(Date.now());
      };
      return (
        document.addEventListener(`pointerdown`, e),
        document.addEventListener(`keydown`, e),
        () => {
          document.removeEventListener(`pointerdown`, e),
            document.removeEventListener(`keydown`, e);
        }
      );
    }, [l, f]);
  const [, p] = j.useState(0);
  return (
    j.useEffect(() => {
      if (!l || f) {
        return;
      }
      const e = setTimeout(() => p(e => e + 1), ca + 500);
      return () => clearTimeout(e);
    }, [r, l, f]),
    j.useEffect(() => {
      f && (n(), scrollTo(0, 0));
    }, [f]),
    j.useEffect(() => {
      Date.now() - s.current > la && n();
    }, [t]),
    j.useEffect(n, [u(e)]),
    {
      isLate: l,
      isBlack: f,
      darken: () => o(!0),
      wake: () => {
        (s.current = Date.now()), o(!1), i(Date.now());
      },
      isQuietFor: e => Date.now() - s.current > e,
    }
  );
}
var to = () => ({
  isFit: innerWidth >= 640 && innerHeight >= 600,
  isLandscape: innerWidth > innerHeight,
});
function no() {
  const [e, t] = j.useState(to);
  return (
    j.useEffect(() => {
      const e = () =>
        t(e => {
          const t = to();
          return t.isFit === e.isFit && t.isLandscape === e.isLandscape ? e : t;
        });
      return (addEventListener(`resize`, e), () => removeEventListener(`resize`, e));
    }, []),
    e
  );
}
var ro = e => !!e;
function io(e, t, n) {
  const r = (function (e) {
    const t = e.day.filter(t => u(t.at) === u(e.now));
    return {
      today: t,
      current: t.findLast(e => !e.end && !e.home),
      toPutAway: t.findLast(t => t.end && !t.home && ot(t, e.day).length),
    };
  })(e);
  const { current: i } = r;
  const a = i ? null : ln(e);
  const o = tr(e);
  const s = rn(e, t, i);
  const c = nt(e, t, s, i);
  const d = en(e, i);
  const f = (function (e, t, n) {
    return e ? `away` : t ? `wearing` : n === `home` ? `home` : `choosing`;
  })(!!a, !!i && c.key === d, c.key);
  const p = f === `choosing` ? t.outfit : null;
  const m = f === `wearing` ? i.ids.map(n).filter(ro) : f === `home` ? o.items : p ? de(p) : [];
  const h = Object.fromEntries(m.map(e => [_(e), e]));
  const g = f === `choosing` && !p ? ut(e, t, t => l(t, e.now)) : null;
  return {
    mode: f,
    outings: r,
    trip: a,
    home: o,
    tabs: s,
    tab: c,
    nowKey: d,
    suggested: p,
    items: m,
    outfit: h,
    obstacle: g,
    needsWash: p ? t.needs.some(e => e.status === `basket`) : !!g?.toWash?.length,
    isOffAtHome: e => !i && (!o.on?.ids.includes(e.id) || !!o.on.did[e.id]),
  };
}
function ao() {
  const { s: e, act: t, say: n, byId: r, offline: i } = S();
  const a = li();
  const o = j.useMemo(() => ({ ...e, now: Math.max(e.now, a) }), [e, a]);
  const s = ct(o);
  const [c, l] = j.useState(null);
  const u = io(o, s, r);
  const d = () => l(null);
  const f = async () => {
    const { session: e, context: n, planned: r } = s;
    const i = { ids: u.items.map(e => e.id), occ: n.occ, ...(r && { planId: r.plan.id }) };
    (await t(`POST`, `/api/wear`, i, `Wearing`)) && (d(), w(e));
  };
  const p = (e, n) => {
    const { occ: i, planId: a } = u.outings.current;
    const o = { ...u.outfit, [e]: n ? r(n) : void 0 };
    const s = de(o).map(e => e.id);
    return t(
      `POST`,
      `/api/wear`,
      { ids: s, occ: i, change: !0, ...(a && { planId: a }) },
      `Changed`,
    );
  };
  return {
    state: o,
    savedAt: e.now,
    minute: a,
    isOffline: i,
    isTablet: o.role === `tablet`,
    suggestion: s,
    view: u,
    open: c,
    setOpen: l,
    close: d,
    toggle: e => l(c?.kind === e ? null : { kind: e }),
    startOver: () => {
      d(), lt({ occ: null, planId: null, home: !1 });
    },
    wear: f,
    pickPiece: (e, t) => {
      d(), t !== (u.outfit[e]?.id ?? null) && (u.mode === `wearing` ? p(e, t) : nn(s, e, t));
    },
    showAnother: () => {
      s.outfit && an(s.outfit);
      const e = dt(s);
      e && n(e);
    },
    stopWearing: () => t(`POST`, `/api/wear/cancel`, void 0, `Cancelled`),
    sendToLaundry: e => {
      const n = u.home.on.id;
      return t(`POST`, `/api/piece`, { id: e.id, to: `basket`, outing: n }, `In laundry`);
    },
  };
}
var oo = e =>
  new Date(e)
    .toLocaleDateString(`en-GB`, { weekday: `short`, day: `numeric`, month: `short` })
    .replace(`,`, ``);
function so({ wall: e = [] }) {
  return e.length > 1 ? e.find(e => e.on)?.name : void 0;
}
function co({ wall: e, isFit: t, isBeside: n }) {
  const { state: r } = e;
  const i = so(r);
  const a = !e.isTablet && M.jsx(uo, {});
  return M.jsxs(`header`, {
    className: b(`flex shrink-0 justify-between gap-4`, n ? `flex-col gap-y-4` : `items-start`),
    children: [
      M.jsxs(`div`, {
        children: [
          M.jsxs(`div`, {
            className: `flex items-start justify-between gap-2`,
            children: [M.jsx(lo, { now: r.now, onOpen: () => e.toggle(`tablet`) }), n && a],
          }),
          M.jsxs(`p`, {
            className: b(`mt-1 text-base sm:text-2xl`, R),
            children: [oo(r.now), i && `, ${i}`],
          }),
        ],
      }),
      M.jsxs(`div`, {
        className: `flex gap-3`,
        children: [
          r.forecast &&
            M.jsx(es, { weather: v(r.forecast, r.now), iconSize: t ? 40 : 26, isBeside: n }),
          !n && a,
        ],
      }),
      e.isOffline &&
        M.jsxs(`p`, {
          className: `text-base sm:text-2xl`,
          role: `status`,
          children: [`Offline since `, d(e.savedAt)],
        }),
    ],
  });
}
var lo = ({ now: e, onOpen: t }) =>
  M.jsx(`button`, {
    type: `button`,
    className: `min-h-11 cursor-default text-5xl leading-none font-medium tracking-tight tabular-nums select-none [-webkit-touch-callout:none] sm:text-[88px] sm:leading-20`,
    'aria-label': `${d(e)}. This tablet`,
    onClick: t,
    children: d(e),
  });
var uo = () =>
  M.jsx(y, {
    asChild: !0,
    variant: `ghost`,
    size: `icon`,
    className: `-mr-2 sm:size-14 sm:pointer-fine:size-14 [&_svg]:size-6!`,
    title: `Close`,
    children: M.jsx(`a`, {
      href: `#today`,
      'aria-label': `Close`,
      children: M.jsx(C, { name: `close` }),
    }),
  });
function es({ weather: e, iconSize: t, isBeside: n }) {
  const r = e.range && `${e.range.low} to ${e.range.high}`;
  return M.jsxs(`div`, {
    className: n ? `w-full` : `text-right`,
    children: [
      M.jsxs(`p`, {
        className: b(
          `flex items-center gap-3 text-2xl leading-tight font-medium tabular-nums sm:text-4xl`,
          !n && `justify-end`,
        ),
        children: [
          M.jsx(ie, { sky: e.sky, size: t }),
          e.temperature,
          n && M.jsx(`span`, { className: `ml-auto text-2xl font-normal`, children: r }),
        ],
      }),
      !n && M.jsx(`p`, { className: `text-2xl max-sm:hidden`, children: r }),
      M.jsx(`p`, { className: b(`text-sm sm:text-2xl`, R), children: e.word }),
    ],
  });
}
var U = ({ title: e, tools: t, close: n, children: r }) =>
  M.jsxs(`div`, {
    role: `dialog`,
    'aria-label': e,
    className: `flex min-h-0 flex-1 animate-fade flex-col gap-4`,
    children: [
      M.jsxs(`div`, {
        className: `flex min-h-14 shrink-0 items-center justify-between gap-3 max-sm:flex-wrap`,
        children: [
          M.jsx(`h1`, { className: `text-xl font-medium sm:text-[28px]`, children: e }),
          M.jsxs(`div`, {
            className: `flex gap-2`,
            children: [
              t,
              M.jsx(y, {
                variant: `outline`,
                className: `h-14 w-18 shrink-0 [&_svg]:size-7!`,
                'aria-label': `Close`,
                title: `Close`,
                onClick: n,
                children: M.jsx(C, { name: `close` }),
              }),
            ],
          }),
        ],
      }),
      r,
    ],
  });
var W = ({ title: e, drawing: t, children: n }) =>
  M.jsxs(`div`, {
    className: `grid flex-1 content-center justify-items-center gap-4 py-6 text-center`,
    children: [
      M.jsx(ae, { name: t, className: `max-h-[38vh] w-auto` }),
      M.jsx(`h2`, { className: `text-2xl font-medium`, children: e }),
      n,
    ],
  });
var ts = [``, `col-span-6`, `col-span-3`, `col-span-2`];
var G = (e, t) =>
  `max-sm:col-span-3! ${(function (e, t) {
    return e < 4 ? ts[e] : e === 4 || (e === 5 && t > 2) ? `col-span-3` : `col-span-2`;
  })(e, t)}`;
var K = ({ isFit: e, isLong: t, children: n }) =>
  M.jsx(`div`, {
    className: b(
      `grid grid-cols-6 gap-x-2 gap-y-3`,
      e && [
        `min-h-0 flex-1`,
        t
          ? `auto-rows-[minmax(14rem,1fr)] overflow-y-auto [scrollbar-width:thin]`
          : `auto-rows-[minmax(0,1fr)]`,
      ],
    ),
    children: n,
  });
var ns = `flex min-h-0 min-w-0 flex-col text-left`;
function q({ span: e, isFit: t, isPressed: n, label: r, onTap: i, children: a, ...o }) {
  const s = b(ns, t && `flex-1`);
  const c = M.jsx(rs, { isFit: t, ...o });
  return M.jsxs(`div`, {
    className: b(ns, e),
    children: [
      i
        ? M.jsx(`button`, {
            type: `button`,
            className: s,
            'aria-label': r,
            'aria-pressed': n,
            onClick: i,
            children: c,
          })
        : M.jsx(`div`, { className: s, children: c }),
      a,
    ],
  });
}
var rs = ({ item: e, isFit: t, isFaded: n, note: r, footer: i }) =>
  M.jsxs(M.Fragment, {
    children: [
      M.jsx(`span`, {
        className: b(`relative block w-full bg-tile`, t ? `min-h-0 flex-1` : `aspect-[4/5]`),
        children: M.jsx(A, {
          item: e,
          width: t ? 900 : 480,
          alt: ``,
          isEager: !0,
          className: b(
            `absolute inset-0 size-full object-contain p-2.5 transition-opacity`,
            n && `opacity-40`,
          ),
        }),
      }),
      M.jsxs(`span`, {
        className: `block w-full shrink-0 truncate pt-1.5 text-sm sm:text-xl sm:leading-[26px]`,
        children: [
          e.name,
          r && M.jsxs(`span`, { className: `text-muted-foreground`, children: [` `, r] }),
        ],
      }),
      i,
    ],
  });
var is = 6;
function as({ items: e, isFit: t, describe: n, onPick: r }) {
  const i = Math.min(e.length, is);
  return M.jsx(K, {
    isFit: t,
    isLong: e.length > is,
    children: e.map((e, a) =>
      M.jsx(
        q,
        {
          item: e,
          isFit: t,
          span: G(i, a),
          note: n(e),
          label: `Wear ${e.name}`,
          onTap: () => r(e),
        },
        e.id,
      ),
    ),
  });
}
var os = ({ onClick: e }) =>
  M.jsx(y, { variant: `outline`, className: L, onClick: e, children: `Take off` });
function ss({ wall: e, place: t, isFit: n }) {
  const { s: r } = S();
  const { suggestion: i, view: a, close: o, pickPiece: s } = e;
  const c = a.suggested ?? a.outfit;
  const l = a.mode === `wearing` ? a.outings.current.occ : void 0;
  const u = j.useMemo(() => (l ? { ...i.context, occ: l, at: void 0 } : i.context), [i.context, l]);
  const { ready: d } = at(t, c, u, i.items);
  const p = c[t];
  const m = d.filter(e => e.id !== p?.id);
  const h = e => {
    const t = l ? void 0 : i.kept.get(e.id);
    return t ? `Planned ${ue(t.at)}` : f(e, r);
  };
  const g = !!p && it.includes(t);
  return M.jsx(U, {
    title: le[t],
    tools: g && M.jsx(os, { onClick: () => s(t, null) }),
    close: o,
    children: m.length
      ? M.jsx(as, { items: m, isFit: n, describe: h, onPick: e => s(t, e.id) })
      : M.jsx(W, { title: `Nothing here`, drawing: `empty` }),
  });
}
function cs({ current: e, isFit: t, close: n }) {
  const { s: r } = S();
  const { ready: i, pick: a, takeOff: o } = tn(e, n);
  const s = i.filter(t => t.id !== e?.id);
  return M.jsx(U, {
    title: e ? le[_(e)] : `Add`,
    tools: o && M.jsx(os, { onClick: o }),
    close: n,
    children: s.length
      ? M.jsx(as, { items: s, isFit: t, describe: e => f(e, r), onPick: a })
      : M.jsx(W, { title: `Nothing here`, drawing: `empty` }),
  });
}
function ls({ outing: e, isFit: t, close: n, onSaved: r }) {
  const {
    items: i,
    getDestination: a,
    choose: o,
    feeling: s,
    toggleFeeling: c,
    save: l,
    isBusy: u,
  } = tt(e, () => {
    n(), r();
  });
  return M.jsxs(U, {
    title: e.end ? ee[e.occ].label : `Back home`,
    tools: M.jsx(nr, {
      size: `big`,
      label: `Weather`,
      value: s,
      onChange: c,
      options: [
        [`cold`, `Too cold`],
        [`warm`, `Too warm`],
      ],
    }),
    close: n,
    children: [
      M.jsx(K, {
        isFit: t,
        children: i.map((e, n) => {
          const r = a(e) === `basket`;
          const s = ce(e) === `wardrobe`;
          return M.jsx(
            q,
            {
              item: e,
              isFit: t,
              span: G(i.length, n),
              label: `${e.name}: laundry`,
              isPressed: r,
              onTap: s ? void 0 : () => o(e, r ? `worn` : `basket`),
              footer: M.jsx(us, { isWashed: r, isFixed: s }),
            },
            e.id,
          );
        }),
      }),
      M.jsxs(y, {
        disabled: u,
        className: `${I} shrink-0`,
        onClick: l,
        children: [M.jsx(C, { name: `ok` }), `Done`],
      }),
    ],
  });
}
var us = ({ isWashed: e, isFixed: t }) =>
  M.jsxs(`span`, {
    className: b(
      `mt-1.5 flex h-13 w-full shrink-0 items-center justify-center gap-2.5 rounded-md text-base font-medium sm:text-xl`,
      (function (e, t) {
        return e ? `bg-foreground text-background` : t ? R : `border`;
      })(e, t),
    ),
    children: [M.jsx(C, { name: e ? `basket` : `wardrobe`, size: 22 }), e ? `Laundry` : `Keep`],
  });
var ds = e => e.map(e => e.name).join(`, `);
var J = ({ icon: e, title: t, note: n, children: r }) =>
  M.jsxs(`section`, {
    className: `grid gap-3 border-t pt-4`,
    children: [
      M.jsxs(`h3`, {
        className: `flex items-center gap-2 text-lg font-medium`,
        children: [
          e === `iron`
            ? M.jsx(rr, { name: `iron`, className: `h-5 w-6` })
            : M.jsx(C, { name: e, size: 22 }),
          t,
          n &&
            M.jsx(`span`, {
              className: `ml-auto text-base font-normal text-muted-foreground`,
              children: n,
            }),
        ],
      }),
      r,
    ],
  });
var Y = ({ sign: e, title: t, detail: n, isUnsure: r, items: i }) =>
  M.jsxs(`div`, {
    className: `flex flex-wrap items-center gap-x-4 gap-y-2`,
    children: [
      e && M.jsx(rr, { name: e, className: `h-8 w-10` }),
      M.jsxs(`p`, {
        className: `min-w-32 flex-1 text-lg`,
        children: [
          M.jsx(`span`, { className: e ? `font-medium` : ``, children: t }),
          n && `, ${k(n)}`,
          r && M.jsx(`span`, { className: `text-warn`, children: `, check` }),
          M.jsx(`span`, { className: `block text-base text-muted-foreground`, children: ds(i) }),
        ],
      }),
      M.jsx(ir, { items: i, isBig: !0, max: 6 }),
    ],
  });
var X = ({ items: e, button: t, children: n }) =>
  M.jsxs(`div`, {
    className: `flex items-center gap-3 text-base`,
    children: [
      M.jsx(C, { name: `warn`, size: 22, stroke: `var(--warn)` }),
      M.jsxs(`p`, {
        className: `flex-1`,
        children: [
          n,
          e && M.jsx(`span`, { className: `block text-muted-foreground`, children: ds(e) }),
        ],
      }),
      t,
    ],
  });
function ec({ programme: e }, t, n) {
  if (e) {
    return [e.minutes && et(e.minutes), n > 1 && `${t + 1} of ${n}`].filter(Boolean).join(`, `);
  }
}
var tc = { 0: `noiron`, 1: `cool`, 2: `medium` };
function nc({ wash: e }) {
  if (e.k === `clean` || e.k === `wipe` || !e.items.length) {
    return null;
  }
  const { tumble: t, hang: n, flat: r } = e;
  const i = s(e.items);
  return M.jsxs(M.Fragment, {
    children: [
      M.jsxs(J, {
        icon: `dry`,
        title: `Dry`,
        children: [
          t.map((e, n) =>
            M.jsx(
              Y,
              {
                sign: e.heat > 1 ? `normal` : `low`,
                title: e.programme?.name ?? m(e),
                detail: ec(e, n, t.length),
                isUnsure: !!e.programme?.unsure.some(e => e !== `name`),
                items: e.items,
              },
              n,
            ),
          ),
          n.length > 0 && M.jsx(Y, { sign: `hang`, title: `Hang`, items: n }),
          r.length > 0 && M.jsx(Y, { sign: `flat`, title: `Lay flat`, items: r }),
        ],
      }),
      i.length > 0 &&
        M.jsx(J, {
          icon: `iron`,
          title: `Iron`,
          children: i.map(({ heat: e, items: t }) =>
            M.jsx(Y, { sign: tc[e], title: g[e], items: t }, e),
          ),
        }),
    ],
  });
}
var rc = e => String(Math.round(e * 10) / 10);
function ic({ kg: e, set: t }) {
  const n = t?.max;
  if (!n) {
    return;
  }
  const r = e > n + 0.01;
  return `${rc(e)} of ${rc(n)} kg${r ? `, too full` : ``}`;
}
function ac({ load: e, due: n, choice: r }) {
  const { wash: i, items: a, now: o, isIn: s, setIsIn: c, leaveOut: l } = r;
  const u = e => {
    if (i.because?.id === e.id) {
      return `Max ${i.temp}°`;
    }
    const r = n.get(e.id);
    return r ? `By ${t(r.by)}` : e.colour;
  };
  const d = e => {
    const t = n.get(e.id);
    return !!t && lr(t.by, o);
  };
  const f = e =>
    e.length < a.length &&
    M.jsx(y, { variant: `outline`, size: `lg`, onClick: () => l(e), children: `Leave out` });
  return M.jsxs(J, {
    icon: `basket`,
    title: i.k === `clean` ? `Drop off` : `Put in`,
    note: a.length > 0 ? ic(i) : void 0,
    children: [
      M.jsx(`ul`, {
        className: `grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 md:grid-cols-3`,
        children: e.items.map(e =>
          M.jsx(
            sc,
            { item: e, isIn: s(e), onChange: t => c(e, t), note: u(e), isUrgent: d(e) },
            e.id,
          ),
        ),
      }),
      i.dye.length > 0 && M.jsx(X, { items: i.dye, button: f(i.dye), children: `Colours may run` }),
      !!i.cls &&
        i.blind.length > 0 &&
        M.jsx(X, { items: i.blind, button: f(i.blind), children: `No care label` }),
    ],
  });
}
var oc = `absolute! top-1.5 left-1.5 border-neutral-500! bg-white! data-[state=checked]:border-neutral-900! data-[state=checked]:bg-neutral-900! data-[state=checked]:text-white!`;
var sc = ({ item: e, isIn: t, onChange: n, note: r, isUrgent: i }) =>
  M.jsxs(`li`, {
    className: `min-w-0`,
    children: [
      M.jsxs(`label`, {
        className: `block cursor-pointer`,
        children: [
          M.jsxs(`span`, {
            className: `relative block aspect-[4/5] bg-tile`,
            children: [
              M.jsx(A, {
                item: e,
                width: 240,
                alt: ``,
                isTile: !0,
                className: t ? void 0 : `opacity-40`,
              }),
              M.jsx(cr, { className: `${or} ${oc}`, checked: t, onCheckedChange: e => n(!!e) }),
            ],
          }),
          M.jsx(`span`, {
            className: `mt-1 block truncate text-base font-normal`,
            children: e.name,
          }),
        ],
      }),
      M.jsx(`span`, {
        className: b(`block truncate text-sm`, i ? `text-destructive` : `text-muted-foreground`),
        children: t ? r : `Stays`,
      }),
    ],
  });
function cc(e, t, n) {
  const { s: r, act: o } = S();
  const [s, c] = j.useState([]);
  const [l, u] = j.useState(!1);
  const d = Date.now();
  const f = e.items.filter(e => !s.includes(e.id));
  const p = s.length ? a(e, f, r.machine, r.settings) : e;
  const [m] = f.flatMap(e => t.get(e.id) ?? []).sort((e, t) => e.by - t.by);
  const h = f.map(e => ({ ...e, status: `washing`, washAt: d, washMin: p.set?.programme.minutes }));
  return {
    now: d,
    items: f,
    wash: p,
    firstDue: m,
    readyText: i(h, d, r.settings),
    isBusy: l,
    start: async () => {
      u(!0), (await T(o, p)) ? n() : u(!1);
    },
    isIn: e => !s.includes(e.id),
    setIsIn: (e, t) => c(t ? s.filter(t => t !== e.id) : [...s, e.id]),
    leaveOut: e => c([...s, ...e.map(e => e.id)]),
  };
}
function lc({ load: e, due: t, close: r }) {
  const i = cc(e, t, r);
  const { wash: a, items: o, firstDue: s } = i;
  return M.jsxs(n, {
    title: e.name,
    close: r,
    isWide: !0,
    children: [
      s &&
        M.jsx(`p`, {
          className: `-mt-4`,
          children: M.jsx(dn, { load: a, by: s.by, reason: s.for, isBig: !0 }),
        }),
      M.jsxs(`div`, {
        className: `grid content-start gap-5 md:grid-cols-2 md:gap-x-10`,
        children: [
          M.jsxs(`div`, {
            className: `grid content-start gap-5`,
            children: [
              M.jsx(ac, { load: e, due: t, choice: i }),
              o.length > 0 && M.jsx(uc, { choice: i }),
              M.jsx(dc, { wash: a }),
            ],
          }),
          M.jsxs(`div`, {
            className: `grid content-start gap-5`,
            children: [a.k !== `clean` && M.jsx(el, { wash: a }), M.jsx(nc, { wash: a })],
          }),
        ],
      }),
      M.jsx(tl, { choice: i }),
    ],
  });
}
function uc({ choice: { wash: e, items: t } }) {
  const n = e.tips.filter(e => e.ids);
  return n.length
    ? M.jsx(J, {
        icon: `hand`,
        title: `Prepare`,
        children: n.map(e =>
          M.jsx(Y, { title: e.text, items: t.filter(t => e.ids?.includes(t.id)) }, e.text),
        ),
      })
    : null;
}
function dc({ wash: e }) {
  const { s: t } = S();
  if (!e.detergent) {
    return null;
  }
  const n = e.set && t.machine?.drawer.main;
  const r = e.tips.filter(e => !e.ids).map(e => e.text);
  return M.jsx(J, {
    icon: `soap`,
    title: `Detergent`,
    note: n && `Drawer ${n}`,
    children: M.jsx(`p`, {
      className: `text-lg`,
      children: [e.detergent, ...r].map(e => M.jsx(`span`, { className: `block`, children: e }, e)),
    }),
  });
}
function el({ wash: e }) {
  const t = e.also ?? e.both;
  return M.jsxs(J, {
    icon: `washing`,
    title: `Select`,
    children: [
      M.jsx(ar, { load: e, isBig: !0 }),
      e.none && M.jsx(X, { children: e.none }),
      t &&
        M.jsxs(`p`, {
          className: `text-base text-muted-foreground`,
          children: [`Or `, h(t).join(`, `)],
        }),
      e.check && M.jsx(X, { children: `Check in the manual` }),
    ],
  });
}
var tl = ({ choice: { wash: e, items: t, readyText: n, isBusy: r, start: i } }) =>
  M.jsxs(`div`, {
    className: `${sr} flex-wrap`,
    children: [
      M.jsx(`p`, {
        className: `min-w-20 flex-1 text-base text-muted-foreground`,
        children: t.length > 0 && e.k !== `wipe` && n,
      }),
      M.jsxs(y, {
        size: `lg`,
        className: `h-14! px-6 text-base`,
        disabled: !t.length || r,
        onClick: i,
        children: [M.jsx(C, { name: D(e.k) }), E(e.k)],
      }),
    ],
  });
var Z = `max-sm:px-3 sm:h-20 sm:px-6 sm:text-base sm:pointer-fine:h-20 [&_svg]:size-5! w-36 shrink-0 text-base sm:w-44 sm:text-2xl!`;
var nl = `block text-base sm:text-[22px] sm:leading-[30px]`;
var rl = `text-2xl font-medium sm:text-3xl`;
function il({ wall: e }) {
  const { state: t, suggestion: r } = e;
  const { runs: a, due: o, loads: s } = dr(t, r);
  const [c, l] = j.useState(null);
  const u = s.find(({ w: e }) => e.id === c)?.w;
  const d = a.find(({ id: e }) => e === c);
  const f = () => l(null);
  return M.jsxs(`ul`, {
    className: `min-h-0 flex-1 divide-y overflow-y-auto border-t [scrollbar-width:thin]`,
    children: [
      a.map(e => M.jsx(ol, { run: e, state: t, onOpen: () => l(e.id) }, e.id)),
      s.map(e => M.jsx(sl, { load: e, onOpen: () => l(e.w.id) }, e.w.id)),
      !s.length &&
        !a.length &&
        M.jsx(`li`, { className: `py-4 text-2xl font-medium`, children: `All clean` }),
      u && M.jsx(lc, { load: u, due: o, close: f }, u.id),
      d &&
        M.jsxs(
          n,
          {
            title: d.name,
            close: f,
            isWide: !0,
            children: [
              M.jsx(`p`, {
                className: `-mt-4 text-base text-muted-foreground`,
                children: i(d.items, t.now, t.settings),
              }),
              M.jsx(nc, { wash: d.w }),
            ],
          },
          d.id,
        ),
    ],
  });
}
var al = ({ name: e, label: t, items: n, onOpen: r, action: i, children: a }) =>
  M.jsxs(`li`, {
    className: `flex items-center gap-4 py-3.5 max-sm:flex-wrap`,
    children: [
      M.jsxs(`button`, {
        type: `button`,
        className: `min-w-0 flex-1 text-left max-sm:basis-full`,
        'aria-label': t,
        onClick: r,
        children: [
          M.jsxs(`span`, {
            className: b(`flex items-center gap-1 text-base sm:text-xl`, R),
            children: [e, M.jsx(C, { name: `next`, size: 18 })],
          }),
          a,
        ],
      }),
      M.jsx(P, { items: n, className: `h-22 w-18` }),
      i,
    ],
  });
function ol({ run: e, state: t, onOpen: n }) {
  const { emptyMachine: r, putAway: a } = O();
  const o = e.full
    ? M.jsxs(y, {
        className: Z,
        'aria-label': `Emptied, ${e.name}`,
        onClick: () => r(e.id),
        children: [M.jsx(C, { name: `ok` }), `Emptied`],
      })
    : M.jsxs(y, {
        variant: `outline`,
        className: Z,
        'aria-label': `Clean, ${e.name}`,
        onClick: () => a(e.items),
        children: [M.jsx(C, { name: `clean` }), `Clean`],
      });
  return M.jsxs(al, {
    name: e.name,
    items: e.items,
    onOpen: n,
    action: o,
    children: [
      M.jsx(`span`, {
        className: b(`block`, rl),
        children: (function (e, t) {
          return e.full
            ? `Finished`
            : e.k === `washing`
              ? e.w.k === `clean`
                ? `At the cleaner`
                : `Ready ${ei(e, t)}`
              : `Drying`;
        })(e, t),
      }),
      M.jsx(`span`, { className: nl, children: i(e.items, t.now, t.settings) }),
    ],
  });
}
function sl({ load: { w: e, due: n }, onOpen: r }) {
  const { act: i } = S();
  const a = E(e.k);
  return M.jsx(al, {
    name: M.jsxs(M.Fragment, { children: [e.name, n && ` by ${t(n.by)}`] }),
    label: `${e.name}, ${[c(e), ...p(e)].join(`, `)}`,
    items: e.items,
    onOpen: r,
    action: M.jsxs(y, {
      variant: `outline`,
      className: Z,
      'aria-label': `${a}, ${e.name}`,
      onClick: () => T(i, e),
      children: [M.jsx(C, { name: D(e.k) }), a],
    }),
    children: M.jsx(`span`, {
      className: nl,
      children: M.jsx(ur, { wash: e, firstClassName: rl }),
    }),
  });
}
var Q = ({ icon: e, isOutline: t, className: n, onClick: r, children: i }) =>
  M.jsxs(y, {
    variant: t ? `outline` : `default`,
    className: b(F, n),
    onClick: r,
    children: [M.jsx(C, { name: e }), i],
  });
function cl({ wall: e, isFit: t }) {
  const { view: n, setOpen: r } = e;
  const { mode: i, suggested: a, needsWash: o } = n;
  const { current: s, toPutAway: c } = n.outings;
  return M.jsxs(`div`, {
    className: b(
      `flex shrink-0 items-center gap-2 bg-background empty:hidden`,
      !t && `sticky bottom-0 py-2 pb-[max(.5rem,env(safe-area-inset-bottom,0px))]`,
    ),
    children: [
      c &&
        !a &&
        M.jsx(Q, {
          icon: `ok`,
          isOutline: !0,
          onClick: () => r({ kind: `coming-home`, outingId: c.id }),
          children: `Put away`,
        }),
      i === `wearing` &&
        M.jsx(Q, {
          icon: `close`,
          isOutline: !0,
          className: `sm:flex-none sm:px-5!`,
          onClick: e.stopWearing,
          children: `Not wearing this`,
        }),
      s &&
        (i === `wearing` || i === `home`) &&
        M.jsx(Q, {
          icon: `house`,
          onClick: () => r({ kind: `coming-home`, outingId: s.id }),
          children: `Back home`,
        }),
      a &&
        M.jsx(Q, {
          icon: `refresh`,
          isOutline: !0,
          onClick: e.showAnother,
          children: `Different outfit`,
        }),
      a && M.jsx(Q, { icon: `ok`, isOutline: o, onClick: e.wear, children: `Wear this` }),
      o && M.jsx(Q, { icon: `basket`, onClick: () => r({ kind: `laundry` }), children: `Laundry` }),
      i === `home` &&
        !s &&
        n.items.length > 0 &&
        M.jsx(Q, {
          icon: `plus`,
          isOutline: !0,
          onClick: () => r({ kind: `home-piece` }),
          children: `Add`,
        }),
    ],
  });
}
function ll({ wall: e, isFit: t }) {
  const { state: n, view: r, close: i } = e;
  const { trip: a, tab: o, tabs: s, nowKey: c, outings: l } = r;
  return M.jsxs(M.Fragment, {
    children: [
      M.jsx(`h1`, { className: `sr-only`, children: a ? a.place : o.label }),
      M.jsx(`div`, {
        className: `flex min-h-0 flex-1 animate-fade flex-col`,
        children: M.jsx(ul, { wall: e, isFit: t }),
      }),
      !a &&
        n.items.length > 0 &&
        M.jsx(st, {
          size: `big`,
          tabs: s,
          chosenKey: o.key,
          currentKey: c,
          onChoose: e => {
            i(), rt(n, e, l.current);
          },
        }),
      M.jsx(cl, { wall: e, isFit: t }),
    ],
  });
}
function ul({ wall: e, isFit: t }) {
  const { trip: n, items: r, mode: i } = e.view;
  if (n) {
    return M.jsx(W, {
      title: n.place,
      drawing: `suitcase`,
      children: M.jsxs(`p`, {
        className: `text-lg text-muted-foreground`,
        children: [`Back `, ue(n.from + n.days * o)],
      }),
    });
  }
  if (!r.length) {
    return M.jsx(nu, { wall: e });
  }
  const a = i === `home` ? dl : eu;
  return M.jsx(K, {
    isFit: t,
    children: r.map((n, i) =>
      M.jsx(q, { item: n, isFit: t, span: G(r.length, i), ...a(e, n) }, n.id),
    ),
  });
}
function dl(e, t) {
  const { state: n, view: r, setOpen: i, sendToLaundry: a } = e;
  const o = r.isOffAtHome(t);
  return {
    isFaded: o,
    note: o ? ne(t, n) : f(t, n),
    label: `Change ${t.name}`,
    onTap: () => i({ kind: `home-piece`, item: t }),
    children:
      !o &&
      !r.outings.current &&
      M.jsxs(y, {
        variant: `outline`,
        className: `h-14 text-base sm:h-20 sm:gap-3 sm:text-2xl sm:pointer-fine:h-20 sm:[&_svg]:size-6.5! mt-2.5 w-full shrink-0`,
        'aria-label': `${t.name}: laundry`,
        onClick: () => a(t),
        children: [M.jsx(C, { name: `basket` }), `Laundry`],
      }),
  };
}
function eu(e, t) {
  const { state: n, view: r, suggestion: i, setOpen: a } = e;
  const o = r.mode === `wearing`;
  const s = i.needs.includes(t);
  const c = `Change ${t.name}`;
  return o && r.outings.current.did[t.id]
    ? { isFaded: !0, note: ne(t, n), label: c }
    : {
        isFaded: !o && s,
        note: s ? oe(t, n.settings) : f(t, n),
        label: c,
        onTap: () => a({ kind: `swap`, slot: _(t) }),
      };
}
var tu = ({ href: e, children: t }) =>
  M.jsx(y, {
    asChild: !0,
    variant: `outline`,
    className: L,
    children: M.jsx(`a`, { href: e, children: t }),
  });
function nu({ wall: e }) {
  const { state: t, view: n, isTablet: r, setOpen: i } = e;
  if (!t.items.length) {
    return M.jsx(W, {
      title: `No clothes yet`,
      drawing: `empty`,
      children:
        !r && M.jsxs(tu, { href: `#add`, children: [M.jsx(C, { name: `plus` }), `Add clothes`] }),
    });
  }
  if (n.mode === `home`) {
    return M.jsx(W, {
      title: `What do you wear at home?`,
      drawing: `hangers`,
      children: M.jsxs(y, {
        className: L,
        onClick: () => i({ kind: `home` }),
        children: [M.jsx(C, { name: `wardrobe` }), `Choose`],
      }),
    });
  }
  if (!n.obstacle) {
    return null;
  }
  const { title: a, drawing: o, link: s } = n.obstacle;
  return M.jsx(W, {
    title: a,
    drawing: o,
    children: s && !r && M.jsx(tu, { href: s[0], children: s[1] }),
  });
}
var $ = `px-5 text-lg sm:h-22 sm:px-6 sm:text-2xl pointer-fine:h-16 sm:pointer-fine:h-22`;
var ru = `h-16 w-full justify-start ${$}`;
`${$}`;
function iu() {
  const { s: e, say: t, refresh: n } = S();
  const [r, i] = j.useState(!1);
  const a = e.wall ?? [];
  j.useEffect(() => {
    e.role === `tablet` && lt({ occ: null, planId: null });
  }, []);
  const o = async e => {
    i(!0);
    try {
      await x(`POST`, `/api/wall`, { person: e }), await n();
    } catch (e) {
      t(e.message, { bad: !0 });
    }
    i(!1);
  };
  return M.jsx(`div`, {
    role: `group`,
    'aria-label': `People`,
    className: `grid gap-2`,
    children: a.map(({ id: e, name: t, on: n }) =>
      M.jsx(
        y,
        {
          type: `button`,
          variant: n ? `default` : `outline`,
          'aria-pressed': n,
          disabled: r,
          className: ru,
          onClick: () => {
            n || o(e);
          },
          children: M.jsx(`span`, { className: `truncate`, children: t }),
        },
        e,
      ),
    ),
  });
}
function au({ close: e, onDarken: t }) {
  const { s: n } = S();
  const [r, i] = j.useState(!1);
  const [a, o] = j.useState(!1);
  const s = n.role === `tablet`;
  return r
    ? M.jsx(ou, { close: e })
    : M.jsxs(M.Fragment, {
        children: [
          M.jsxs(U, {
            title: `This tablet`,
            close: e,
            children: [
              M.jsx(`div`, {
                className: `grid min-h-0 flex-1 content-start gap-2 overflow-y-auto`,
                children:
                  s &&
                  M.jsxs(M.Fragment, {
                    children: [
                      M.jsx(iu, {}),
                      M.jsxs(y, {
                        type: `button`,
                        variant: `outline`,
                        className: `h-16 w-full justify-center px-5 text-lg sm:h-22 sm:px-6 sm:text-2xl pointer-fine:h-16 sm:pointer-fine:h-22 [&_svg]:size-6!`,
                        onClick: () => i(!0),
                        children: [M.jsx(C, { name: `plus` }), `Add person`],
                      }),
                    ],
                  }),
              }),
              M.jsxs(`div`, {
                className: `flex shrink-0 gap-2 max-sm:flex-col max-sm:[&>*]:flex-none`,
                children: [
                  M.jsxs(y, {
                    type: `button`,
                    variant: `outline`,
                    className: F,
                    onClick: t,
                    children: [M.jsx(C, { name: `moon` }), `Night`],
                  }),
                  s
                    ? M.jsxs(y, {
                        type: `button`,
                        variant: `outline`,
                        className: F,
                        onClick: () => o(!0),
                        children: [M.jsx(C, { name: `close` }), `Leave tablet view`],
                      })
                    : M.jsx(y, {
                        asChild: !0,
                        variant: `outline`,
                        className: F,
                        children: M.jsxs(`a`, {
                          href: `#today`,
                          children: [M.jsx(C, { name: `close` }), `Leave tablet view`],
                        }),
                      }),
                ],
              }),
            ],
          }),
          a && M.jsx(su, { close: () => o(!1) }),
        ],
      });
}
function ou({ close: e }) {
  const { refresh: t } = S();
  return M.jsx(U, {
    title: `Add person`,
    close: e,
    children: M.jsx(`div`, {
      className: `grid min-h-0 flex-1 place-items-center overflow-y-auto`,
      children: M.jsx(se, {
        onSubmit: async n => {
          try {
            await x(`POST`, `/api/tablets/pair`, { code: n }), await t(), e();
          } catch (e) {
            return e.message;
          }
        },
      }),
    }),
  });
}
function su({ close: e }) {
  const { say: t } = S();
  return M.jsxs(n, {
    title: `Leave tablet view`,
    close: e,
    children: [
      M.jsx(`p`, {
        className: `text-base`,
        children: `To come back, this tablet needs a new code.`,
      }),
      M.jsxs(`div`, {
        className: `flex justify-end gap-2`,
        children: [
          M.jsx(y, { variant: `outline`, size: `lg`, onClick: e, children: `Cancel` }),
          M.jsx(y, {
            variant: `destructive`,
            size: `lg`,
            onClick: async () => {
              try {
                await x(`POST`, `/api/logout`), dispatchEvent(new Event(`dresser:signed-out`));
              } catch (e) {
                t(e.message, { bad: !0 });
              }
            },
            children: `Leave`,
          }),
        ],
      }),
    ],
  });
}
function cu({ wall: e, isFit: t, onDarken: n }) {
  const { view: r, open: i, suggestion: a, close: o } = e;
  if (i?.kind === `coming-home`) {
    const e = r.outings.today.find(({ id: e }) => e === i.outingId);
    if (e) {
      return M.jsx(ls, { outing: e, isFit: t, close: o, onSaved: () => w(a.session) }, e.id);
    }
  }
  return i?.kind === `laundry`
    ? M.jsx(U, { title: `Laundry`, close: o, children: M.jsx(il, { wall: e }) })
    : i?.kind === `tablet`
      ? M.jsx(au, {
          close: o,
          onDarken: () => {
            o(), n();
          },
        })
      : i?.kind === `swap` && r.items.length > 0 && r.mode !== `home`
        ? M.jsx(ss, { wall: e, place: i.slot, isFit: t }, i.slot)
        : i?.kind === `home-piece` && r.mode === `home`
          ? M.jsx(cs, { current: i.item, isFit: t, close: o }, i.item?.id)
          : M.jsx(ll, { wall: e, isFit: t });
}
function lu() {
  const e = ao();
  const { state: t, view: n, open: r } = e;
  const { isFit: i, isLandscape: a } = no();
  const { box: o, offset: s } = (function () {
    const e = j.useRef(null);
    const [t, n] = j.useState(0);
    return (
      j.useLayoutEffect(() => {
        e.current && n(e.current.getBoundingClientRect().top + scrollY);
      }),
      { box: e, offset: t }
    );
  })();
  const c = eo({ now: t.now, minute: e.minute, startOver: e.startOver });
  if ((ta(), ia(), sa(() => c.isQuietFor(10 * H)), c.isBlack)) {
    return M.jsx(ea, { state: t, onWake: c.wake });
  }
  const l = i && a;
  const u = M.jsx(co, { wall: e, isFit: i, isBeside: l });
  const d = t.items.length > 0 && n.mode !== `away` && M.jsx(ri, { wall: e, isBeside: l });
  return M.jsx(`div`, {
    ref: o,
    className: i ? `overflow-hidden` : ``,
    style: i ? { height: `calc(100dvh - ${s}px)` } : { minHeight: `100dvh` },
    children: M.jsxs(`div`, {
      className: b(
        `flex p-4 sm:p-6`,
        l ? `h-full gap-8` : [`flex-col gap-5`, i ? `h-full` : `min-h-dvh`],
        c.isLate && `[&_img]:brightness-75 [&_.bg-tile]:bg-neutral-400`,
      ),
      style: i ? di(t.now) : void 0,
      children: [
        !l && u,
        M.jsx(`section`, {
          'aria-label': `What to wear`,
          className: b(`flex min-w-0 flex-1 flex-col gap-4`, i && `min-h-0`),
          children: M.jsx(cu, { wall: e, isFit: i, onDarken: c.darken }),
        }),
        l
          ? M.jsxs(`aside`, {
              className: `flex w-[316px] shrink-0 flex-col justify-between gap-4`,
              children: [u, d],
            })
          : d,
        r?.kind === `home` && M.jsx(on, { close: e.close }),
      ],
    }),
  });
}

export { lu as WallScreen };
