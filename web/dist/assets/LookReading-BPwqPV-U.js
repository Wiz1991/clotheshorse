import { c as T } from './BodyPhotos-Cd7IVVqf.js';
import { n as S } from './control-classes-DDazjIby.js';
import { a as _, t as ee, n as v, r as y } from './dropdown-menu-B91mvWUb.js';
import { t as de } from './Field-CdEbRToS.js';
import { o as ne, t as re } from './FileButton-D-Nm4ZwU.js';
import {
  d as ae,
  a as C,
  l as ce,
  c as ie,
  o as le,
  f as oe,
  i as se,
  s as ue,
  u as w,
} from './figure-Bpbd1S1v.js';
import {
  bt as a,
  jn as c,
  r as d,
  s as f,
  wt as g,
  wr as h,
  Y as i,
  jr as l,
  wn as m,
  Nn as n,
  fi as o,
  ut as p,
  Tn as r,
  gi as s,
  En as t,
  kt as u,
} from './index-BPINVgin.js';
import { i as x } from './NumberInput-BH412Y7j.js';
import { r as et, t as tt } from './PinPicture-DYI73WiH.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as te } from './SectionHeading-ObEs29aV.js';
import { t as b } from './SegmentedControl-9NDyjg3V.js';

var E = [
  [`height`, `Height`, `Barefoot, against a wall`],
  [`chest`, `Chest`, `Around the fullest part, tape level`],
  [`waist`, `Waist`, `Where your trousers sit`],
  [`hip`, `Hips`, `Around the widest part`],
  [`shoulder`, `Shoulders`, `Across the back, bone to bone`],
  [`arm`, `Arm`, `Shoulder bone to wrist bone`],
  [`inseam`, `Inside leg`, `Crotch to floor`],
];
function D(e, t, n) {
  const r = ue(C(e, n));
  const i = 6 + r.height;
  const a = e => w(i - e);
  const o = r.armAt(r.armLength + 18, 4)[0] + 8;
  const s = [
    O(r, o, a),
    k(r, a),
    A(`chest`, r.chest, r.chestHalf, i),
    A(`waist`, r.waist - 3, r.torsoAt(r.waist - 3), i),
    A(`hip`, r.hip, r.hipHalf, i),
    (function (e, t) {
      const [n, r] = e.armAt(0, e.upperArm + 3.5);
      const [i, a] = e.armAt(e.armLength, e.wrist + 4.5);
      return {
        key: `arm`,
        path: `M${w(-n)} ${t(r)}L${w(-i)} ${t(a)}`,
        tag: [-(n + i) / 2 - 1, (r + a) / 2],
      };
    })(r, a),
    j(r, a),
  ];
  const c = [ce(ie(r)), le(r)]
    .map(e => `<path d="${e}" fill="#d9d9d9" stroke="#a3a3a3" stroke-width=".5"/>`)
    .join(``);
  const l = s.map(e => M(e, t, i));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${w(-o - 8)} 0 ${w(o * 2 + 16)} ${w(i + 5)}" role="img" aria-label="Where to measure"><ellipse cx="0" cy="${a(0.4)}" rx="${w(r.hipHalf * 1.9)}" ry="3" fill="#000" opacity=".12"/><g transform="translate(0 ${w(i)}) scale(1 -1)">${c}</g>${l.join(``)}</svg>`;
}
function O({ height: e }, t, n) {
  const r = w(-t);
  const i = w(-t - 3);
  return {
    key: `height`,
    path: `M${r} ${n(0)}V${n(e)}M${i} ${n(0)}h6M${i} ${n(e)}h6`,
    tag: [-t, e * 0.55],
  };
}
function k({ shoulderHalf: e, shoulder: t }, n) {
  return {
    key: `shoulder`,
    path: `M${w(-e + 0.6)} ${n(t + 0.4)}C${w(-e * 0.4)} ${n(t + 5)} ${w(e * 0.4)} ${n(t + 5)} ${w(e - 0.6)} ${n(t + 0.4)}`,
    tag: [e + 5, t + 6],
  };
}
function A(e, t, n, r) {
  const i = w(r - t);
  const a = w(r - t + 3.4);
  return {
    key: e,
    path: `M${w(-n)} ${i}C${w(-n * 0.6)} ${a} ${w(n * 0.6)} ${a} ${w(n)} ${i}`,
    tag: [n + 7, t],
  };
}
var j = ({ crotch: e }, t) => ({
  key: `inseam`,
  path: `M0 ${t(e)}V${t(0)}M-3 ${t(0)}h6`,
  tag: [0, e * 0.52],
});
function M({ key: e, path: t, tag: n }, r, i) {
  const a = r === e;
  const o = !r;
  const s = E.findIndex(([t]) => t === e) + 1;
  const [c, l] = n;
  return `<path d="${t}" fill="none" stroke="#111" stroke-width="${a ? 1.5 : 0.7}" stroke-opacity="${a || o ? 1 : 0.45}"/><circle cx="${w(c)}" cy="${w(i - l)}" r="${a ? 5.2 : 4.3}" fill="${a || o ? `#111` : `#8a8a8a`}"/><text x="${w(c)}" y="${w(i - l + 1.9)}" font-size="5.6" font-weight="600" fill="#fff" text-anchor="middle" font-family="${se}">${s}</text>`;
}
var N = e(s(), 1);
var P = o();
var F = ({ words: e, onYou: t }) =>
  P.jsxs(P.Fragment, {
    children: [
      P.jsx(`p`, { className: `max-w-prose text-sm`, children: e }),
      t.length > 0 &&
        P.jsx(`ul`, {
          className: `mt-3 grid gap-2 text-sm`,
          children: t.map(e =>
            P.jsxs(
              `li`,
              {
                className: `flex items-start gap-2`,
                children: [P.jsx(h, { name: `ok`, size: 16 }), e],
              },
              e,
            ),
          ),
        }),
    ],
  });
var I = 5;
var L = { gone: `Not public any more`, away: `Could not be read` };
function R() {
  const { board: e, settings: t } = p().s;
  if (!e) {
    return P.jsx(z, {});
  }
  const n = t.look.board;
  return P.jsxs(`div`, {
    className: `grid gap-3`,
    children: [
      P.jsx(nt, { board: e }),
      e.looks.length > 0 && P.jsx(it, { board: e }),
      n && P.jsx(`div`, { children: P.jsx(F, { ...n }) }),
    ],
  });
}
function z() {
  const { act: e } = p();
  const [t, n] = N.useState(``);
  const [r, a] = N.useState(!1);
  const o = async () => {
    a(!0), await e(`POST`, `/api/style/board`, { link: t }, `Following`), a(!1);
  };
  return P.jsxs(`form`, {
    noValidate: !0,
    className: `flex items-end gap-2`,
    onSubmit: e => {
      e.preventDefault(), o();
    },
    children: [
      P.jsx(`div`, {
        className: `max-w-sm flex-1`,
        children: P.jsx(de, {
          label: `Pinterest board`,
          children: P.jsx(i, {
            type: `url`,
            inputMode: `url`,
            autoComplete: `off`,
            className: et,
            value: t,
            placeholder: `Link of a public board`,
            maxLength: 600,
            onChange: e => n(e.target.value),
          }),
        }),
      }),
      P.jsx(l, { variant: `outline`, disabled: !t.trim() || r, children: `Follow` }),
    ],
  });
}
function B({ looks: e, checked: t, problem: n }) {
  const r = n ? L[n] : t && `checked ${g(t).toLowerCase()}`;
  return [e.length ? u(e.length, `look`) : `No clothes on it`, r].filter(Boolean).join(`, `);
}
var nt = ({ board: e }) =>
  P.jsxs(`div`, {
    className: `flex min-h-11 items-center gap-3`,
    children: [
      P.jsxs(`p`, {
        className: `min-w-0 flex-1 text-sm`,
        children: [
          P.jsxs(`a`, {
            href: e.url,
            target: `_blank`,
            rel: `noreferrer`,
            className: `block truncate no-underline hover:underline`,
            children: [e.name, ` on Pinterest`],
          }),
          !e.reading &&
            P.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: B(e) }),
        ],
      }),
      e.reading && P.jsx(f, { label: `Reading` }),
      P.jsx(rt, { isReading: !!e.reading }),
    ],
  });
function rt({ isReading: e }) {
  const { s: t, act: n } = p();
  return P.jsxs(ee, {
    children: [
      P.jsx(_, {
        asChild: !0,
        children: P.jsx(l, {
          variant: `ghost`,
          size: `icon`,
          className: `-mr-2`,
          'aria-label': `More`,
          title: `More`,
          children: P.jsx(h, { name: `more` }),
        }),
      }),
      P.jsxs(v, {
        align: `end`,
        children: [
          a(t, `read`) &&
            !e &&
            P.jsx(y, {
              className: `min-h-11 pointer-fine:min-h-9`,
              onSelect: () => n(`POST`, `/api/style/board/read`),
              children: `Check now`,
            }),
          P.jsx(y, {
            className: S,
            onSelect: () => n(`DELETE`, `/api/style/board`, void 0, `Unfollowed`),
            children: `Unfollow`,
          }),
        ],
      }),
    ],
  });
}
function it({ board: e }) {
  const { onboarded: t } = p().s.settings;
  const n = e.looks.slice(0, I).map(e =>
    P.jsx(
      `span`,
      {
        className: `block aspect-[4/5] overflow-hidden bg-tile`,
        children: P.jsx(tt, { look: e }),
      },
      e.id,
    ),
  );
  const r = `grid max-w-prose grid-cols-5 gap-1`;
  return t
    ? P.jsx(`a`, {
        href: `#wardrobe-outfits`,
        'aria-label': `Saved looks`,
        className: r,
        children: n,
      })
    : P.jsx(`div`, { className: r, children: n });
}
var V = 9;
function H() {
  const { act: e, say: t } = p();
  const [n, r] = N.useState(!1);
  return {
    isReading: n,
    read: async n => {
      r(!0);
      try {
        const t = new FormData();
        for (const e of n.slice(0, V)) {
          t.append(`file`, await ne(e), `look.jpg`);
        }
        await e(`POST`, `/api/style/liked`, t, `Added`);
      } catch (e) {
        t(e.message, { bad: !0 });
      }
      r(!1);
    },
  };
}
function at() {
  const { s: e } = p();
  const { isReading: t, read: n } = H();
  const r = a(e, `read`);
  const i = T(r)?.read;
  const { liked: o } = e.settings.look;
  const { board: s } = e;
  return !r && !o && !s
    ? null
    : P.jsxs(`section`, {
        'aria-label': `Looks you like`,
        children: [
          P.jsxs(te, {
            title: `Looks you like`,
            children: [
              t && P.jsx(f, { label: `Reading` }),
              !t &&
                r &&
                P.jsxs(re, {
                  variant: `outline`,
                  size: `sm`,
                  isMultiple: !0,
                  onFiles: n,
                  label: `Add pictures of looks you like`,
                  children: [P.jsx(h, { name: `plus`, size: 16 }), `Pictures`],
                }),
            ],
          }),
          o && P.jsx(ot, { liked: o }),
          r &&
            i &&
            P.jsxs(`p`, {
              className: `mt-1 text-[13px] text-muted-foreground`,
              children: [
                `Up to `,
                V,
                ` at a time. `,
                i,
                ` reads them once, Komoda doesn’t keep them.`,
              ],
            }),
          (s || r) && P.jsx(d, { className: `mt-5`, children: P.jsx(R, {}) }),
        ],
      });
}
function ot({ liked: e }) {
  const { act: t } = p();
  return P.jsxs(P.Fragment, {
    children: [
      P.jsx(F, { ...e }),
      P.jsxs(`div`, {
        className: `mt-2 flex items-center justify-between gap-3`,
        children: [
          P.jsxs(`span`, {
            className: `text-[13px] text-muted-foreground`,
            children: [`From `, u(e.pictures, `picture`)],
          }),
          P.jsx(l, {
            variant: `ghost`,
            size: `sm`,
            className: `font-normal text-muted-foreground`,
            onClick: () => t(`DELETE`, `/api/style/liked`, void 0, `Deleted`),
            children: `Delete`,
          }),
        ],
      }),
    ],
  });
}
var st = 400;
function ct() {
  const { s: e, act: t } = p();
  const n = e.settings.look.note ?? ``;
  const [r, i] = N.useState(n);
  return P.jsxs(`label`, {
    className: `grid gap-1.5 text-sm`,
    children: [
      `What you like to wear`,
      P.jsx(x, {
        value: r,
        maxLength: st,
        rows: 3,
        placeholder: `Heavy cotton, nothing tight, no logos`,
        onChange: e => i(e.target.value),
        onBlur: () => {
          const e = r.trim();
          e !== n && t(`PATCH`, `/api/settings`, { look: { note: e || null } }, `Saved`);
        },
      }),
    ],
  });
}
var lt = [
  [`women`, `Women`],
  [`men`, `Men`],
  [`any`, `Both`],
];
var ut = e => P.jsx(b, { label: `Department`, options: lt, ...e });
var dt = () =>
  P.jsx(b, {
    label: `Units`,
    value: oe(),
    onChange: ae,
    options: [
      [`cm`, `cm`],
      [`in`, `in`],
    ],
  });
var U = 2.54;
var W = {
  height: [135, 220],
  chest: [70, 160],
  waist: [52, 165],
  hip: [70, 170],
  shoulder: [32, 62],
  arm: [46, 82],
  inseam: [58, 105],
};
var G = (e, t) => {
  const [n, r] = W[e];
  return t >= n && t <= r;
};
var K = e => Math.round(e * 10) / 10;
function en(e, t) {
  const n = { ...e };
  for (const [e, r] of Object.entries(t)) {
    const t = e;
    r === null ? delete n[t] : (n[t] = r);
  }
  return n;
}
var tn = e =>
  E.map(([e]) => e).filter(t => {
    const n = e[t];
    return n !== void 0 && !G(t, n);
  });
var nn = (e, t) => t.filter(t => G(t, e[t] * U)).length > 1;
var rn = (e, t) => Object.fromEntries(t.map(t => [t, Math.round(e[t] * 25.4) / 10]));
function an(e, t) {
  if (e !== void 0) {
    return t === `in` ? Math.round((e / U) * 4) / 4 : K(e);
  }
}
var on = (e, t) => K(t === `in` ? e * U : e);
var q = [
  [`slim`, `Slim`],
  [`average`, `Average`],
  [`athletic`, `Athletic`],
  [`broad`, `Broad`],
  [`full`, `Full`],
];
var sn = [
  `Very fair`,
  `Fair`,
  `Fair, warm`,
  `Light`,
  `Light, golden`,
  `Medium`,
  `Tan`,
  `Brown`,
  `Dark brown`,
  `Very dark`,
];
var J = t.map((e, t) => [sn[t], e]);
var Y = r;
var X = m;
var Z = (e, t) => c(e, t, ([, e]) => e)[0];
function cn({ bald: e, hair: t }) {
  return e ? { label: `Hair`, words: `None` } : { label: `Hair`, words: t && Z(t, Y), hex: t };
}
function ln(e) {
  const { look: t } = e;
  const { skin: r, eyes: i } = t;
  const { build: a } = n(e);
  return [
    { label: `Skin`, words: r && Z(r, J), hex: r },
    cn(t),
    { label: `Eyes`, words: i && Z(i, X), hex: i },
    { label: `Build`, words: q.find(([e]) => e === a)?.[1] },
  ].filter(({ words: e }) => e);
}
function un() {
  const { s: e } = p();
  const t = ln(e.settings);
  return t.length
    ? P.jsx(`dl`, {
        className: `grid grid-cols-2 gap-x-4 gap-y-3 text-sm`,
        'aria-label': `What is known`,
        children: t.map(({ label: e, words: t, hex: n }) =>
          P.jsxs(
            `div`,
            {
              className: n ? `relative pl-11` : void 0,
              children: [
                P.jsx(`dt`, { className: `text-[13px] text-muted-foreground`, children: e }),
                P.jsxs(`dd`, {
                  children: [
                    n &&
                      P.jsx(`span`, {
                        className: `absolute top-1/2 left-0 size-8 -translate-y-1/2 rounded-full border border-foreground/15`,
                        style: { background: n },
                      }),
                    t,
                  ],
                }),
              ],
            },
            e,
          ),
        ),
      })
    : null;
}
function Q() {
  const { s: e, act: t } = p();
  return {
    look: e.settings.look,
    save: (e, n = `Saved`) => t(`PATCH`, `/api/settings`, { look: e }, n),
  };
}
var dn = [`face`, `front`];
function er() {
  const { act: e } = p();
  const [t, n] = N.useState(!1);
  const [r, i] = N.useState(``);
  return {
    isReading: t,
    problem: r,
    read: async () => {
      n(!0), i(``);
      const t = await e(`POST`, `/api/style/read`, void 0, `Read`);
      i(t?.data?.problem ?? ``), n(!1);
    },
  };
}
function tr() {
  const { s: e } = p();
  const { look: t } = Q();
  const { isReading: n, problem: r, read: i } = er();
  const o = t => e.bodyPhotos.some(e => e.kind === t);
  const s = o(`face`);
  const c = o(`front`);
  const u = a(e, `read`);
  const d = u && (s || c);
  const m = T(d)?.read;
  const h = !!(t.skin || t.eyes || t.build);
  const { parts: g, sent: _ } = (function (e, t) {
    return e && t
      ? { parts: `skin, hair, eyes and build`, sent: `Your selfie and full-length photo go` }
      : e
        ? { parts: `skin, hair and eyes`, sent: `Your selfie goes` }
        : { parts: `build`, sent: `Your full-length photo goes` };
  })(s, c);
  return P.jsxs(`div`, {
    className: `grid gap-3`,
    children: [
      P.jsx(un, {}),
      r && P.jsx(`p`, { className: `text-sm text-destructive`, role: `alert`, children: r }),
      d && n && P.jsx(f, { label: `Reading your photos` }),
      d &&
        !n &&
        P.jsxs(`div`, {
          className: `grid justify-items-start gap-2`,
          children: [
            P.jsx(l, {
              variant: h ? `outline` : `default`,
              size: h ? `sm` : `default`,
              disabled: !m,
              onClick: i,
              children: h ? `Read again` : `Read my photos`,
            }),
            m && P.jsxs($, { children: [`Finds your `, g, `. `, _, ` to `, m, ` for this.`] }),
          ],
        }),
      u && !s && !t.skin && P.jsx($, { children: `Add a selfie to find your colours` }),
      u &&
        s &&
        !c &&
        !t.build &&
        P.jsx($, { children: `Add a full-length photo to find your build` }),
    ],
  });
}
var $ = ({ children: e }) =>
  P.jsx(`p`, { className: `text-[13px] text-muted-foreground`, children: e });

export {
  an as m,
  at as v,
  ct as _,
  D as b,
  dn as t,
  dt as h,
  E as y,
  en as l,
  J as s,
  nn as f,
  on as p,
  Q as r,
  q as i,
  rn as u,
  tn as d,
  tr as n,
  ut as g,
  W as c,
  X as a,
  Y as o,
};
