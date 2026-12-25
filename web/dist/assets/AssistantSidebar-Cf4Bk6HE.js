import { n as dt } from './control-classes-DDazjIby.js';
import {
  i as ae,
  s as ce,
  d as ie,
  t as le,
  o as oe,
  a as re,
  r as se,
  c as U,
  u as ue,
  l as W,
} from './conversation-9LZsbBlc.js';
import { n as ct, r as lt, a as st, t as ut } from './dropdown-menu-B91mvWUb.js';
import { t as H } from './GarmentPicture-DW-3Njxq.js';
import { t as G } from './GarmentStrip-BlHNe66j.js';
import {
  Z as _,
  rr as A,
  Gn as a,
  xr as B,
  ct as b,
  gi as C,
  Mt as c,
  n as D,
  Rt as d,
  kt as E,
  rt as ee,
  tt as F,
  Sr as f,
  Yn as g,
  Xt as h,
  ut as I,
  G as i,
  sn as j,
  pi as k,
  vr as L,
  Q as l,
  st as M,
  X as m,
  tn as N,
  Ar as n,
  yt as ne,
  ot as O,
  It as o,
  tr as P,
  Tr as p,
  wr as R,
  Er as r,
  fi as S,
  K as s,
  jt as T,
  $ as t,
  s as te,
  Qt as u,
  yn as V,
  at as v,
  jr as w,
  et as x,
  br as y,
  wt as z,
} from './index-BPINVgin.js';
import { t as at } from './MachineSettings-DMnQwBH2.js';
import { t as ot } from './manual-link-BbkvvAeJ.js';
import { i as de, n as et, r as tt } from './plan-words-DChp50la.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as nt } from './TripDayWeather-B0zN8cUF.js';
import { t as it, r as rt } from './trip-words-rL4kg-ko.js';

var en = {
  name: `arrow-down`,
  size: 24,
  node: [
    [`path`, { d: `M12 5v14`, key: `s699le` }],
    [`path`, { d: `m19 12-7 7-7-7`, key: `1idqje` }],
  ],
};
en.node;
var tn = n(en);
var nn = {
  name: `arrow-up`,
  size: 24,
  node: [
    [`path`, { d: `m5 12 7-7 7 7`, key: `hav0vg` }],
    [`path`, { d: `M12 19V5`, key: `x0mq9r` }],
  ],
};
nn.node;
var rn = n(nn);
var an = {
  name: `square`,
  size: 24,
  node: [[`rect`, { width: `18`, height: `18`, x: `3`, y: `3`, rx: `2`, key: `afitv7` }]],
};
an.node;
var on = n(an);
var K = e(C(), 1);
var q = S();
var sn = ({ subject: { name: e, item: t } }) =>
  q.jsxs(`p`, {
    className: `mb-2 flex w-fit max-w-full items-center rounded-md border text-sm`,
    children: [
      t &&
        q.jsx(`span`, {
          className: `ml-1 h-9 w-7 shrink-0 bg-tile p-px`,
          children: q.jsx(H, {
            item: t,
            width: 160,
            alt: ``,
            className: `size-full object-contain [&.photo]:object-cover`,
          }),
        }),
      q.jsx(`span`, { className: `truncate py-1.5 pl-3`, children: e }),
      q.jsx(`button`, {
        type: `button`,
        'aria-label': `Not about ${e}`,
        title: `Remove`,
        className: `grid size-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9`,
        onClick: () => M({ about: void 0 }),
        children: q.jsx(R, { name: `close`, size: 14 }),
      }),
    ],
  });
var cn = 20;
var ln = 48;
function un(e) {
  const t = [...e.querySelectorAll(`[data-mine]`)].at(-1);
  const n = e.scrollHeight - e.clientHeight;
  const r = t ? t.offsetTop - cn : 1 / 0;
  e.scrollTo({ top: Math.min(n, r), behavior: `auto` });
}
var dn = e =>
  e.scrollTo({ top: e.scrollHeight - e.clientHeight, behavior: y() ? `auto` : `smooth` });
function er(e) {
  const t = K.useRef(null);
  const n = K.useRef(null);
  const r = K.useRef(!0);
  return (
    K.useLayoutEffect(() => {
      (r.current = !0), t.current && un(t.current);
    }, [e]),
    K.useEffect(() => {
      const e = new ResizeObserver(() => {
        r.current && t.current && un(t.current);
      });
      for (const { current: r } of [n, t]) {
        r && e.observe(r);
      }
      return () => e.disconnect();
    }, []),
    {
      box: t,
      content: n,
      stopFollowing: () => {
        r.current = !1;
      },
    }
  );
}
function tr({ children: e, isBusy: t, ownCount: n }) {
  const { box: r, content: i, stopFollowing: a } = er(n);
  const [o, s] = K.useState(!1);
  return q.jsxs(`div`, {
    className: `relative min-h-0 flex-1`,
    children: [
      q.jsx(`div`, {
        ref: r,
        role: `log`,
        'aria-label': `Messages`,
        'aria-busy': t,
        tabIndex: 0,
        className: `@container h-full overflow-y-auto overscroll-contain outline-offset-[-2px]`,
        onWheel: a,
        onTouchMove: a,
        onKeyDown: a,
        onScroll: ({ currentTarget: { scrollHeight: e, scrollTop: t, clientHeight: n } }) =>
          s(e - t - n > ln),
        children: q.jsx(`div`, { ref: i, className: `relative grid gap-6 px-4 py-5`, children: e }),
      }),
      o &&
        q.jsx(w, {
          type: `button`,
          variant: `outline`,
          size: `icon`,
          'aria-label': `Newest`,
          title: `Newest`,
          className: `absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background dark:bg-background`,
          onClick: () => r.current && dn(r.current),
          children: q.jsx(tn, { size: 18, strokeWidth: 1.5 }),
        }),
    ],
  });
}
var nr = ({ children: e }) =>
  q.jsxs(`p`, {
    className: `flex min-h-6 items-center gap-2 text-sm text-muted-foreground`,
    role: `status`,
    children: [
      q.jsx(r, {
        size: 16,
        strokeWidth: 1.5,
        className: `shrink-0 animate-spin`,
        'aria-hidden': `true`,
      }),
      e,
    ],
  });
var rr = ({ examples: e, onChoose: t }) =>
  q.jsx(`ul`, {
    className: `grid justify-items-start gap-2`,
    'aria-label': `Examples`,
    children: e.map(e =>
      q.jsx(
        `li`,
        {
          className: `max-w-full`,
          children: q.jsxs(`button`, {
            type: `button`,
            onClick: () => t(e),
            className: `min-h-11 rounded-md border px-4 py-2 text-left text-sm hover:bg-accent`,
            children: [
              e.name &&
                q.jsxs(`span`, { className: `text-muted-foreground`, children: [e.name, ` `] }),
              e.text,
            ],
          }),
        },
        `${e.text}${e.name}`,
      ),
    ),
  });
var ir = 3;
var ar = { text: `Dinner on Friday at 20:00` };
var or = [`tee`, `sweats`];
var sr = 3;
var cr = e => new Date(e).toLocaleDateString(`en-GB`, { day: `numeric`, month: `long` });
function lr(e) {
  const [t] = e.notices
    .filter(({ key: t, due: n }) => t.startsWith(`trip-suggest:`) && n && n > e.now)
    .sort((e, t) => e.due - t.due);
  if (!t) {
    return [];
  }
  const n = /^Pack for (.+)\?$/.exec(t.title)?.[1];
  const r = Number(/, (\d+) days/.exec(t.body ?? ``)?.[1] ?? 0);
  if (!n || n === `your trip` || !r) {
    return [];
  }
  const i = t.due;
  const o = i + (r - 1) * a;
  return [{ text: `${n}, ${cr(i)} to ${cr(o)}` }];
}
function ur(e) {
  const [t] = e.trips
    .filter(({ state: t, from: n }) => (t ?? `planned`) === `planned` && n > e.now)
    .sort((e, t) => e.from - t.from);
  if (!t) {
    return [];
  }
  const n =
    t.how?.bag === `hand` && t.days > sr
      ? `Can wash on day ${Math.ceil(t.days / 2)}`
      : `Hand luggage only`;
  return [{ name: t.place, about: t.id, text: n }];
}
function dr({ items: e, settings: t }) {
  const n = e.filter(e => t.homeSet.includes(e.id));
  const r = e.filter(e => e.home || or.includes(e.type));
  const i = (n.length ? n : r).slice(0, 2);
  return i.length
    ? [{ text: `I'm wearing the ${i.map(e => e.name.toLowerCase()).join(` and the `)} at home` }]
    : [];
}
var ei = ({ items: e }) => (e.some(e => e.status === `basket`) ? [{ text: `Wash the darks` }] : []);
var ti = 0.45;
function ni({ isListening: e, isReading: n }) {
  const r = K.useRef(null);
  return (
    K.useEffect(() => {
      if (e) {
        return l(e => {
          r.current && (r.current.style.transform = `scale(${1 + e * ti})`);
        });
      }
    }, [e]),
    q.jsxs(`span`, {
      className: `relative grid size-11 shrink-0 place-items-center`,
      children: [
        e &&
          q.jsx(`span`, {
            ref: r,
            'aria-hidden': `true`,
            className: `absolute inset-1 rounded-full bg-destructive/20 transition-transform duration-75`,
          }),
        q.jsx(w, {
          type: `button`,
          variant: e ? `default` : `ghost`,
          size: `icon`,
          className: k(
            `relative size-11 pointer-fine:size-11`,
            e &&
              `size-9 rounded-full bg-destructive text-white hover:bg-destructive pointer-fine:size-9 dark:text-black`,
          ),
          'aria-label': e ? `Stop listening` : `Speak`,
          'aria-pressed': e,
          title: e ? `Stop` : `Speak`,
          disabled: n,
          onClick: () => void t(),
          children: q.jsx(ri, { isListening: e, isReading: n }),
        }),
      ],
    })
  );
}
function ri({ isListening: e, isReading: t }) {
  return t
    ? q.jsx(r, { size: 18, strokeWidth: 1.5, className: `animate-spin` })
    : e
      ? q.jsx(on, { size: 12, fill: `currentColor`, strokeWidth: 0 })
      : q.jsx(p, { size: 20, strokeWidth: 1.5 });
}
var ii = 2e3;
function ai({ subject: e, isPlanning: t }) {
  return e
    ? e.item
      ? `A bit small now`
      : `No boots`
    : t
      ? `Lisbon, 3 to 7 January`
      : `I'm wearing the grey jumper`;
}
function oi({ field: e, isBusy: t, onStop: n, subject: r, isPlanning: i }) {
  const { s: a } = I();
  const { text: o, voice: s } = b();
  const c = !!m(a);
  const l = s === `on` || s === `asking`;
  const u = s === `reading`;
  const d = e => {
    s !== `off` && _(), M({ text: e, voiceProblem: `` });
  };
  return q.jsxs(`form`, {
    className: `flex items-end gap-1 rounded-lg border border-input bg-background p-1 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20`,
    onSubmit: e => {
      e.preventDefault(), t ? n() : v();
    },
    children: [
      q.jsx(`textarea`, {
        ref: e,
        rows: 1,
        'aria-label': `Message`,
        enterKeyHint: `send`,
        maxLength: ii,
        autoComplete: `off`,
        value: o,
        onChange: e => d(e.target.value),
        onKeyDown: e => {
          e.key === `Enter` && !e.shiftKey && !e.nativeEvent.isComposing
            ? (e.preventDefault(), t || v())
            : e.key === `Escape` && t && (e.stopPropagation(), n());
        },
        className: `field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-base leading-6 outline-none placeholder:text-muted-foreground`,
        placeholder: l ? `Listening` : u ? `One moment` : ai({ subject: r, isPlanning: i }),
      }),
      c && !t && q.jsx(ni, { isListening: l, isReading: u }),
      (t || !(c && l)) && q.jsx(si, { isStop: t, isDisabled: !t && (!o.trim() || (c && u)) }),
    ],
  });
}
var si = ({ isStop: e, isDisabled: t }) =>
  q.jsx(w, {
    type: `submit`,
    size: `icon`,
    className: `size-11 pointer-fine:size-11`,
    'aria-label': e ? `Stop` : `Send`,
    title: e ? `Stop` : `Send`,
    disabled: t,
    children: e
      ? q.jsx(on, { size: 14, fill: `currentColor`, strokeWidth: 0 })
      : q.jsx(rn, { size: 20, strokeWidth: 1.5 }),
  });
var ci = ({ item: e, width: t = 240 }) =>
  q.jsx(`span`, {
    className: `block aspect-[4/5] overflow-hidden bg-tile p-1`,
    children: q.jsx(H, {
      item: e,
      width: t,
      alt: ``,
      className: `size-full object-contain [&.photo]:object-cover`,
    }),
  });
var li = ({ item: e, note: t }) =>
  q.jsxs(q.Fragment, {
    children: [
      q.jsx(ci, { item: e }),
      q.jsx(`span`, { className: `mt-1.5 block truncate text-[13px]`, children: e.name }),
      q.jsx(`span`, { className: `block truncate text-[13px] text-muted-foreground`, children: t }),
    ],
  });
var ui = ({ href: e, title: t, lines: n }) =>
  q.jsxs(`a`, {
    href: e,
    className: `flex min-h-11 items-center justify-between gap-3 px-4 py-3 no-underline hover:bg-muted/50`,
    children: [
      q.jsxs(`span`, {
        className: `text-sm font-medium`,
        children: [
          t,
          n
            .filter(Boolean)
            .map(e =>
              q.jsx(
                `span`,
                { className: `block text-[13px] font-normal text-muted-foreground`, children: e },
                e,
              ),
            ),
        ],
      }),
      q.jsx(R, { name: `next`, size: 16 }),
    ],
  });
var di = () =>
  q.jsx(`span`, { className: `text-[13px] text-muted-foreground`, children: `No outfit` });
var ea = ({ label: e, children: t }) =>
  q.jsxs(q.Fragment, {
    children: [q.jsx(`span`, { className: `text-muted-foreground`, children: e }), ` `, t],
  });
var ta = e => e && e[0].toUpperCase() + e.slice(1);
function na() {
  const { say: e } = I();
  const [t, n] = K.useState(!1);
  return {
    isBusy: t,
    run: async t => {
      n(!0);
      try {
        await t();
      } catch (t) {
        e(t.message, { bad: !0 });
      } finally {
        n(!1);
      }
    },
  };
}
var ra = e => [e.colour, e.brand].filter(Boolean).join(`, `);
function ia({ ask: e }) {
  const { byId: t } = I();
  const { isBusy: n, run: r } = na();
  if (e.state !== `open`) {
    return null;
  }
  const i = (t, n) => r(() => re(e.id, t, n));
  return q.jsxs(`div`, {
    className: `grid gap-4`,
    children: [
      e.groups.map(({ words: r, ids: a, chosen: o }, s) =>
        o
          ? null
          : q.jsxs(
              `div`,
              {
                role: `group`,
                'aria-label': r,
                children: [
                  e.groups.length > 1 &&
                    q.jsx(`p`, {
                      className: `mb-2 text-[13px] text-muted-foreground`,
                      children: ta(r),
                    }),
                  q.jsx(`div`, {
                    className: `grid grid-cols-3 gap-x-2 gap-y-3 @xl:grid-cols-5`,
                    children: a
                      .flatMap(e => t(e) ?? [])
                      .map(e =>
                        q.jsx(
                          `button`,
                          {
                            type: `button`,
                            disabled: n,
                            onClick: () => void i(s, e.id),
                            className: `text-left outline-offset-2 hover:opacity-70 disabled:opacity-40`,
                            children: q.jsx(li, { item: e, note: ra(e) }),
                          },
                          e.id,
                        ),
                      ),
                  }),
                ],
              },
              s,
            ),
      ),
      q.jsx(`div`, {
        children: q.jsx(w, {
          type: `button`,
          variant: `outline`,
          size: `sm`,
          disabled: n,
          onClick: () => void i(0),
          children: `None of these`,
        }),
      }),
    ],
  });
}
function J({ defaultTagName: e, props: t, render: n, state: r = {}, stateAttributesMapping: i }) {
  const a = Y(aa(r, i), t);
  if (!n) {
    return K.createElement(e, a);
  }
  if (typeof n == `function`) {
    return n(a, r);
  }
  if (!K.isValidElement(n)) {
    return null;
  }
  const o = n.props;
  const s = { ...Y(a, o), ref: X(a.ref, o.ref) };
  return K.cloneElement(n, s);
}
function Y(...e) {
  const t = {};
  for (const n of e) {
    if (!n) {
      continue;
    }
    const e = n;
    for (const n of Object.keys(e)) {
      const r = e[n];
      if (r === void 0) {
        continue;
      }
      const i = t[n];
      t[n] =
        n === `className`
          ? [i, r].filter(Boolean).join(` `)
          : n === `style`
            ? { ...i, ...r }
            : n === `ref`
              ? X(i, r)
              : sa(n) && typeof i == `function` && typeof r == `function`
                ? oa(r, i)
                : r;
    }
  }
  return t;
}
function aa(e, t) {
  const n = {};
  for (const r of Object.keys(e)) {
    const i = e[r];
    const a = t?.[r]?.(i);
    if (a) {
      Object.assign(n, a);
      continue;
    }
    if (r === `slot`) {
      n[`data-slot`] = i;
      continue;
    }
    const o = `data-${String(r).replace(/[A-Z]/g, e => `-${e.toLowerCase()}`)}`;
    typeof i == `boolean` ? (n[o] = i ? `` : void 0) : i != null && (n[o] = String(i));
  }
  return n;
}
function oa(e, t) {
  return function (n) {
    e(n), n.defaultPrevented || t(n);
  };
}
function sa(e) {
  return /^on[A-Z]/.test(e);
}
function X(...e) {
  const t = e.filter(Boolean);
  if (t.length !== 0) {
    return e => {
      for (const n of t) {
        typeof n == `function` ? n(e) : n && (n.current = e);
      }
    };
  }
}
var ca = K.createContext(null);
var la = K.createContext(null);
var ua = K.createContext(null);
function Z(e) {
  const t = K.useContext(la);
  if (!t) {
    throw Error(`${e} must be used within a Questionnaire.Root component.`);
  }
  return t;
}
function da(e) {
  const t = K.useContext(ca);
  if (!t) {
    throw Error(`${e} must be used within a Questionnaire.Choice component.`);
  }
  return t;
}
function Q(e) {
  const t = K.useContext(ua);
  if (!t) {
    throw Error(`${e} must be used within a Questionnaire.Item component.`);
  }
  return t;
}
function eo(e) {
  return Array.isArray(e)
    ? e.some(e => String(e).trim().length > 0)
    : e != null && String(e).trim().length > 0;
}
function to(e) {
  return e === `letters`
    ? Array.from({ length: 26 }, (e, t) => String.fromCharCode(65 + t))
    : e === `numbers`
      ? Array.from({ length: 9 }, (e, t) => String(t + 1))
      : [];
}
function no(e, t) {
  return [e, t ? `Enter` : null].filter(Boolean).join(` `) || void 0;
}
function ro(e) {
  return e.type === `choice`
    ? e.element.checked
    : e.element.hasAttribute(`name`) && eo(e.element.value);
}
function io(e) {
  return e instanceof HTMLTextAreaElement || e instanceof HTMLSelectElement
    ? !0
    : e instanceof HTMLInputElement
      ? ![`button`, `checkbox`, `radio`, `reset`, `submit`].includes(e.type)
      : e instanceof HTMLElement && e.isContentEditable;
}
function ao(e) {
  return e instanceof HTMLInputElement && e.type === `radio`;
}
function oo(e, t) {
  if (e.element === t.element) {
    return 0;
  }
  const n = e.element.compareDocumentPosition(t.element);
  return n & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : n & Node.DOCUMENT_POSITION_PRECEDING ? 1 : 0;
}
function so(e, t) {
  if (e.element === t.element) {
    return 0;
  }
  const n = e.element.compareDocumentPosition(t.element);
  return n & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : n & Node.DOCUMENT_POSITION_PRECEDING ? 1 : 0;
}
function co({ checked: e, defaultChecked: t = !1, disabled: n = !1, onChange: r, value: i }) {
  const {
    disabled: a,
    hasInputAnswer: o,
    invalid: s,
    multiple: c,
    name: l,
    registerAnswerControl: u,
    registerAnswerSelection: d,
    required: f,
    resetVersion: p,
    selectedAnswerIds: m,
    setAnswerDefault: h,
    setAnswerSelectionFromInteraction: g,
    shortcutByAnswerId: _,
    shortcutByChoiceValue: v,
    status: y,
    syncControlledAnswerSelection: b,
  } = Q(`Questionnaire.Choice`);
  const x = K.useId();
  const [S, C] = K.useState(null);
  const w = K.useRef(t);
  const T = e !== void 0;
  const E = a || n;
  const D = m.includes(x);
  const O = T ? y !== `skipped` && e : D;
  const k = c ? `checkbox` : `radio`;
  const A = v?.get(i) ?? _.get(x) ?? null;
  K.useLayoutEffect(() => d(x, w.current), [x, d]),
    K.useLayoutEffect(() => h(x, t), [x, t, h]),
    K.useLayoutEffect(() => {
      if (S) {
        return u({ disabled: E, element: S, id: x, ownDisabled: n, type: `choice`, value: i });
      }
    }, [x, n, E, S, u, i]),
    K.useLayoutEffect(() => {
      T && b(x, e);
    }, [x, T, e, p, b]),
    K.useLayoutEffect(() => {
      S && ((S.defaultChecked = T ? e : t), p > 0 && (S.checked = O));
    }, [O, T, e, t, S, p]);
  const ee = { checked: O, disabled: E, invalid: s, shortcut: A, type: k };
  return {
    inputProps: {
      ref: C,
      'aria-invalid': s || void 0,
      'aria-keyshortcuts': no(A, !E && O),
      checked: O,
      disabled: E,
      id: x,
      name: y === `skipped` ? void 0 : l,
      onChange: function (t) {
        if ((r?.(t), !t.defaultPrevented)) {
          if (!T) {
            g(x, t.target.checked);
            return;
          }
          y === `skipped` && e === t.target.checked && g(x, e);
        }
      },
      required: f && !c && !o,
      type: k,
      value: i,
    },
    state: ee,
  };
}
function lo({
  defaultValue: e,
  disabled: t = !1,
  onChange: n,
  ref: r,
  type: i = `text`,
  value: a,
}) {
  const {
    disabled: o,
    invalid: s,
    name: c,
    registerAnswerControl: l,
    registerAnswerSelection: u,
    resetVersion: d,
    selectedAnswerIds: f,
    setAnswerDefault: p,
    setAnswerSelectionFromInteraction: m,
    syncControlledAnswerSelection: h,
  } = Q(`Questionnaire.Input`);
  const g = K.useId();
  const _ = K.useRef(null);
  const v = K.useRef(eo(e));
  const y = a !== void 0;
  const b = eo(e);
  const x = eo(a);
  const [S, C] = K.useState(b);
  const w = o || t;
  const T = y ? x : S;
  const E = f.includes(g);
  K.useLayoutEffect(() => u(g, v.current), [g, u]),
    K.useLayoutEffect(() => p(g, b), [b, g, p]),
    K.useLayoutEffect(() => {
      const e = _.current;
      if (e) {
        return l({ disabled: w, element: e, id: g, type: `input` });
      }
    }, [w, g, l]),
    K.useLayoutEffect(() => {
      y ? h(g, x) : d > 0 && C(b);
    }, [y, x, a, b, g, d, h]),
    K.useLayoutEffect(() => {
      const e = _.current;
      !e || !y || (e.defaultValue = String(a));
    }, [y, a]);
  const D = { disabled: w, filled: T, invalid: s };
  const O = K.useCallback(
    e => {
      (_.current = e), X(r)?.(e);
    },
    [r],
  );
  return {
    inputProps: {
      'aria-invalid': s || void 0,
      'aria-keyshortcuts': no(null, !w && T && E),
      defaultValue: y ? void 0 : e,
      disabled: w,
      form: E ? void 0 : ``,
      id: g,
      name: E ? c : void 0,
      onChange: function (e) {
        if ((n?.(e), e.defaultPrevented)) {
          return;
        }
        const t = e.target.value.trim().length > 0;
        y || (C(t), m(g, t));
      },
      ref: O,
      type: i,
      value: y ? a : void 0,
    },
    state: D,
  };
}
function uo(e, t) {
  if (!e) {
    return t ?? null;
  }
  const n = t ? e.itemByName.get(t) : void 0;
  return n && !n.disabled ? n.name : (e.enabledItems[0]?.name ?? null);
}
function es(e, t) {
  const n = new Map();
  if (!e || !t) {
    return n;
  }
  const r = to(t);
  let i = 0;
  for (const t of e.choices ?? []) {
    if (t.disabled) {
      continue;
    }
    const e = r[i];
    if (!e) {
      break;
    }
    n.set(t.value, e), (i += 1);
  }
  return n;
}
function ts({
  'aria-describedby': e,
  'aria-keyshortcuts': t,
  disabled: n = !1,
  invalid: r = !1,
  multiple: i = !1,
  name: a,
  onStatusChange: o,
  ref: s,
  required: c = !1,
}) {
  const {
    activeItemName: l,
    domVersion: u,
    first: d,
    itemDefinitionByName: f,
    last: p,
    nativeValidation: m,
    registerItem: h,
    shortcuts: g,
  } = Z(`Questionnaire.Item`);
  const [_, v] = K.useState(null);
  const [y, b] = K.useState([]);
  const [x, S] = K.useState(!1);
  const [C, w] = K.useState([]);
  const [T, E] = K.useState(!1);
  const [D, O] = K.useState(0);
  const [k, A] = K.useState([]);
  const [ee, te] = K.useState([]);
  const j = K.useRef([]);
  const M = K.useRef(i);
  const N = K.useRef(i);
  M.current = i;
  const P = !n && l === a;
  const F = K.useMemo(() => [...y].sort(so), [y, u]);
  const I = K.useMemo(() => F.filter(e => !e.disabled), [F]);
  const L = I.some(e => C.includes(e.id));
  const R = T ? `skipped` : L ? `answered` : `unanswered`;
  const z = R === `skipped` && !c;
  const B = n || z || (!r && R === `answered`);
  const V = !n && !z && (r || (x && !B));
  const ne = I.some(e => e.type === `input`);
  const H = K.useRef(R);
  const re = f?.get(a);
  const U = K.useMemo(() => (f ? es(re, g) : null), [re, f, g]);
  const ie = K.useMemo(() => {
    if (U) {
      return new Map();
    }
    const e = to(g);
    const t = I.filter(e => e.type === `choice`);
    return new Map(t.slice(0, e.length).map((t, n) => [t.id, e[n]]));
  }, [I, U, g]);
  const ae = K.useCallback(
    e => (
      b(t => [...t.filter(t => t.element !== e.element && t.id !== e.id), e]),
      () => {
        b(t => t.filter(t => t !== e));
      }
    ),
    [],
  );
  K.useLayoutEffect(() => {
    H.current !== R && ((H.current = R), o?.(R));
  }, [o, R]);
  const W = K.useCallback(
    (e, t) => {
      w(n => (t ? (i ? (n.includes(e) ? n : [...n, e]) : [e]) : n.filter(t => t !== e)));
    },
    [i],
  );
  const oe = K.useCallback(
    (e, t) => {
      E(!1), W(e, t);
    },
    [W],
  );
  const se = K.useCallback(
    (e, t) => {
      t && E(!1), W(e, t);
    },
    [W],
  );
  const ce = K.useCallback(
    (e, t) => (
      t &&
        ((j.current = [...j.current.filter(t => t !== e), e]),
        w(t => (M.current ? (t.includes(e) ? t : [...t, e]) : t.length ? t : [e]))),
      () => {
        (j.current = j.current.filter(t => t !== e)), w(t => t.filter(t => t !== e));
      }
    ),
    [],
  );
  const le = K.useCallback((e, t) => {
    t
      ? (j.current = j.current.includes(e) ? j.current : [...j.current, e])
      : (j.current = j.current.filter(t => t !== e));
  }, []);
  const ue = K.useCallback(
    e => (
      A(t => (t.includes(e) ? t : [...t, e])),
      () => {
        A(t => t.filter(t => t !== e));
      }
    ),
    [],
  );
  const G = K.useCallback(
    e => (
      te(t => (t.includes(e) ? t : [...t, e])),
      () => {
        te(t => t.filter(t => t !== e));
      }
    ),
    [],
  );
  const de = K.useCallback(() => {
    if ((S(!0), !B)) {
      return !1;
    }
    if (!m) {
      return !0;
    }
    const e = I.find(e => ro(e) && e.element.willValidate && !e.element.validity.valid);
    return !e || (e.element.focus(), e.element.reportValidity(), !1);
  }, [I, m, B]);
  const et = K.useCallback(() => {
    _?.focus();
  }, [_]);
  const tt = K.useCallback(() => {
    const e = _?.querySelector(`input[data-filled][name]:not(:disabled)`);
    const t = _?.querySelector(`input:not([type=hidden]):not(:disabled), textarea:not(:disabled)`);
    (e ?? t ?? _)?.focus();
  }, [_]);
  const nt = K.useCallback(() => {
    S(!1), E(!1), w(i ? [...j.current] : j.current.slice(0, 1)), O(e => e + 1);
  }, [i]);
  const rt = K.useCallback(() => {
    c || (w([]), E(!0));
  }, [c]);
  K.useLayoutEffect(() => {
    const e = N.current;
    (N.current = i),
      e &&
        !i &&
        w(e => {
          const t = I.find(t => e.includes(t.id));
          return t ? [t.id] : [];
        });
  }, [I, i]);
  const it = K.useCallback(e => I.find(t => t.element === e) ?? null, [I]);
  const at = K.useCallback(
    e => {
      if (U) {
        const t = Array.from(U.entries()).find(([, t]) => t === e)?.[0];
        return I.find(e => e.type === `choice` && e.value === t) ?? null;
      }
      const t = Array.from(ie.entries()).find(([, t]) => t === e)?.[0];
      return I.find(e => e.id === t) ?? null;
    },
    [I, ie, U],
  );
  const ot = K.useCallback(
    (e, t) => {
      const n = I.findIndex(t => t.element === e);
      const r = n < 0 ? null : (I[n] ?? null);
      if (
        !I.length ||
        (io(e) &&
          (r?.type !== `input` ||
            ![`email`, `password`, `search`, `tel`, `text`, `url`].includes(r.element.type) ||
            eo(r.element.value))) ||
        (n < 0 && e !== _)
      ) {
        return !1;
      }
      const i =
        n < 0
          ? (I.find(ro) ?? (t === `next` ? I[0] : I[I.length - 1]))
          : I[(n + (t === `next` ? 1 : -1) + I.length) % I.length];
      return !i || i.element === e || (n >= 0 && ao(e) && ao(i.element))
        ? !1
        : (i.element.focus(), i.type === `choice` && ao(i.element) && i.element.click(), !0);
    },
    [I, _],
  );
  K.useLayoutEffect(() => {
    if (_) {
      return h({
        choices: F.flatMap(e =>
          e.type === `choice` ? [{ disabled: e.ownDisabled, value: e.value }] : [],
        ),
        disabled: n,
        element: _,
        focus: et,
        focusInvalid: tt,
        getAnswerByElement: it,
        getAnswerByShortcut: at,
        moveAnswerFocus: ot,
        name: a,
        required: c,
        reset: nt,
        skip: rt,
        status: R,
        validate: de,
      });
    }
  }, [F, n, _, et, tt, it, at, ot, a, h, c, nt, rt, R, de]);
  const st = K.useMemo(
    () => ({
      active: P,
      disabled: n,
      hasInputAnswer: ne,
      invalid: V,
      multiple: i,
      name: a,
      registerAnswerControl: ae,
      registerAnswerSelection: ce,
      registerDescription: ue,
      registerError: G,
      required: c,
      resetVersion: D,
      selectedAnswerIds: C,
      setAnswerDefault: le,
      setAnswerSelectionFromInteraction: oe,
      shortcutByAnswerId: ie,
      shortcutByChoiceValue: U,
      shortcuts: g,
      status: R,
      syncControlledAnswerSelection: se,
    }),
    [P, n, ne, V, i, a, ae, ce, ue, G, c, D, C, le, oe, ie, U, g, R, se],
  );
  const ct = K.useCallback(
    e => {
      v(e), X(s)?.(e);
    },
    [s],
  );
  const lt = [...k, ...(V ? ee : []), e].filter(Boolean).join(` `) || void 0;
  const ut =
    [
      t,
      P ? `Meta+Enter Control+Enter` : void 0,
      P && I.length ? `ArrowUp ArrowDown` : void 0,
      P && !d ? `ArrowLeft` : void 0,
      P && !p && R !== `unanswered` ? `ArrowRight` : void 0,
    ]
      .filter(Boolean)
      .join(` `) || void 0;
  return {
    context: st,
    itemProps: {
      'aria-describedby': lt,
      'aria-invalid': V || void 0,
      'aria-keyshortcuts': ut,
      disabled: n,
      hidden: !P,
      inert: !P,
      ref: ct,
      tabIndex: -1,
    },
    state: { active: P, disabled: n, invalid: V, multiple: i, required: c, status: R },
  };
}
function ns({
  defaultItem: e,
  item: t,
  items: n,
  noValidate: r,
  onItemChange: i,
  onReset: a,
  onSubmit: o,
  ref: s,
  shortcuts: c,
}) {
  const l = K.useMemo(() => {
    var e = n;
    return e === void 0
      ? null
      : {
          enabledItems: e.filter(e => !e.disabled),
          itemByName: new Map(e.map(e => [e.name, e])),
          items: e,
        };
  }, [n]);
  const [u, d] = K.useState([]);
  const [f, p] = K.useState(() => uo(l, e));
  const [m, h] = K.useState(null);
  const [g, _] = K.useState(0);
  const v = K.useRef(null);
  const y = t !== void 0;
  const b = y ? t : f;
  const x = K.useRef(b);
  const S = r === !1;
  const C = c ?? null;
  K.useRef(new Set()),
    K.useLayoutEffect(() => {}, [l, e, u, m, C]),
    K.useLayoutEffect(() => {
      if (!m || typeof MutationObserver > `u`) {
        return;
      }
      const e = new MutationObserver(() => {
        _(e => e + 1);
      });
      return (e.observe(m, { childList: !0, subtree: !0 }), () => e.disconnect());
    }, [m]);
  const w = K.useMemo(() => u.filter(e => !e.disabled).sort(oo), [g, u]);
  const T = K.useMemo(() => new Map(w.map(e => [e.name, e])), [w]);
  const E = l?.enabledItems ?? w;
  const D = E.findIndex(e => e.name === b);
  const O = D < 0 || !b ? null : (T.get(b) ?? null);
  const k = b ? l?.itemByName.get(b) : void 0;
  const A = D < 0 ? null : k ? !!k.required : (O?.required ?? !1);
  const ee = D < 0 ? null : (O?.status ?? (b ? `unanswered` : null));
  const te = K.useMemo(
    () =>
      l
        ? l.enabledItems.flatMap(e => {
            const t = T.get(e.name);
            return t ? [t] : [];
          })
        : w,
    [l, T, w],
  );
  const j = E.length;
  const M = D < 0 ? 0 : D + 1;
  const N = j > 0 && D === 0;
  const P = j > 0 && D === j - 1;
  const F = K.useCallback(
    (e, t = `item`) => {
      e !== b && ((v.current = { name: e, target: t }), y || p(e), i?.(e));
    },
    [b, y, i],
  );
  K.useLayoutEffect(() => {
    if (j === 0) {
      return;
    }
    if (D < 0) {
      if (!y && b === null) {
        p(E[0].name);
        return;
      }
      F(E[0].name);
      return;
    }
    const e = v.current;
    const t = x.current !== b;
    (x.current = b),
      !e || e.name !== b
        ? y && t && ((v.current = null), O?.focus())
        : (e.target === `invalid` ? O?.focusInvalid() : O?.focus(), (v.current = null));
  }, [O, b, y, D, E, F, j]);
  const I = K.useCallback(
    e => (
      d(t => [...t.filter(t => t.element !== e.element && t.name !== e.name), e]),
      () => {
        d(t => t.filter(t => t !== e));
      }
    ),
    [],
  );
  const L = K.useCallback(() => {
    D <= 0 || F(E[D - 1].name);
  }, [D, E, F]);
  const R = K.useCallback(() => {
    if (!(!O || D >= j - 1)) {
      if (!O.validate()) {
        O.focusInvalid();
        return;
      }
      F(E[D + 1].name);
    }
  }, [O, D, E, F, j]);
  const z = K.useCallback(() => {
    if (O) {
      if (!O.validate()) {
        O.focusInvalid();
        return;
      }
      if (P) {
        m?.requestSubmit();
        return;
      }
      F(E[D + 1].name);
    }
  }, [O, D, P, E, m, F]);
  const B = K.useCallback(() => {
    if (O && !O.required) {
      if ((O.skip(), !P)) {
        F(E[D + 1].name);
        return;
      }
      queueMicrotask(() => {
        m?.requestSubmit();
      });
    }
  }, [O, D, P, E, m, F]);
  const V = { current: M, first: N, last: P, total: j };
  const ne = K.useMemo(
    () => ({
      ...V,
      activeItem: O,
      activeItemName: b,
      activeItemRequired: A,
      activeItemStatus: ee,
      domVersion: g,
      goNext: R,
      goPrevious: L,
      itemDefinitionByName: l?.itemByName ?? null,
      nativeValidation: S,
      registerItem: I,
      shortcuts: C,
      skipCurrent: B,
    }),
    [O, b, A, ee, l, M, g, N, R, L, P, S, I, C, B, j],
  );
  const H = K.useCallback(
    e => {
      h(e), X(s)?.(e);
    },
    [s],
  );
  return {
    context: ne,
    rootProps: {
      'data-shortcuts': C ?? void 0,
      onKeyDown: function (e) {
        if (
          e.defaultPrevented ||
          e.nativeEvent.isComposing ||
          e.keyCode === 229 ||
          !O ||
          !(e.target instanceof Element)
        ) {
          return;
        }
        if (e.key === `Enter` && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
          e.preventDefault(), e.repeat || z();
          return;
        }
        if (e.metaKey || e.ctrlKey || e.altKey) {
          return;
        }
        if (
          (e.key === `ArrowUp` || e.key === `ArrowDown`) &&
          O.moveAnswerFocus(e.target, e.key === `ArrowDown` ? `next` : `previous`)
        ) {
          e.preventDefault();
          return;
        }
        if ((e.key === `ArrowLeft` || e.key === `ArrowRight`) && !io(e.target) && !ao(e.target)) {
          if ((e.preventDefault(), e.repeat)) {
            return;
          }
          e.key === `ArrowLeft` ? L() : O.status !== `unanswered` && R();
          return;
        }
        if (e.key === `Enter`) {
          const t = O.getAnswerByElement(e.target);
          if (!t) {
            return;
          }
          e.preventDefault(), !e.repeat && ro(t) && z();
          return;
        }
        if (!C || io(e.target)) {
          return;
        }
        const t = (function (e, t) {
          const n = t === `letters` ? e.toUpperCase() : e;
          return to(t).includes(n) ? n : null;
        })(e.key, C);
        const n = t ? O.getAnswerByShortcut(t) : null;
        n &&
          (e.preventDefault(),
          !e.repeat && (n.element.focus(), n.type === `choice` && n.element.click()));
      },
      onReset: function (t) {
        if ((a?.(t), t.defaultPrevented)) {
          return;
        }
        for (const e of u) {
          e.reset();
        }
        const n = l ? uo(l, e) : (w.find(t => t.name === e)?.name ?? w[0]?.name);
        n && F(n);
      },
      onSubmit: function (e) {
        const t = te.find(e => !e.validate());
        t
          ? (e.preventDefault(),
            F(t.name, `invalid`),
            t.name === b && (t.focusInvalid(), (v.current = null)))
          : o?.(e);
      },
      ref: H,
    },
    state: V,
  };
}
function rs({
  children: e,
  disabled: t,
  onClick: n,
  props: r,
  render: i,
  shortcut: a,
  status: o,
  tabIndex: s,
  type: c,
  visible: l,
}) {
  const u = l && !t ? (a ?? null) : null;
  const d = { disabled: t, shortcut: u, status: o, visible: l };
  return J({
    defaultTagName: `button`,
    props: Y(
      {
        'aria-hidden': !l || void 0,
        'aria-keyshortcuts': u ?? void 0,
        children: e,
        disabled: t,
        hidden: !l,
        inert: !l,
        onClick: n,
        tabIndex: l ? s : -1,
        type: c,
      },
      r,
    ),
    render: i,
    state: d,
    stateAttributesMapping: {
      visible: e => ({ 'data-hidden': e ? void 0 : ``, 'data-visible': e ? `` : void 0 }),
    },
  });
}
var $ = {
  Root: function ({
    defaultItem: e,
    item: t,
    items: n,
    noValidate: r = !0,
    onItemChange: i,
    onReset: a,
    onSubmit: o,
    ref: s,
    shortcuts: c,
    ...l
  }) {
    const {
      context: u,
      rootProps: d,
      state: f,
    } = ns({
      defaultItem: e,
      item: t,
      items: n,
      noValidate: r,
      onItemChange: i,
      onReset: a,
      onSubmit: o,
      ref: s,
      shortcuts: c,
    });
    const p = J({ defaultTagName: `form`, props: Y({ ...d, noValidate: r }, l), state: f });
    return q.jsx(la.Provider, { value: u, children: p });
  },
  Progress: function ({ children: e, render: t, ...n }) {
    const { current: r, first: i, last: a, total: o } = Z(`Questionnaire.Progress`);
    const s = o ? `Question ${r} of ${o}` : void 0;
    return J({
      defaultTagName: `div`,
      props: Y(
        {
          'aria-label': `Questionnaire progress`,
          'aria-live': `polite`,
          'aria-valuemax': o || void 0,
          'aria-valuemin': o ? 1 : void 0,
          'aria-valuenow': o ? r : void 0,
          'aria-valuetext': s,
          children: e ?? s,
          role: `progressbar`,
        },
        n,
      ),
      render: t,
      state: { current: r, first: i, last: a, total: o },
    });
  },
  Item: function ({
    'aria-describedby': e,
    'aria-keyshortcuts': t,
    children: n,
    disabled: r = !1,
    invalid: i = !1,
    multiple: a = !1,
    name: o,
    onStatusChange: s,
    ref: c,
    required: l = !1,
    ...u
  }) {
    const {
      context: d,
      itemProps: f,
      state: p,
    } = ts({
      'aria-describedby': e,
      'aria-keyshortcuts': t,
      disabled: r,
      invalid: i,
      multiple: a,
      name: o,
      onStatusChange: s,
      ref: c,
      required: l,
    });
    const m = J({
      defaultTagName: `fieldset`,
      props: Y({ ...f, children: n }, u),
      state: p,
      stateAttributesMapping: { active: e => ({ 'data-active': e ? `` : void 0 }) },
    });
    return q.jsx(ua.Provider, { value: d, children: m });
  },
  Title: function ({ render: e, ...t }) {
    return (Q(`Questionnaire.Title`), J({ defaultTagName: `legend`, props: t, render: e }));
  },
  Description: function ({ id: e, render: t, ...n }) {
    const { registerDescription: r } = Q(`Questionnaire.Description`);
    const i = K.useId();
    const a = e ?? i;
    return (
      K.useLayoutEffect(() => r(a), [a, r]),
      J({ defaultTagName: `p`, props: Y({ id: a }, n), render: t })
    );
  },
  Choices: function ({ render: e, ...t }) {
    const { shortcuts: n } = Q(`Questionnaire.Choices`);
    return J({ defaultTagName: `div`, props: t, render: e, state: { shortcuts: n } });
  },
  Choice: function ({
    checked: e,
    children: t,
    defaultChecked: n = !1,
    disabled: r = !1,
    onChange: i,
    render: a,
    value: o,
    ...s
  }) {
    const { inputProps: c, state: l } = co({
      checked: e,
      defaultChecked: n,
      disabled: r,
      onChange: i,
      value: o,
    });
    const u = J({
      defaultTagName: `label`,
      props: Y({ children: t }, s),
      render: a,
      state: l,
      stateAttributesMapping: {
        checked: e => ({ 'data-checked': e ? `` : void 0, 'data-unchecked': e ? void 0 : `` }),
      },
    });
    return q.jsx(ca.Provider, { value: { inputProps: c, state: l }, children: u });
  },
  ChoiceInput: function ({ render: e, ...t }) {
    const { inputProps: n, state: r } = da(`Questionnaire.ChoiceInput`);
    return J({
      defaultTagName: `input`,
      props: Y(n, t),
      render: e,
      state: r,
      stateAttributesMapping: {
        checked: e => ({ 'data-checked': e ? `` : void 0, 'data-unchecked': e ? void 0 : `` }),
      },
    });
  },
  ChoiceLabel: function ({ render: e, ...t }) {
    return (da(`Questionnaire.ChoiceLabel`), J({ defaultTagName: `span`, props: t, render: e }));
  },
  ChoiceShortcut: function ({ children: e, render: t, ...n }) {
    const { state: r } = da(`Questionnaire.ChoiceShortcut`);
    const i = { shortcut: r.shortcut };
    return J({
      defaultTagName: `span`,
      props: Y({ 'aria-hidden': !0, children: e ?? r.shortcut, hidden: r.shortcut === null }, n),
      render: t,
      state: i,
    });
  },
  Input: function ({
    defaultValue: e,
    disabled: t = !1,
    onChange: n,
    ref: r,
    render: i,
    type: a = `text`,
    value: o,
    ...s
  }) {
    const { inputProps: c, state: l } = lo({
      defaultValue: e,
      disabled: t,
      onChange: n,
      ref: r,
      type: a,
      value: o,
    });
    return J({
      defaultTagName: `input`,
      props: Y(c, s),
      render: i,
      state: l,
      stateAttributesMapping: {
        filled: e => ({ 'data-empty': e ? void 0 : ``, 'data-filled': e ? `` : void 0 }),
      },
    });
  },
  Error: function ({ children: e, id: t, render: n, ...r }) {
    const { invalid: i, registerError: a, required: o } = Q(`Questionnaire.Error`);
    const s = K.useId();
    const c = t ?? s;
    return (
      K.useLayoutEffect(() => a(c), [c, a]),
      J({
        defaultTagName: `p`,
        props: Y(
          {
            children:
              e ??
              (o ? `Choose an answer to continue.` : `Choose an answer or skip this question.`),
            hidden: !i,
            id: c,
            role: i ? `alert` : void 0,
          },
          r,
        ),
        render: n,
        state: { invalid: i },
      })
    );
  },
  Previous: function ({
    children: e,
    disabled: t = !1,
    onClick: n,
    render: r,
    tabIndex: i,
    type: a = `button`,
    ...o
  }) {
    const s = Z(`Questionnaire.Previous`);
    const c = s.total > 1 && !s.first;
    return rs({
      children: e ?? `Previous`,
      disabled: t,
      onClick: function (e) {
        n?.(e), e.defaultPrevented || s.goPrevious();
      },
      props: o,
      render: r,
      status: s.activeItemStatus,
      tabIndex: i,
      type: a,
      visible: c,
    });
  },
  Skip: function ({
    children: e,
    disabled: t = !1,
    onClick: n,
    render: r,
    tabIndex: i,
    type: a = `button`,
    ...o
  }) {
    const s = Z(`Questionnaire.Skip`);
    const c = s.activeItemRequired === !1;
    return rs({
      children: e ?? `Skip`,
      disabled: t,
      onClick: function (e) {
        n?.(e), e.defaultPrevented || s.skipCurrent();
      },
      props: o,
      render: r,
      status: s.activeItemStatus,
      tabIndex: i,
      type: a,
      visible: c,
    });
  },
  Next: function ({
    children: e,
    disabled: t = !1,
    onClick: n,
    render: r,
    tabIndex: i,
    type: a = `button`,
    ...o
  }) {
    const s = Z(`Questionnaire.Next`);
    const c = s.total > 1 && !s.last;
    return rs({
      children: e ?? `Next`,
      disabled: t,
      onClick: function (e) {
        n?.(e), e.defaultPrevented || s.goNext();
      },
      props: o,
      render: r,
      shortcut: `Enter`,
      status: s.activeItemStatus,
      tabIndex: i,
      type: a,
      visible: c,
    });
  },
  Submit: function ({
    children: e,
    disabled: t = !1,
    render: n,
    tabIndex: r,
    type: i = `submit`,
    ...a
  }) {
    const o = Z(`Questionnaire.Submit`);
    const s = o.total > 0 && o.last;
    return rs({
      children: e ?? `Submit`,
      disabled: t,
      props: a,
      render: n,
      shortcut: `Enter`,
      status: o.activeItemStatus,
      tabIndex: r,
      type: i,
      visible: s,
    });
  },
};
var is = ({ item: e }) =>
  q.jsx(`span`, {
    className: `h-14 w-11 shrink-0 bg-tile p-1`,
    children: q.jsx(H, {
      item: e,
      width: 160,
      alt: ``,
      className: `size-full object-contain [&.photo]:object-cover`,
    }),
  });
function as({ choice: e }) {
  const { byId: t } = I();
  const n = e.item && t(e.item);
  return q.jsxs(q.Fragment, {
    children: [
      n && q.jsx(is, { item: n }),
      q.jsx(`span`, { className: `min-w-0 break-words whitespace-normal`, children: e.label }),
    ],
  });
}
function os({ question: e, choices: t }) {
  return q.jsx(`div`, {
    role: `group`,
    'aria-label': e,
    className: `flex flex-wrap gap-2`,
    children: t.map(e =>
      q.jsx(
        w,
        {
          type: `button`,
          variant: `outline`,
          className: `h-auto! min-h-11 max-w-full gap-3 py-1.5 text-left font-normal`,
          onClick: () => void ce(e.label, e.item),
          children: q.jsx(as, { choice: e }),
        },
        e.label,
      ),
    ),
  });
}
var ss = `flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-1.5 text-sm has-checked:border-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50`;
function cs({ questions: e }) {
  const t = e.map(({ choices: e }, t) => ({
    name: String(t),
    required: !0,
    choices: e.map(({ label: e }) => ({ value: e })),
  }));
  const n = t => {
    const n = new FormData(t);
    ce(
      e
        .map(({ question: e }, t) => `${e} ${n.get(String(t))}`)
        .join(`
`),
    );
  };
  return q.jsxs($.Root, {
    items: t,
    'aria-label': `Questions`,
    className: `grid gap-4 rounded-lg border p-4`,
    onSubmit: e => {
      e.preventDefault(), n(e.currentTarget);
    },
    children: [
      e.map(({ question: e, choices: t }, n) =>
        q.jsxs(
          $.Item,
          {
            name: String(n),
            required: !0,
            children: [
              q.jsx($.Title, { className: `mb-3 text-sm font-medium`, children: e }),
              q.jsx($.Choices, {
                className: `grid gap-2`,
                children: t.map(e =>
                  q.jsxs(
                    $.Choice,
                    {
                      value: e.label,
                      className: ss,
                      children: [
                        q.jsx($.ChoiceInput, { className: `accent-foreground` }),
                        q.jsx($.ChoiceLabel, {
                          className: `flex min-w-0 flex-1 cursor-pointer items-center gap-3`,
                          children: q.jsx(as, { choice: e }),
                        }),
                      ],
                    },
                    e.label,
                  ),
                ),
              }),
            ],
          },
          e,
        ),
      ),
      q.jsxs(`div`, {
        className: `flex justify-end gap-2`,
        children: [
          q.jsx($.Previous, { render: q.jsx(w, { variant: `outline` }), children: `Back` }),
          q.jsx($.Next, { render: q.jsx(w, {}), children: `Next` }),
          q.jsx($.Submit, { render: q.jsx(w, {}), children: `Send` }),
        ],
      }),
    ],
  });
}
function ls({ questions: e, isOpen: t }) {
  return t ? (e.length === 1 ? q.jsx(os, { ...e[0] }) : q.jsx(cs, { questions: e })) : null;
}
var us = 6e5;
var ds = 4;
function ec({ done: e }) {
  const { s: t, byId: n } = I();
  const { isBusy: r, run: i } = na();
  const a = e.was ?? (e.ids ?? []).flatMap(e => n(e) ?? []);
  const o = !!e.undo && !e.undone && t.now - e.at < us;
  const s = a.length < 2 || !!e.title;
  const c = !!(e.was || e.title) && !e.undone;
  return q.jsxs(`div`, {
    className: `flex min-h-14 items-center gap-3 rounded-lg border p-2 pl-3 text-sm`,
    children: [
      a.length > 0 && q.jsx(G, { items: a, isRow: !0, max: ds, className: `shrink-0` }),
      q.jsxs(`span`, {
        className: `min-w-0 flex-1`,
        children: [
          s &&
            q.jsx(`span`, {
              className: k(`line-clamp-2`, c && `text-muted-foreground line-through`),
              children: e.title ?? a.map(e => e.name).join(`, `),
            }),
          q.jsx(`span`, {
            className: s ? `block text-[13px] text-muted-foreground` : ``,
            children: e.undone ? `Undone` : e.text,
          }),
        ],
      }),
      o &&
        q.jsx(w, {
          type: `button`,
          variant: `ghost`,
          size: `sm`,
          disabled: r,
          onClick: () => i(() => ue(e.id)),
          children: `Undo`,
        }),
    ],
  });
}
var tc = ({ id: e, item: t }) => ({
  type: `tee`,
  hex: `#8a8d94`,
  pattern: `plain`,
  texture: `jersey`,
  photos: {},
  colour: ``,
  ...t,
  id: e,
  name: t.name || `New`,
});
function nc({ state: e, step: t, error: n }) {
  return e === `working`
    ? (t ?? `Looking it up`)
    : e === `failed`
      ? (n ?? `Not found`)
      : `To review`;
}
function rc({ id: e }) {
  const { s: t } = I();
  const n = t.drafts.find(t => t.id === e);
  if (!n) {
    return null;
  }
  const r = tc(n);
  return q.jsxs(`a`, {
    href: `#add`,
    className: `flex min-h-16 items-center gap-3 rounded-lg border p-2 pr-3 text-sm no-underline hover:bg-muted/50`,
    children: [
      q.jsx(`span`, { className: `w-11 shrink-0`, children: q.jsx(ci, { item: r, width: 160 }) }),
      q.jsxs(`span`, {
        className: `min-w-0 flex-1 truncate`,
        children: [
          r.name,
          q.jsx(`span`, {
            className: k(
              `block text-[13px]`,
              n.state === `failed` ? `text-destructive` : `text-muted-foreground`,
            ),
            children: nc(n),
          }),
        ],
      }),
      n.state === `working` ? q.jsx(te, {}) : q.jsx(R, { name: `next`, size: 16 }),
    ],
  });
}
function ic({ ids: e }) {
  const { s: t, byId: n } = I();
  const r = e.flatMap(e => n(e) ?? []);
  return r.length
    ? q.jsx(`ul`, {
        className: `grid grid-cols-3 gap-x-2 gap-y-4 @xl:grid-cols-5`,
        children: r.map(e =>
          q.jsx(
            `li`,
            {
              children: q.jsx(`a`, {
                href: ne(e),
                className: `block no-underline`,
                children: q.jsx(li, { item: e, note: T(e, t.settings) || e.colour }),
              }),
            },
            e.id,
          ),
        ),
      })
    : null;
}
function ac({ looks: e }) {
  const { byId: t } = I();
  return q.jsx(`ul`, {
    className: `divide-y rounded-lg border`,
    children: e.map(({ style: e, ids: n }, r) =>
      q.jsxs(
        `li`,
        {
          className: `grid gap-2 px-4 py-3`,
          children: [
            q.jsx(`span`, { className: `text-sm`, children: g[e].label }),
            q.jsx(G, { items: n.flatMap(e => t(e) ?? []), isRow: !0 }),
          ],
        },
        r,
      ),
    ),
  });
}
var oc = 14;
function sc({ id: e }) {
  const { s: t } = I();
  const n = t.plans.find(t => t.id === e && !t.hidden);
  const r = K.useMemo(() => {
    if (!n) {
      return;
    }
    const r = Math.ceil((n.at - t.now) / a) + 1;
    return u(t, Math.max(oc, r)).find(t => t.plan.id === e);
  }, [t, n]);
  if (!n) {
    return null;
  }
  const i = j(t, Math.max(n.at, t.now), n);
  const o = r?.pick ? V(r.pick.o) : [];
  const s = [`${z(n.at)}, ${c(n.at)}`, i.known && de(i), n.place];
  const l = !r?.answer.ready.length || n.ids?.length ? r?.answer.wash : null;
  return q.jsxs(`section`, {
    'aria-label': n.title,
    className: `rounded-lg border`,
    children: [
      q.jsx(ui, {
        href: `#plan-${encodeURIComponent(n.id)}`,
        title: n.title,
        lines: [s.filter(Boolean).join(` · `)],
      }),
      q.jsx(`div`, {
        className: `border-t px-4 py-3`,
        children: o.length ? q.jsx(G, { items: o, isRow: !0 }) : q.jsx(di, {}),
      }),
      l &&
        q.jsx(`p`, {
          className: `border-t px-4 py-3 text-[13px]`,
          children: q.jsx(ea, { label: et(l.need[0], l.by), children: l.need.map(P).join(`, `) }),
        }),
    ],
  });
}
var cc = 7;
function lc({ id: e }) {
  const { s: t } = I();
  const n = t.trips.find(t => t.id === e);
  const r = K.useMemo(() => n && h(t, n), [t, n]);
  return !n || !r
    ? null
    : q.jsxs(`section`, {
        'aria-label': n.place,
        className: `rounded-lg border`,
        children: [
          q.jsx(ui, {
            href: `#trip-${n.id}`,
            title: n.place,
            lines: [
              tt(n.from, n.days),
              (function (e) {
                const t = N(e).map(t => z(e.from + t * a).split(` `)[0]);
                return [
                  it(e),
                  e.how?.bag === `hand` && `Hand luggage`,
                  t.length > 0 && `Washing on ${t.join(`, `)}`,
                ]
                  .filter(Boolean)
                  .join(` · `);
              })(n),
            ],
          }),
          q.jsx(uc, { trip: n, days: r.days }),
          q.jsx(dc, { packing: r }),
        ],
      });
}
function uc({ trip: e, days: t }) {
  const [n, r] = K.useState(!1);
  const i = t.length > 8;
  const a = n || !i ? t : t.slice(0, cc);
  const o = t.length - a.length;
  return q.jsxs(q.Fragment, {
    children: [
      q.jsx(`ul`, {
        className: `divide-y border-t`,
        children: a.map(t =>
          q.jsxs(
            `li`,
            {
              className: `grid gap-2 px-4 py-3`,
              children: [
                q.jsxs(`span`, {
                  className: `flex items-center justify-between gap-3 text-sm`,
                  children: [
                    q.jsx(`span`, {
                      className: `min-w-0`,
                      children: q.jsx(ea, { label: z(t.at), children: rt(e, t) }),
                    }),
                    q.jsx(nt, { trip: e, day: t.d }),
                  ],
                }),
                t.outfit ? q.jsx(G, { items: V(t.outfit.o), isRow: !0 }) : q.jsx(di, {}),
              ],
            },
            t.d,
          ),
        ),
      }),
      o > 0 &&
        q.jsx(w, {
          type: `button`,
          variant: `ghost`,
          size: `sm`,
          className: `w-full rounded-none border-t font-normal`,
          onClick: () => r(!0),
          children: E(o, `more day`),
        }),
    ],
  });
}
function dc({ packing: e }) {
  const { list: t, worn: n, stale: r, wash: i, by: a } = e;
  const o = t.filter(e => n[e.id] > 1 && A(e) !== `wardrobe`);
  const s = [...new Set(r.map(({ item: e }) => e))];
  return !o.length && !s.length && !i.length
    ? null
    : q.jsxs(`div`, {
        className: `grid gap-1 border-t px-4 py-3 text-[13px]`,
        children: [
          o.length > 0 &&
            q.jsx(`p`, {
              children: q.jsx(ea, {
                label: `Worn again`,
                children: o.map(e => `${P(e)} ${E(n[e.id], `day`)}`).join(`, `),
              }),
            }),
          s.length > 0 &&
            q.jsxs(`p`, { className: `text-warn`, children: [`Not fresh: `, s.map(P).join(`, `)] }),
          i.length > 0 &&
            q.jsx(`p`, {
              children: q.jsx(ea, {
                label: ta(et(i[0].i, a)),
                children: i.map(({ i: e }) => P(e)).join(`, `),
              }),
            }),
        ],
      });
}
function el({ load: e }) {
  const { s: t } = I();
  const n = e.set?.programme.page;
  const r = n ? ot(t.machine, n) : void 0;
  const i = d(e).join(` · `);
  return q.jsxs(`section`, {
    'aria-label': e.name,
    className: `grid gap-3 rounded-lg border px-4 py-3`,
    children: [
      q.jsx(G, { items: e.items, isRow: !0 }),
      q.jsx(at, { load: e }),
      i &&
        q.jsxs(`p`, {
          className: `flex items-center gap-2 text-sm`,
          children: [q.jsx(R, { name: `dry`, size: 18 }), i],
        }),
      e.check &&
        q.jsx(`p`, {
          className: `text-[13px] text-warn`,
          children: `Check the programme on the machine`,
        }),
      r &&
        q.jsxs(`a`, {
          href: r,
          target: `_blank`,
          rel: `noreferrer`,
          className: `justify-self-start text-[13px]`,
          children: [`Manual, page `, n],
        }),
    ],
  });
}
function tl({ ids: e }) {
  const { s: t, byId: n } = I();
  const r = e.flatMap(e => n(e) ?? []);
  return o(r, t.machine, t.settings).map(e => q.jsx(el, { load: e }, e.id));
}
function nl({ part: e, isLast: t }) {
  switch (e.type) {
    case `data-done`:
      return q.jsx(ec, { done: e.data });
    case `data-ask`:
      return q.jsx(ia, { ask: e.data });
    case `data-card`:
      return q.jsx(rl, { card: e.data, isLast: t });
    default:
      return null;
  }
}
function rl({ card: e, isLast: t }) {
  switch (e.kind) {
    case `choices`:
      return q.jsx(ls, { questions: e.questions, isOpen: t });
    case `wash`:
      return q.jsx(tl, { ids: e.ids });
    case `trip`:
      return q.jsx(lc, { id: e.id });
    case `plan`:
      return q.jsx(sc, { id: e.id });
    case `items`:
      return q.jsx(ic, { ids: e.ids });
    case `looks`:
      return q.jsx(ac, { looks: e.looks });
    default:
      return q.jsx(rc, { id: e.id });
  }
}
function il(e) {
  const { s: t, byId: n } = I();
  if (!e) {
    return null;
  }
  const r = n(e);
  const i = r?.name ?? t.trips.find(t => t.id === e)?.place ?? t.plans.find(t => t.id === e)?.title;
  return i ? { name: i, item: r } : null;
}
function al({ message: e, hasCard: t, isLast: n }) {
  const r = e.role === `user`;
  const i = il(r ? e.metadata?.about : void 0);
  const a = e.parts
    .flatMap(e => (e.type === `text` && e.text.trim() ? [oe(e.text)] : []))
    .join(`
`);
  const o = e.parts.flatMap(e =>
    e.type === `data-done` || e.type === `data-ask` || (e.type === `data-card` && t(e.data.id))
      ? [e]
      : [],
  );
  return !a && !o.length
    ? null
    : q.jsxs(cl, {
        isOwn: r,
        children: [
          i &&
            q.jsx(`span`, {
              className: `block text-[13px] text-muted-foreground`,
              children: i.name,
            }),
          a && (r ? a : q.jsx(`p`, { className: `whitespace-pre-line`, children: a })),
          o.map(e => q.jsx(nl, { part: e, isLast: n }, e.type + e.data.id)),
        ],
      });
}
var ol = `ml-auto max-w-[85%] rounded-lg bg-muted px-4 py-2.5 text-[15px] break-words whitespace-pre-wrap`;
var sl = `grid max-w-full gap-3 text-[15px] break-words`;
var cl = ({ isOwn: e, children: t }) =>
  q.jsxs(`div`, {
    'data-mine': e || void 0,
    className: e ? ol : sl,
    children: [q.jsxs(`span`, { className: `sr-only`, children: [e ? `You` : `Komoda`, `: `] }), t],
  });
var ll = ({ error: e }) =>
  q.jsxs(`div`, {
    className: `flex flex-wrap items-center gap-x-4 gap-y-2 text-sm`,
    role: e ? `alert` : void 0,
    children: [
      q.jsx(`span`, {
        className: e ? `text-destructive` : `text-muted-foreground`,
        children: e ? e.message : `No answer`,
      }),
      q.jsxs(w, {
        type: `button`,
        variant: `outline`,
        size: `sm`,
        onClick: () => void W(),
        children: [q.jsx(R, { name: `refresh` }), `Try again`],
      }),
    ],
  });
var ul = ({ canClear: e, close: t }) =>
  q.jsxs(`div`, {
    className: `flex min-h-14 items-center gap-1 border-b px-2 lg:px-4`,
    children: [
      q.jsx(w, {
        type: `button`,
        variant: `ghost`,
        size: `icon`,
        className: `lg:hidden`,
        'aria-label': `Back`,
        title: `Back`,
        onClick: t,
        children: q.jsx(R, { name: `back` }),
      }),
      q.jsx(`h2`, {
        className: `flex-1 text-base font-medium max-lg:text-center`,
        children: `Assistant`,
      }),
      e ? q.jsx(dl, {}) : q.jsx(`span`, { className: `w-11 lg:hidden` }),
      q.jsx(w, {
        type: `button`,
        variant: `ghost`,
        size: `icon`,
        className: `max-lg:hidden`,
        'aria-label': `Close`,
        title: `Close`,
        onClick: t,
        children: q.jsx(R, { name: `close` }),
      }),
    ],
  });
function dl() {
  const { say: e } = I();
  return q.jsxs(ut, {
    children: [
      q.jsx(st, {
        asChild: !0,
        children: q.jsx(w, {
          type: `button`,
          variant: `ghost`,
          size: `icon`,
          'aria-label': `More`,
          title: `More`,
          children: q.jsx(R, { name: `more` }),
        }),
      }),
      q.jsx(ct, {
        align: `end`,
        className: `z-[60]`,
        children: q.jsx(lt, {
          className: dt,
          onSelect: () => {
            le().catch(t => e(t.message, { bad: !0 }));
          },
          children: `Clear`,
        }),
      }),
    ],
  });
}
var eu = 600;
function tu() {
  K.useEffect(() => {
    ae();
    let e = 0;
    const t = () => {
      document.hidden || (e = window.setTimeout(ae, eu));
    };
    return (
      document.addEventListener(`visibilitychange`, t),
      () => {
        clearTimeout(e), document.removeEventListener(`visibilitychange`, t);
      }
    );
  }, []);
}
var nu = e => e.parts.some(e => e.type === `text` && e.text);
function ru(e) {
  const t = new Map();
  for (const [n, r] of e.entries()) {
    for (const e of r.parts) {
      e.type === `data-card` && t.set(e.data.id, n);
    }
  }
  return t;
}
function iu() {
  const { isLoaded: e } = b();
  const { messages: t, status: n, error: r } = ie({ chat: se(), resume: e, throttle: 50 });
  tu();
  const i = n === `submitted` || n === `streaming`;
  const a = t.at(-1);
  const o = a?.role === `assistant` && nu(a);
  const s = !!a && (a.role === `user` || !a.parts.some(e => e.type !== `text` || e.text));
  return {
    messages: t,
    error: r,
    isBusy: i,
    isWaiting: i && !o,
    hasNoAnswer: !i && !r && e && s,
    isEmpty: e && !t.length && !i,
    cardPlaces: ru(t),
  };
}
function au({ close: e, isPlanning: t }) {
  const { s: n } = I();
  const { step: r, voiceProblem: i, about: a } = b();
  const o = iu();
  const { messages: s, isBusy: c, error: l } = o;
  const u = il(a);
  const d = K.useMemo(
    () =>
      (function (e, t) {
        return [
          ...(t
            ? [
                ...lr(e),
                ...ur(e),
                ...(function (e) {
                  const [t] = e.plans
                    .filter(t => !t.hidden && t.at > e.now)
                    .sort((e, t) => e.at - t.at);
                  return t ? [{ name: t.title, about: t.id, text: `Another outfit` }] : [];
                })(e),
              ]
            : [...dr(e), ...lr(e), ...ei(e)]),
          ar,
        ].slice(0, ir);
      })(n, t),
    [n, t],
  );
  const f = K.useRef(null);
  return (
    (function (e) {
      const { voice: t } = b();
      K.useEffect(
        () => (O(e.current), t === `off` && e.current?.focus({ preventScroll: !0 }), () => O(null)),
        [],
      );
    })(f),
    q.jsxs(q.Fragment, {
      children: [
        q.jsx(ul, { canClear: s.length > 0, close: e }),
        q.jsxs(tr, {
          isBusy: c,
          ownCount: s.filter(e => e.role === `user`).length,
          children: [
            o.isEmpty &&
              q.jsx(rr, {
                examples: d,
                onChoose: e => {
                  M({ about: e.about, text: e.text }), f.current?.focus();
                },
              }),
            s.map((e, t) =>
              q.jsx(
                al,
                {
                  message: e,
                  hasCard: e => o.cardPlaces.get(e) === t,
                  isLast: !c && t === s.length - 1,
                },
                e.id,
              ),
            ),
            o.isWaiting && q.jsx(nr, { children: r || `Working` }),
            (l || o.hasNoAnswer) && q.jsx(ll, { error: l }),
          ],
        }),
        q.jsxs(`div`, {
          className: `px-4 py-2 lg:pb-4 max-lg:pb-[max(.5rem,env(safe-area-inset-bottom,0px))] [.typing_&]:max-lg:pb-2`,
          children: [
            u && q.jsx(sn, { subject: u }),
            i &&
              q.jsx(`p`, {
                className: `mb-2 text-sm text-destructive`,
                role: `alert`,
                children: i,
              }),
            q.jsx(oi, { field: f, isBusy: c, onStop: () => void U(), subject: u, isPlanning: t }),
          ],
        }),
      ],
    })
  );
}
function ou() {
  const [e, t] = K.useState(() => !ee());
  return (
    K.useEffect(() => {
      const e = matchMedia(x);
      const n = () => t(!e.matches);
      return (e.addEventListener(`change`, n), () => e.removeEventListener(`change`, n));
    }, []),
    e
  );
}
var su = 120;
function cu(e, t) {
  K.useEffect(() => {
    const n = window.visualViewport;
    const r = t.current;
    if (!e || !n || !r) {
      return;
    }
    const i = () => {
      (r.style.height = `${n.height}px`),
        (r.style.transform = n.offsetTop ? `translateY(${n.offsetTop}px)` : ``),
        r.classList.toggle(`typing`, innerHeight - n.height > su);
    };
    return (
      i(),
      n.addEventListener(`resize`, i),
      n.addEventListener(`scroll`, i),
      () => {
        n.removeEventListener(`resize`, i),
          n.removeEventListener(`scroll`, i),
          (r.style.height = ``),
          (r.style.transform = ``),
          r.classList.remove(`typing`);
      }
    );
  }, [e]);
}
function lu(e) {
  const { dismiss: t } = I();
  K.useEffect(() => {
    if (!e) {
      return;
    }
    t();
    const n = document.querySelectorAll(`#bar, #view, #view ~ nav`);
    const r = e => {
      n.forEach(t => {
        t.inert = e;
      });
    };
    return (
      r(!0),
      document.documentElement.classList.add(`locked`),
      () => {
        r(!1), document.documentElement.classList.remove(`locked`);
      }
    );
  }, [e]);
}
function uu(e, { transform: t, opacity: n }) {
  return D()
    ? null
    : y()
      ? s(e, { opacity: n })
      : ((e.style.transform = t),
        B(e, [{ translate: `0 0` }, { translate: `100% 0` }], f.sheet, { stays: !0 }));
}
function du() {
  const { name: e } = L();
  const t = K.useRef(null);
  const n = ou();
  return (
    i(t, uu),
    K.useEffect(
      () => (
        document.documentElement.classList.add(`beside`),
        () => document.documentElement.classList.remove(`beside`)
      ),
      [],
    ),
    cu(n, t),
    lu(n),
    (function (e) {
      const t = K.useRef(document.activeElement);
      K.useEffect(
        () => () => {
          e(), t.current?.isConnected && t.current.focus({ preventScroll: !0 });
        },
        [],
      );
    })(_),
    q.jsx(`section`, {
      ref: t,
      id: `assistant`,
      'aria-label': `Assistant`,
      ...(n && { role: `dialog`, 'aria-modal': !0 }),
      onKeyDown: e => {
        e.key === `Escape` && F();
      },
      className: k(
        `fixed flex flex-col bg-background`,
        n
          ? `inset-x-0 top-0 z-50 h-dvh animate-side pt-[env(safe-area-inset-top,0px)]`
          : `top-16 right-0 bottom-0 z-30 w-[28rem] animate-side border-l`,
      ),
      children: q.jsx(au, { close: F, isPlanning: e === `plan` || e === `trip` }),
    })
  );
}

export { du as AssistantSidebar };
