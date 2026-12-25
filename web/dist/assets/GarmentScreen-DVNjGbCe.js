import {
  Zn as _,
  Hn as a,
  mt as ae,
  gt as b,
  s as C,
  K as c,
  rr as ce,
  yt as D,
  Rt as d,
  wt as de,
  xr as E,
  bt as ee,
  Sr as f,
  Yn as g,
  Y as h,
  G as i,
  gi as ie,
  Qn as l,
  t as le,
  Un as m,
  B as n,
  f as ne,
  Ht as o,
  pr as oe,
  St as p,
  Ct as r,
  fi as re,
  pi as S,
  It as s,
  pt as se,
  wr as T,
  $n as t,
  dr as te,
  Rn as u,
  ui as ue,
  br as v,
  ut as w,
  jr as x,
  cn as y,
} from './index-BPINVgin.js';
import { t as et } from './Page-DWNbRQQS.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import './SidePanel-DtH3FYyM.js';
import { n as nn } from './CareSign-DLV_9MGT.js';
import { n as k } from './colour-D8ukEE10.js';
import { n as dt, r as en, t as tn, i as ut } from './DeletePhotoButton-B_rNSXYY.js';
import { i as ar, t as cr, a as ir, n as or, r as sr } from './dropdown-menu-B91mvWUb.js';
import { t as tt } from './EmptyState-BZ37cTmB.js';
import { t as lr } from './Field-CdEbRToS.js';
import { i as an, a as O, l as on, c as rn, s as sn } from './fitcheck-CpO9aEoR.js';
import { t as nr } from './GarmentPicture-DW-3Njxq.js';
import { t as rr } from './GarmentThumbnails-CoSK827N.js';
import { r as nt } from './LookPanel-DJfsPpug.js';
import { t as tr } from './list-wOaUS7Sl.js';
import { i as dn, t as er } from './NumberInput-BH412Y7j.js';
import { l as at, s as ct, i as it, t as lt, n as ot, c as rt, o as st } from './price-r1WIEmN9.js';
import { t as un } from './StateIcon-C67k4Bhm.js';
import { t as cn } from './use-save-best-fit-C6Zb3Y9h.js';
import { t as ln } from './Verdict-B5hWVYhw.js';

var A = e(ie(), 1);
var j = re();
var ur = e =>
  Object.entries(e.src)
    .filter(([, e]) => e === `guess`)
    .map(([e]) => e);
function dr({ item: e, onDone: t }) {
  const { act: n } = w();
  const [r, i] = A.useState({});
  const a = { ...e, ...r };
  return j.jsxs(`form`, {
    'aria-label': `Edit`,
    className: `mt-3 grid max-w-3xl gap-5`,
    onSubmit: async i => {
      i.preventDefault(),
        (!(Object.keys(r).length > 0) ||
          (await n(`PATCH`, `/api/items/${e.id}`, ut(r), `Saved`))) &&
          t();
    },
    children: [
      j.jsx(dt, {
        hasOwnPage: !0,
        value: a,
        unsure: ur(e),
        onChange: e => i(t => ({ ...t, ...e })),
      }),
      j.jsxs(`div`, {
        className: `flex gap-2`,
        children: [
          j.jsxs(x, { disabled: !a.name.trim(), children: [j.jsx(T, { name: `ok` }), `Save`] }),
          j.jsx(x, { type: `button`, variant: `outline`, onClick: t, children: `Cancel` }),
        ],
      }),
    ],
  });
}
function ei({ item: e }) {
  const { s: t } = w();
  if (!t.machine?.programmes.length) {
    return null;
  }
  const n = s([e], t.machine, t.settings)[0];
  return !n || (!n.set && !n.none)
    ? null
    : j.jsxs(`p`, {
        className: `flex items-center gap-3 text-sm`,
        children: [
          j.jsx(`span`, {
            className: `grid w-7 place-items-center`,
            children: j.jsx(T, { name: `washing`, size: 20 }),
          }),
          j.jsxs(`span`, {
            children: [
              n.none ? n.none : o(n),
              n.set &&
                n.tumble.length > 0 &&
                j.jsx(`span`, {
                  className: `block text-muted-foreground`,
                  children: d(n).join(` · `),
                }),
            ],
          }),
        ],
      });
}
var M = ({ title: e, note: t }) =>
  j.jsxs(`div`, {
    className: `flex min-h-8 items-end justify-between gap-3`,
    children: [
      j.jsx(`h2`, { className: `text-[15px] font-medium`, children: e }),
      t && j.jsx(`span`, { className: `text-[13px] text-muted-foreground`, children: t }),
    ],
  });
var N = ({ id: e, title: t, children: n }) =>
  j.jsxs(`section`, {
    id: e,
    'aria-label': t,
    className: `grid scroll-mt-20 content-start gap-3`,
    children: [j.jsx(M, { title: t }), n],
  });
var ti = {
  label: `From the label`,
  shop: `From the shop`,
  order: `From the order`,
  receipt: `From the receipt`,
  photo: `From the photo`,
  you: ``,
  guess: `Estimated`,
};
var ni = e => (e ? ti[e] : ``);
var ri = ({ fibres: e }) =>
  j.jsx(`dl`, {
    className: `divide-y border-y`,
    children: [...e]
      .sort((e, t) => t.pct - e.pct)
      .map(({ fibre: e, pct: t }) =>
        j.jsxs(
          `div`,
          {
            className: `flex min-h-9 items-center justify-between gap-4`,
            children: [
              j.jsx(`dt`, { className: `text-muted-foreground`, children: _(e) }),
              j.jsxs(`dd`, { children: [t, `%`] }),
            ],
          },
          e,
        ),
      ),
  });
var ii = ({ item: e }) =>
  j.jsxs(`ul`, {
    className: `divide-y border-y`,
    children: [
      p(e).map((t, n) =>
        j.jsxs(
          `li`,
          {
            className: `flex min-h-10 items-center gap-3`,
            children: [
              j.jsx(nn, {
                step: (function (e, t) {
                  return t === 0
                    ? `wash`
                    : /iron/i.test(e)
                      ? `iron`
                      : /bleach/i.test(e)
                        ? `bleach`
                        : `dry`;
                })(t, n),
                care: m(e),
              }),
              _(t),
            ],
          },
          t,
        ),
      ),
      e.careRules?.map(e =>
        j.jsx(`li`, { className: `flex min-h-10 items-center pl-10`, children: a[e] }, e),
      ),
    ],
  });
function ai({ item: e, children: t }) {
  const n = e.comp.length > 0;
  const r = ni(e.src.comp);
  const i = ni(e.care ? e.src.care : `guess`);
  const a = n && i === r;
  return j.jsxs(`section`, {
    className: `grid gap-3 text-sm`,
    'aria-label': `Materials and care`,
    id: `part-care`,
    children: [
      n &&
        j.jsxs(j.Fragment, {
          children: [j.jsx(M, { title: `Materials`, note: r }), j.jsx(ri, { fibres: e.comp })],
        }),
      j.jsx(M, { title: `Care`, note: a ? `` : i }),
      j.jsx(ii, { item: e }),
      e.origin &&
        j.jsxs(`p`, { className: `text-muted-foreground`, children: [`Made in `, e.origin] }),
      t,
    ],
  });
}
function oi({ item: e, children: t }) {
  const { s: n } = w();
  const r = cn();
  const { body: i } = n.settings;
  const a = te(e);
  const o = i.refs?.[a] === e.id;
  const s = A.useMemo(() => sn(e, i, O(n, e)), [e, i, n.items]);
  return j.jsxs(j.Fragment, {
    children: [
      s.k !== `unknown` &&
        j.jsxs(j.Fragment, {
          children: [j.jsx(ln, { verdict: s.k, text: s.text }), j.jsx(it, { item: e, judged: s })],
        }),
      j.jsxs(`div`, {
        className: `flex flex-wrap gap-2`,
        children: [
          t,
          s.why === `body` &&
            j.jsx(x, {
              asChild: !0,
              variant: `outline`,
              size: `sm`,
              children: j.jsx(`a`, { href: `#you-size`, children: `Add my size` }),
            }),
          e.fit &&
            an(e) &&
            j.jsxs(x, {
              variant: `outline`,
              size: `sm`,
              'aria-pressed': o,
              onClick: () => r(a, o ? void 0 : e.id),
              children: [o && j.jsx(T, { name: `ok`, size: 16 }), `Best fit`],
            }),
        ],
      }),
    ],
  });
}
var si = {
  long: {
    path: `M118 34C128 46 172 46 182 34L222 52L276 202L250 212L210 122V268H90V122L50 212L24 202L78 52Z`,
    lines: {
      chest: [91, 128, 209, 128],
      shoulder: [79, 60, 221, 60],
      length: [128, 42, 128, 268],
      sleeve: [229, 48, 284, 200],
    },
  },
  short: {
    path: `M118 34C128 46 172 46 182 34L226 54L268 118L238 138L210 112V268H90V112L62 138L32 118L74 54Z`,
    lines: {
      chest: [91, 124, 209, 124],
      shoulder: [75, 62, 225, 62],
      length: [128, 42, 128, 268],
      sleeve: [234, 49, 276, 113],
    },
  },
  gilet: {
    path: `M120 34L150 104L180 34L214 48C206 80 208 100 216 118V262H84V118C92 100 94 80 86 48ZM150 104V262`,
    lines: { chest: [85, 126, 215, 126], shoulder: [89, 58, 211, 58], length: [112, 38, 112, 262] },
  },
  trousers: {
    path: `M98 26H202L214 110L222 272H170L150 122L130 272H78L86 110Z`,
    lines: {
      waist: [98, 34, 202, 34],
      hip: [88, 88, 212, 88],
      rise: [150, 26, 150, 122],
      inseam: [142, 132, 123, 271],
      hem: [170, 284, 222, 284],
    },
  },
  shorts: {
    path: `M92 50H208L232 224H162L150 148L138 224H68Z`,
    lines: {
      waist: [92, 58, 208, 58],
      hip: [83, 114, 217, 114],
      rise: [150, 50, 150, 148],
      inseam: [143, 158, 132, 223],
      hem: [162, 238, 232, 238],
    },
  },
  skirt: {
    path: `M106 40H194C204 90 222 170 228 258H72C78 170 96 90 106 40Z`,
    lines: { waist: [106, 48, 194, 48], hip: [91, 112, 209, 112], length: [150, 40, 150, 258] },
  },
  dress: {
    path: `M122 24C132 38 168 38 178 24L206 36L228 82L204 96L196 84C196 110 188 126 188 138C200 180 220 230 228 282H72C80 230 100 180 112 138C112 126 104 110 104 84L96 96L72 82L94 36Z`,
    lines: {
      chest: [105, 94, 195, 94],
      shoulder: [95, 46, 205, 46],
      waist: [112, 138, 188, 138],
      hip: [98, 188, 202, 188],
      length: [132, 34, 132, 282],
      sleeve: [214, 32, 237, 78],
    },
  },
  jumpsuit: {
    path: `M124 20C134 34 166 34 176 20L204 32V100L196 128L206 170L212 284H166L150 186L134 284H88L94 170L104 128L96 100V32Z`,
    lines: {
      chest: [97, 98, 203, 98],
      waist: [104, 130, 196, 130],
      hip: [95, 168, 205, 168],
      inseam: [142, 196, 126, 283],
    },
  },
};
var ci = {
  tee: `short`,
  polo: `short`,
  gilet: `gilet`,
  shirt: `long`,
  roll: `long`,
  knit: `long`,
  cardigan: `long`,
  hoodie: `long`,
  overshirt: `long`,
  blazer: `long`,
  coat: `long`,
  jacket: `long`,
  shell: `long`,
  jeans: `trousers`,
  chinos: `trousers`,
  trousers: `trousers`,
  sweats: `trousers`,
  leggings: `trousers`,
  shorts: `shorts`,
  skirt: `skirt`,
  dress: `dress`,
  jumpsuit: `jumpsuit`,
};
function P(e) {
  const t = ci[e];
  return t && si[t];
}
var F = {
  chest: { name: `Chest`, how: `Armpit to armpit`, most: 90 },
  shoulder: { name: `Shoulders`, how: `Seam to seam`, most: 80 },
  length: { name: `Length`, how: `Shoulder to hem`, most: 170 },
  sleeve: { name: `Sleeve`, how: `Shoulder seam to cuff`, most: 95 },
  waist: { name: `Waist`, how: `Across the top`, isAround: !0, most: 75 },
  hip: { name: `Hips`, how: `Across the widest part`, isAround: !0, most: 85 },
  rise: { name: `Rise`, how: `Crotch to waistband`, most: 50 },
  inseam: { name: `Leg`, how: `Crotch to hem`, most: 110 },
  hem: { name: `Hem`, how: `Across one leg`, most: 45 },
};
var li = e => `ABCDEFG`[e];
var ui = e => !!P(e.type);
var di = e => Object.keys(P(e.type)?.lines ?? {});
function I({ fit: e }) {
  return Object.keys(F).flatMap(t => {
    const n = e?.[t];
    return n ? [{ name: F[t].name, size: n }] : [];
  });
}
var L = (e = {}) => Object.fromEntries(Object.entries(e).filter(([, e]) => e));
var R = e => Math.round(e * 5) / 10;
function z(e, t) {
  return t === void 0 || !F[e].isAround ? t : R(t);
}
function ea(e, t) {
  const n = F[e];
  const r = z(e, t);
  if (t === void 0 || r === void 0 || r <= n.most) {
    return null;
  }
  const i = R(r);
  return { onTape: i, kept: n.isAround ? t / 2 : i };
}
function ta({ item: e, onMeasure: t }) {
  const { s: n } = w();
  const r = I(e);
  const i = on(e, n.settings.body) ?? rn(e, O(n, e));
  return j.jsxs(N, {
    id: `part-fit`,
    title: `Fit`,
    children: [
      !i &&
        r.length > 0 &&
        j.jsx(`ul`, {
          className: `grid gap-1.5 text-sm`,
          children: r.map(({ name: e, size: t }) =>
            j.jsxs(
              `li`,
              {
                className: `grid grid-cols-[96px_minmax(0,1fr)]`,
                children: [
                  j.jsx(`span`, { className: `text-muted-foreground`, children: e }),
                  j.jsxs(`span`, { className: `tabular-nums`, children: [t, ` cm`] }),
                ],
              },
              e,
            ),
          ),
        }),
      j.jsx(oi, {
        item: e,
        children: j.jsx(x, {
          variant: `outline`,
          size: `sm`,
          onClick: t,
          children: r.length ? `Edit measurements` : `Add measurements`,
        }),
      }),
    ],
  });
}
function na({ from: e }) {
  const [t, n] = A.useState(Date.now());
  A.useEffect(() => {
    const e = setInterval(() => n(Date.now()), 1e3);
    return () => clearInterval(e);
  }, []);
  const r = Math.max(0, Math.round((t - e) / 1e3));
  return j.jsxs(j.Fragment, {
    children: [Math.floor(r / 60), `:`, String(r % 60).padStart(2, `0`)],
  });
}
var ra = e => e.checks.every(e => e.ok);
function ia(e) {
  const { photo: t, candidates: n, hasTitle: r, isBusy: i, onChoose: a } = e;
  const o = n.find(ra);
  const s = e => (n.length > 1 ? `Product picture ${e + 1}` : `Product picture`);
  return j.jsxs(`section`, {
    'aria-label': `Choose the picture`,
    children: [
      r && j.jsx(`h2`, { className: `mb-3 text-base font-medium`, children: `Main picture` }),
      j.jsxs(`div`, {
        className: `grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3`,
        children: [
          j.jsx(B, {
            mediaId: t.id,
            name: t.name,
            children: j.jsx(x, {
              variant: `outline`,
              size: `sm`,
              disabled: i,
              onClick: () => a(null),
              children: `Keep`,
            }),
          }),
          n.map((e, t) =>
            j.jsx(
              B,
              {
                mediaId: e.media,
                name: s(t),
                tag: `AI image`,
                checks: e.checks,
                children: j.jsx(x, {
                  variant: e === o ? `default` : `outline`,
                  size: `sm`,
                  disabled: i,
                  onClick: () => a(e.media),
                  children: `Use`,
                }),
              },
              e.media,
            ),
          ),
        ],
      }),
    ],
  });
}
var B = ({ mediaId: e, name: t, tag: n, checks: r = [], children: i }) =>
  j.jsxs(`figure`, {
    className: `grid content-start gap-2 text-sm`,
    children: [
      j.jsxs(`div`, {
        className: `relative aspect-[4/5] bg-tile`,
        children: [
          j.jsx(`img`, { className: `size-full object-contain p-[5%]`, src: b(e, 640), alt: t }),
          n &&
            j.jsx(`span`, {
              className: `absolute bottom-2 left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900`,
              children: n,
            }),
        ],
      }),
      j.jsx(`figcaption`, { children: t }),
      r.length > 0 &&
        j.jsx(`ul`, {
          className: `grid gap-1`,
          children: r.map(e => j.jsx(aa, { check: e }, e.name)),
        }),
      j.jsx(`div`, { children: i }),
    ],
  });
var aa = ({ check: e }) =>
  j.jsxs(`li`, {
    className: `grid grid-cols-[18px_minmax(0,1fr)] text-[13px]`,
    children: [
      j.jsx(un, { state: e.ok ? `ok` : `warn` }),
      j.jsxs(`span`, {
        children: [
          e.name,
          !e.ok &&
            e.note &&
            j.jsx(`span`, { className: `block text-muted-foreground`, children: e.note }),
        ],
      }),
    ],
  });
function V({ photos: e }) {
  return [
    { kind: `flat`, id: e.flat, name: `Product picture`, hasBackground: !1, shownAs: `flat` },
    { kind: `front`, id: e.front, name: `Photo`, hasBackground: !0, shownAs: `front` },
    { kind: `back`, id: e.back, name: `Back`, hasBackground: !0 },
    { kind: `texture`, id: e.texture, name: `Close-up`, hasBackground: !0 },
    { kind: `label`, id: e.label, name: `Label`, hasBackground: !0 },
    ...(e.labelMore ?? []).map((e, t) => ({
      kind: `label${t + 2}`,
      id: e,
      name: `Label ${t + 2}`,
      hasBackground: !0,
    })),
    { kind: `shop`, id: e.shop, name: `Shop`, hasBackground: !0, shownAs: `shop` },
    ...(e.more ?? []).map((t, n) => ({
      kind: `more${n}`,
      id: t,
      name: `${e.worn ? `Shop` : `Photo`} ${n + 2}`,
      hasBackground: !0,
    })),
  ].filter(e => !!e.id);
}
function oa(e, t) {
  if (e?.state === `working` || e?.state === `failed`) {
    return e.state;
  }
  const n = e?.candidates.map(e => e.media) ?? [];
  const r = !!t.photos.flat && n.includes(t.photos.flat);
  return n.length && !r ? `choose` : `start`;
}
function sa(e) {
  const { s: t, act: n } = w();
  const [r, i] = A.useState(!1);
  const a = V(e).find(({ kind: e }) => e === `front` || e === `back`);
  const o = t.flatlays
    .filter(({ itemId: t }) => t === e.id)
    .sort((e, t) => t.created - e.created)[0];
  return {
    photo: a,
    flatLay: o,
    step: oa(o, e),
    canMake: ee(t, `pictures`) && !l(e),
    isBusy: r,
    make: async ({ thenShow: t }) => {
      i(!0);
      const r = await n(`POST`, `/api/items/${e.id}/flatlay`, {});
      i(!1), r && t && scrollTo({ top: 0, behavior: v() ? `auto` : `smooth` });
    },
    choose: async e => {
      i(!0);
      const t = e ? `Main picture changed` : `${a?.name} kept`;
      await n(`POST`, `/api/flatlays/${o?.id}/choose`, { media: e }, t), i(!1);
    },
    dismiss: () => n(`DELETE`, `/api/flatlays/${o?.id}`),
  };
}
function H({ item: e, phonePlace: t }) {
  const {
    photo: r,
    flatLay: i,
    step: a,
    canMake: o,
    isBusy: s,
    make: c,
    choose: l,
    dismiss: u,
  } = sa(e);
  const [d, f] = A.useState(!1);
  if (!r || (t && (t === `top`) != (a === `working` || a === `choose`))) {
    return null;
  }
  const p = () => c({ thenShow: !!t });
  const m = async e => {
    await l(e), f(!1);
  };
  if (!i || a === `start`) {
    return o
      ? j.jsx(x, {
          variant: `outline`,
          size: `sm`,
          disabled: s,
          onClick: p,
          children: e.photos.flat ? `New product picture` : `Make product picture`,
        })
      : null;
  }
  if (a === `working`) {
    return j.jsx(ca, { flatLay: i });
  }
  if (a === `failed`) {
    return j.jsx(la, {
      text: i.error || `Product picture failed`,
      canRetry: o,
      isBusy: s,
      onRetry: p,
      onDismiss: u,
    });
  }
  const h = j.jsx(ia, { photo: r, candidates: i.candidates, hasTitle: !t, isBusy: s, onChoose: m });
  return t
    ? j.jsxs(j.Fragment, {
        children: [
          j.jsxs(`div`, {
            'data-line': ``,
            className: `flex min-h-11 items-center justify-between gap-3 text-sm`,
            children: [
              j.jsx(`p`, { children: `Product picture ready` }),
              j.jsx(x, {
                variant: `outline`,
                size: `sm`,
                onClick: () => f(!0),
                children: `Choose`,
              }),
            ],
          }),
          d && j.jsx(n, { title: `Main picture`, close: () => f(!1), children: h }),
        ],
      })
    : h;
}
var ca = ({ flatLay: e }) =>
  j.jsxs(`div`, {
    'data-line': ``,
    className: `flex items-center justify-between text-sm max-md:min-h-11 md:border-y md:py-3`,
    role: `status`,
    children: [
      j.jsx(C, { label: e.step || `Making the product picture` }),
      j.jsx(`span`, {
        className: `text-muted-foreground tabular-nums`,
        children: j.jsx(na, { from: e.created }),
      }),
    ],
  });
var la = ({ text: e, canRetry: t, isBusy: n, onRetry: r, onDismiss: i }) =>
  j.jsxs(`div`, {
    className: `flex flex-wrap items-center justify-between gap-3 border-y py-3 text-sm`,
    children: [
      j.jsx(`p`, { children: e }),
      j.jsxs(`div`, {
        className: `flex gap-2`,
        children: [
          t &&
            j.jsxs(x, {
              variant: `outline`,
              size: `sm`,
              disabled: n,
              onClick: r,
              children: [j.jsx(T, { name: `refresh` }), `Try again`],
            }),
          j.jsx(x, { variant: `ghost`, size: `sm`, onClick: i, children: `Dismiss` }),
        ],
      }),
    ],
  });
function ua({ item: e }) {
  const { act: t } = w();
  const [n, r] = A.useState(null);
  const i = e.notes ?? ``;
  return j.jsx(dn, {
    'aria-label': `Notes`,
    rows: 2,
    maxLength: 2e3,
    placeholder: `Notes`,
    value: n ?? i,
    onChange: e => r(e.target.value),
    onBlur: async () => {
      n !== null &&
        n.trim() !== i &&
        (await t(`PATCH`, `/api/items/${e.id}`, { notes: n.trim() }, `Saved`)),
        r(null);
    },
  });
}
var U = `replace`;
var W = 40;
var G = `it-tags`;
var da = ({ name: e, onRemove: t }) =>
  j.jsxs(`span`, {
    className: `inline-flex items-center rounded-md border pl-3 text-sm`,
    children: [
      e,
      j.jsx(`button`, {
        type: `button`,
        className: `grid size-11 place-items-center pointer-fine:size-9 text-muted-foreground hover:text-foreground`,
        'aria-label': `Remove ${e}`,
        onClick: t,
        children: j.jsx(T, { name: `close`, size: 14 }),
      }),
    ],
  });
function eo({ item: e }) {
  const { s: t, act: n } = w();
  const [r, i] = tr(e.tags, (t, r) => n(`PATCH`, `/api/items/${e.id}`, { tags: t }, r));
  const a = A.useMemo(
    () =>
      [...new Set(t.items.flatMap(e => e.tags))]
        .filter(e => e !== `replace` && !r.includes(e))
        .sort(),
    [t.items, r],
  );
  const o = e => {
    r.includes(e) || i(t => [...t.filter(t => t !== e), e], `Tagged`);
  };
  const s = e => i(t => t.filter(t => t !== e), `Tag removed`);
  return j.jsxs(`div`, {
    className: `flex flex-wrap items-center gap-2`,
    'aria-label': `Tags`,
    children: [
      r.filter(e => e !== U).map(e => j.jsx(da, { name: e, onRemove: () => s(e) }, e)),
      j.jsx(to, { suggestions: a, onAdd: o }),
    ],
  });
}
function to({ suggestions: e, onAdd: t }) {
  const [n, r] = A.useState(``);
  const i = e => {
    const n = e.trim().replace(/,+$/, ``).slice(0, W);
    r(``), n && t(n);
  };
  return j.jsxs(`form`, {
    className: `w-32`,
    onSubmit: e => {
      e.preventDefault(), i(n);
    },
    children: [
      j.jsx(h, {
        'aria-label': `Add tag`,
        list: G,
        autoCapitalize: `none`,
        autoComplete: `off`,
        enterKeyHint: `done`,
        maxLength: W,
        placeholder: `Add tag`,
        className: `h-11 pointer-fine:h-9`,
        value: n,
        onChange: e => {
          const { value: t } = e.target;
          r(t), t.endsWith(`,`) && setTimeout(() => i(t));
        },
        onKeyDown: e => {
          const t = e.currentTarget;
          e.key === `Enter` &&
            !e.nativeEvent.isComposing &&
            setTimeout(() => t.value.trim() && i(t.value));
        },
        onBlur: () => n.trim() && i(n),
      }),
      j.jsx(`datalist`, { id: G, children: e.map(e => j.jsx(`option`, { value: e }, e)) }),
    ],
  });
}
var K = ({ label: e, onPick: t, isMultiple: n }) =>
  j.jsx(`input`, {
    className: `absolute inset-0 size-full cursor-pointer opacity-0`,
    type: `file`,
    accept: `image/jpeg,image/png,image/webp`,
    'aria-label': e,
    multiple: n,
    onChange: e => {
      const n = [...(e.target.files ?? [])];
      (e.target.value = ``), n.length && t(n);
    },
  });
var no = `Reading the colour`;
var ro = 9e4;
var q = 6;
var J = 12;
var io = ({ photos: e }) => [e.label, ...(e.labelMore ?? [])].filter(e => !!e);
async function ao(e, t) {
  const n = new FormData();
  n.append(`kind`, e), n.append(`file`, t);
  const { data: r } = await oe(`POST`, `/api/media`, n);
  return r.id;
}
function oo(e) {
  const { act: t, say: n } = w();
  const [r, i] = A.useState(``);
  const a = A.useRef(null);
  const o = e.photos.cut;
  const s = `/api/items/${e.id}`;
  A.useEffect(() => {
    if (r !== no) {
      return;
    }
    if (a.current && o && o !== a.current.id) {
      i(``);
      return;
    }
    const e = setTimeout(() => i(``), ro);
    return () => clearTimeout(e);
  }, [r, o]);
  const c = async ([e, ...n]) => {
    i(`Reading label`), await t(`POST`, `${s}/label`, { media: e, more: n }, `Label read`), i(``);
  };
  const l = async (e, n) => {
    !(await t(`PATCH`, s, { photos: { [e]: n } }, `Photo added`)) || e !== `front`
      ? i(``)
      : ((a.current = { id: o }), i(no), (await t(`POST`, `${s}/cutout`, {})) || i(``));
  };
  const u = async e => {
    i(`Saving`);
    try {
      await e();
    } catch (e) {
      i(``), n(e.message, { bad: !0 });
    }
  };
  const d = (e, t) => Promise.all(t.map(t => ao(e, t)));
  return {
    step: r,
    upload: (t, r) =>
      u(async () => {
        if (t === `label`) {
          const a = io(e).length;
          const o = r.slice(0, Math.max(0, q - a));
          const s = r.length - o.length;
          if (!o.length) {
            i(``), n(`${q} at most, delete one first`, { bad: !0 });
            return;
          }
          await c(await d(t, o)), s && n(`${q} at most, ${s} left out`);
        } else {
          await l(t, await ao(t, r[0]));
        }
      }),
    addMore: (r, a) =>
      u(async () => {
        const o = e.photos.more ?? [];
        const c = a.slice(0, Math.max(0, J - o.length));
        const l = a.length - c.length;
        if (!c.length) {
          i(``), n(`${J} at most, delete one first`, { bad: !0 });
          return;
        }
        const u = await d(r, c);
        const f = [...o, ...u];
        const p = await t(`PATCH`, s, { photos: { more: f } }, `Photo added`);
        i(``), p && l && n(`${J} at most, ${l} left out`);
      }),
    deleteLabel: e => t(`DELETE`, `${s}/label/${e}`, void 0, `Photo deleted`),
  };
}
var so = [
  { kind: `front`, name: `Front`, tip: `Whole garment, flat or on a hanger` },
  { kind: `back`, name: `Back`, tip: `Turned over` },
  { kind: `texture`, name: `Close-up`, tip: `Fabric, sharp` },
  { kind: `label`, name: `Label`, tip: `Every part of it, text readable` },
];
function co({ item: e, onPick: t, onPickMore: r, onDeleteLabel: i, close: a }) {
  const o = (e, t) => n => {
    a(), e(t, n);
  };
  return j.jsx(n, {
    title: `Photos`,
    close: a,
    children: j.jsx(`ul`, {
      className: `divide-y`,
      children: so.map(({ kind: n, name: a, tip: s }) => {
        const c = e.photos[n];
        const l = n === `label`;
        const u = c && !l ? `Replace` : `Add`;
        return j.jsxs(
          `li`,
          {
            className: `grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 py-3`,
            children: [
              j.jsx(`span`, {
                className: `grid h-16 w-14 place-items-center overflow-hidden bg-tile text-neutral-500`,
                children: c
                  ? j.jsx(`img`, { className: `size-full object-cover`, src: b(c, 160), alt: `` })
                  : j.jsx(T, { name: `camera` }),
              }),
              j.jsxs(`div`, {
                className: `text-sm`,
                children: [
                  a,
                  j.jsx(`p`, { className: `text-[13px] text-muted-foreground`, children: s }),
                ],
              }),
              j.jsxs(`span`, {
                className: `flex gap-2`,
                children: [
                  j.jsx(x, {
                    asChild: !0,
                    variant: `outline`,
                    size: `sm`,
                    className: `relative`,
                    children: j.jsxs(`label`, {
                      children: [
                        u,
                        j.jsx(K, { isMultiple: l, label: `${u} ${a}`, onPick: o(t, n) }),
                      ],
                    }),
                  }),
                  c &&
                    !l &&
                    j.jsx(x, {
                      asChild: !0,
                      variant: `outline`,
                      size: `sm`,
                      className: `relative`,
                      children: j.jsxs(`label`, {
                        title: `Add another`,
                        children: [
                          j.jsx(T, { name: `plus`, size: 16 }),
                          j.jsx(K, { isMultiple: !0, label: `Add another ${a}`, onPick: o(r, n) }),
                        ],
                      }),
                    }),
                ],
              }),
              l &&
                c &&
                j.jsx(`div`, {
                  className: `col-span-full flex flex-wrap gap-2`,
                  children: io(e).map((e, t) =>
                    j.jsxs(
                      `span`,
                      {
                        className: `relative h-17 w-14 overflow-hidden bg-tile`,
                        children: [
                          j.jsx(`img`, {
                            className: `size-full object-cover`,
                            src: b(e, 160),
                            alt: ``,
                          }),
                          j.jsx(tn, { label: `Delete label photo ${t + 1}`, onClick: () => i(e) }),
                        ],
                      },
                      e,
                    ),
                  ),
                }),
            ],
          },
          n,
        );
      }),
    }),
  });
}
var lo = 6;
var uo = 2.6;
var Y = 1.01;
var es = 320;
var ts = 7;
var ns = 60;
var rs = 110;
var is = 600;
var as = (e, t) => Math.max(-t, Math.min(t, e));
function os(e) {
  const t = A.useRef({ x: 0, y: 0, scale: 1 });
  const [n, r] = A.useState(!1);
  const i = (n = !1) => {
    const i = e.current;
    const a = t.current;
    i &&
      (a.scale > 1 &&
        ((a.x = as(a.x, Math.max(0, (i.offsetWidth * a.scale - innerWidth) / 2))),
        (a.y = as(a.y, Math.max(0, (i.offsetHeight * a.scale - innerHeight) / 2)))),
      (i.style.transition = n && !v() ? `transform var(--move-time) var(--move)` : `none`),
      (i.style.transform = `translate(${a.x}px,${a.y}px) scale(${a.scale})`),
      r(a.scale > Y));
  };
  const a = (e, n, r, a = !1) => {
    const o = t.current;
    const s = Math.max(1, Math.min(lo, r));
    const c = e - innerWidth / 2;
    const l = n - innerHeight / 2;
    (o.x = c - ((c - o.x) * s) / o.scale),
      (o.y = l - ((l - o.y) * s) / o.scale),
      (o.scale = s),
      s === 1 && ((o.x = 0), (o.y = 0)),
      i(a);
  };
  return {
    transform: t,
    isLarge: n,
    paint: i,
    zoomAt: a,
    zoomInMiddle: e => a(innerWidth / 2, innerHeight / 2, e(t.current.scale), !0),
    reset: () => {
      t.current = { x: 0, y: 0, scale: 1 };
    },
    readX: () => t.current.x,
  };
}
var ss = ([e, t]) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function cs(e, { transform: t, paint: n, zoomAt: r }, { onSwipeAside: i, onSwipeDown: a }) {
  const o = A.useRef(new Map());
  const s = A.useRef({
    x: 0,
    y: 0,
    hasMoved: !1,
    isDown: !1,
    isPinch: !1,
    distance: 0,
    lastTap: 0,
  });
  const c = t => {
    const n = Math.max(0, 1 - t / is);
    e.current?.style.setProperty(
      `background-color`,
      t > 0 ? `color-mix(in srgb, var(--color-neutral-950) ${n * 100}%, transparent)` : ``,
    );
  };
  const l = e => {
    if (
      (e.currentTarget.setPointerCapture(e.pointerId),
      o.current.set(e.pointerId, [e.clientX, e.clientY]),
      o.current.size === 1)
    ) {
      const t = { x: e.clientX, y: e.clientY, hasMoved: !1, isDown: !1, isPinch: !1 };
      Object.assign(s.current, t);
    } else {
      (s.current.distance = ss([...o.current.values()])), (s.current.isPinch = !0);
    }
  };
  const u = (e, n) => {
    const [i, a] = [...o.current.values()];
    const c = ss([i, a]);
    const l = t.current;
    (l.x += e / 2), (l.y += n / 2);
    const u = (l.scale * c) / (s.current.distance || c);
    r((i[0] + a[0]) / 2, (i[1] + a[1]) / 2, u), (s.current.distance = c);
  };
  const d = (e, r) => {
    const i = t.current;
    i.scale > Y
      ? ((i.x += e), (i.y += r))
      : s.current.isDown
        ? ((i.x += e), (i.y = Math.max(0, i.y + r)), c(i.y))
        : (i.x += e),
      n();
  };
  const f = e => {
    const t = o.current.get(e.pointerId);
    if (!t) {
      return;
    }
    o.current.set(e.pointerId, [e.clientX, e.clientY]);
    const { x: n, y: r } = s.current;
    const [i, a] = [e.clientX - n, e.clientY - r];
    !s.current.hasMoved &&
      Math.hypot(i, a) > ts &&
      ((s.current.hasMoved = !0), (s.current.isDown = a > Math.abs(i)));
    const c = e.clientX - t[0];
    const l = e.clientY - t[1];
    o.current.size === 2 ? u(c, l) : s.current.isPinch || d(c, l);
  };
  const p = e => {
    const n = Date.now() - s.current.lastTap < es;
    if (e.pointerType !== `mouse` && !n) {
      s.current.lastTap = Date.now();
      return;
    }
    const i = t.current.scale > Y;
    r(e.clientX, e.clientY, i ? 1 : uo, !0), (s.current.lastTap = 0);
  };
  const m = (e, r) => {
    if (Math.abs(e) > ns && Math.abs(e) > Math.abs(r)) {
      i(e < 0 ? 1 : -1);
    } else if (r > rs && Math.abs(e) < ns) {
      a();
      return;
    }
    c(0), (t.current.x = 0), (t.current.y = 0), n(!0);
  };
  const h = e => {
    !o.current.delete(e.pointerId) ||
      o.current.size > 0 ||
      s.current.isPinch ||
      (s.current.hasMoved
        ? t.current.scale <= Y && m(e.clientX - s.current.x, e.clientY - s.current.y)
        : p(e));
  };
  return { onPointerDown: l, onPointerMove: f, onPointerUp: h, onPointerCancel: h };
}
function ls(e, { transform: t, zoomAt: n }) {
  A.useEffect(() => {
    const r = e.current;
    const i = e => {
      e.preventDefault();
      const r = Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0025));
      n(e.clientX, e.clientY, t.current.scale * r);
    };
    return (
      r.addEventListener(`wheel`, i, { passive: !1 }), () => r.removeEventListener(`wheel`, i)
    );
  }, []);
}
function us(e, t) {
  const n = A.useRef(null);
  const r = os(n);
  const i = cs(e, r, t);
  ls(e, r);
  const { isLarge: a, paint: o, zoomInMiddle: s, reset: c, readX: l } = r;
  return {
    picture: n,
    pointerHandlers: i,
    isLarge: a,
    paint: o,
    zoomInMiddle: s,
    reset: c,
    readX: l,
  };
}
var ds = 1.06;
function ec(e) {
  const { left: t, top: n, width: r, height: i } = e.getBoundingClientRect();
  const a = getComputedStyle(e);
  const o = Number.parseFloat(a.paddingLeft) || 0;
  const [s, c] = [r - 2 * o, i - 2 * o];
  const { naturalWidth: l = 1, naturalHeight: u = 1 } = e;
  const d = (a.objectFit === `cover` ? Math.max : Math.min)(s / l, c / u);
  return { x: t + r / 2, y: n + i / 2, width: l * d };
}
function tc(e, t) {
  const n = ec(t);
  return `translate(${n.x - innerWidth / 2}px, ${n.y - innerHeight / 2}px) scale(${n.width / e.offsetWidth})`;
}
var nc = e => !!e?.isConnected && e.naturalWidth > 0 && !v();
var rc = { backgroundColor: `transparent` };
var ic = e => E(e, [rc, {}], f.move);
function ac(e, t) {
  const n = e.querySelector(`img`);
  if ((e.setAttribute(`open`, ``), (e.style.zIndex = `70`), !n || !nc(t) || !n.offsetWidth)) {
    return c(e, { opacity: `1` });
  }
  const { transform: r } = n.style;
  const i = [{ transform: r }, { transform: tc(n, t) }];
  {
    const e = t;
    const r = E(n, i, f.page, { stays: !0 });
    e.style.visibility = `hidden`;
    const a = () => e.style.removeProperty(`visibility`);
    r.finished.then(a, a);
  }
  for (const t of e.querySelectorAll(`button, p`)) {
    t.style.visibility = `hidden`;
  }
  const { backgroundColor: a } = getComputedStyle(e);
  return E(e, [{ backgroundColor: a }, rc], f.page, { stays: !0 });
}
function oc(e, t) {
  if (v()) {
    return;
  }
  const { left: n, top: r, width: i, height: a } = e.getBoundingClientRect();
  const o = e.cloneNode();
  o.setAttribute(`aria-hidden`, `true`),
    (o.alt = ``),
    Object.assign(o.style, {
      position: `fixed`,
      left: `${n}px`,
      top: `${r}px`,
      width: `${i}px`,
      height: `${a}px`,
      maxWidth: `none`,
      maxHeight: `none`,
      transform: `none`,
    }),
    e.parentElement?.append(o);
  const s = { transform: `translateX(${-t * innerWidth * ds}px)` };
  E(o, [{ transform: `none` }, s], f.page, { stays: !0 }).finished.then(
    () => o.remove(),
    () => o.remove(),
  );
}
var sc = 1.4;
function cc(e) {
  A.useEffect(() => {
    const t = document.activeElement;
    return (
      e.current.showModal(),
      ic(e.current),
      document.documentElement.classList.add(`locked`),
      () => {
        e.current?.close(),
          document.documentElement.classList.remove(`locked`),
          t?.focus?.({ preventScroll: !0 });
      }
    );
  }, []);
}
function lc({ views: e, startIndex: t, garmentName: n, findSource: r, onClose: a }) {
  const o = A.useRef(null);
  const [s, c] = A.useState(t);
  const l = e[s];
  const u = () => a(s);
  const d = A.useRef(null);
  const [p, m] = A.useState(!1);
  const h = t => {
    const n = _.picture.current;
    e.length > 1 &&
      n &&
      ((d.current = { step: t, from: _.readX() }),
      oc(n, t),
      _.reset(),
      c(n => (n + t + e.length) % e.length));
  };
  const g = A.useRef(s);
  (g.current = s),
    A.useLayoutEffect(() => {
      const e = p ? r(s) : null;
      return (
        e?.style.setProperty(`visibility`, `hidden`),
        () => void e?.style.removeProperty(`visibility`)
      );
    }, [s, p]),
    i(o, e => ac(e, r(g.current))),
    cc(o);
  const _ = us(o, { onSwipeAside: h, onSwipeDown: u });
  A.useEffect(() => {
    _.reset(),
      _.paint(),
      _.picture.current &&
        d.current &&
        (function (e, t, n) {
          const r = v()
            ? { opacity: 0 }
            : { transform: `translateX(${t * innerWidth * ds + n}px)` };
          E(e, [r, {}], f.page);
        })(_.picture.current, d.current.step, d.current.from);
  }, [s]);
  const ee = e => {
    _.paint(),
      p ||
        (m(!0),
        (function (e, t) {
          nc(t) && e.offsetWidth
            ? E(e, [{ transform: tc(e, t) }, {}], f.page)
            : E(e, [{ opacity: 0 }, {}], f.move);
        })(e, r(s)));
  };
  const y = () => _.zoomInMiddle(e => e * sc);
  const te = {
    ArrowRight: () => h(1),
    ArrowLeft: () => h(-1),
    '+': y,
    '=': y,
    '-': () => _.zoomInMiddle(e => e / sc),
  };
  return j.jsxs(`dialog`, {
    ref: o,
    className: `fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-neutral-950 p-0 text-white backdrop:bg-transparent`,
    'aria-label': `${n}, ${l.name}`,
    onCancel: e => {
      e.preventDefault(), u();
    },
    onKeyDown: e => {
      const t = te[e.key];
      t && (e.preventDefault(), t());
    },
    children: [
      j.jsx(`div`, {
        className: S(
          `absolute inset-0 grid touch-none place-items-center select-none`,
          _.isLarge ? `cursor-zoom-out` : `cursor-zoom-in`,
        ),
        ..._.pointerHandlers,
        children: j.jsx(
          `img`,
          {
            ref: _.picture,
            className: `pointer-events-none max-h-[calc(100dvh-120px)] max-w-[100vw] bg-tile object-contain will-change-transform`,
            src: b(l.id, 1920),
            alt: `${n}, ${l.name.toLowerCase()}`,
            draggable: !1,
            onLoad: e => ee(e.currentTarget),
          },
          l.id,
        ),
      }),
      j.jsx(X, {
        icon: `close`,
        label: `Close`,
        className: `absolute top-[calc(8px+env(safe-area-inset-top,0px))] right-3`,
        onClick: u,
      }),
      j.jsx(uc, { views: e, index: s, onStep: h }),
    ],
  });
}
function uc({ views: e, index: t, onStep: n }) {
  const r = e[t];
  const i = e.length > 1;
  return j.jsxs(`div`, {
    className: `absolute inset-x-0 bottom-0 flex animate-fade items-center justify-center gap-4 px-4 pb-[calc(10px+env(safe-area-inset-bottom,0px))] text-sm`,
    children: [
      i && j.jsx(X, { icon: `back`, label: `Previous picture`, onClick: () => n(-1) }),
      j.jsxs(`p`, {
        'aria-live': `polite`,
        children: [
          r.name,
          r.kind === `flat` && `, AI image`,
          i && j.jsxs(`span`, { children: [` `, t + 1, ` of `, e.length] }),
        ],
      }),
      i && j.jsx(X, { icon: `next`, label: `Next picture`, onClick: () => n(1) }),
    ],
  });
}
var X = ({ icon: e, label: t, className: n, onClick: r }) =>
  j.jsx(`button`, {
    type: `button`,
    className: S(
      `grid size-11 press animate-fade place-items-center rounded-full bg-black/60 text-white`,
      n,
    ),
    'aria-label': t,
    onClick: r,
    children: j.jsx(T, { name: e }),
  });
var dc = `relative aspect-[4/5] max-h-[56dvh] w-full overflow-hidden bg-tile xl:max-h-none max-md:-mx-4 max-md:w-auto max-md:aspect-auto max-md:h-[42dvh] max-md:min-h-52 max-md:group-has-[[data-line]]/pics:h-[36dvh]`;
function el({ item: e, pictures: t }) {
  const { views: n, index: r, view: i, goTo: a, setPicked: o, isAdding: s, setIsAdding: c } = t;
  const { step: l, upload: u, addMore: d, deleteLabel: f } = oo(e);
  const [p, m] = A.useState(!1);
  const h = e => {
    o(e), m(!0);
  };
  const g = e => {
    m(!1), a(e, !1);
  };
  return j.jsxs(j.Fragment, {
    children: [
      n.length > 0
        ? j.jsx(tl, { item: e, pictures: t, onOpen: h })
        : j.jsx(`div`, {
            ...le(e.id),
            className: dc,
            children: j.jsx(`img`, {
              src: se(e),
              className: `size-full object-contain p-[9%] max-md:p-4`,
              alt: e.name,
            }),
          }),
      (l || e.photos.worn === `busy`) && j.jsx(C, { label: l || `Extracting the clothing` }),
      p &&
        i &&
        j.jsx(lc, {
          views: n,
          startIndex: r,
          garmentName: e.name,
          findSource: e => t.track.current?.children[e]?.querySelector(`img`),
          onClose: g,
        }),
      s && j.jsx(co, { item: e, onPick: u, onPickMore: d, onDeleteLabel: f, close: () => c(!1) }),
    ],
  });
}
var tl = ({ item: e, pictures: t, onOpen: n }) =>
  j.jsxs(`div`, {
    ...le(e.id),
    className: dc,
    children: [
      j.jsx(`div`, {
        className: `flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]`,
        ref: t.track,
        onScroll: t.handleScroll,
        children: t.views.map((r, i) =>
          j.jsx(
            `button`,
            {
              type: `button`,
              className: `relative h-full w-full shrink-0 cursor-zoom-in snap-start snap-always focus-visible:-outline-offset-4`,
              tabIndex: i === t.index ? 0 : -1,
              'aria-label': `${r.name}, full screen`,
              onClick: () => n(i),
              children: j.jsx(nl, { view: r, garmentName: e.name, isEager: i === 0 }),
            },
            r.kind,
          ),
        ),
      }),
      t.views.length > 1 &&
        j.jsxs(`span`, {
          'aria-hidden': `true`,
          className: `pointer-events-none absolute right-3 bottom-3 bg-white px-1.5 py-0.5 text-xs text-neutral-900 tabular-nums md:hidden`,
          children: [t.index + 1, `/`, t.views.length],
        }),
    ],
  });
var nl = ({ view: e, garmentName: t, isEager: n }) =>
  j.jsxs(j.Fragment, {
    children: [
      j.jsx(`img`, {
        src: b(e.id, 960),
        className: S(
          `size-full`,
          e.hasBackground
            ? `object-cover max-md:object-contain`
            : `object-contain p-[7%] max-md:p-4`,
        ),
        alt: `${t}, ${e.name.toLowerCase()}`,
        loading: n ? `eager` : `lazy`,
        draggable: !1,
      }),
      e.kind === `flat` &&
        j.jsx(`span`, {
          className: `absolute bottom-3 left-3 bg-white px-1.5 py-0.5 text-xs text-neutral-900`,
          children: `AI image`,
        }),
    ],
  });
var Z = ({ name: e, children: t }) =>
  j.jsxs(`div`, {
    className: `flex min-h-9 items-center justify-between gap-4 py-1.5 text-sm`,
    children: [
      j.jsx(`dt`, { className: `text-muted-foreground`, children: e }),
      j.jsx(`dd`, { className: `text-right [overflow-wrap:anywhere]`, children: t }),
    ],
  });
function rl({ price: e, currency: t }) {
  const { s: n } = w();
  const r = lt(n, e, t);
  return j.jsxs(j.Fragment, {
    children: [
      ot(n, e, t),
      r &&
        j.jsxs(`span`, {
          className: `block text-[13px] text-muted-foreground`,
          children: [r, ` paid`],
        }),
    ],
  });
}
var il = e =>
  new Date(e).toLocaleDateString(`en-GB`, { day: `numeric`, month: `short`, year: `numeric` });
function al({ item: e }) {
  return !e.url || !/^https:\/\//i.test(e.url)
    ? e.store
    : j.jsx(`a`, {
        className: `hit-x underline underline-offset-4`,
        href: e.url,
        target: `_blank`,
        rel: `noopener noreferrer`,
        children:
          e.store ||
          (function (e) {
            try {
              return new URL(e).hostname.replace(/^www\./, ``);
            } catch {
              return `Shop`;
            }
          })(e.url),
      });
}
function ol({ item: e }) {
  const { s: t } = w();
  const n = e.currency ?? t.settings.currency;
  const i = r(e);
  return j.jsx(N, {
    id: `part-details`,
    title: `Bought`,
    children: j.jsxs(`dl`, {
      className: `divide-y border-t`,
      children: [
        e.price !== void 0 &&
          j.jsx(Z, { name: `Price`, children: j.jsx(rl, { price: e.price, currency: n }) }),
        !!e.total &&
          i !== void 0 &&
          j.jsx(Z, { name: `Per wear`, children: ot(t, Math.round(i * 100) / 100, n) }),
        j.jsx(Z, { name: `Last worn`, children: e.last ? de(e.last) : `Never` }),
        !!e.bought && j.jsx(Z, { name: `Bought`, children: il(e.bought) }),
        (e.store || e.url) && j.jsx(Z, { name: `Shop`, children: j.jsx(al, { item: e }) }),
        e.code && j.jsx(Z, { name: `Code`, children: e.code }),
      ],
    }),
  });
}
function sl({ item: e }) {
  const { step: t, upload: n } = oo(e);
  if (t) {
    return j.jsx(`p`, { className: `text-sm text-muted-foreground`, role: `status`, children: t });
  }
  const r = e.src.comp === `label` && e.comp.length > 0;
  return e.photos.label || r
    ? null
    : j.jsx(x, {
        asChild: !0,
        variant: `outline`,
        size: `sm`,
        className: `relative justify-self-start`,
        children: j.jsxs(`label`, {
          children: [
            j.jsx(T, { name: `camera`, size: 16 }),
            `Scan label`,
            j.jsx(K, { isMultiple: !0, label: `Scan label`, onPick: e => n(`label`, e) }),
          ],
        }),
      });
}
var cl = 6;
function ll({ item: e }) {
  const { s: t } = w();
  const n = A.useMemo(
    () => t.items.filter(t => t.id !== e.id && y(e, t) && k(e.hex) === k(t.hex)).slice(0, cl),
    [t.items, e],
  );
  return n.length
    ? j.jsx(N, {
        title: `Similar`,
        children: j.jsx(`ul`, {
          className: `flex flex-wrap gap-2`,
          children: n.map(e =>
            j.jsx(
              `li`,
              {
                children: j.jsx(`a`, {
                  href: D(e),
                  'aria-label': e.name,
                  title: e.name,
                  className: `block h-20 w-17 bg-tile p-1`,
                  children: j.jsx(nr, {
                    item: e,
                    width: 240,
                    alt: ``,
                    className: `size-full object-contain [&.photo]:object-cover`,
                  }),
                }),
              },
              e.id,
            ),
          ),
        }),
      })
    : null;
}
function ul({ item: e, pictures: t }) {
  const { s: n } = w();
  const { views: r, index: i, goTo: a, setIsAdding: o } = t;
  return j.jsxs(j.Fragment, {
    children: [
      j.jsxs(`div`, {
        className: `-m-0.5 flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:none]`,
        role: `group`,
        'aria-label': `Pictures`,
        children: [
          r.length > 1 &&
            r.map((e, t) => j.jsx(dl, { view: e, isOpen: t === i, onPick: () => a(t) }, e.kind)),
          n.role === `owner` && j.jsx(eu, { onClick: () => o(!0) }),
        ],
      }),
      j.jsx(tu, { item: e, pictures: t }),
    ],
  });
}
var dl = ({ view: e, isOpen: t, onPick: n }) =>
  j.jsx(`button`, {
    type: `button`,
    'aria-pressed': t,
    'aria-label': e.name,
    title: e.name,
    onClick: n,
    className: `h-20 w-16 shrink-0 bg-tile aria-pressed:outline aria-pressed:outline-foreground`,
    children: j.jsx(`img`, {
      src: b(e.id, 160),
      className: S(`size-full`, e.hasBackground ? `object-cover` : `object-contain p-[7%]`),
      alt: ``,
      loading: `lazy`,
      draggable: !1,
    }),
  });
var eu = ({ onClick: e }) =>
  j.jsxs(`button`, {
    type: `button`,
    className: `grid h-20 w-16 shrink-0 place-content-center justify-items-center gap-1 border text-[11px] text-muted-foreground hover:text-foreground`,
    onClick: e,
    children: [j.jsx(T, { name: `camera`, size: 20 }), `Add`],
  });
function tu({ item: e, pictures: { views: t, view: n } }) {
  const { act: r } = w();
  if (!n?.shownAs || t.filter(({ shownAs: e }) => e).length < 2) {
    return null;
  }
  if (n.shownAs === ae(e)?.kind) {
    return j.jsxs(`p`, {
      className: `text-[13px] text-muted-foreground`,
      children: [n.name, `, main picture`],
    });
  }
  const i = { photos: { shown: n.shownAs } };
  return j.jsx(x, {
    variant: `link`,
    size: `sm`,
    className: `justify-self-start px-0`,
    onClick: () => r(`PATCH`, `/api/items/${e.id}`, i, `Main picture changed`),
    children: `Use as main picture`,
  });
}
var nu = 3;
function ru({ item: e }) {
  const { s: t, byId: n } = w();
  const [r, i] = A.useState(!1);
  const a = A.useMemo(() => t.log.filter(t => t.ids.includes(e.id)), [t.log, e.id]);
  if (!a.length) {
    return null;
  }
  const o = t =>
    t
      .filter(t => t !== e.id)
      .map(n)
      .filter(e => !!e);
  return j.jsxs(N, {
    title: `Worn with`,
    children: [
      j.jsx(`ul`, {
        className: `divide-y border-y`,
        children: (r ? a : a.slice(0, nu)).map(e =>
          j.jsxs(
            `li`,
            {
              className: `flex items-center gap-4 py-2`,
              children: [
                j.jsxs(`span`, {
                  className: `w-24 text-sm`,
                  children: [
                    de(e.at),
                    j.jsx(`span`, {
                      className: `block text-[13px] text-muted-foreground`,
                      children: g[e.occ]?.label,
                    }),
                  ],
                }),
                j.jsx(rr, { items: o(e.ids) }),
              ],
            },
            e.id,
          ),
        ),
      }),
      a.length > nu &&
        !r &&
        j.jsx(x, {
          variant: `outline`,
          size: `sm`,
          className: `justify-self-start`,
          onClick: () => i(!0),
          children: `Show all`,
        }),
    ],
  });
}
var Q = ({ item: e }) => e.look && j.jsx(`p`, { className: `text-sm`, children: e.look });
function iu({ item: e, isFitAsked: t, onMeasure: n }) {
  const r = I(e).length > 0;
  return j.jsxs(j.Fragment, {
    children: [
      j.jsxs(ai, {
        item: e,
        children: [j.jsx(sl, { item: e }), j.jsx(ei, { item: e }), j.jsx(en, { item: e })],
      }),
      ui(e) && (r || t) && j.jsx(ta, { item: e, onMeasure: n }),
      j.jsx(ol, { item: e }),
      j.jsx(ll, { item: e }),
    ],
  });
}
var au = ({ item: e }) =>
  j.jsxs(j.Fragment, {
    children: [j.jsx(eo, { item: e }), j.jsx(ru, { item: e }), j.jsx(ua, { item: e })],
  });
var ou = ({ pictures: e, ...t }) =>
  j.jsxs(`div`, {
    className: `mt-3 grid grid-cols-1 gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,10fr)_minmax(0,11fr)]`,
    children: [
      j.jsxs(`div`, {
        className: `group/pics grid content-start gap-4`,
        children: [
          j.jsxs(`div`, {
            className: `grid gap-2`,
            children: [
              j.jsx(el, { item: t.item, pictures: e }),
              j.jsx(ul, { item: t.item, pictures: e }),
            ],
          }),
          j.jsx(Q, { item: t.item }),
          j.jsx(au, { item: t.item }),
          j.jsx(H, { item: t.item }),
        ],
      }),
      j.jsx(`div`, { className: `grid content-start gap-5`, children: j.jsx(iu, { ...t }) }),
    ],
  });
var su = ({ pictures: e, onOpenLook: t, ...n }) =>
  j.jsxs(`div`, {
    className: `grid gap-6`,
    children: [
      j.jsxs(`div`, {
        className: `group/pics grid gap-2`,
        children: [
          j.jsx(el, { item: n.item, pictures: e }),
          j.jsx(H, { item: n.item, phonePlace: `top` }),
          j.jsx(ul, { item: n.item, pictures: e }),
        ],
      }),
      j.jsxs(`div`, {
        className: `grid gap-3`,
        children: [
          j.jsx(ct, { item: n.item }),
          j.jsx(Q, { item: n.item }),
          j.jsx(rt, { item: n.item }),
        ],
      }),
      j.jsx(iu, { ...n }),
      j.jsx(at, { item: n.item, onOpen: t }),
      j.jsx(au, { item: n.item }),
      j.jsx(H, { item: n.item, phonePlace: `end` }),
    ],
  });
var $ = e => j.jsx(sr, { className: `min-h-11 pointer-fine:min-h-9`, ...e });
function cu(e) {
  const { act: t } = w();
  const n = `/api/items/${e.id}`;
  const r = e.tags.includes(U);
  return {
    isToReplace: r,
    duplicate: async () => {
      const e = await t(`POST`, `${n}/copy`, {}, `Duplicated`);
      e?.data && (location.hash = `item-${encodeURIComponent(e.data.id)}`);
    },
    toggleReplace: () => {
      const i = r ? e.tags.filter(e => e !== U) : [...e.tags, U];
      t(`PATCH`, n, { tags: i }, r ? `Removed` : `In Wanted`);
    },
    sendToLaundry: () => t(`POST`, `/api/piece`, { id: e.id, to: `basket` }, `In laundry`),
    putAway: () => t(`PATCH`, n, { status: `away` }, `Away`),
    sendToRepair: () => t(`PATCH`, n, { status: `repair` }, `Repair`),
    remove: () => {
      location.replace(`#wardrobe`), t(`DELETE`, n, void 0, `Deleted`);
    },
  };
}
function lu({ item: e, onMeasure: t }) {
  const { s: n } = w();
  const r = cu(e);
  const i = u(e, n.now, n.settings).k;
  const a = I(e).length > 0;
  const o = i === `ready` && ce(e) === `wardrobe`;
  return j.jsxs(cr, {
    children: [
      j.jsx(ir, {
        asChild: !0,
        children: j.jsx(x, {
          variant: `ghost`,
          size: `icon`,
          'aria-label': `More`,
          title: `More`,
          children: j.jsx(T, { name: `more` }),
        }),
      }),
      j.jsxs(or, {
        align: `end`,
        children: [
          ui(e) &&
            j.jsx($, { onSelect: t, children: a ? `Edit measurements` : `Add measurements` }),
          j.jsx($, { onSelect: r.duplicate, children: `Duplicate` }),
          j.jsx($, {
            onSelect: r.toggleReplace,
            children: r.isToReplace ? `Do not replace` : `Replace`,
          }),
          o && j.jsx($, { onSelect: r.sendToLaundry, children: `Needs cleaning` }),
          i !== `away` &&
            j.jsxs(j.Fragment, {
              children: [
                j.jsx($, { onSelect: r.putAway, children: `Lent or stored` }),
                j.jsx($, { onSelect: r.sendToRepair, children: `In repair` }),
              ],
            }),
          j.jsx(ar, {}),
          j.jsx($, { variant: `destructive`, onSelect: r.remove, children: `Delete` }),
        ],
      }),
    ],
  });
}
var uu = ({ isWide: e, ...t }) => (e ? j.jsx(du, { ...t }) : j.jsx(ed, { ...t }));
var du = ({ item: e, isEditing: t, onMeasure: n }) =>
  j.jsxs(`div`, {
    className: `flex min-h-11 items-center gap-2`,
    children: [
      j.jsx(x, {
        asChild: !0,
        variant: `ghost`,
        className: `mr-auto -ml-3 font-normal`,
        children: j.jsxs(`a`, {
          href: `#wardrobe`,
          children: [j.jsx(T, { name: `back`, size: 18 }), `Clothes`],
        }),
      }),
      !t &&
        j.jsx(x, {
          asChild: !0,
          variant: `outline`,
          children: j.jsxs(`a`, {
            href: `${D(e)}/edit`,
            children: [j.jsx(T, { name: `edit`, size: 18 }), `Edit`],
          }),
        }),
      j.jsx(lu, { item: e, onMeasure: n }),
    ],
  });
var ed = ({ item: e, isEditing: t, onMeasure: n }) =>
  j.jsxs(ue, {
    isAlone: !0,
    children: [
      j.jsx(x, {
        asChild: !0,
        variant: `ghost`,
        size: `icon`,
        className: `-ml-3 shrink-0`,
        children: j.jsx(`a`, {
          href: t ? D(e) : `#wardrobe`,
          'aria-label': `Back`,
          title: `Back`,
          children: j.jsx(T, { name: `back` }),
        }),
      }),
      j.jsx(`h1`, { className: `mr-auto truncate text-base font-medium`, children: e.name }),
      !t &&
        j.jsx(x, {
          asChild: !0,
          variant: `ghost`,
          size: `icon`,
          className: `shrink-0`,
          children: j.jsx(`a`, {
            href: `${D(e)}/edit`,
            'aria-label': `Edit`,
            title: `Edit`,
            children: j.jsx(T, { name: `edit` }),
          }),
        }),
      j.jsx(lu, { item: e, onMeasure: n }),
    ],
  });
var td = 6;
var nd = { length: 0.72, inseam: 0.72, chest: 0.72, hip: 0.72, waist: 0.72, rise: 0.4 };
function rd([e, t, n, r]) {
  const i = Math.hypot(n - e, r - t);
  const a = (-(r - t) / i) * td;
  const o = ((n - e) / i) * td;
  const s = (e, t) => `M${e - a} ${t - o}l${a * 2} ${o * 2}`;
  return `M${e} ${t}L${n} ${r}${s(e, t)}${s(n, r)}`;
}
function id(e, [t, n, r, i]) {
  const a = nd[e] ?? 0.5;
  return { x: t + (r - t) * a, y: n + (i - n) * a };
}
function ad({ type: e, measures: n, active: r, onPick: i }) {
  const a = P(e);
  return j.jsxs(`svg`, {
    className: `block w-full bg-tile`,
    viewBox: `0 0 300 300`,
    role: `img`,
    'aria-label': `Where to measure ${t({ type: e })}`,
    children: [
      j.jsx(`path`, {
        d: a.path,
        fill: `#fff`,
        stroke: `#111`,
        strokeWidth: `1.6`,
        strokeLinejoin: `round`,
      }),
      n.map((e, t) => {
        const n = a.lines[e];
        const o = id(e, n);
        const s = r === e;
        return j.jsxs(
          `g`,
          {
            className: S(`cursor-pointer`, r && !s && `opacity-30`),
            onClick: () => i(e),
            children: [
              j.jsx(`path`, { stroke: `#111`, strokeWidth: s ? 3 : 1.6, fill: `none`, d: rd(n) }),
              j.jsx(`circle`, { cx: o.x, cy: o.y, r: `11`, fill: `#111` }),
              j.jsx(`text`, {
                x: o.x,
                y: o.y + 4.6,
                textAnchor: `middle`,
                fill: `#fff`,
                fontSize: `13`,
                fontWeight: `500`,
                children: li(t),
              }),
            ],
          },
          e,
        );
      }),
    ],
  });
}
var od = (e, t) =>
  t.find(
    t =>
      t.id !== e.id &&
      t.type === e.type &&
      t.fit &&
      !!e.size &&
      t.size === e.size &&
      t.brand.toLowerCase() === e.brand.toLowerCase(),
  );
function sd(e, t) {
  const { s: n, act: r } = w();
  const [i, a] = A.useState(e.fit ?? {});
  const [o, s] = A.useState(`you`);
  const [c, l] = A.useState(!1);
  const [u, d] = A.useState(``);
  const f = od(e, n.items);
  const p = (e, t) => a({ ...i, [e]: t });
  return {
    fit: i,
    note: u,
    twin: f,
    isReading: c,
    setMeasure: p,
    typeMeasure: (e, t) => {
      s(`you`), p(e, t);
    },
    copyTwin: () => {
      a({ ...f?.fit }), s(`you`);
    },
    readSizeChart: async () => {
      l(!0);
      const { url: t, type: n, size: o } = e;
      const c = await r(`POST`, `/api/fit/sizechart`, { url: t, type: n, size: o });
      if ((l(!1), !c?.data)) {
        return;
      }
      const u = L(c.data.fit);
      a({ ...i, ...u }), Object.keys(u).length && s(`shop`), d(c.data.note ?? ``);
    },
    save: async () => {
      const n = L(i);
      const a = { fit: Object.keys(n).length ? n : null, src: { fit: o } };
      (await r(`PATCH`, `/api/items/${e.id}`, a, `Measurements saved`)) && t();
    },
  };
}
var cd = e => `im-${e}`;
function ld({ item: e, close: t }) {
  const r = di(e);
  const i = sd(e, t);
  const [a, o] = A.useState(null);
  return j.jsx(n, {
    title: `Measurements`,
    close: t,
    isWide: !0,
    children: j.jsxs(`div`, {
      className: `grid items-start gap-6 sm:grid-cols-[minmax(0,.9fr)_minmax(0,1fr)]`,
      children: [
        j.jsxs(`div`, {
          className: `mx-auto grid w-full max-w-60 gap-2 sm:max-w-none`,
          children: [
            j.jsx(ad, {
              type: e.type,
              measures: r,
              active: a,
              onPick: e => document.getElementById(cd(e))?.focus(),
            }),
            j.jsx(`p`, {
              className: `text-[13px] text-muted-foreground`,
              children: `Lay flat, do not stretch`,
            }),
          ],
        }),
        j.jsxs(`form`, {
          className: `grid gap-5`,
          onSubmit: e => {
            e.preventDefault(), i.save();
          },
          children: [
            j.jsx(ud, { item: e, form: i }),
            i.note &&
              j.jsx(`p`, {
                className: `text-[13px] text-muted-foreground`,
                role: `status`,
                children: i.note,
              }),
            j.jsx(`div`, {
              className: `grid grid-cols-2 items-start gap-x-3 gap-y-4`,
              children: r.map((e, t) =>
                j.jsx(
                  dd,
                  { measure: e, letter: li(t), form: i, onActive: t => o(t ? e : null) },
                  e,
                ),
              ),
            }),
            j.jsxs(`div`, {
              className: `flex justify-end gap-2`,
              children: [
                j.jsx(x, { type: `button`, variant: `outline`, onClick: t, children: `Cancel` }),
                j.jsx(x, { children: `Save` }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
function ud({ item: e, form: t }) {
  const n = !!e.url && !!e.size;
  return !t.twin && !n
    ? null
    : j.jsxs(`div`, {
        className: `flex flex-wrap gap-2`,
        children: [
          t.twin &&
            j.jsx(x, {
              type: `button`,
              variant: `outline`,
              size: `sm`,
              className: `max-w-full`,
              onClick: t.copyTwin,
              children: j.jsxs(`span`, {
                className: `truncate`,
                children: [`Copy from `, t.twin.name],
              }),
            }),
          n &&
            j.jsx(x, {
              type: `button`,
              variant: `outline`,
              size: `sm`,
              disabled: t.isReading,
              onClick: t.readSizeChart,
              children: t.isReading ? j.jsx(C, { label: `Reading size chart` }) : `Get size chart`,
            }),
        ],
      });
}
function dd({ measure: e, letter: t, form: n, onActive: r }) {
  const i = F[e];
  const a = n.fit[e];
  const o = ea(e, a);
  const s = o
    ? j.jsxs(`button`, {
        type: `button`,
        className: `text-left text-destructive underline underline-offset-2`,
        onClick: () => n.setMeasure(e, o.kept),
        children: [`All the way round? Use `, o.onTape],
      })
    : i.how;
  return j.jsx(lr, {
    label: `${t} ${i.name}`,
    hint: s,
    children: j.jsxs(`span`, {
      className: `relative block`,
      children: [
        j.jsx(er, {
          id: cd(e),
          className: `pr-10`,
          value: z(e, a),
          onFocusCapture: () => r(!0),
          onBlurCapture: () => r(!1),
          onChange: t =>
            n.typeMeasure(
              e,
              (function (e, t) {
                if (t !== void 0) {
                  return F[e].isAround ? t * 2 : t;
                }
              })(e, t),
            ),
        }),
        j.jsx(`span`, {
          'aria-hidden': !0,
          className: `pointer-events-none absolute inset-y-0 right-3 flex items-center text-[13px] font-normal text-muted-foreground`,
          children: `cm`,
        }),
      ],
    }),
  });
}
var ef = 900;
var tf = 60;
var nf = () => !v();
function rf(e) {
  const t = A.useRef(null);
  const n = A.useRef(ae(e)?.kind);
  const r = A.useMemo(
    () =>
      (function (e, t) {
        const n = e.find(e => e.kind === t);
        return n ? [n, ...e.filter(e => e !== n)] : e;
      })(V(e), n.current),
    [e],
  );
  const [i, a] = A.useState(0);
  const [o, s] = A.useState(!1);
  const c = Math.min(i, Math.max(0, r.length - 1));
  const l = A.useRef({ index: 0, until: 0 });
  const u = (e, n = !0) => {
    (l.current = { index: e, until: Date.now() + ef }),
      t.current?.scrollTo({
        left: e * t.current.clientWidth,
        behavior: n && nf() ? `smooth` : `instant`,
      }),
      a(e);
  };
  const d = A.useRef(r.map(e => e.kind));
  A.useLayoutEffect(() => {
    const e = r.findIndex(e => !d.current.includes(e.kind));
    (d.current = r.map(e => e.kind)), e >= 0 && u(e, !1);
  }, [r]),
    A.useEffect(() => {
      const e = () => {
        t.current && (t.current.scrollLeft = c * t.current.clientWidth);
      };
      return (addEventListener(`resize`, e), () => removeEventListener(`resize`, e));
    }, [c]);
  const f = A.useRef(0);
  const p = () => {
    if (!t.current) {
      return;
    }
    const e = Math.round(t.current.scrollLeft / t.current.clientWidth);
    (e === l.current.index || Date.now() > l.current.until) && a(e);
  };
  return {
    views: r,
    index: c,
    view: r[c],
    track: t,
    goTo: u,
    setPicked: a,
    handleScroll: () => {
      clearTimeout(f.current), (f.current = window.setTimeout(p, tf));
    },
    isAdding: o,
    setIsAdding: s,
  };
}
function af({ id: e, part: t }) {
  const { byId: n } = w();
  const r = n(e);
  return (
    of(e, r),
    r
      ? j.jsx(cf, { item: r, part: t })
      : j.jsx(et, {
          children: j.jsx(tt, {
            title: `Item not found`,
            drawing: `missing`,
            children: j.jsx(x, {
              asChild: !0,
              variant: `outline`,
              children: j.jsx(`a`, { href: `#wardrobe`, children: `Wardrobe` }),
            }),
          }),
        })
  );
}
function of(e, t) {
  const { s: n } = w();
  const r = A.useRef({ id: ``, drafts: [] });
  A.useEffect(() => {
    if (t) {
      r.current = { id: e, drafts: n.drafts.map(e => e.id) };
    } else if (r.current.id === e) {
      const e = n.drafts.find(({ id: e }) => !r.current.drafts.includes(e));
      location.replace(e ? `#add-review-${encodeURIComponent(e.id)}` : `#wardrobe`);
    }
  }, [t, e, n.drafts]);
}
function sf(e) {
  A.useEffect(() => {
    if (!e || e === `edit`) {
      return;
    }
    const t = setTimeout(
      () => document.getElementById(`part-${e}`)?.scrollIntoView({ block: `start` }),
      50,
    );
    return () => clearTimeout(t);
  }, []);
}
function cf({ item: e, part: t }) {
  const n = ne();
  const r = rf(e);
  const [i, a] = A.useState(!1);
  const [o, s] = A.useState(null);
  A.useEffect(() => {
    document.title = `${e.name} · Komoda`;
  }, [e.name]),
    sf(t);
  const c = t === `edit`;
  const l = () => a(!0);
  const u = { item: e, pictures: r, isFitAsked: t === `fit`, onMeasure: l };
  return j.jsxs(et, {
    children: [
      j.jsxs(`div`, {
        className: S(
          n && `grid grid-cols-[minmax(0,1fr)_380px] grid-rows-[auto_1fr] items-start gap-x-10`,
        ),
        children: [
          j.jsx(uu, { item: e, isWide: n, isEditing: c, onMeasure: l }),
          c && j.jsx(dr, { item: e, onDone: () => location.replace(D(e)) }),
          !c && n && j.jsx(ou, { ...u }),
          !c && !n && j.jsx(su, { ...u, onOpenLook: s }),
          n &&
            j.jsx(`div`, {
              className: `sticky top-16 col-start-2 row-start-1 row-span-2 -my-1 max-h-[calc(100dvh-4rem)] -mr-3 overflow-y-auto py-1 pr-3 [scrollbar-width:none]`,
              children: j.jsx(st, { item: e, isBesidePage: !0, close: () => {} }),
            }),
        ],
      }),
      o && !n && j.jsx(nt, { look: o, title: g[o.occ].label, close: () => s(null) }),
      i && j.jsx(ld, { item: e, close: () => a(!1) }),
    ],
  });
}

export { af as GarmentScreen };
