import { t as gr, r as hr, n as mr, i as pr } from './accordion-CwMtDQt4.js';
import {
  s as ar,
  o as F,
  r as ir,
  i as nr,
  t as or,
  n as rr,
  c as tr,
} from './BodyPhotos-Cd7IVVqf.js';
import { t as si } from './copy-text-Dy1yKMYT.js';
import { t as sr } from './EmptyState-BZ37cTmB.js';
import { t as I } from './Field-CdEbRToS.js';
import { f as _r } from './figure-Bpbd1S1v.js';
import { r as ei } from './fitcheck-CpO9aEoR.js';
import { t as _n } from './GarmentPicture-DW-3Njxq.js';
import { t as ii, n as ni, r as ri } from './GoogleMarks-DbvUzesx.js';
import {
  Y as _,
  j as _e,
  x as A,
  C as a,
  Sn as ae,
  ui as at,
  dr as b,
  kt as C,
  Dn as c,
  ai as ce,
  yt as ct,
  ut as D,
  I as d,
  d as de,
  sr as E,
  Nn as ee,
  kn as et,
  L as f,
  dt as fe,
  S as g,
  ii as ge,
  N as h,
  gi as he,
  B as i,
  R as ie,
  u as it,
  y as j,
  wr as k,
  E as l,
  b as le,
  z as lt,
  Mt as m,
  fi as me,
  A as n,
  On as ne,
  mr as nt,
  w as O,
  Cn as o,
  T as oe,
  v as ot,
  M as p,
  f as pe,
  An as r,
  P as re,
  s as rt,
  jr as S,
  D as s,
  a as se,
  wt as st,
  pr as T,
  O as te,
  l as tt,
  F as u,
  c as ue,
  bt as v,
  pi as w,
  gt as x,
  cr as y,
} from './index-BPINVgin.js';
import {
  a as _t,
  h as an,
  m as cn,
  p as dn,
  b as en,
  s as fn,
  y as gn,
  _ as gt,
  v as hn,
  n as ln,
  u as mn,
  f as nn,
  i as on,
  r as P,
  t as pn,
  g as rn,
  l as sn,
  d as tn,
  o as un,
} from './LookReading-BPwqPV-U.js';
import { t as oi } from './list-wOaUS7Sl.js';
import { t as ai } from './MovingList-Cq7RDGtd.js';
import { t as dt, i as ut } from './NumberInput-BH412Y7j.js';
import { t } from './Page-DWNbRQQS.js';
import { n as ft, t as pt } from './PickGarmentSheet-FskrJcQQ.js';
import { r as ht, n as mt } from './PinPicture-DYI73WiH.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as M } from './SectionHeading-ObEs29aV.js';
import { t as N } from './SegmentedControl-9NDyjg3V.js';
import { t as er } from './ToggleRow-Ba1VOFg6.js';
import { a as cr, t as dr, u as fr, d as lr, l as ur } from './TriedOn-NteJTv9l.js';
import { t as ti } from './use-save-best-fit-C6Zb3Y9h.js';

var L = e(he(), 1);
var R = me();
var ci = Object.defineProperty;
var z = (e, t) => ci(e, `name`, { value: t, configurable: !0 });
var li = `Progress`;
var ui = 100;
var [di, fi] = ge(li);
var [pi, mi] = di(li);
var hi = L.forwardRef(
  z(function (e, t) {
    const { __scopeProgress: n, value: r = null, max: i, getValueLabel: a = ea, ...o } = e;
    (i || i === 0) && !na(i) && console.error(ia(`${i}`, `Progress`));
    const s = na(i) ? i : ui;
    r !== null && !ra(r, s) && console.error(aa(`${r}`, `Progress`));
    const c = ra(r, s) ? r : null;
    const l = B(c) ? a(c, s) : void 0;
    return R.jsx(pi, {
      scope: n,
      value: c,
      max: s,
      children: R.jsx(ce.div, {
        'aria-valuemax': s,
        'aria-valuemin': 0,
        'aria-valuenow': B(c) ? c : void 0,
        'aria-valuetext': l,
        role: `progressbar`,
        'data-state': ta(c, s),
        'data-value': c ?? void 0,
        'data-max': s,
        ...o,
        ref: t,
      }),
    });
  }, `Progress`),
);
var gi = `ProgressIndicator`;
var _i = L.forwardRef(
  z(function (e, t) {
    const { __scopeProgress: n, ...r } = e;
    const i = mi(gi, n);
    return R.jsx(ce.div, {
      'data-state': ta(i.value, i.max),
      'data-value': i.value ?? void 0,
      'data-max': i.max,
      ...r,
      ref: t,
    });
  }, `ProgressIndicator`),
);
function ea(e, t) {
  return `${Math.round((e / t) * 100)}%`;
}
z(ea, `defaultGetValueLabel`);
function ta(e, t) {
  return e == null ? `indeterminate` : e === t ? `complete` : `loading`;
}
z(ta, `getProgressState`);
function B(e) {
  return typeof e == `number`;
}
z(B, `isNumber`);
function na(e) {
  return B(e) && !isNaN(e) && e > 0;
}
z(na, `isValidMaxNumber`);
function ra(e, t) {
  return B(e) && !isNaN(e) && e <= t && e >= 0;
}
z(ra, `isValidValueNumber`);
function ia(e, t) {
  return `Invalid prop \`max\` of value \`${e}\` supplied to \`${t}\`. Only numbers greater than 0 are valid max values. Defaulting to \`${ui}\`.`;
}
z(ia, `getInvalidMaxError`);
function aa(e, t) {
  return `Invalid prop \`value\` of value \`${e}\` supplied to \`${t}\`. The \`value\` prop must be:
  - a positive number
  - less than the value passed to \`max\` (or ${ui} if no \`max\` prop is set)
  - \`null\` or \`undefined\` if the progress is indeterminate.

Defaulting to \`null\`.`;
}
z(aa, `getInvalidValueError`);
var oa = { yes: [], no: [] };
function sa({ build: e, line: t }) {
  return e === `slim`
    ? { yes: [`Straight or wide trousers`, `Thick knits, layers`], no: [`Skinny jeans`] }
    : e === `athletic` || e === `broad` || t === `v`
      ? {
          yes: [`Straight trousers`, `Room in the thigh`],
          no: e === `broad` ? [`Skinny jeans`, `Clingy tops`] : [`Skinny jeans`],
        }
      : e === `full`
        ? { yes: [`Straight trousers`, `Open layers`], no: [`Clingy tops`, `Wide trousers`] }
        : oa;
}
function ca({ tall: e, legs: t }) {
  return e === `short` || t === `short`
    ? { yes: [`Short jackets`, `Top and trousers close in colour`], no: [`Long coats`, `Turn-ups`] }
    : e === `tall`
      ? { yes: [`Long coats`], no: [] }
      : oa;
}
function la(e) {
  const t = t =>
    (e.look.rules ?? []).some(e => e.say === `never` && e.tone === t && !e.slot && !e.type);
  return Object.keys(r)
    .map(n => {
      const i = { type: `knit`, hex: r[n].hex, name: ``, texture: `knit` };
      return { tone: n, value: ae(o(i, e)) + (t(n) ? -2 : 0) };
    })
    .sort((e, t) => t.value - e.value);
}
function ua(e) {
  const t = [
    sa(e.shape),
    ca(e.shape),
    (function (e) {
      const t = ne(e);
      return t === void 0 || t >= 33
        ? oa
        : {
            yes: [`Simple, current shapes`],
            no: [
              `Padded gilets`,
              `Blazer with chinos`,
              ...(e.look.seems === `younger` ? [`Hoodie with sweatpants`, `Loud prints`] : []),
            ],
          };
    })(e),
  ];
  const n = t.flatMap(e => e.yes);
  const r = t.flatMap(e => e.no).filter(e => !n.includes(e));
  const i = e => [...new Set(e)].slice(0, 5);
  const a = la(e);
  const o = e => e.map(({ tone: e }) => e);
  return {
    yes: i(n),
    no: i(r),
    best: o(a.filter(({ value: e }) => e > 0.2).slice(0, 6)),
    worst: o(a.filter(({ value: e }) => e < -0.22).slice(-5)),
  };
}
var da = 600;
function fa() {
  const { s: e } = D();
  const t = ft();
  const [n, r] = L.useState(!1);
  if (!t || (!t.style && !t.lessons.length && !v(e, `search`))) {
    return null;
  }
  const { style: i, lessons: a } = t;
  return R.jsxs(`section`, {
    'aria-label': `Your style`,
    children: [
      R.jsx(M, { title: `Your style` }),
      n
        ? R.jsx(ma, { style: i, close: () => r(!1) })
        : R.jsx(pa, { style: i, onEdit: () => r(!0) }),
      a.length > 0 && R.jsx(ha, { lessons: a }),
    ],
  });
}
var pa = ({ style: e, onEdit: t }) =>
  R.jsxs(R.Fragment, {
    children: [
      e && R.jsx(`p`, { className: `mb-2 text-sm`, children: e.words }),
      R.jsxs(`div`, {
        className: `flex items-center justify-between gap-3`,
        children: [
          R.jsx(`span`, {
            className: `text-[13px] text-muted-foreground`,
            children: e
              ? e.isCorrected
                ? `In your words`
                : `From the pictures of ${C(e.pieces, `piece`)} you wear most`
              : `Read from your photos at the first search for clothes`,
          }),
          R.jsxs(S, {
            variant: `outline`,
            size: `sm`,
            onClick: t,
            children: [R.jsx(k, { name: `edit`, size: 16 }), e ? `Correct` : `Describe it`],
          }),
        ],
      }),
    ],
  });
function ma({ style: e, close: t }) {
  const { act: n } = D();
  const [r, i] = L.useState(e?.words ?? ``);
  const a = async e => {
    (await n(`PATCH`, `/api/finds/style`, { words: e }, `Saved`)) && t();
  };
  return R.jsxs(`form`, {
    className: `grid gap-2`,
    onSubmit: e => {
      e.preventDefault(), a(r.trim() || null);
    },
    children: [
      R.jsx(ut, {
        'aria-label': `Your style`,
        rows: 5,
        autoFocus: !0,
        maxLength: da,
        value: r,
        onChange: e => i(e.target.value),
      }),
      R.jsxs(`div`, {
        className: `flex flex-wrap gap-2`,
        children: [
          R.jsx(S, { size: `sm`, children: `Save` }),
          R.jsx(S, {
            type: `button`,
            variant: `outline`,
            size: `sm`,
            onClick: t,
            children: `Cancel`,
          }),
          e?.isCorrected &&
            R.jsx(S, {
              type: `button`,
              variant: `ghost`,
              size: `sm`,
              onClick: () => a(null),
              children: `Read from my photos`,
            }),
        ],
      }),
    ],
  });
}
function ha({ lessons: e }) {
  const { act: t } = D();
  const n = e => t(`DELETE`, `/api/finds/lessons/${encodeURIComponent(e)}`, void 0, `Removed`);
  return R.jsxs(`div`, {
    className: `mt-5`,
    children: [
      R.jsx(`h3`, { className: `mb-2 text-sm font-medium`, children: `Fewer finds with` }),
      R.jsx(`ul`, {
        className: `flex flex-wrap gap-2`,
        children: e.map(({ key: e, words: t }) =>
          R.jsxs(
            `li`,
            {
              className: `inline-flex h-11 items-center rounded-md border pl-3 text-sm pointer-fine:h-9`,
              children: [
                t,
                R.jsx(`button`, {
                  type: `button`,
                  'aria-label': `Remove ${t}`,
                  onClick: () => n(e),
                  className: `-my-px grid h-11 w-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9`,
                  children: R.jsx(k, { name: `close`, size: 16 }),
                }),
              ],
            },
            e,
          ),
        ),
      }),
    ],
  });
}
var ga = 1920;
var _a = 13;
function eo() {
  const { look: e, save: t } = P();
  return R.jsxs(`section`, {
    children: [
      R.jsx(M, { title: `Age` }),
      R.jsxs(`div`, {
        className: `grid grid-cols-2 gap-4`,
        children: [
          R.jsx(to, { saved: e.born, onSave: e => t({ born: e ?? null }) }, e.born),
          R.jsxs(`div`, {
            className: `col-span-full grid justify-items-start gap-1.5 text-sm`,
            children: [
              R.jsx(`span`, { className: `font-medium`, children: `People think I am` }),
              R.jsx(N, {
                label: `People think I am`,
                value: e.seems ?? `same`,
                onChange: e => t({ seems: e === `same` ? null : e }),
                options: [
                  [`younger`, `Younger`],
                  [`same`, `My age`],
                  [`older`, `Older`],
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
function to({ saved: e, onSave: t }) {
  const [n, r] = L.useState(e);
  const i = new Date().getFullYear() - _a;
  const a = n !== void 0 && (n < ga || n > i);
  const o = () => {
    n !== e && !a && t(n);
  };
  return R.jsxs(`label`, {
    className: `grid content-start gap-1.5 text-sm`,
    children: [
      `Birth year`,
      R.jsx(dt, {
        className: w(mt, `aria-invalid:border-destructive`),
        inputMode: `numeric`,
        value: n,
        onChange: r,
        onBlurCapture: o,
        onKeyDown: e => {
          e.key === `Enter` && o();
        },
        'aria-invalid': a,
        placeholder: `1999`,
      }),
    ],
  });
}
var V = [
  `navy`,
  `black`,
  `white`,
  `cream`,
  `grey`,
  `charcoal`,
  `sky`,
  `olive`,
  `green`,
  `burgundy`,
  `orange`,
  `beige`,
  `brown`,
  `teal`,
];
var no = 0.7;
var ro = (e, t) => (V.indexOf(e) * 5 + t * 3) % V.length;
function io({ scores: e, timesSeen: t, round: n }) {
  const r = e => t.get(e) ?? 0;
  const [i] = [...V].sort((e, t) => r(e) - r(t) || ro(e, n) - ro(t, n));
  const a = t => Math.abs((e[t] ?? 0) - (e[i] ?? 0));
  const [o] = V.filter(e => e !== i).sort((e, t) => r(e) - r(t) || a(e) - a(t));
  return n % 2 ? [i, o] : [o, i];
}
var ao = e => ({ ...e, pair: io(e) });
var oo = (e = {}) => ao({ scores: { ...e }, timesSeen: new Map(), round: 0 });
function so(e, t) {
  const { scores: n, pair: r, round: i } = e;
  const a = new Map(e.timesSeen);
  for (const e of r) {
    a.set(e, (a.get(e) ?? 0) + 1);
  }
  const o = r[0] === t ? r[1] : r[0];
  return ao({
    scores: t
      ? (function (e, t, n) {
          const r = e[t] ?? 0;
          const i = e[n] ?? 0;
          const a = no / (1 + Math.exp(3 * (r - i)));
          return { ...e, [t]: Math.min(1, r + a), [n]: Math.max(-1, i - a) };
        })(n, t, o)
      : n,
    timesSeen: a,
    round: i + 1,
  });
}
var co = e => Object.fromEntries(Object.entries(e).map(([e, t]) => [e, Math.round(t * 100) / 100]));
var lo = 3;
function uo({ photoId: e, close: t }) {
  const { look: n, save: r } = P();
  const [a, o] = L.useState(() => oo(n.tones));
  const { pair: s, round: c, scores: l } = a;
  const u = e => o(so(a, e));
  const d = async () => {
    (await r({ tones: co(l) })) && t();
  };
  return R.jsx(i, {
    title: `Which looks better on you?`,
    close: t,
    isWide: !0,
    children:
      c >= 14
        ? R.jsx(`div`, {
            className: `flex justify-end`,
            children: R.jsx(S, { onClick: d, children: `Save` }),
          })
        : R.jsxs(R.Fragment, {
            children: [
              R.jsx(`div`, {
                className: `mx-auto grid w-full max-w-2xl grid-cols-2 gap-3`,
                children: s.map(t => R.jsx(fo, { photoId: e, tone: t, onChoose: () => u(t) }, t)),
              }),
              R.jsxs(`div`, {
                className: `flex items-center justify-between gap-3`,
                children: [
                  R.jsxs(`span`, {
                    className: `text-sm text-muted-foreground tabular-nums`,
                    children: [c + 1, ` of `, 14],
                  }),
                  R.jsxs(`span`, {
                    className: `flex gap-2`,
                    children: [
                      R.jsx(S, {
                        variant: `outline`,
                        size: `sm`,
                        onClick: () => u(),
                        children: `Same`,
                      }),
                      c > lo &&
                        R.jsx(S, {
                          variant: `outline`,
                          size: `sm`,
                          onClick: d,
                          children: `Save now`,
                        }),
                    ],
                  }),
                ],
              }),
            ],
          }),
  });
}
var fo = ({ photoId: e, tone: t, onChoose: n }) =>
  R.jsxs(`button`, {
    type: `button`,
    onClick: n,
    'aria-label': r[t].name,
    className: `grid gap-2 text-sm`,
    children: [
      R.jsxs(`span`, {
        className: `block overflow-hidden`,
        children: [
          R.jsx(`img`, {
            src: x(e, 640),
            alt: ``,
            className: `block aspect-square w-full object-cover object-top`,
            draggable: !1,
          }),
          R.jsx(`span`, {
            className: `block aspect-[2/1] w-full`,
            style: { background: r[t].hex },
          }),
        ],
      }),
      r[t].name,
    ],
  });
var po = { clothes: `any`, tone: `any`, cut: `any`, pattern: `any` };
function mo(e) {
  const [t, n] = e.split(`:`);
  switch (t) {
    case `slot`:
      return { slot: n };
    case `type`:
      return { type: n };
    default:
      return {};
  }
}
var ho = ({ clothes: e, tone: t, cut: n, pattern: r }) => ({
  ...mo(e),
  ...(t !== `any` && { tone: t }),
  ...(n !== `any` && { cut: n }),
  ...(r !== `any` && { pattern: r }),
});
var go = () => crypto.randomUUID?.().slice(0, 12) ?? String(Date.now());
function _o(e) {
  const { look: t, save: n } = P();
  const [r, i] = L.useState(`never`);
  const [a, o] = L.useState(po);
  const s = ho(a);
  const l = c(s);
  return {
    say: r,
    setSay: i,
    fields: a,
    setField: (e, t) => o(n => ({ ...n, [e]: t })),
    name: l,
    add: async () => {
      const i = (t.rules ?? []).filter(e => c(e) !== l);
      const a = { id: go(), say: r, at: Date.now(), ...s };
      (await n({ rules: [...i, a] }, `Added`)) && e();
    },
  };
}
var es = [`any`, `Any`];
var ts = [es, ...Object.keys(r).map(e => [e, r[e].name])];
var ns = [es, [`slim`, `Slim`], [`straight`, `Straight`], [`wide`, `Wide`]];
var rs = [
  es,
  [`plain`, `Plain`],
  [`stripe`, `Stripes`],
  [`check`, `Checks`],
  [`print`, `Prints`],
  [`colourblock`, `Colour block`],
];
var is = [`top`, `mid`, `outer`, `bottom`, `full`, `shoes`, `extra`].map(e => ({
  slot: e,
  name: E[e],
  types: Object.keys(y).filter(t => y[t].slot === e),
}));
var as = R.jsxs(R.Fragment, {
  children: [
    R.jsx(h, { value: `any`, children: `Any` }),
    is.map(({ slot: e, name: t, types: n }) =>
      R.jsxs(
        p,
        {
          children: [
            R.jsx(re, { children: t }),
            R.jsxs(h, { value: `slot:${e}`, children: [`All `, t.toLowerCase()] }),
            n.map(e => R.jsx(h, { value: `type:${e}`, children: y[e].label }, e)),
          ],
        },
        e,
      ),
    ),
  ],
});
var os = e => e.map(([e, t]) => R.jsx(h, { value: e, children: t }, e));
var ss = [
  { name: `clothes`, label: `Type`, options: as },
  { name: `tone`, label: `Colour`, options: os(ts) },
  { name: `cut`, label: `Cut`, options: os(ns) },
  { name: `pattern`, label: `Pattern`, options: os(rs) },
];
function cs({ close: e }) {
  const { say: t, setSay: r, fields: a, setField: o, name: s, add: c } = _o(e);
  return R.jsxs(i, {
    title: `Add like or dislike`,
    close: e,
    children: [
      R.jsx(N, {
        label: `Like or dislike`,
        value: t,
        onChange: r,
        options: [
          [`never`, `Never`],
          [`love`, `More of this`],
        ],
      }),
      R.jsx(`div`, {
        className: `grid grid-cols-2 gap-4`,
        children: ss.map(e =>
          R.jsxs(
            `label`,
            {
              className: `grid gap-1.5 text-sm`,
              children: [
                e.label,
                R.jsxs(n, {
                  value: a[e.name],
                  onValueChange: t => o(e.name, t),
                  children: [
                    R.jsx(u, {
                      'aria-label': e.label,
                      className: `h-11! w-full pointer-fine:h-9!`,
                      children: R.jsx(d, {}),
                    }),
                    R.jsx(_e, { children: e.options }),
                  ],
                }),
              ],
            },
            e.name,
          ),
        ),
      }),
      R.jsxs(`div`, {
        className: `flex items-center justify-between gap-4`,
        children: [
          R.jsx(`p`, { className: `text-sm text-muted-foreground`, children: s }),
          R.jsx(S, { disabled: !s, onClick: c, children: `Add` }),
        ],
      }),
    ],
  });
}
function ls({ onAdd: e }) {
  const { look: t, save: n } = P();
  const r = t.rules ?? [];
  const i = e => n({ rules: r.filter(t => t.id !== e) }, `Removed`);
  return R.jsxs(`section`, {
    children: [
      R.jsx(M, {
        title: `Likes and dislikes`,
        children: R.jsxs(S, {
          variant: `outline`,
          size: `sm`,
          onClick: e,
          children: [R.jsx(k, { name: `plus`, size: 16 }), `Add`],
        }),
      }),
      r.length > 0 &&
        R.jsx(`ul`, {
          className: `divide-y border-y`,
          children: r.map(e => R.jsx(us, { rule: e, onRemove: () => i(e.id) }, e.id)),
        }),
    ],
  });
}
function us({ rule: e, onRemove: t }) {
  const n = c(e);
  const r = e.say === `love`;
  return R.jsxs(`li`, {
    className: `flex min-h-12 items-center gap-3 text-sm`,
    children: [
      R.jsx(k, { name: r ? `up` : `down`, size: 18 }),
      R.jsxs(`span`, {
        className: `flex-1`,
        children: [
          n,
          R.jsx(`span`, { className: `sr-only`, children: r ? `, more of this` : `, never` }),
        ],
      }),
      R.jsx(S, {
        variant: `ghost`,
        size: `icon`,
        'aria-label': `Remove ${n.toLowerCase()}`,
        onClick: t,
        children: R.jsx(k, { name: `close`, size: 16 }),
      }),
    ],
  });
}
var ds = ({ advice: e, items: t }) =>
  (e?.pieces ?? []).flatMap(e => {
    const n = t.find(({ id: t }) => t === e.id);
    return n ? [{ ...e, item: n }] : [];
  });
function fs() {
  const { s: e, act: t } = D();
  const { advice: n } = e;
  const r = v(e, `read`);
  const i = e.notices.some(e => e.key === `style:running`);
  const a = e.notices.find(e => e.key === `style`);
  const o = e.bodyPhotos.some(({ kind: e }) => e === `face` || e === `front`);
  const [s, c] = L.useState(null);
  const l = o && (s ?? !n);
  const u = tr(r && o)?.read;
  if (!r && !n) {
    return null;
  }
  const d = ds(e);
  return R.jsxs(`section`, {
    'aria-label': `Advice`,
    children: [
      R.jsx(M, {
        title: `Advice`,
        note: n && !i ? st(n.at) : void 0,
        children:
          r &&
          R.jsx(S, {
            variant: `outline`,
            size: `sm`,
            disabled: i || (l && !u),
            onClick: () => t(`POST`, `/api/style/advice`, { photos: l }),
            children: R.jsx(ps, { isBusy: i, children: n ? `Update` : `Get advice` }),
          }),
      }),
      n?.sum &&
        R.jsx(`p`, { className: `max-w-prose text-[15px] leading-relaxed`, children: n.sum }),
      a && !i && R.jsx(`p`, { className: `text-sm text-destructive`, children: a.body }),
      r &&
        o &&
        R.jsxs(`div`, {
          className: `mt-2`,
          children: [
            R.jsx(er, {
              isOn: l,
              onChange: c,
              children: R.jsx(`span`, { className: `text-sm`, children: `Send my photos along` }),
            }),
            l &&
              u &&
              R.jsxs(`p`, {
                className: `text-[13px] text-muted-foreground`,
                children: [`Your selfie and full-length photo go to `, u],
              }),
          ],
        }),
      d.length > 0 &&
        R.jsxs(`div`, {
          className: `mt-6 grid gap-6`,
          children: [
            R.jsx(ms, { title: `Works on you`, pieces: d.filter(({ works: e }) => e) }),
            R.jsx(ms, { title: `Works less`, pieces: d.filter(({ works: e }) => !e) }),
          ],
        }),
    ],
  });
}
var ps = ({ isBusy: e, children: t }) => (e ? R.jsx(rt, { label: `Working` }) : t);
function ms({ title: e, pieces: t }) {
  return t.length
    ? R.jsxs(`div`, {
        children: [
          R.jsx(`h3`, { className: `mb-2 text-sm text-muted-foreground`, children: e }),
          R.jsx(`ul`, {
            className: `divide-y border-y`,
            children: t.map(({ item: e, text: t }) =>
              R.jsx(
                `li`,
                {
                  children: R.jsxs(`a`, {
                    href: ct(e),
                    className: `flex items-center gap-3 py-2 text-sm no-underline`,
                    children: [
                      R.jsx(`span`, {
                        className: `h-14 w-11 shrink-0 bg-tile p-0.5`,
                        children: R.jsx(_n, {
                          item: e,
                          width: 160,
                          alt: ``,
                          className: `size-full object-contain`,
                        }),
                      }),
                      R.jsxs(`span`, {
                        className: `min-w-0 flex-1`,
                        children: [
                          R.jsx(`span`, { className: `block truncate`, children: e.name }),
                          R.jsx(`span`, {
                            className: `block text-[13px] text-muted-foreground`,
                            children: t,
                          }),
                        ],
                      }),
                      R.jsx(k, { name: `next`, size: 16 }),
                    ],
                  }),
                },
                e.id,
              ),
            ),
          }),
        ],
      })
    : null;
}
var hs = ({ title: e, children: t }) =>
  R.jsxs(`div`, {
    children: [R.jsx(`p`, { className: `mb-2 text-sm text-muted-foreground`, children: e }), t],
  });
var gs = ({ best: e, worst: t, onCompare: n }) =>
  R.jsxs(`section`, {
    children: [
      R.jsx(M, {
        title: `Colours`,
        children:
          n && R.jsx(S, { variant: `outline`, size: `sm`, onClick: n, children: `Compare` }),
      }),
      e.length || t.length
        ? R.jsxs(`div`, {
            className: `grid gap-5`,
            children: [
              R.jsx(_s, { title: `Suit you`, tones: e }),
              R.jsx(_s, { title: `Avoid`, tones: t }),
            ],
          })
        : R.jsx(`p`, {
            className: `text-sm text-muted-foreground`,
            children: `Shown once your photos are read`,
          }),
    ],
  });
var _s = ({ title: e, tones: t }) =>
  t.length > 0 &&
  R.jsx(hs, {
    title: e,
    children: R.jsx(`ul`, {
      className: `grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6`,
      children: t.map(e =>
        R.jsxs(
          `li`,
          {
            className: `text-xs`,
            children: [
              R.jsx(`span`, {
                className: `mb-1.5 block aspect-[3/2] border border-foreground/10`,
                style: { background: r[e].hex },
              }),
              r[e].name,
            ],
          },
          e,
        ),
      ),
    }),
  });
var ec = ({ suits: e, avoid: t }) =>
  (e.length > 0 || t.length > 0) &&
  R.jsxs(`section`, {
    children: [
      R.jsx(M, { title: `Shapes` }),
      R.jsxs(`div`, {
        className: `grid gap-5 sm:grid-cols-2`,
        children: [
          R.jsx(tc, { title: `Suit you`, icon: `ok`, shapes: e }),
          R.jsx(tc, { title: `Avoid`, icon: `bad`, shapes: t }),
        ],
      }),
    ],
  });
var tc = ({ title: e, icon: t, shapes: n }) =>
  n.length > 0 &&
  R.jsx(hs, {
    title: e,
    children: R.jsx(`ul`, {
      className: `grid gap-2 text-sm`,
      children: n.map(e =>
        R.jsxs(
          `li`,
          { className: `flex items-center gap-2`, children: [R.jsx(k, { name: t, size: 16 }), e] },
          e,
        ),
      ),
    }),
  });
var nc = [`skin`, `hair`, `eyes`, `white`];
var rc = [`skin`, `hair`, `eyes`];
function ic({ skin: e, hair: t, eyes: n, bald: r }) {
  return {
    ...(e && { skin: e }),
    ...(t && { hair: t, bald: null }),
    ...(n && { eyes: n }),
    ...(r && { bald: !0 }),
  };
}
function ac(e, t) {
  const { say: n } = D();
  const { look: r, save: i } = P();
  const [a, o] = L.useState({});
  const [s, c] = L.useState(`skin`);
  const [l, u] = L.useState({});
  const [d, f] = L.useState(!1);
  const p = L.useRef(0);
  const m = async t => {
    p.current += 1;
    const r = p.current;
    const i = () => r === p.current;
    f(!0);
    try {
      const n = { photo: e, ...(t && { points: t }) };
      const { data: r } = await T(`POST`, `/api/style/colours`, n);
      if (!i()) {
        return;
      }
      u(r), t || o(r.points);
    } catch (e) {
      i() && n(e.message, { bad: !0 });
    } finally {
      i() && f(!1);
    }
  };
  return {
    spots: a,
    part: s,
    setPart: c,
    measured: l,
    isBusy: d,
    measure: m,
    mark: e => {
      const t = { ...a, [s]: e };
      const n = nc[nc.indexOf(s) + 1];
      o(t), !a[s] && n && c(n), t.skin && m(t);
    },
    save: async () => {
      const e = rc.filter(e => l[e]).map(e => [e, `photo`]);
      const n = { ...r.src, ...Object.fromEntries(e) };
      (await i({ ...ic(l), src: n })) && t();
    },
  };
}
var oc = [
  { part: `skin`, name: `Skin` },
  { part: `hair`, name: `Hair` },
  { part: `eyes`, name: `Eye` },
  { part: `white`, name: `White` },
];
var sc = {
  skin: `Tap your cheek`,
  hair: `Tap your hair`,
  eyes: `Tap the coloured ring of one eye`,
  white: `Tap something white, if there is any`,
};
function cc({ photoId: e, close: t }) {
  const { s: n } = D();
  const {
    spots: r,
    part: a,
    setPart: o,
    measured: s,
    isBusy: c,
    measure: l,
    mark: u,
    save: d,
  } = ac(e, t);
  const f = sc[a];
  const p = e => (e === `white` ? (r.white ? `#fff` : void 0) : s[e]);
  return R.jsx(i, {
    title: `Colours from photo`,
    close: t,
    isWide: !0,
    children: R.jsxs(`div`, {
      className: `grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_240px]`,
      children: [
        R.jsx(dc, { photoId: e, instruction: f, spots: r, onTap: u }),
        R.jsxs(`div`, {
          className: `grid gap-5`,
          children: [
            R.jsx(`p`, { className: `text-sm`, children: f }),
            R.jsx(`ul`, {
              className: `divide-y border-y`,
              children: oc.map(({ part: e, name: t }) =>
                R.jsx(
                  `li`,
                  {
                    children: R.jsxs(`button`, {
                      type: `button`,
                      'aria-pressed': a === e,
                      onClick: () => o(e),
                      className: `flex h-11 w-full items-center gap-3 text-sm text-muted-foreground aria-pressed:text-foreground`,
                      children: [
                        R.jsx(`span`, {
                          className: `size-6 rounded-full border border-foreground/15`,
                          style: { background: p(e) },
                        }),
                        t,
                        r[e] && R.jsx(k, { name: `ok`, size: 16 }),
                      ],
                    }),
                  },
                  e,
                ),
              ),
            }),
            R.jsxs(`div`, {
              className: `flex flex-wrap items-center gap-2`,
              children: [
                R.jsx(S, { size: `sm`, disabled: !s.skin || c, onClick: d, children: `Save` }),
                v(n, `read`) &&
                  R.jsx(S, {
                    variant: `outline`,
                    size: `sm`,
                    disabled: c,
                    onClick: () => l(),
                    children: `Find for me`,
                  }),
                c && R.jsx(rt, {}),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
var lc = e => Math.min(1, Math.max(0, e));
function uc({ currentTarget: e, clientX: t, clientY: n }) {
  const r = e.getBoundingClientRect();
  return [lc((t - r.left) / r.width), lc((n - r.top) / r.height)];
}
var dc = ({ photoId: e, instruction: t, spots: n, onTap: r }) =>
  R.jsxs(`button`, {
    type: `button`,
    onClick: e => r(uc(e)),
    className: `relative block w-full max-w-md cursor-crosshair justify-self-center`,
    'aria-label': t,
    children: [
      R.jsx(`img`, { src: x(e, 960), alt: ``, className: `block w-full`, draggable: !1 }),
      oc.map(({ part: e, name: t }) => {
        const r = n[e];
        return (
          r &&
          R.jsx(
            `span`,
            {
              className: `pointer-events-none absolute size-5 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]`,
              style: { left: `${r[0] * 100}%`, top: `${r[1] * 100}%` },
              title: t,
            },
            e,
          )
        );
      }),
    ],
  });
function fc({ label: e, value: t, colours: n, onChange: r, children: i }) {
  const a = t && !n.some(([, e]) => e === t) ? [[`Measured`, t], ...n] : n;
  return R.jsxs(`div`, {
    role: `group`,
    'aria-label': e,
    children: [
      R.jsx(`p`, { className: `mb-1.5 text-sm font-medium`, children: e }),
      R.jsxs(`div`, {
        className: `flex flex-wrap gap-1.5`,
        children: [
          a.map(([e, n]) =>
            R.jsx(
              `button`,
              {
                type: `button`,
                title: e,
                'aria-label': e,
                'aria-pressed': n === t,
                onClick: () => r(n),
                className: `size-11 rounded-full border border-foreground/15 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground pointer-fine:size-9`,
                style: { background: n },
              },
              n,
            ),
          ),
          i,
        ],
      }),
    ],
  });
}
function pc({ close: e }) {
  const { s: t } = D();
  const { look: n, save: r } = P();
  const [a, o] = L.useState(!1);
  const s = t.bodyPhotos.find(e => e.kind === `face`);
  const c = e => ({ ...n.src, [e]: `you` });
  return a && s
    ? R.jsx(cc, { photoId: s.id, close: () => o(!1) })
    : R.jsx(i, {
        title: `How you look`,
        close: e,
        children: R.jsxs(`div`, {
          className: `grid gap-5`,
          children: [
            R.jsx(fc, {
              label: `Skin`,
              value: n.skin,
              colours: fn,
              onChange: e => r({ skin: e, src: c(`skin`) }),
            }),
            R.jsx(fc, {
              label: `Hair`,
              value: n.bald ? void 0 : n.hair,
              colours: un,
              onChange: e => r({ hair: e, bald: null, src: c(`hair`) }),
              children: R.jsx(mc, {
                isOn: !!n.bald,
                onClick: () => r({ bald: !n.bald || null, src: c(`hair`) }),
              }),
            }),
            R.jsx(fc, {
              label: `Eyes`,
              value: n.eyes,
              colours: _t,
              onChange: e => r({ eyes: e, src: c(`eyes`) }),
            }),
            R.jsx(gc, {}),
            R.jsxs(`div`, {
              className: `flex justify-between gap-2`,
              children: [
                s
                  ? R.jsx(S, {
                      variant: `outline`,
                      size: `sm`,
                      onClick: () => o(!0),
                      children: `Tap in photo`,
                    })
                  : R.jsx(`span`, {}),
                R.jsx(S, { size: `sm`, onClick: e, children: `Done` }),
              ],
            }),
          ],
        }),
      });
}
var mc = ({ isOn: e, onClick: t }) =>
  R.jsx(`button`, {
    type: `button`,
    'aria-pressed': e,
    onClick: t,
    className: `h-11 rounded-full border px-3 text-[13px] aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-fine:h-9`,
    children: `None`,
  });
var hc = `auto`;
function gc() {
  const { s: e } = D();
  const { look: t, save: r } = P();
  const i = ee({ ...e.settings, look: { ...t, build: void 0 } }).build;
  const a = on.find(([e]) => e === i)?.[1];
  return R.jsxs(`label`, {
    className: `grid gap-1.5 text-sm`,
    children: [
      `Build`,
      R.jsxs(n, {
        value: t.build ?? hc,
        onValueChange: e =>
          r(
            e === hc
              ? { build: null, src: { ...t.src, build: void 0 } }
              : { build: e, src: { ...t.src, build: `you` } },
          ),
        children: [
          R.jsx(u, {
            'aria-label': `Build`,
            className: `h-11! w-full pointer-fine:h-9!`,
            children: R.jsx(d, {}),
          }),
          R.jsxs(_e, {
            children: [
              R.jsx(h, {
                value: hc,
                children: a ? `From measurements, ${a.toLowerCase()}` : `Not set`,
              }),
              on.map(([e, t]) => R.jsx(h, { value: e, children: t }, e)),
            ],
          }),
        ],
      }),
    ],
  });
}
var _c = () =>
  R.jsxs(`section`, {
    'aria-label': `How you look`,
    children: [
      R.jsx(M, { title: `How you look`, children: R.jsx(el, {}) }),
      R.jsxs(`div`, {
        className: `grid gap-4`,
        children: [R.jsx(or, { kinds: pn, className: `max-w-72 grid-cols-2` }), R.jsx(ln, {})],
      }),
    ],
  });
function el() {
  const { s: e } = D();
  const { look: t } = P();
  const [n, r] = L.useState(!1);
  return !(t.skin || t.hair || t.eyes || t.build) && v(e, `read`)
    ? null
    : R.jsxs(R.Fragment, {
        children: [
          R.jsxs(S, {
            variant: `outline`,
            size: `sm`,
            onClick: () => r(!0),
            children: [R.jsx(k, { name: `edit`, size: 16 }), `Change`],
          }),
          n && R.jsx(pc, { close: () => r(!1) }),
        ],
      });
}
function tl() {
  const { s: e } = D();
  const { look: t } = P();
  const { advice: n, bodyPhotos: r, items: i, settings: a } = e;
  const [o, s] = L.useState(null);
  const c = L.useMemo(() => ua(et(i, a)), [i, a]);
  const l = r.find(e => e.kind === `face`);
  const u = () => s(null);
  return R.jsxs(`div`, {
    className: `grid items-start gap-12 lg:grid-cols-2 lg:gap-16`,
    children: [
      R.jsxs(`div`, {
        className: `grid gap-12`,
        children: [R.jsx(fa, {}), R.jsx(_c, {}), R.jsx(eo, {}), R.jsx(gt, {}, t.note)],
      }),
      R.jsxs(`div`, {
        className: `grid gap-12`,
        children: [
          R.jsx(gs, { best: c.best, worst: c.worst, onCompare: l && (() => s(`compare`)) }),
          R.jsx(ec, {
            suits: n?.suits?.length ? n.suits : c.yes,
            avoid: n?.avoid?.length ? n.avoid : c.no,
          }),
          R.jsx(hn, {}),
          R.jsx(ls, { onAdd: () => s(`rule`) }),
          R.jsx(fs, {}),
        ],
      }),
      o === `compare` && l && R.jsx(uo, { photoId: l.id, close: u }),
      o === `rule` && R.jsx(cs, { close: u }),
    ],
  });
}
function nl({ bodyPhotos: e }) {
  const t = !!F(e, `front`);
  const n = !!F(e, `face`);
  return t
    ? n
      ? ``
      : `Add a face photo first`
    : n
      ? `Add a front photo first`
      : `Add a front and a face photo first`;
}
function rl() {
  const { s: e, act: t } = D();
  const [n, r] = L.useState(`relaxed`);
  const [i, a] = L.useState(!1);
  const o = fr(e.bodyPhotos);
  const s = e.tryons.filter(lr).sort((e, t) => t.created - e.created);
  const c = s[0];
  const l = async e => {
    a(!0), await e(), a(!1);
  };
  return {
    chosen: o,
    choices: s.filter(({ state: e, media: t }) => e === `ready` && t !== o?.id),
    working: s.find(e => e.state === `working`),
    error: c?.state === `failed` ? (c.error ?? `No picture this time`) : ``,
    missing: nl(e),
    isBusy: i,
    pose: n,
    setPose: r,
    make: () => l(() => t(`POST`, `/api/body/studio`, { pose: n })),
    choose: e => l(() => t(`POST`, `/api/body/studio/${e}/choose`, {}, `Used for try-ons`)),
    discard: e => l(() => t(`DELETE`, `/api/tryon/${e}`, void 0, `Deleted`)),
    remove: () => l(() => t(`DELETE`, `/api/body/photos/${o?.id}`, void 0, `Deleted`)),
  };
}
var il = { relaxed: `Relaxed`, pocket: `Pocket`, walking: `Walking`, turned: `Turned` };
function al() {
  const e = rl();
  const { askFirst: t, sheet: n } = ar();
  const r = tr(!0)?.tryon;
  const { chosen: i, choices: a, working: o, error: s, missing: c, isBusy: l } = e;
  const u = !!i || a.length > 0;
  return R.jsxs(`div`, {
    className: `grid gap-4`,
    children: [
      R.jsx(`p`, {
        className: `max-w-prose text-[15px] text-muted-foreground`,
        children: `You as a model in a studio, made from your photos. Try-ons start from it.`,
      }),
      (u || o) &&
        R.jsxs(`ul`, {
          className: `grid grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-4`,
          children: [
            o &&
              R.jsxs(`li`, {
                className: `grid aspect-[2/3] place-content-center justify-items-center gap-3 bg-card p-3 text-center text-sm`,
                children: [
                  R.jsx(rt, {}),
                  R.jsx(`span`, { role: `status`, children: o.step || `Making the picture` }),
                ],
              }),
            i && R.jsx(ol, { media: i.id, name: `In use`, isBusy: l, onDelete: e.remove }),
            a.map(t =>
              R.jsx(
                ol,
                {
                  media: t.media,
                  name: `Not used`,
                  isBusy: l,
                  onDelete: () => e.discard(t.id),
                  children: R.jsx(S, {
                    size: `sm`,
                    disabled: l,
                    onClick: () => e.choose(t.id),
                    children: `Use`,
                  }),
                },
                t.id,
              ),
            ),
          ],
        }),
      s && !o && R.jsx(`p`, { role: `alert`, className: `text-sm`, children: s }),
      R.jsxs(`div`, {
        className: `grid gap-1.5`,
        children: [
          R.jsx(`p`, { className: `text-sm text-muted-foreground`, children: `Pose` }),
          R.jsx(N, {
            label: `Pose`,
            value: e.pose,
            onChange: e.setPose,
            options: ur.map(e => [e, il[e]]),
          }),
        ],
      }),
      R.jsxs(`div`, {
        className: `grid justify-items-start gap-2`,
        children: [
          R.jsxs(S, {
            variant: u ? `outline` : `default`,
            disabled: !!c || !!o || l,
            onClick: () => t(e.make),
            children: [
              R.jsx(k, { name: u ? `refresh` : `camera`, size: 18 }),
              u ? `Make another` : `Make studio photo`,
            ],
          }),
          R.jsx(`p`, {
            className: `text-[13px] text-muted-foreground`,
            children: c || `Sends your photos${r ? ` to ${r}` : ``}. About 1 minute`,
          }),
        ],
      }),
      n,
    ],
  });
}
var ol = ({ media: e, name: t, isBusy: n, onDelete: r, children: i }) =>
  R.jsxs(`li`, {
    children: [
      R.jsxs(`a`, {
        href: x(e, 1600),
        target: `_blank`,
        rel: `noreferrer`,
        className: `relative block`,
        children: [
          R.jsx(`img`, {
            src: x(e, 1100),
            alt: `You, made by AI. ${t}`,
            className: `aspect-[2/3] w-full bg-tile object-cover object-top`,
          }),
          R.jsx(`span`, {
            className: `absolute bottom-2 left-2 rounded-sm bg-black/75 px-2 py-1 text-[13px] text-white`,
            children: `AI picture`,
          }),
        ],
      }),
      R.jsxs(`div`, {
        className: `flex min-h-11 items-center justify-between gap-1 text-[13px]`,
        children: [
          i ?? R.jsx(`span`, { children: t }),
          R.jsx(S, {
            variant: `ghost`,
            size: `icon`,
            className: `-mr-2 shrink-0`,
            'aria-label': `Delete studio photo`,
            title: `Delete`,
            disabled: n,
            onClick: r,
            children: R.jsx(k, { name: `trash`, size: 16 }),
          }),
        ],
      }),
    ],
  });
function sl() {
  const { s: e } = D();
  const [t, n] = L.useState(!1);
  const r = ir.filter(t => !F(e.bodyPhotos, t));
  return R.jsxs(R.Fragment, {
    children: [
      R.jsxs(S, {
        variant: `outline`,
        onClick: () => n(!0),
        children: [R.jsx(k, { name: `camera`, size: 18 }), `Take photos`],
      }),
      t && R.jsx(rr, { kinds: r.length ? r : ir, close: () => n(!1) }),
    ],
  });
}
var H = ({ title: e, action: t, children: n }) =>
  R.jsxs(`section`, { 'aria-label': e, children: [R.jsx(M, { title: e, children: t }), n] });
function cl() {
  const { s: e } = D();
  const t = cr(e);
  const n = v(e, `tryon`);
  return R.jsxs(`div`, {
    className: `grid gap-8`,
    children: [
      R.jsxs(`section`, {
        'aria-label': `Your photos`,
        className: `grid gap-3`,
        children: [
          R.jsx(`h2`, { className: `sr-only`, children: `Your photos` }),
          R.jsxs(`div`, {
            className: `flex flex-wrap items-center justify-between gap-3`,
            children: [
              R.jsx(`p`, {
                className: `max-w-prose text-[15px] text-muted-foreground`,
                children: `Fitted clothes, plain wall, daylight. Phone at waist height, 3 m away. They stay on your server until you ask for a try-on or advice.`,
              }),
              R.jsx(sl, {}),
            ],
          }),
          R.jsx(or, {}),
        ],
      }),
      n && R.jsx(H, { title: `Studio photo`, children: R.jsx(al, {}) }),
      (n || t.length > 0) &&
        R.jsx(H, {
          title: `Tried on`,
          action: n && R.jsx(ll, {}),
          children: R.jsx(ul, { tryOns: t }),
        }),
    ],
  });
}
var ll = () =>
  R.jsx(S, {
    asChild: !0,
    variant: `outline`,
    children: R.jsxs(`a`, {
      href: `#tryon`,
      children: [R.jsx(k, { name: `person`, size: 18 }), `Try on`],
    }),
  });
function ul({ tryOns: e }) {
  return e.length
    ? R.jsx(`ul`, {
        className: `grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5`,
        children: e.map(e =>
          R.jsx(
            `li`,
            {
              className: `min-w-0`,
              children: R.jsx(`a`, {
                href: `#tryon-/${encodeURIComponent(e.id)}`,
                className: `block no-underline`,
                children: R.jsx(dr, { tried: e, className: `aspect-[2/3]` }),
              }),
            },
            e.id,
          ),
        ),
      })
    : R.jsx(sr, { title: `Nothing yet`, drawing: `mirror` });
}
var dl = [`size`, `style`, `photos`];
var U = {
  size: `Size`,
  style: `Style`,
  photos: `Photos`,
  general: `General`,
  connections: `Connections`,
  alerts: `Alerts`,
  tablet: `Tablet`,
  data: `Data`,
  account: `Account`,
};
var fl = [
  { title: `About you`, sections: dl },
  { title: `Settings`, sections: le },
];
var pl = {
  settings: { section: `general` },
  weather: { section: `connections`, sheet: `weather` },
  place: { section: `connections`, sheet: `weather` },
  mail: { section: `connections`, sheet: `mail` },
  share: { section: `connections`, sheet: `share` },
  here: { section: `tablet`, sheet: `here` },
  restore: { section: `data`, sheet: `restore` },
};
var ml = e => [...dl, ...le].includes(e);
function hl({ settings: { sizes: e } }) {
  const t = [`top`, `bottom`, `shoes`].map(t => e[t]).filter(Boolean);
  return [...new Set(t)].join(`, `);
}
function gl({ settings: { look: e } }) {
  return e.skin ? (e.build ? `Colours and build` : `Colours`) : e.build ? `Build` : ``;
}
function _l({ bodyPhotos: e }) {
  return `${nr.filter(t => F(e, t)).length} of ${nr.length}`;
}
function eu({ settings: { place: e, calendars: t }, integrations: n }) {
  const r = t.length > 0 || A(n, `calendar`);
  return [e && `Weather`, A(n, `mail`) && `Gmail`, r && `Calendar`].filter(Boolean).join(`, `);
}
function tu(e, t) {
  switch (e) {
    case `size`:
      return hl(t);
    case `style`:
      return gl(t);
    case `photos`:
      return _l(t);
    case `connections`:
      return eu(t);
    case `alerts`:
      return t.settings.ntfy ? `ntfy` : ``;
    case `tablet`:
      return t.tablets.length ? C(t.tablets.length, `tablet`) : ``;
    default:
      return ``;
  }
}
function nu({ current: e }) {
  return R.jsx(`nav`, {
    'aria-label': `You`,
    className: `sticky top-20 grid gap-5 self-start`,
    children: fl.map(({ title: t, sections: n }) =>
      R.jsx(
        `ul`,
        {
          'aria-label': t,
          children: n.map(t =>
            R.jsx(
              `li`,
              {
                children: R.jsx(`a`, {
                  href: `#you-${t}`,
                  'aria-current': t === e ? `page` : void 0,
                  className: `flex min-h-11 items-center rounded-md px-3 text-[15px] text-muted-foreground no-underline hover:text-foreground aria-[current]:bg-card aria-[current]:text-foreground`,
                  children: U[t],
                }),
              },
              t,
            ),
          ),
        },
        t,
      ),
    ),
  });
}
function ru() {
  const { s: e } = D();
  return R.jsx(`nav`, {
    'aria-label': `You`,
    className: `grid gap-5`,
    children: fl.map(({ title: t, sections: n }) =>
      R.jsxs(
        `section`,
        {
          children: [
            R.jsx(`h2`, { className: `sr-only`, children: t }),
            R.jsx(`ul`, {
              className: `divide-y`,
              children: n.map(t =>
                R.jsx(
                  `li`,
                  {
                    children: R.jsxs(`a`, {
                      href: `#you-${t}`,
                      className: `flex min-h-14 press-row items-center gap-2 no-underline`,
                      children: [
                        R.jsx(`span`, { className: `flex-1`, children: U[t] }),
                        R.jsx(`span`, {
                          className: `truncate text-[15px] text-muted-foreground`,
                          children: tu(t, e),
                        }),
                        R.jsx(k, { name: `next`, size: 18 }),
                      ],
                    }),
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
}
function iu(e) {
  const { s: t, act: n } = D();
  const r = _r();
  const i = t.settings.body;
  const [a, o] = L.useState({});
  const [s, c] = L.useState(!1);
  const l = L.useMemo(() => sn(i, a), [i, a]);
  const u = tn(l);
  const d = e => o(t => ({ ...t, ...e }));
  return {
    body: l,
    unit: r,
    impossible: u,
    isInInches: r === `cm` && nn(l, u),
    hasChanges: Object.keys(a).length > 0,
    isSaving: s,
    setLength: (e, t) => d({ [e]: t ? dn(t, r) : null }),
    convert: () => d(mn(l, u)),
    save: async () => {
      c(!0);
      const t = await n(`PATCH`, `/api/settings`, { body: l }, `Saved`);
      c(!1), t && (o({}), e?.());
    },
  };
}
function au({ onSaved: e, label: t = `Save` }) {
  const { s: n } = D();
  const r = iu(e);
  const [i, a] = L.useState(null);
  const { body: o, isInInches: s, hasChanges: c } = r;
  const { dept: l } = n.settings;
  const u = L.useMemo(() => en(o, i, l), [o, i, l]);
  return R.jsxs(`form`, {
    onSubmit: e => {
      e.preventDefault(), r.save();
    },
    children: [
      R.jsx(`div`, {
        className: `grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-4`,
        children: gn.map(([e, t]) =>
          R.jsx(ou, { part: e, name: t, form: r, onFocus: () => a(e), onBlur: () => a(null) }, e),
        ),
      }),
      (s || c) &&
        R.jsxs(`div`, {
          className: `mt-4 flex justify-end gap-2`,
          children: [
            s &&
              R.jsx(S, {
                type: `button`,
                variant: `outline`,
                size: `sm`,
                onClick: r.convert,
                children: `Convert from inches`,
              }),
            c && R.jsx(S, { size: `sm`, disabled: r.isSaving, children: t }),
          ],
        }),
      R.jsx(su, { drawing: u }),
    ],
  });
}
function ou({ part: e, name: t, form: n, onFocus: r, onBlur: i }) {
  const { body: a, unit: o, impossible: s, isInInches: c, setLength: l } = n;
  const u = s.includes(e);
  return R.jsxs(`label`, {
    className: `grid content-start gap-1.5 text-sm`,
    children: [
      t,
      R.jsxs(`span`, {
        className: `relative`,
        children: [
          R.jsx(
            dt,
            {
              id: `fit-${e}`,
              className: w(mt, `pr-9 aria-invalid:border-destructive`),
              value: cn(a[e], o),
              onChange: t => l(e, t),
              'aria-label': `${t}, ${o}`,
              'aria-invalid': u,
              onFocusCapture: r,
              onBlurCapture: i,
            },
            o,
          ),
          R.jsx(`span`, {
            className: `pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[13px] font-normal text-muted-foreground`,
            'aria-hidden': `true`,
            children: o,
          }),
        ],
      }),
      u &&
        !c &&
        R.jsx(`span`, { className: `text-[13px] text-destructive`, children: `Check this` }),
    ],
  });
}
var su = ({ drawing: e }) =>
  R.jsx(gr, {
    type: `single`,
    collapsible: !0,
    className: `mt-5 border-t`,
    children: R.jsxs(hr, {
      value: `how`,
      className: `border-b!`,
      children: [
        R.jsx(pr, {
          className: `items-center py-3 font-normal hover:no-underline`,
          children: `How to measure`,
        }),
        R.jsxs(mr, {
          className: `grid gap-4 sm:grid-cols-2`,
          children: [
            R.jsx(`div`, {
              className: `grid place-items-center bg-tile py-3 [&>svg]:h-auto [&>svg]:max-h-[420px] [&>svg]:w-full`,
              dangerouslySetInnerHTML: { __html: e },
            }),
            R.jsx(`ol`, {
              className: `grid content-start gap-2.5`,
              children: gn.map(([e, t, n], r) =>
                R.jsxs(
                  `li`,
                  {
                    className: `grid grid-cols-[1.25rem_minmax(0,1fr)]`,
                    children: [
                      R.jsx(`span`, { className: `text-muted-foreground`, children: r + 1 }),
                      R.jsxs(`span`, {
                        children: [
                          t,
                          R.jsx(`span`, {
                            className: `block text-[13px] text-muted-foreground`,
                            children: n.replace(/\.$/, ``),
                          }),
                        ],
                      }),
                    ],
                  },
                  e,
                ),
              ),
            }),
          ],
        }),
      ],
    }),
  });
var cu = (e, t) =>
  e.filter(e => b(e) === t).sort((e, t) => +!!t.fit - !!e.fit || (t.total || 0) - (e.total || 0));
function lu() {
  const { s: e, byId: t } = D();
  const [n, r] = L.useState(null);
  const i = e.settings.body.refs ?? {};
  const a = ei.filter(t => e.items.some(e => b(e) === t));
  if (!a.length) {
    return null;
  }
  const o = e => {
    const n = i[e];
    return n ? t(n) : void 0;
  };
  return R.jsxs(`section`, {
    'aria-label': `Fits you best`,
    children: [
      R.jsx(M, { title: `Fits you best` }),
      R.jsx(`ul`, {
        className: `grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-4`,
        children: a.map(e =>
          R.jsx(
            `li`,
            {
              className: `min-w-0`,
              children: R.jsx(uu, { item: o(e), kindName: E[e], onOpen: () => r(e) }),
            },
            e,
          ),
        ),
      }),
      n && R.jsx(du, { kind: n, chosenId: i[n], close: () => r(null) }),
    ],
  });
}
var uu = ({ item: e, kindName: t, onOpen: n }) =>
  R.jsxs(`button`, {
    type: `button`,
    'aria-label': `${e ? `Change` : `Choose`} ${t.toLowerCase()}`,
    className: `block w-full text-left`,
    onClick: n,
    children: [
      R.jsx(`span`, {
        className: w(
          `relative mb-2 grid aspect-[8/5] place-items-center`,
          e ? `bg-tile` : `border border-dashed text-muted-foreground`,
        ),
        children: e
          ? R.jsx(_n, {
              item: e,
              width: 480,
              alt: ``,
              className: `absolute inset-0 size-full object-contain p-2`,
            })
          : R.jsx(k, { name: `plus` }),
      }),
      R.jsx(`span`, { className: `block truncate text-sm`, children: e?.name ?? `Choose` }),
      R.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: t }),
    ],
  });
function du({ kind: e, chosenId: t, close: n }) {
  const { s: r } = D();
  const i = ti();
  const a = async t => {
    await i(e, t), n();
  };
  return R.jsx(pt, {
    title: E[e],
    items: cu(r.items, e),
    describe: e => (e.fit ? e.size : `Not measured`),
    selectedId: t ?? ``,
    close: n,
    onPick: e => a(e.id),
    children:
      t &&
      R.jsx(S, {
        variant: `outline`,
        className: `justify-self-start`,
        onClick: () => a(),
        children: `Remove`,
      }),
  });
}
var fu = [`top`, `mid`, `outer`, `full`, `bottom`, `shoes`];
function pu(e) {
  const t = new Map();
  for (const { size: n, src: r } of e) {
    n && r.size !== `guess` && t.set(n, (t.get(n) ?? 0) + 1);
  }
  const [n] = [...t].sort(([, e], [, t]) => t - e);
  return n?.[0];
}
function mu(e, t) {
  return [...new Set(e.map(e => e.type))]
    .map(t => ({ key: t, label: y[t].label, usual: pu(e.filter(e => e.type === t)) }))
    .filter(e => e.usual && e.usual !== t);
}
function hu({ items: e, settings: t }) {
  const n = [];
  for (const r of fu) {
    const i = e.filter(e => b(e) === r);
    const a = !i.length && !t.sizes.full && t.dept === `men`;
    if (r === `full` && a) {
      continue;
    }
    const o = pu(i);
    n.push({ key: r, label: E[r], usual: o }, ...mu(i, o));
  }
  for (const e of Object.keys(t.sizes)) {
    e in y && !n.some(t => t.key === e) && n.push({ key: e, label: y[e].label });
  }
  return n;
}
function gu() {
  const { s: e, act: t } = D();
  const n = L.useMemo(() => hu(e), []);
  const r = L.useRef(e.settings.sizes);
  const i = (e, n) => {
    const i = Object.entries({ ...r.current, [e]: n });
    return (
      (r.current = Object.fromEntries(i.filter(([, e]) => e))),
      t(`PATCH`, `/api/settings`, { sizes: r.current }, `Saved`)
    );
  };
  return R.jsx(`div`, {
    className: `grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-3`,
    children: n.map(t =>
      R.jsx(_u, { row: t, value: e.settings.sizes[t.key] ?? ``, onSave: e => i(t.key, e) }, t.key),
    ),
  });
}
function _u({ row: e, value: t, onSave: n }) {
  const [r, i] = L.useState(t);
  return R.jsx(I, {
    label: e.label,
    children: R.jsx(_, {
      className: ht,
      value: r,
      maxLength: 40,
      autoComplete: `off`,
      placeholder: e.usual,
      onChange: e => i(e.target.value),
      onBlur: () => {
        r.trim() !== t && n(r.trim());
      },
      onKeyDown: e => {
        e.key === `Enter` && e.currentTarget.blur();
      },
    }),
  });
}
function ed() {
  const { s: e } = D();
  const t = j();
  return R.jsxs(`div`, {
    className: `grid gap-8`,
    children: [
      R.jsx(H, {
        title: `Usual sizes`,
        action: R.jsx(rn, { value: e.settings.dept, onChange: e => t({ dept: e }) }),
        children: R.jsx(gu, {}),
      }),
      R.jsx(H, { title: `Your body`, action: R.jsx(an, {}), children: R.jsx(au, {}) }),
      R.jsx(lu, {}),
    ],
  });
}
var td = 16;
var nd = 8e3;
async function rd() {
  return (
    (await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription()) ??
    null
  );
}
async function id() {
  const { key: e, data: t } = await T(`GET`, `/api/push/key`);
  return e ?? (typeof t == `string` ? t : t?.key) ?? ``;
}
function ad() {
  if (!it()) {
    return `unsupported`;
  }
  const e = Number(/OS (\d+)[_.]\d+/.exec(navigator.userAgent)?.[1] ?? 99);
  return de() || e < td ? `old` : `homescreen`;
}
async function od() {
  return isSecureContext
    ? !(`PushManager` in window) || !(`Notification` in window)
      ? ad()
      : Notification.permission === `denied`
        ? `blocked`
        : Notification.permission === `granted` && (await rd())
          ? `on`
          : `off`
    : `https`;
}
var sd = () =>
  Promise.race([
    navigator.serviceWorker.ready,
    new Promise((e, t) => {
      setTimeout(
        () => t(Error(`This page is not ready for alerts yet. Reload it and try again.`)),
        nd,
      );
    }),
  ]);
async function cd(e, t) {
  const n = await e.getSubscription();
  if (
    n &&
    !(function (e, t) {
      const n = e.options.applicationServerKey;
      return !!n && String(new Uint8Array(n)) !== String(t);
    })(n, t)
  ) {
    return n;
  }
  await n?.unsubscribe();
  try {
    return await e.subscribe({ userVisibleOnly: !0, applicationServerKey: t });
  } catch {
    throw Error(
      `This browser could not reach its alert service. Check the connection and try again.`,
    );
  }
}
async function ld() {
  if ((await Notification.requestPermission()) !== `granted`) {
    return od();
  }
  const { pushManager: e } = await sd();
  const t = await cd(
    e,
    (function (e) {
      const t = e
        .replace(/-/g, `+`)
        .replace(/_/g, `/`)
        .padEnd(Math.ceil(e.length / 4) * 4, `=`);
      return Uint8Array.from(atob(t), e => e.charCodeAt(0));
    })(await id()),
  );
  return (await T(`POST`, `/api/push/subscribe`, t.toJSON()), `on`);
}
async function ud() {
  const e = await rd();
  e &&
    (await T(`DELETE`, `/api/push/subscribe`, { endpoint: e.endpoint }).catch(() => {}),
    await e.unsubscribe());
}
function dd({ version: e }) {
  const { s: t, say: n } = D();
  return R.jsxs(a, {
    children: [
      R.jsx(g, {
        title: t.me?.email ?? `Signed in`,
        note: e && `Version ${e}`,
        children: R.jsxs(O, {
          onClick: async () => {
            const e = ue();
            try {
              await ud().catch(() => {}),
                await fe(() => {}),
                await T(`POST`, `/api/logout`),
                (location.hash = `#today`),
                dispatchEvent(new Event(`dresser:signed-out`));
            } catch (t) {
              e(), await tt(), n(t.message, { bad: !0 });
            }
          },
          children: [R.jsx(k, { name: `out` }), `Sign out`],
        }),
      }),
      R.jsx(fd, {}),
    ],
  });
}
function fd() {
  const { how: e, press: t, sheet: n } = se();
  if (!e) {
    return null;
  }
  const r = e === `https`;
  return R.jsxs(R.Fragment, {
    children: [
      R.jsx(g, {
        title: `Install app`,
        note: r && `Needs https on the server`,
        children: !r && R.jsx(O, { label: `Install app`, onClick: t, children: `Install` }),
      }),
      n,
    ],
  });
}
function W(e) {
  if (e?.state !== `error`) {
    return;
  }
  const t = e.detail?.split(/(?<=\.) /)[0].replace(/\.$/, ``);
  return R.jsx(`span`, { className: `text-destructive`, children: t ?? `Not working` });
}
function pd(e) {
  try {
    return new URL(e).host;
  } catch {
    return e;
  }
}
function md(e) {
  return e < 1e6
    ? `${Math.max(1, Math.round(e / 1e3))} KB`
    : e < 1e9
      ? `${Math.round(e / 1e6)} MB`
      : `${(e / 1e9).toFixed(1)} GB`;
}
var hd = e =>
  e
    .trim()
    .toLowerCase()
    .replace(/^.*@|^https?:\/\/(www\.)?|^www\.|\/.*$/g, ``);
function gd() {
  const { act: e, say: t } = D();
  const [n, r] = L.useState(null);
  const [i, a] = L.useState(!1);
  L.useEffect(() => {
    const e = () => {
      od().then(r, () => r(`unsupported`));
    };
    return (
      e(),
      document.addEventListener(`visibilitychange`, e),
      () => document.removeEventListener(`visibilitychange`, e)
    );
  }, []);
  const o = async () => {
    await ud(), r(`off`), t(`Alerts off`);
  };
  const s = async () => {
    const t = await ld();
    r(t), t === `on` && (await e(`POST`, `/api/push/test`, void 0, `Alerts on`));
  };
  return {
    state: n,
    toggle: async () => {
      if (!i) {
        a(!0);
        try {
          await (n === `on` ? o() : s());
        } catch (e) {
          t(e.message, { bad: !0 });
        }
        a(!1);
      }
    },
  };
}
var _d = 5;
var ef = Array.from({ length: 18 }, (e, t) => {
  const n = String(_d + t);
  return [n, `${n.padStart(2, `0`)}:00`];
});
function tf({ url: e }) {
  const { s: t } = D();
  const n = j();
  const { ntfy: r, notifyAt: i, morning: o } = t.settings;
  return R.jsxs(a, {
    children: [
      R.jsx(of, { url: e }),
      r &&
        R.jsx(g, {
          title: `ntfy`,
          note: W(A(t.integrations, `ntfy`)) ?? pd(r),
          children: R.jsx(O, {
            label: `Remove ntfy`,
            onClick: () => n({ ntfy: null }, `Removed`),
            children: `Remove`,
          }),
        }),
      R.jsx(g, {
        title: `Reminders`,
        note: `Washes and plans`,
        children: R.jsx(l, {
          label: `Reminder time`,
          value: String(i),
          onChange: e => n({ notifyAt: Number(e) }),
          options: ef,
        }),
      }),
      R.jsx(g, {
        title: `Morning outfit`,
        children: R.jsx(s, { label: `Morning outfit`, isOn: o, onChange: e => n({ morning: e }) }),
      }),
    ],
  });
}
var nf = () => /iPhone|iPad/.test(navigator.userAgent);
function rf({ url: e }) {
  return e?.startsWith(`https:`)
    ? R.jsxs(R.Fragment, {
        children: [
          `Needs https. Open`,
          ` `,
          R.jsx(`a`, { className: `underline underline-offset-4`, href: e, children: pd(e) }),
        ],
      })
    : `Needs https on the server`;
}
function af(e, t) {
  switch (e) {
    case `https`:
      return R.jsx(rf, { url: t });
    case `homescreen`:
      return `In Safari: Share, Add to Home Screen, then open Komoda from there`;
    case `old`:
      return `Needs iOS 16.4 or later`;
    case `blocked`:
      return `Blocked. Allow it in the ${nf() ? `device settings, Notifications` : `browser, next to the address`}`;
    case `unsupported`:
      return `Not supported by this browser`;
    default:
      return `At most 3 a day`;
  }
}
function of({ url: e }) {
  const { act: t } = D();
  const { state: n, toggle: r } = gd();
  return R.jsxs(g, {
    title: `This device`,
    note: n && af(n, e),
    children: [
      n === `on` &&
        R.jsx(O, {
          label: `Send test alert`,
          onClick: () => t(`POST`, `/api/push/test`, void 0, `Test sent`),
          children: `Test`,
        }),
      (n === `on` || n === `off`) &&
        R.jsx(s, { label: `Alerts on this device`, isOn: n === `on`, onChange: r }),
    ],
  });
}
function sf(e, t) {
  const [n, r] = L.useState(null);
  return (
    L.useEffect(() => {
      let t = !0;
      return (
        T(`GET`, e).then(
          e => t && r(e.data),
          () => {},
        ),
        () => {
          t = !1;
        }
      );
    }, [e, t]),
    n
  );
}
function cf({ connections: e, onOpen: t }) {
  const { s: n } = D();
  const r = A(n.integrations, `mail`);
  const i = e?.google;
  return R.jsxs(a, {
    children: [
      R.jsx(df, { google: i, mail: r, onOpen: t }),
      e?.mail.set && R.jsx(ff, { user: e.mail.user, mail: i?.mail ? void 0 : r }),
      R.jsx(pf, { google: i, calendar: A(n.integrations, `calendar`) }),
      R.jsx(mf, { calendars: n.settings.calendars }),
      R.jsx(hf, { town: n.settings.place?.name, weather: A(n.integrations, `weather`), onOpen: t }),
      R.jsx(gf, { onOpen: t }),
    ],
  });
}
function lf({ part: e, google: t, integration: n, children: r }) {
  return t?.[e]
    ? n?.state === `error`
      ? R.jsx(ri, { part: e, isAgain: !0 })
      : r
    : R.jsx(ri, { part: e, isReady: !!t?.ready });
}
var uf = (e, t) => (e && !e.ready ? `Not set up on this server` : t);
function df({ google: e, mail: t, onOpen: n }) {
  const r = e?.mail ? (W(t) ?? e.user ?? `Connected`) : uf(e, `Finds clothes you bought online`);
  return R.jsx(g, {
    icon: R.jsx(ni, {}),
    title: `Gmail`,
    note: r,
    children: R.jsx(lf, {
      part: `mail`,
      google: e,
      integration: t,
      children: R.jsx(O, { label: `Gmail options`, onClick: () => n(`mail`), children: `Options` }),
    }),
  });
}
function ff({ user: e, mail: t }) {
  const { act: n } = D();
  return R.jsx(g, {
    icon: R.jsx(k, { name: `mail` }),
    title: e ?? `Mailbox`,
    note: W(t) ?? `Connected`,
    children: R.jsx(O, {
      label: `Remove mailbox`,
      onClick: () => n(`DELETE`, `/api/mail`, void 0, `Mailbox removed`),
      children: `Remove`,
    }),
  });
}
function pf({ google: e, calendar: t }) {
  const { act: n } = D();
  const r = e?.calendar ? (W(t) ?? `Connected`) : uf(e, `Outfits for your plans`);
  return R.jsx(g, {
    icon: R.jsx(ii, {}),
    title: `Google Calendar`,
    note: r,
    children: R.jsx(lf, {
      part: `calendar`,
      google: e,
      integration: t,
      children: R.jsx(O, {
        label: `Disconnect Google Calendar`,
        onClick: () => n(`DELETE`, `/api/google/calendar`, void 0, `Calendar disconnected`),
        children: `Disconnect`,
      }),
    }),
  });
}
function mf({ calendars: e }) {
  const t = j();
  const n = n => t({ calendars: e.filter((e, t) => t !== n) }, `Calendar removed`);
  return e.map((e, t) =>
    R.jsx(
      g,
      {
        icon: R.jsx(k, { name: `plan` }),
        title: pd(e),
        note: `Calendar link`,
        children: R.jsx(O, {
          label: `Remove calendar ${t + 1}`,
          onClick: () => n(t),
          children: `Remove`,
        }),
      },
      e,
    ),
  );
}
function hf({ town: e, weather: t, onOpen: n }) {
  const r = e !== void 0;
  return R.jsx(g, {
    icon: R.jsx(k, { name: `sun` }),
    title: `Weather`,
    note: W(t) ?? e ?? `Choose your town`,
    children: R.jsx(O, {
      label: r ? `Change town` : `Choose town`,
      variant: r ? `outline` : `default`,
      onClick: () => n(`weather`),
      children: r ? `Change` : `Choose`,
    }),
  });
}
function gf({ onOpen: e }) {
  const { s: t } = D();
  const n = sf(`/api/share-key`, t.rev);
  if (!n?.hasShortcut && !n?.key) {
    return null;
  }
  const { key: r } = n;
  const i = r?.used ? `Last used ${st(r.used)} ${m(r.used)}` : `Not used yet`;
  return R.jsx(g, {
    icon: R.jsx(k, { name: `share` }),
    title: `iPhone share menu`,
    note: r ? i : `Adds links and photos from other apps`,
    children: R.jsx(O, {
      label: r ? `Share menu options` : `Set up share menu`,
      variant: r ? `outline` : `default`,
      onClick: () => e(`share`),
      children: r ? `Options` : `Set up`,
    }),
  });
}
var G = (e => (
  (e[(e.Border = -1)] = `Border`),
  (e[(e.Data = 0)] = `Data`),
  (e[(e.Function = 1)] = `Function`),
  (e[(e.Position = 2)] = `Position`),
  (e[(e.Timing = 3)] = `Timing`),
  (e[(e.Alignment = 4)] = `Alignment`),
  e
))(G || {});
var _f = [0, 1];
var ep = [1, 0];
var tp = [2, 3];
var np = [3, 2];
var rp = { L: _f, M: ep, Q: tp, H: np };
var ip = /^\d*$/;
var ap = /^[A-Z0-9 $%*+./:-]*$/;
var op = `0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:`;
var sp = 1;
var cp = 40;
var lp = 3;
var up = 3;
var K = 40;
var dp = 10;
var fp = [
  [
    -1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30,
    30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  [
    -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  ],
  [
    -1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30,
    30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  [
    -1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
];
var pp = [
  [
    -1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14,
    15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
  ],
  [
    -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23,
    25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
  [
    -1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34,
    34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
  ],
  [
    -1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35,
    37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
  ],
];
var mp = class {
  constructor(e, t, n, r) {
    if (((this.version = e), (this.ecc = t), e < sp || e > cp)) {
      throw RangeError(`Version value out of range`);
    }
    if (r < -1 || r > 7) {
      throw RangeError(`Mask value out of range`);
    }
    this.size = e * 4 + 17;
    const i = Array.from({ length: this.size }).fill(!1);
    for (let e = 0; e < this.size; e++) {
      this.modules.push(i.slice()), this.types.push(i.map(() => 0));
    }
    this.drawFunctionPatterns();
    const a = this.addEccAndInterleave(n);
    if ((this.drawCodewords(a), r === -1)) {
      let e = 1e9;
      for (let t = 0; t < 8; t++) {
        this.applyMask(t), this.drawFormatBits(t);
        const n = this.getPenaltyScore();
        n < e && ((r = t), (e = n)), this.applyMask(t);
      }
    }
    (this.mask = r), this.applyMask(r), this.drawFormatBits(r);
  }
  size;
  mask;
  modules = [];
  types = [];
  getModule(e, t) {
    return e >= 0 && e < this.size && t >= 0 && t < this.size && this.modules[t][e];
  }
  drawFunctionPatterns() {
    for (let e = 0; e < this.size; e++) {
      this.setFunctionModule(6, e, e % 2 == 0, G.Timing),
        this.setFunctionModule(e, 6, e % 2 == 0, G.Timing);
    }
    this.drawFinderPattern(3, 3),
      this.drawFinderPattern(this.size - 4, 3),
      this.drawFinderPattern(3, this.size - 4);
    const e = this.getAlignmentPatternPositions();
    const t = e.length;
    for (let n = 0; n < t; n++) {
      for (let r = 0; r < t; r++) {
        (n === 0 && r === 0) ||
          (n === 0 && r === t - 1) ||
          (n === t - 1 && r === 0) ||
          this.drawAlignmentPattern(e[n], e[r]);
      }
    }
    this.drawFormatBits(0), this.drawVersion();
  }
  drawFormatBits(e) {
    const t = (this.ecc[1] << 3) | e;
    let n = t;
    for (let e = 0; e < 10; e++) {
      n = (n << 1) ^ ((n >>> 9) * 1335);
    }
    const r = ((t << 10) | n) ^ 21522;
    for (let e = 0; e <= 5; e++) {
      this.setFunctionModule(8, e, J(r, e));
    }
    this.setFunctionModule(8, 7, J(r, 6)),
      this.setFunctionModule(8, 8, J(r, 7)),
      this.setFunctionModule(7, 8, J(r, 8));
    for (let e = 9; e < 15; e++) {
      this.setFunctionModule(14 - e, 8, J(r, e));
    }
    for (let e = 0; e < 8; e++) {
      this.setFunctionModule(this.size - 1 - e, 8, J(r, e));
    }
    for (let e = 8; e < 15; e++) {
      this.setFunctionModule(8, this.size - 15 + e, J(r, e));
    }
    this.setFunctionModule(8, this.size - 8, !0);
  }
  drawVersion() {
    if (this.version < 7) {
      return;
    }
    let e = this.version;
    for (let t = 0; t < 12; t++) {
      e = (e << 1) ^ ((e >>> 11) * 7973);
    }
    const t = (this.version << 12) | e;
    for (let e = 0; e < 18; e++) {
      const n = J(t, e);
      const r = this.size - 11 + (e % 3);
      const i = Math.floor(e / 3);
      this.setFunctionModule(r, i, n), this.setFunctionModule(i, r, n);
    }
  }
  drawFinderPattern(e, t) {
    for (let n = -4; n <= 4; n++) {
      for (let r = -4; r <= 4; r++) {
        const i = Math.max(Math.abs(r), Math.abs(n));
        const a = e + r;
        const o = t + n;
        a >= 0 &&
          a < this.size &&
          o >= 0 &&
          o < this.size &&
          this.setFunctionModule(a, o, i !== 2 && i !== 4, G.Position);
      }
    }
  }
  drawAlignmentPattern(e, t) {
    for (let n = -2; n <= 2; n++) {
      for (let r = -2; r <= 2; r++) {
        this.setFunctionModule(e + r, t + n, Math.max(Math.abs(r), Math.abs(n)) !== 1, G.Alignment);
      }
    }
  }
  setFunctionModule(e, t, n, r = G.Function) {
    (this.modules[t][e] = n), (this.types[t][e] = r);
  }
  addEccAndInterleave(e) {
    const t = this.version;
    const n = this.ecc;
    if (e.length !== X(t, n)) {
      throw RangeError(`Invalid argument`);
    }
    const r = pp[n[0]][t];
    const i = fp[n[0]][t];
    const a = Math.floor(cm(t) / 8);
    const o = r - (a % r);
    const s = Math.floor(a / r);
    const c = [];
    const l = lm(i);
    for (let t = 0, n = 0; t < r; t++) {
      const r = e.slice(n, n + s - i + (t < o ? 0 : 1));
      n += r.length;
      const a = um(r, l);
      t < o && r.push(0), c.push(r.concat(a));
    }
    const u = [];
    for (let e = 0; e < c[0].length; e++) {
      c.forEach((t, n) => {
        (e !== s - i || n >= o) && u.push(t[e]);
      });
    }
    return u;
  }
  drawCodewords(e) {
    if (e.length !== Math.floor(cm(this.version) / 8)) {
      throw RangeError(`Invalid argument`);
    }
    let t = 0;
    for (let n = this.size - 1; n >= 1; n -= 2) {
      n === 6 && (n = 5);
      for (let r = 0; r < this.size; r++) {
        for (let i = 0; i < 2; i++) {
          const a = n - i;
          const o = (n + 1) & 2 ? r : this.size - 1 - r;
          !this.types[o][a] &&
            t < e.length * 8 &&
            ((this.modules[o][a] = J(e[t >>> 3], 7 - (t & 7))), t++);
        }
      }
    }
  }
  applyMask(e) {
    if (e < 0 || e > 7) {
      throw RangeError(`Mask value out of range`);
    }
    for (let t = 0; t < this.size; t++) {
      for (let n = 0; n < this.size; n++) {
        let r;
        switch (e) {
          case 0:
            r = (n + t) % 2 == 0;
            break;
          case 1:
            r = t % 2 == 0;
            break;
          case 2:
            r = n % 3 == 0;
            break;
          case 3:
            r = (n + t) % 3 == 0;
            break;
          case 4:
            r = (Math.floor(n / 3) + Math.floor(t / 2)) % 2 == 0;
            break;
          case 5:
            r = ((n * t) % 2) + ((n * t) % 3) == 0;
            break;
          case 6:
            r = (((n * t) % 2) + ((n * t) % 3)) % 2 == 0;
            break;
          case 7:
            r = (((n + t) % 2) + ((n * t) % 3)) % 2 == 0;
            break;
          default:
            throw Error(`Unreachable`);
        }
        !this.types[t][n] && r && (this.modules[t][n] = !this.modules[t][n]);
      }
    }
  }
  getPenaltyScore() {
    let e = 0;
    for (let t = 0; t < this.size; t++) {
      let n = !1;
      let r = 0;
      const i = [0, 0, 0, 0, 0, 0, 0];
      for (let a = 0; a < this.size; a++) {
        this.modules[t][a] === n
          ? ++r === 5
            ? (e += lp)
            : r > 5 && e++
          : (this.finderPenaltyAddHistory(r, i),
            n || (e += this.finderPenaltyCountPatterns(i) * K),
            (n = this.modules[t][a]),
            (r = 1));
      }
      e += this.finderPenaltyTerminateAndCount(n, r, i) * K;
    }
    for (let t = 0; t < this.size; t++) {
      let n = !1;
      let r = 0;
      const i = [0, 0, 0, 0, 0, 0, 0];
      for (let a = 0; a < this.size; a++) {
        this.modules[a][t] === n
          ? ++r === 5
            ? (e += lp)
            : r > 5 && e++
          : (this.finderPenaltyAddHistory(r, i),
            n || (e += this.finderPenaltyCountPatterns(i) * K),
            (n = this.modules[a][t]),
            (r = 1));
      }
      e += this.finderPenaltyTerminateAndCount(n, r, i) * K;
    }
    for (let t = 0; t < this.size - 1; t++) {
      for (let n = 0; n < this.size - 1; n++) {
        const r = this.modules[t][n];
        r === this.modules[t][n + 1] &&
          r === this.modules[t + 1][n] &&
          r === this.modules[t + 1][n + 1] &&
          (e += up);
      }
    }
    let t = 0;
    for (const e of this.modules) {
      t = e.reduce((e, t) => e + +!!t, t);
    }
    const n = this.size * this.size;
    const r = Math.ceil(Math.abs(t * 20 - n * 10) / n) - 1;
    return (e += r * dp);
  }
  getAlignmentPatternPositions() {
    if (this.version === 1) {
      return [];
    }
    {
      const e = Math.floor(this.version / 7) + 2;
      const t = this.version === 32 ? 26 : Math.ceil((this.version * 4 + 4) / (e * 2 - 2)) * 2;
      const n = [6];
      for (let r = this.size - 7; n.length < e; r -= t) {
        n.splice(1, 0, r);
      }
      return n;
    }
  }
  finderPenaltyCountPatterns(e) {
    const t = e[1];
    const n = t > 0 && e[2] === t && e[3] === t * 3 && e[4] === t && e[5] === t;
    return (n && e[0] >= t * 4 && e[6] >= t ? 1 : 0) + (n && e[6] >= t * 4 && e[0] >= t ? 1 : 0);
  }
  finderPenaltyTerminateAndCount(e, t, n) {
    return (
      e && (this.finderPenaltyAddHistory(t, n), (t = 0)),
      (t += this.size),
      this.finderPenaltyAddHistory(t, n),
      this.finderPenaltyCountPatterns(n)
    );
  }
  finderPenaltyAddHistory(e, t) {
    t[0] === 0 && (e += this.size), t.pop(), t.unshift(e);
  }
};
function q(e, t, n) {
  if (t < 0 || t > 31 || e >>> t) {
    throw RangeError(`Value out of range`);
  }
  for (let r = t - 1; r >= 0; r--) {
    n.push((e >>> r) & 1);
  }
}
function J(e, t) {
  return !!((e >>> t) & 1);
}
var Y = class {
  constructor(e, t, n) {
    if (((this.mode = e), (this.numChars = t), (this.bitData = n), t < 0)) {
      throw RangeError(`Invalid argument`);
    }
    this.bitData = n.slice();
  }
  getData() {
    return this.bitData.slice();
  }
};
var hp = [1, 10, 12, 14];
var gp = [2, 9, 11, 13];
var _p = [4, 8, 16, 16];
function em(e, t) {
  return e[Math.floor((t + 7) / 17) + 1];
}
function tm(e) {
  const t = [];
  for (const n of e) {
    q(n, 8, t);
  }
  return new Y(_p, e.length, t);
}
function nm(e) {
  if (!im(e)) {
    throw RangeError(`String contains non-numeric characters`);
  }
  const t = [];
  for (let n = 0; n < e.length; ) {
    const r = Math.min(e.length - n, 3);
    q(Number.parseInt(e.substring(n, n + r), 10), r * 3 + 1, t), (n += r);
  }
  return new Y(hp, e.length, t);
}
function rm(e) {
  if (!am(e)) {
    throw RangeError(`String contains unencodable characters in alphanumeric mode`);
  }
  const t = [];
  let n = 0;
  for (; n + 2 <= e.length; n += 2) {
    let r = op.indexOf(e.charAt(n)) * 45;
    (r += op.indexOf(e.charAt(n + 1))), q(r, 11, t);
  }
  return (n < e.length && q(op.indexOf(e.charAt(n)), 6, t), new Y(gp, e.length, t));
}
function im(e) {
  return ip.test(e);
}
function am(e) {
  return ap.test(e);
}
function om(e, t) {
  let n = 0;
  for (const r of e) {
    const e = em(r.mode, t);
    if (r.numChars >= 1 << e) {
      return 1 / 0;
    }
    n += 4 + e + r.bitData.length;
  }
  return n;
}
function sm(e) {
  e = encodeURI(e);
  const t = [];
  for (let n = 0; n < e.length; n++) {
    e.charAt(n) === `%`
      ? (t.push(Number.parseInt(e.substring(n + 1, n + 3), 16)), (n += 2))
      : t.push(e.charCodeAt(n));
  }
  return t;
}
function cm(e) {
  if (e < sp || e > cp) {
    throw RangeError(`Version number out of range`);
  }
  let t = (16 * e + 128) * e + 64;
  if (e >= 2) {
    const n = Math.floor(e / 7) + 2;
    (t -= (25 * n - 10) * n - 55), e >= 7 && (t -= 36);
  }
  return t;
}
function X(e, t) {
  return Math.floor(cm(e) / 8) - fp[t[0]][e] * pp[t[0]][e];
}
function lm(e) {
  if (e < 1 || e > 255) {
    throw RangeError(`Degree out of range`);
  }
  const t = [];
  for (let n = 0; n < e - 1; n++) {
    t.push(0);
  }
  t.push(1);
  let n = 1;
  for (let r = 0; r < e; r++) {
    for (let e = 0; e < t.length; e++) {
      (t[e] = dm(t[e], n)), e + 1 < t.length && (t[e] ^= t[e + 1]);
    }
    n = dm(n, 2);
  }
  return t;
}
function um(e, t) {
  const n = t.map(e => 0);
  for (const r of e) {
    const e = r ^ n.shift();
    n.push(0), t.forEach((t, r) => (n[r] ^= dm(t, e)));
  }
  return n;
}
function dm(e, t) {
  if (e >>> 8 || t >>> 8) {
    throw RangeError(`Byte out of range`);
  }
  let n = 0;
  for (let r = 7; r >= 0; r--) {
    (n = (n << 1) ^ ((n >>> 7) * 285)), (n ^= ((t >>> r) & 1) * e);
  }
  return n;
}
function fm(e, t, n = 1, r = 40, i = -1, a = !0) {
  if (!(sp <= n && n <= r && r <= cp) || i < -1 || i > 7) {
    throw RangeError(`Invalid value`);
  }
  let o;
  let s;
  for (o = n; ; o++) {
    const n = X(o, t) * 8;
    const i = om(e, o);
    if (i <= n) {
      s = i;
      break;
    }
    if (o >= r) {
      throw RangeError(`Data too long`);
    }
  }
  for (const e of [ep, tp, np]) {
    a && s <= X(o, e) * 8 && (t = e);
  }
  const c = [];
  for (const t of e) {
    q(t.mode[0], 4, c), q(t.numChars, em(t.mode, o), c);
    for (const e of t.getData()) {
      c.push(e);
    }
  }
  const l = X(o, t) * 8;
  q(0, Math.min(4, l - c.length), c), q(0, (8 - (c.length % 8)) % 8, c);
  for (let e = 236; c.length < l; e ^= 253) {
    q(e, 8, c);
  }
  const u = Array.from({ length: Math.ceil(c.length / 8) }, () => 0);
  return (c.forEach((e, t) => (u[t >>> 3] |= e << (7 - (t & 7)))), new mp(o, t, u, i));
}
function pm(e, t) {
  const {
    ecc: n = `L`,
    boostEcc: r = !1,
    minVersion: i = 1,
    maxVersion: a = 40,
    maskPattern: o = -1,
    border: s = 1,
  } = t || {};
  const c =
    typeof e == `string`
      ? e === ``
        ? []
        : im(e)
          ? [nm(e)]
          : am(e)
            ? [rm(e)]
            : [tm(sm(e))]
      : Array.isArray(e)
        ? [tm(e)]
        : void 0;
  if (!c) {
    throw Error(`uqr only supports encoding string and binary data, but got: ${typeof e}`);
  }
  const l = fm(c, rp[n], i, a, o, r);
  const u = mm(
    { version: l.version, maskPattern: l.mask, size: l.size, data: l.modules, types: l.types },
    s,
  );
  return (t?.invert && (u.data = u.data.map(e => e.map(e => !e))), t?.onEncoded?.(u), u);
}
function mm(e, t = 1) {
  if (!t) {
    return e;
  }
  const { size: n } = e;
  const r = n + t * 2;
  (e.size = r),
    e.data.forEach(e => {
      for (let n = 0; n < t; n++) {
        e.unshift(!1), e.push(!1);
      }
    });
  for (let n = 0; n < t; n++) {
    e.data.unshift(Array.from({ length: r }, e => !1)),
      e.data.push(Array.from({ length: r }, e => !1));
  }
  const i = G.Border;
  e.types.forEach(e => {
    for (let n = 0; n < t; n++) {
      e.unshift(i), e.push(i);
    }
  });
  for (let n = 0; n < t; n++) {
    e.types.unshift(Array.from({ length: r }, e => i)),
      e.types.push(Array.from({ length: r }, e => i));
  }
  return e;
}
function hm(e) {
  return e
    .replace(/&/g, `&amp;`)
    .replace(/"/g, `&quot;`)
    .replace(/</g, `&lt;`)
    .replace(/>/g, `&gt;`);
}
function gm(e, t = {}) {
  const n = pm(e, t);
  const { pixelSize: r = 10, whiteColor: i = `white`, blackColor: a = `black` } = t;
  const o = n.size * r;
  const s = n.size * r;
  let c = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${o}">`;
  const l = [];
  for (let e = 0; e < n.size; e++) {
    for (let t = 0; t < n.size; t++) {
      const i = t * r;
      const a = e * r;
      n.data[e][t] && l.push(`M${i},${a}h${r}v${r}h-${r}z`);
    }
  }
  return (
    (c += `<rect fill="${hm(i)}" width="${s}" height="${o}"/>`),
    (c += `<path fill="${hm(a)}" d="${l.join(``)}"/>`),
    (c += `</svg>`)
  );
}
var Z = ({ children: e }) =>
  R.jsx(`p`, { className: `text-[13px] text-muted-foreground`, children: e });
var Q = ({ children: e }) => R.jsx(`div`, { className: `flex justify-end gap-2`, children: e });
function _m({ text: e }) {
  return e
    ? R.jsx(`p`, { className: `text-sm text-destructive`, role: `alert`, children: e })
    : null;
}
var eh = ({ value: e, onChange: t, placeholder: n }) =>
  R.jsx(I, {
    label: `Name`,
    children: R.jsx(_, {
      className: `h-11`,
      value: e,
      onChange: e => t(e.target.value),
      placeholder: n,
      maxLength: 40,
      autoComplete: `off`,
    }),
  });
function th() {
  const [e, t] = L.useState(``);
  const [n, r] = L.useState(``);
  const [i, a] = L.useState(0);
  const [, o] = L.useState(0);
  const s = () => {
    r(``),
      T(`POST`, `/api/tablets/code`).then(
        e => {
          t(e.code), a(Date.now() + e.minutes * 6e4);
        },
        e => r(e.message),
      );
  };
  return (
    L.useEffect(s, []),
    L.useEffect(() => {
      const e = setInterval(() => o(e => e + 1), 1e3);
      return () => clearInterval(e);
    }, []),
    { code: e, isValid: Math.round((i - Date.now()) / 1e3) > 0, error: n, makeCode: s }
  );
}
function nh({ url: e, close: t }) {
  const { s: n } = D();
  const r = (function (e) {
    const t = L.useRef(new Set(e.map(e => e.id)));
    return e.find(e => !t.current.has(e.id));
  })(n.tablets);
  const { code: a, isValid: o, error: s, makeCode: c } = th();
  const l = e
    ? e.replace(/\/+$/, ``)
    : /^(localhost|127\.|\[?::1)/.test(location.hostname)
      ? null
      : location.origin;
  return r
    ? R.jsx(ah, { tablet: r, close: t })
    : R.jsxs(i, {
        title: `Connect a tablet`,
        close: t,
        children: [
          !l &&
            R.jsx(`p`, {
              className: `text-sm`,
              children: `Other devices cannot open localhost. Set DRESSER_URL on the server to the address they use.`,
            }),
          o &&
            R.jsxs(R.Fragment, {
              children: [
                l && R.jsx(rh, { content: `${l}/#tablet-${a}` }),
                R.jsx(ih, { address: l, code: a }),
              ],
            }),
          R.jsx(_m, { text: s }),
          !s &&
            a &&
            !o &&
            R.jsx(Q, { children: R.jsx(S, { type: `button`, onClick: c, children: `New code` }) }),
        ],
      });
}
function rh({ content: e }) {
  const t = L.useMemo(() => gm(e, { border: 2 }), [e]);
  return R.jsxs(R.Fragment, {
    children: [
      R.jsx(`p`, { className: `text-sm`, children: `Scan this with the tablet's camera.` }),
      R.jsx(`div`, {
        className: `mx-auto w-52 bg-white [&>svg]:h-auto [&>svg]:w-full`,
        role: `img`,
        'aria-label': `Code to scan`,
        dangerouslySetInnerHTML: { __html: t },
      }),
    ],
  });
}
function ih({ address: e, code: t }) {
  return R.jsxs(`p`, {
    className: `text-sm text-muted-foreground`,
    children: [
      e ? `Or open ` : `On the tablet, open Komoda, `,
      e &&
        R.jsx(`span`, {
          className: `[overflow-wrap:anywhere] text-foreground`,
          children: e.replace(/^https?:\/\//, ``),
        }),
      e ? ` there, choose Use as tablet and enter` : `choose Use as tablet and enter`,
      ` `,
      R.jsxs(`span`, {
        className: `font-medium whitespace-nowrap text-foreground tabular-nums`,
        'aria-label': `Code ${t.split(``).join(` `)}`,
        children: [t.slice(0, 3), ` `, t.slice(3)],
      }),
    ],
  });
}
function ah({ tablet: e, close: t }) {
  const { act: n } = D();
  const [r, a] = L.useState(``);
  return R.jsx(i, {
    title: `Tablet connected`,
    close: t,
    children: R.jsxs(`form`, {
      className: `grid gap-5`,
      onSubmit: async i => {
        i.preventDefault();
        const a = r.trim();
        (!a || (await n(`PATCH`, `/api/tablets/${e.id}`, { name: a }, `Saved`))) && t();
      },
      children: [
        R.jsx(eh, {
          value: r,
          onChange: a,
          placeholder: e.name === `Tablet` ? `Bathroom` : e.name,
        }),
        R.jsx(Q, { children: R.jsx(S, { children: `Done` }) }),
      ],
    }),
  });
}
function oh() {
  const { s: e, act: t } = D();
  const [n, r] = L.useState([]);
  return (
    L.useEffect(() => {
      T(`GET`, `/api/memory`).then(
        e => r(e.data),
        () => {},
      );
    }, [e.rev]),
    n.length
      ? R.jsxs(`section`, {
          'aria-label': `Remembered`,
          children: [
            R.jsx(M, { title: `Remembered` }),
            R.jsx(ai, {
              className: `divide-y border-y`,
              children: n.map(e =>
                R.jsxs(
                  `li`,
                  {
                    className: `flex min-h-12 items-center gap-4 text-sm`,
                    children: [
                      R.jsx(`span`, {
                        className: `min-w-0 flex-1 py-2 break-words`,
                        children: e.text,
                      }),
                      R.jsx(S, {
                        variant: `ghost`,
                        size: `icon`,
                        'aria-label': `Delete ${e.text}`,
                        title: `Delete`,
                        onClick: () => void t(`DELETE`, `/api/memory/${e.id}`, void 0, `Deleted`),
                        children: R.jsx(k, { name: `trash`, size: 18 }),
                      }),
                    ],
                  },
                  e.id,
                ),
              ),
            }),
          ],
        })
      : null
  );
}
function sh({ pictures: e, onOpen: t }) {
  const { s: n } = D();
  return R.jsxs(R.Fragment, {
    children: [
      R.jsxs(a, {
        children: [
          R.jsx(g, {
            title: `Backup`,
            note: (function (e, t) {
              const n = C(e, `item`);
              return t?.n ? `${n}, ${C(t.n, `picture`)}, ${md(t.bytes)}` : n;
            })(n.items.length, e),
            children: R.jsx(S, {
              asChild: !0,
              variant: `outline`,
              size: `sm`,
              children: R.jsxs(`a`, {
                href: `/api/export`,
                download: !0,
                'aria-label': `Download backup`,
                children: [R.jsx(k, { name: `download` }), `Download`],
              }),
            }),
          }),
          R.jsx(g, {
            title: `Restore`,
            note: `Replaces everything here`,
            children: R.jsxs(O, {
              label: `Restore backup`,
              onClick: () => t(`restore`),
              children: [R.jsx(k, { name: `upload` }), `Restore`],
            }),
          }),
          R.jsx(ch, { count: n.items.filter(e => e.sample).length }),
        ],
      }),
      R.jsx(oh, {}),
    ],
  });
}
function ch({ count: e }) {
  const { act: t } = D();
  return R.jsx(g, {
    title: `Sample wardrobe`,
    note: e ? C(e, `item`) : void 0,
    children: e
      ? R.jsx(O, {
          label: `Remove sample wardrobe`,
          onClick: () => t(`DELETE`, `/api/sample`, void 0, `Sample removed`),
          children: `Remove`,
        })
      : R.jsx(O, {
          label: `Add sample wardrobe`,
          onClick: () => t(`POST`, `/api/sample`, void 0, `Sample added`),
          children: `Add`,
        }),
  });
}
var lh =
  `bg.cs.da.de.el.en.es.et.fi.fr.hr.hu.it.ja.ko.lt.lv.nb.nl.pl.pt.ro.sk.sl.sr.sv.tr.uk.zh`.split(
    `.`,
  );
var uh = new Intl.DisplayNames(`en-GB`, { type: `language` });
var dh = e => uh.of(e) ?? e;
var fh = `dresser.theme`;
var ph = [
  [`system`, `System`],
  [`light`, `Light`],
  [`dark`, `Dark`],
];
function mh() {
  const e = document.documentElement.dataset.theme;
  return e === `light` || e === `dark` ? e : `system`;
}
function hh(e) {
  try {
    e === `system` ? localStorage.removeItem(fh) : localStorage.setItem(fh, e);
  } catch {}
  const { dresserTheme: t } = window;
  t?.(e);
}
function gh() {
  const [e, t] = L.useState(mh);
  return R.jsx(g, {
    title: `Theme`,
    children: R.jsx(N, {
      label: `Theme`,
      value: e,
      onChange: e => {
        t(e), hh(e);
      },
      options: ph,
    }),
  });
}
var _h = lh.map(e => [e, dh(e)]).sort(([, e], [, t]) => e.localeCompare(t));
function eg() {
  const { s: e } = D();
  const t = j();
  const { name: n, country: r, currency: i, language: o, flatAuto: c } = e.settings;
  return R.jsxs(a, {
    children: [
      R.jsx(g, {
        title: `Name`,
        children: R.jsx(oe, {
          label: `Name`,
          value: n ?? ``,
          onSave: e => t({ name: e || null }),
          autoComplete: `given-name`,
          maxLength: 60,
        }),
      }),
      R.jsx(gh, {}),
      R.jsx(g, {
        title: `Language`,
        note: `For names and colours of clothes`,
        children: R.jsx(l, {
          label: `Language`,
          value: o,
          onChange: e => t({ language: e }),
          options: _h,
        }),
      }),
      R.jsx(g, {
        title: `Country`,
        children: R.jsx(l, {
          label: `Country`,
          value: r,
          onChange: e => t({ country: e, currency: lt(e) ?? i }),
          options: f(r),
        }),
      }),
      R.jsx(g, {
        title: `Currency`,
        children: R.jsx(l, {
          label: `Currency`,
          value: i,
          onChange: e => t({ currency: e }),
          options: ie(i),
        }),
      }),
      v(e, `pictures`) &&
        R.jsx(g, {
          title: `Product pictures`,
          note: `Made from your photo when the shop has none`,
          children: R.jsx(s, {
            label: `Product pictures`,
            isOn: c,
            onChange: e => t({ flatAuto: e }),
          }),
        }),
    ],
  });
}
var tg = [
  [`never`, `Off`],
  [`weekly`, `Weekly`],
  [`daily`, `Daily`],
];
function ng({ close: e }) {
  const { s: t, act: n } = D();
  const r = j();
  return R.jsxs(i, {
    title: `Gmail`,
    close: e,
    children: [
      R.jsxs(a, {
        children: [
          R.jsx(g, {
            title: `New orders`,
            children: R.jsx(N, {
              label: `New orders`,
              value: t.settings.mailEvery,
              onChange: e => r({ mailEvery: e }),
              options: tg,
            }),
          }),
          R.jsx(g, {
            title: `Past orders`,
            note: `Last 2 years`,
            children: R.jsx(O, {
              label: `Find past orders`,
              onClick: async () => {
                (await n(`POST`, `/api/mail/scan`, { months: 24 }, `Searching`)) && e();
              },
              children: `Find`,
            }),
          }),
        ],
      }),
      R.jsx(rg, {}),
      R.jsxs(`div`, {
        className: `flex flex-wrap items-center justify-between gap-3`,
        children: [
          R.jsx(Z, { children: `Only emails from these shops are read.` }),
          R.jsx(O, {
            label: `Disconnect Gmail`,
            onClick: async () => {
              (await n(`DELETE`, `/api/google/mail`, void 0, `Gmail disconnected`)) && e();
            },
            children: `Disconnect`,
          }),
        ],
      }),
    ],
  });
}
function rg() {
  const { s: e } = D();
  const t = j();
  const [n, r] = oi(e.settings.mailShops, (e, n) => t({ mailShops: e }, n));
  const i = e => {
    n.includes(e) || r(t => [...t.filter(t => t !== e), e], `Shop added`);
  };
  const a = e => r(t => t.filter(t => t !== e), `Shop removed`);
  return R.jsx(gr, {
    type: `single`,
    collapsible: !0,
    className: `border-y`,
    children: R.jsxs(hr, {
      value: `shops`,
      children: [
        R.jsx(pr, {
          className: `font-normal`,
          children: R.jsxs(`span`, {
            children: [
              `Shops `,
              R.jsx(`span`, { className: `text-muted-foreground`, children: n.length }),
            ],
          }),
        }),
        R.jsxs(mr, {
          className: `grid gap-3 p-1 pb-4`,
          children: [
            R.jsx(ig, { onAdd: i }),
            R.jsx(`ul`, {
              className: `max-h-72 divide-y overflow-y-auto border-y`,
              children: n.map(e =>
                R.jsxs(
                  `li`,
                  {
                    className: `flex items-center justify-between gap-3 py-0.5 text-sm`,
                    children: [
                      e,
                      R.jsx(S, {
                        type: `button`,
                        variant: `ghost`,
                        size: `icon`,
                        title: `Remove`,
                        'aria-label': `Remove ${e}`,
                        onClick: () => a(e),
                        children: R.jsx(k, { name: `close`, size: 16 }),
                      }),
                    ],
                  },
                  e,
                ),
              ),
            }),
          ],
        }),
      ],
    }),
  });
}
function ig({ onAdd: e }) {
  const [t, n] = L.useState(``);
  return R.jsxs(`form`, {
    className: `flex gap-2`,
    onSubmit: r => {
      r.preventDefault();
      const i = hd(t);
      i && (n(``), e(i));
    },
    children: [
      R.jsx(_, {
        className: te,
        value: t,
        onChange: e => n(e.target.value),
        placeholder: `shop.com`,
        'aria-label': `Shop address`,
        autoCapitalize: `none`,
        spellCheck: !1,
      }),
      R.jsx(S, { variant: `outline`, size: `sm`, disabled: !t.trim(), children: `Add` }),
    ],
  });
}
function ag({ className: e, value: t, ...n }) {
  return R.jsx(hi, {
    'data-slot': `progress`,
    className: w(`relative h-2 w-full overflow-hidden rounded-full bg-primary/20`, e),
    ...n,
    children: R.jsx(_i, {
      'data-slot': `progress-indicator`,
      className: `h-full w-full flex-1 bg-primary transition-transform duration-(--sheet-time) ease-(--sheet)`,
      style: { transform: `translateX(-${100 - (t || 0)}%)` },
    }),
  });
}
function og({ status: e, responseText: t }) {
  let n = {};
  try {
    n = JSON.parse(t);
  } catch {}
  return n.error == null
    ? e === 413
      ? `File too large for the proxy. Raise its upload limit`
      : `No answer from the server. Nothing was changed`
    : n.error;
}
function sg(e) {
  const [t, n] = L.useState(null);
  const [r, i] = L.useState(``);
  const a = L.useRef(null);
  return (
    L.useEffect(() => () => a.current?.abort(), []),
    {
      progress: t,
      error: r,
      send: t => {
        i(``), n(0);
        const r = new FormData();
        r.append(`file`, t);
        const o = new XMLHttpRequest();
        (a.current = o),
          o.open(`POST`, `/api/restore`),
          o.setRequestHeader(`x-dresser`, `1`),
          o.setRequestHeader(`x-dresser-who`, nt()),
          (o.upload.onprogress = e => n(e.lengthComputable ? e.loaded / e.total : 0)),
          (o.onload = () => {
            n(null), o.status === 200 ? e() : i(og(o));
          }),
          (o.onerror = () => {
            n(null), i(`Connection lost. Nothing was changed`);
          }),
          o.send(r);
      },
      clearError: () => i(``),
    }
  );
}
function cg({ pictureCount: e, close: t }) {
  const { s: n, refresh: r, say: a } = D();
  const [o, s] = L.useState(null);
  const {
    progress: c,
    error: l,
    send: u,
    clearError: d,
  } = sg(() => {
    a(`Restored`), r(), t();
  });
  const f = c !== null;
  const p = f && c >= 1;
  return R.jsxs(i, {
    title: `Restore`,
    close: () => {
      p || t();
    },
    children: [
      R.jsxs(`p`, {
        className: `text-sm`,
        children: [
          `Replaces `,
          C(n.items.length, `item`),
          `, `,
          e > 0 && `${C(e, `picture`)}, `,
          `plans and history.`,
        ],
      }),
      R.jsx(`div`, {
        hidden: f,
        children: R.jsx(I, {
          label: `Backup file`,
          children: R.jsx(_, {
            type: `file`,
            accept: `.zip,application/zip`,
            className: `h-11 cursor-pointer py-1.5 text-sm file:mr-3`,
            onChange: e => {
              s(e.target.files?.[0] ?? null), d();
            },
          }),
        }),
      }),
      f
        ? R.jsx(lg, { progress: c })
        : R.jsxs(R.Fragment, {
            children: [
              R.jsx(_m, { text: l }),
              R.jsx(Z, { children: `Connections and tablets stay.` }),
              R.jsxs(Q, {
                children: [
                  R.jsx(S, { type: `button`, variant: `outline`, onClick: t, children: `Cancel` }),
                  R.jsx(S, {
                    type: `button`,
                    variant: `destructive`,
                    disabled: !o,
                    onClick: () => o && u(o),
                    children: `Replace`,
                  }),
                ],
              }),
            ],
          }),
    ],
  });
}
function lg({ progress: e }) {
  const t = e * 100;
  return R.jsxs(`div`, {
    className: `grid gap-2`,
    role: `status`,
    children: [
      R.jsx(ag, { value: t, 'aria-label': `Upload` }),
      R.jsx(Z, { children: e < 1 ? `Uploading ${Math.round(t)}%` : `Checking pictures` }),
    ],
  });
}
function ug() {
  const [e, t] = L.useState(``);
  const [n, r] = L.useState(!1);
  const [i, a] = L.useState(``);
  const o = async () => {
    a(``);
    try {
      const { data: e } = await T(`POST`, `/api/share-key`);
      t(`${location.origin}/api/share/${e.key}`), r(!1);
    } catch (e) {
      a(e.message);
    }
  };
  return (
    L.useEffect(() => {
      T(`GET`, `/api/share-key`).then(
        ({ data: e }) => (e.key ? r(!0) : o()),
        e => a(e.message),
      );
    }, []),
    { address: e, isInUse: n, error: i, make: o }
  );
}
var dg = `/api/shortcut/Komoda.shortcut`;
function fg({ close: e }) {
  const { act: t } = D();
  const { address: n, isInUse: r, error: o, make: s } = ug();
  return R.jsxs(i, {
    title: `iPhone share menu`,
    close: e,
    children: [
      r &&
        R.jsxs(a, {
          children: [
            R.jsx(g, {
              title: `New address`,
              note: `The one in use stops working`,
              children: R.jsx(O, { label: `Make a new address`, onClick: s, children: `Make` }),
            }),
            R.jsx(g, {
              title: `Sharing`,
              note: `The Shortcut stops working`,
              children: R.jsx(O, {
                label: `Turn off sharing`,
                onClick: async () => {
                  (await t(`DELETE`, `/api/share-key`, void 0, `Sharing turned off`)) && e();
                },
                children: `Turn off`,
              }),
            }),
          ],
        }),
      n && R.jsx(pg, { address: n }),
      R.jsx(_m, { text: o }),
    ],
  });
}
function pg({ address: e }) {
  const { say: t } = D();
  return R.jsxs(R.Fragment, {
    children: [
      !it() && R.jsx(Z, { children: `Open this page on your iPhone.` }),
      R.jsxs(`ol`, {
        className: `divide-y border-y`,
        children: [
          R.jsx($, {
            title: `1. Copy the address`,
            note: `Like a password, and it can only add`,
            children: R.jsx(S, {
              type: `button`,
              size: `sm`,
              onClick: async () => {
                const n = await si(e);
                t(n ? `Copied` : `Could not copy`, { bad: !n });
              },
              children: `Copy`,
            }),
          }),
          R.jsx($, {
            title: `2. Add the Shortcut`,
            note: `Paste the address when it asks`,
            children: R.jsx(S, {
              asChild: !0,
              variant: `outline`,
              size: `sm`,
              children: R.jsx(`a`, {
                href: dg,
                target: `_blank`,
                rel: `noreferrer`,
                'aria-label': `Get the Shortcut`,
                children: `Get`,
              }),
            }),
          }),
          R.jsx($, { title: `3. Share from any app`, note: `Share, then Komoda` }),
        ],
      }),
    ],
  });
}
var $ = e => R.jsx(`li`, { children: R.jsx(g, { ...e }) });
var mg = 9e5;
function hg({ seen: e }, t) {
  return e ? (t - e < mg ? `Online` : `Last seen ${st(e)} ${m(e)}`) : `Never used`;
}
function gg({ onOpen: e }) {
  const { s: t, act: n } = D();
  return R.jsxs(a, {
    children: [
      R.jsx(g, {
        title: `Tablet view`,
        note: `Today and laundry in large`,
        children: R.jsx(S, {
          asChild: !0,
          variant: `outline`,
          size: `sm`,
          children: R.jsx(`a`, {
            href: `#wall`,
            'aria-label': `Preview the tablet view`,
            children: `Preview`,
          }),
        }),
      }),
      R.jsx(g, {
        title: `This device`,
        note: `Turns it into the tablet`,
        children: R.jsx(O, {
          label: `Use this device as the tablet`,
          onClick: () => e(`here`),
          children: `Use`,
        }),
      }),
      R.jsx(g, {
        title: `Another device`,
        note: `Scan a code with it`,
        children: R.jsx(O, {
          label: `Connect another device`,
          onClick: () => e(`tablet`),
          children: `Connect`,
        }),
      }),
      t.tablets.map(e =>
        R.jsx(
          g,
          {
            title: e.name,
            note: hg(e, t.now),
            children: R.jsx(O, {
              label: `Remove ${e.name}`,
              onClick: () => n(`DELETE`, `/api/tablets/${e.id}`, void 0, `Tablet removed`),
              children: `Remove`,
            }),
          },
          e.id,
        ),
      ),
    ],
  });
}
function _g({ close: e }) {
  const { say: t } = D();
  const [n, r] = L.useState(``);
  const [a, o] = L.useState(!1);
  return R.jsx(i, {
    title: `Use as tablet`,
    close: e,
    children: R.jsxs(`form`, {
      className: `grid gap-5`,
      onSubmit: async e => {
        e.preventDefault(), o(!0);
        const r = ue();
        try {
          await ud().catch(() => {});
          const { code: e } = await T(`POST`, `/api/tablets/code`);
          await T(`POST`, `/api/tablets/pair`, { code: e, name: n.trim() || `Tablet` }),
            await T(`POST`, `/api/logout`),
            (location.hash = `#wall`),
            dispatchEvent(new Event(`dresser:signed-out`));
        } catch (e) {
          r(), t(e.message, { bad: !0 }), o(!1);
        }
      },
      children: [
        R.jsx(`p`, {
          className: `text-sm`,
          children: `This device will only show today's outfit and the laundry. To leave, tap the clock.`,
        }),
        R.jsx(eh, { value: n, onChange: r, placeholder: `Bathroom` }),
        R.jsxs(Q, {
          children: [
            R.jsx(S, { type: `button`, variant: `outline`, onClick: e, children: `Cancel` }),
            R.jsx(S, { disabled: a, children: `Use as tablet` }),
          ],
        }),
      ],
    }),
  });
}
function e_({ name: e, sheet: t }) {
  const { s: n } = D();
  const [r, i] = L.useState(t ?? null);
  const a = sf(`/api/secrets`, n.rev);
  const o = sf(`/api/system`, n.rev);
  return R.jsxs(R.Fragment, {
    children: [
      R.jsx(t_, { name: e, connections: a, server: o, onOpen: i }),
      R.jsx(n_, { name: r, hasGmail: !!a?.google.mail, server: o, close: () => i(null) }),
    ],
  });
}
function t_({ name: e, connections: t, server: n, onOpen: r }) {
  switch (e) {
    case `general`:
      return R.jsx(eg, {});
    case `connections`:
      return R.jsx(cf, { connections: t, onOpen: r });
    case `alerts`:
      return R.jsx(tf, { url: n?.url ?? null });
    case `tablet`:
      return R.jsx(gg, { onOpen: r });
    case `data`:
      return R.jsx(sh, { pictures: n?.pictures, onOpen: r });
    case `account`:
      return R.jsx(dd, { version: n?.version });
  }
}
function n_({ name: e, hasGmail: t, server: n, close: r }) {
  switch (e) {
    case `weather`:
      return R.jsx(ot, { close: r });
    case `mail`:
      return t && R.jsx(ng, { close: r });
    case `share`:
      return R.jsx(fg, { close: r });
    case `here`:
      return R.jsx(_g, { close: r });
    case `tablet`:
      return R.jsx(nh, { url: n?.url ?? null, close: r });
    case `restore`:
      return R.jsx(cg, { pictureCount: n?.pictures.n ?? 0, close: r });
    default:
      return null;
  }
}
function r_({ id: e }) {
  const n = pe();
  const { section: r, sheet: i } = ml(e) ? { section: e } : Object.hasOwn(pl, e) ? pl[e] : {};
  const a = t =>
    R.jsx(`div`, { className: `min-w-0`, children: R.jsx(a_, { name: t, sheet: i }) }, e);
  if (n) {
    const e = r ?? `size`;
    return R.jsx(t, {
      children: R.jsxs(`div`, {
        className: `grid grid-cols-[200px_minmax(0,1000px)] gap-11`,
        children: [
          R.jsx(nu, { current: e }),
          R.jsxs(`div`, {
            className: `grid min-w-0 content-start gap-4`,
            children: [
              R.jsx(`h1`, {
                className: `flex min-h-11 items-center text-lg font-medium`,
                children: U[e],
              }),
              a(e),
            ],
          }),
        ],
      }),
    });
  }
  return R.jsxs(t, { children: [R.jsx(i_, { section: r }), r ? a(r) : R.jsx(ru, {})] });
}
var i_ = ({ section: e }) =>
  R.jsxs(at, {
    isAlone: !0,
    children: [
      R.jsx(S, {
        asChild: !0,
        variant: `ghost`,
        size: `icon`,
        className: `-ml-3 shrink-0`,
        title: `Back`,
        children: R.jsx(`a`, {
          href: e ? `#you` : `#today`,
          'aria-label': `Back`,
          children: R.jsx(k, { name: `back` }),
        }),
      }),
      R.jsx(`h1`, { className: `truncate text-base font-medium`, children: e ? U[e] : `You` }),
    ],
  });
function a_({ name: e, sheet: t }) {
  switch (e) {
    case `size`:
      return R.jsx(ed, {});
    case `style`:
      return R.jsx(tl, {});
    case `photos`:
      return R.jsx(cl, {});
    default:
      return R.jsx(e_, { name: e, sheet: t });
  }
}

export { r_ as YouScreen };
