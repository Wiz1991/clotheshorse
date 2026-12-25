import { t as ta } from './accordion-CwMtDQt4.js';
import { t as G } from './Chip-DolyP4Zr.js';
import { n as K, t as sa } from './colour-D8ukEE10.js';
import { t as na } from './copy-text-Dy1yKMYT.js';
import { t as F } from './drop-full-stop-BkCNr7D3.js';
import {
  t as ar,
  a as er,
  s as ir,
  r as M,
  n as nr,
  o as rr,
  c as tr,
} from './dropdown-menu-B91mvWUb.js';
import { t as N } from './EmptyState-BZ37cTmB.js';
import { t as L } from './Field-CdEbRToS.js';
import { n as di, t as ea, f as ui } from './figure-Bpbd1S1v.js';
import { i as ai, r as ci, a as ii, s as li, n as oi, o as si } from './fitcheck-CpO9aEoR.js';
import { t as H } from './GarmentPicture-DW-3Njxq.js';
import {
  Zn as _,
  ut as A,
  Ct as a,
  br as ae,
  yn as an,
  pr as at,
  bt as b,
  ei as C,
  Gn as c,
  gt as ce,
  rn as ct,
  kt as D,
  Mn as d,
  in as de,
  ui as dt,
  jr as E,
  Pt as ee,
  un as en,
  j as et,
  N as f,
  Y as g,
  Tt as h,
  B as i,
  Zr as ie,
  on as it,
  wr as j,
  s as k,
  I as l,
  i as le,
  sr as lt,
  P as m,
  $r as n,
  Rn as ne,
  vn as nn,
  li as nt,
  pi as O,
  F as o,
  fi as oe,
  yr as on,
  q as ot,
  Nt as p,
  A as r,
  Xr as re,
  wt as rn,
  nr as rt,
  dr as S,
  G as s,
  gi as se,
  yt as sn,
  r as st,
  gr as T,
  $n as t,
  Qr as te,
  ur as tn,
  jt as tt,
  M as u,
  ii as ue,
  t as ut,
  ai as v,
  f as w,
  cr as x,
  an as y,
} from './index-BPINVgin.js';
import { a as eo, r as no, t as ro, i as to } from './LookPanel-DJfsPpug.js';
import { a as ca, t as da, i as la, r as ua } from './looks-DwMGs0o4.js';
import { t as P } from './MovingList-Cq7RDGtd.js';
import { t as B, i as ni } from './NumberInput-BH412Y7j.js';
import { t as cn } from './Page-DWNbRQQS.js';
import { n as or, t as sr } from './PickGarmentSheet-FskrJcQQ.js';
import { n as R, t as ti, r as z } from './PinPicture-DYI73WiH.js';
import { a as cr, o as dr, u as ei, r as I, i as lr, n as ur } from './price-r1WIEmN9.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as V } from './SectionHeading-ObEs29aV.js';
import { t as ri } from './SegmentedControl-9NDyjg3V.js';
import { t as dn, n as ln, r as un } from './SidePanel-DtH3FYyM.js';
import { r as aa, n as ia, t as oa, i as W } from './TickMark-CVBKzP8w.js';
import { n as ra, t as U } from './Verdict-B5hWVYhw.js';

var q = e(se(), 1);
var J = oe();
var io = Object.defineProperty;
var Y = (e, t) => io(e, `name`, { value: t, configurable: !0 });
var ao = { Automatic: `automatic`, Manual: `manual` };
var oo = `Tabs`;
var [so, co] = ue(oo, [tr]);
var lo = tr();
var [uo, es] = so(oo);
var ts = q.forwardRef(
  Y(function (e, t) {
    const {
      __scopeTabs: r,
      value: i,
      onValueChange: a,
      defaultValue: o,
      orientation: s = `horizontal`,
      dir: c,
      activationMode: l = ao.Automatic,
      ...u
    } = e;
    const d = re(c);
    const [f, p] = n({ prop: i, onChange: a, defaultProp: o ?? ``, caller: oo });
    return J.jsx(uo, {
      scope: r,
      baseId: ie(),
      value: f,
      onValueChange: p,
      orientation: s,
      dir: d,
      activationMode: l,
      children: J.jsx(v.div, { dir: d, 'data-orientation': s, ...u, ref: t }),
    });
  }, `Tabs`),
);
var ns = `TabsList`;
var rs = q.forwardRef(
  Y(function (e, t) {
    const { __scopeTabs: n, loop: r = !0, ...i } = e;
    const a = es(ns, n);
    const o = lo(n);
    return J.jsx(rr, {
      asChild: !0,
      ...o,
      orientation: a.orientation,
      dir: a.dir,
      loop: r,
      children: J.jsx(v.div, { role: `tablist`, 'aria-orientation': a.orientation, ...i, ref: t }),
    });
  }, `TabsList`),
);
var is = `TabsTrigger`;
var as = q.forwardRef(
  Y(function (e, t) {
    const { __scopeTabs: n, value: r, disabled: i = !1, ...a } = e;
    const o = es(is, n);
    const s = lo(n);
    const c = cs(o.baseId, r);
    const l = ls(o.baseId, r);
    const u = r === o.value;
    return J.jsx(ir, {
      asChild: !0,
      ...s,
      focusable: !i,
      active: u,
      children: J.jsx(v.button, {
        type: `button`,
        role: `tab`,
        'aria-selected': u,
        'aria-controls': l,
        'data-state': u ? `active` : `inactive`,
        'data-disabled': i ? `` : void 0,
        disabled: i,
        id: c,
        ...a,
        ref: t,
        onMouseDown: C(e.onMouseDown, e => {
          !i && e.button === 0 && e.ctrlKey === !1
            ? (e.currentTarget.focus(), o.onValueChange(r))
            : e.preventDefault();
        }),
        onKeyDown: C(e.onKeyDown, e => {
          i ||
            e.target !== e.currentTarget ||
            ([` `, `Enter`].includes(e.key) && o.onValueChange(r));
        }),
        onFocus: C(e.onFocus, () => {
          const e = o.activationMode !== ao.Manual;
          !u && !i && e && o.onValueChange(r);
        }),
      }),
    });
  }, `TabsTrigger`),
);
var os = `TabsContent`;
var ss = q.forwardRef(
  Y(function (e, t) {
    const { __scopeTabs: n, value: r, forceMount: i, children: a, ...o } = e;
    const s = es(os, n);
    const c = cs(s.baseId, r);
    const l = ls(s.baseId, r);
    const u = r === s.value;
    const d = q.useRef(u);
    return (
      q.useEffect(() => {
        const e = requestAnimationFrame(() => (d.current = !1));
        return () => cancelAnimationFrame(e);
      }, []),
      J.jsx(te, {
        present: i || u,
        children: ({ present: n }) =>
          J.jsx(v.div, {
            'data-state': u ? `active` : `inactive`,
            'data-orientation': s.orientation,
            role: `tabpanel`,
            'aria-labelledby': c,
            hidden: !n,
            id: l,
            tabIndex: 0,
            ...o,
            ref: t,
            style: { ...e.style, animationDuration: d.current ? `0s` : void 0 },
            children: n && a,
          }),
      })
    );
  }, `TabsContent`),
);
function cs(e, t) {
  return `${e}-trigger-${t}`;
}
Y(cs, `makeTriggerId`);
function ls(e, t) {
  return `${e}-content-${t}`;
}
Y(ls, `makeContentId`);
var us = [`XXS`, `XS`, `S`, `M`, `L`, `XL`, `XXL`, `3XL`];
var X = 5;
function ds(e) {
  const t = (e ?? ``).trim().toUpperCase();
  const n = us.indexOf(t === `2XL` ? `XXL` : t);
  if (n >= 0) {
    return us.slice(Math.max(0, n - 1), n + 2);
  }
  const r = /^(W|EU|UK|US)?\s?(\d{1,2})(?:\s?[/X]\s?L?(\d{2}))?$/.exec(t);
  if (!r) {
    return t ? [e.trim()] : [];
  }
  const [, i, a, o] = r;
  const s = +a;
  const c = (function (e, t) {
    return t >= 40 || e === `EU` || (e === `UK` && t < 24) || t < 20 ? 2 : 1;
  })(i, s);
  return [s - c, s, s + c]
    .filter(e => e > 0)
    .map(e => `${i ? `${i} ` : ``}${e}${o ? `/${o}` : ``}`);
}
var ec = e =>
  e
    .toUpperCase()
    .replace(/^(?:W|EU|UK|US)\s?(?=\d)/, ``)
    .replace(/^2XL$/, `XXL`)
    .replace(/\s/g, ``);
function tc(e, t) {
  const n = ds(e);
  if (!t.length) {
    return n;
  }
  const r = t.filter(e =>
    n.some(t =>
      (function (e, t) {
        const n = e.includes(`/`) && t.includes(`/`);
        return e === t || (!n && e.split(`/`)[0] === t.split(`/`)[0]);
      })(ec(t), ec(e)),
    ),
  );
  if (r.length) {
    return r.slice(0, X);
  }
  const i = Math.max(0, Math.floor((t.length - X) / 2));
  return t.slice(i, i + X);
}
function nc(e) {
  const t = e
    .split(/[,;\n]+|\s{2,}|\s+(?:and|or)\s+/i)
    .flatMap(e =>
      (function (e) {
        const t = /^[a-z\d]{1,4}(\s+[a-z\d]{1,4})+$/i.test(e);
        const n = /^(eu|uk|us|w)\s|^one size$/i.test(e);
        return t && !n ? e.split(/\s+/) : [e];
      })(e.trim()),
    )
    .filter(Boolean)
    .map(e => (e.length < 5 ? e.toUpperCase() : e));
  return [...new Set(t)].slice(0, X);
}
function rc({ className: e, orientation: t = `horizontal`, ...n }) {
  return J.jsx(ts, {
    'data-slot': `tabs`,
    'data-orientation': t,
    orientation: t,
    className: O(`group/tabs flex gap-2 data-[orientation=horizontal]:flex-col`, e),
    ...n,
  });
}
var ic = nt(
  `group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-9 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none`,
  {
    variants: { variant: { default: `bg-muted`, line: `gap-1 bg-transparent` } },
    defaultVariants: { variant: `default` },
  },
);
function ac({ className: e, variant: t = `default`, ...n }) {
  return J.jsx(rs, {
    'data-slot': `tabs-list`,
    'data-variant': t,
    className: O(ic({ variant: t }), e),
    ...n,
  });
}
function oc({ className: e, ...t }) {
  return J.jsx(as, {
    'data-slot': `tabs-trigger`,
    className: O(
      `relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 group-data-[variant=default]/tabs-list:data-[state=active]:shadow-sm group-data-[variant=line]/tabs-list:data-[state=active]:shadow-none dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
      `group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent`,
      `data-[state=active]:bg-background data-[state=active]:text-foreground dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 dark:data-[state=active]:text-foreground`,
      `after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100`,
      e,
    ),
    ...t,
  });
}
function sc({ className: e, ...t }) {
  return J.jsx(ss, {
    'data-slot': `tabs-content`,
    className: O(`flex-1 focus-visible:outline-offset-4`, e),
    ...t,
  });
}
function cc({ id: e, alt: t = ``, isSmall: n, width: r = n ? 160 : 480 }) {
  const [i, a] = q.useState(!1);
  return e && !i
    ? J.jsx(`img`, {
        src: ce(e, r),
        alt: t,
        loading: `lazy`,
        decoding: `async`,
        onError: () => a(!0),
        className: `size-full object-cover`,
      })
    : J.jsx(`span`, {
        className: `grid size-full place-items-center text-neutral-500`,
        children: J.jsx(j, { name: `tag`, size: n ? 18 : 28 }),
      });
}
function lc(e) {
  try {
    const t = new URL(e);
    return /^https?:$/.test(t.protocol) ? t.href : void 0;
  } catch {}
}
var uc = e => /\w\.\w/.test(e);
function Z(e) {
  const t = e.trim();
  return /^https?:/i.test(t) ? t : `https://${t}`;
}
var dc = [
  [`style`, `Style`],
  [`colour`, `Colour`],
  [`fit`, `Fit`],
  [`price`, `Price`],
  [`have`, `Have one`],
];
function el({ deal: e }) {
  const { act: t } = A();
  const [n, r] = q.useState(!1);
  const i = lc(e.url);
  const a = `/api/deals/${e.id}`;
  return J.jsxs(`li`, {
    className: `flex min-w-0 flex-col gap-2.5 text-sm max-sm:py-3.5`,
    children: [
      J.jsxs(`div`, {
        className: `flex flex-1 gap-3.5 sm:flex-col sm:gap-2`,
        children: [
          J.jsx(`a`, {
            href: i,
            target: `_blank`,
            rel: `noopener noreferrer`,
            tabIndex: -1,
            'aria-hidden': `true`,
            className: `relative block h-34 w-28 shrink-0 bg-tile sm:aspect-[4/5] sm:h-auto sm:w-full [&>img]:absolute [&>img]:inset-0 [&>img]:object-contain [&>img]:mix-blend-multiply ${n ? `opacity-40` : ``}`,
            children: J.jsx(cc, { id: e.image }),
          }),
          n
            ? J.jsx(rl, {
                onPick: e => t(`PATCH`, a, { state: `hidden`, refused: e }, `Removed`),
                close: () => r(!1),
              })
            : J.jsx(tl, { deal: e, link: i }),
        ],
      }),
      !n &&
        J.jsxs(`div`, {
          className: `flex gap-1.5`,
          children: [
            J.jsx(E, {
              variant: `outline`,
              size: `sm`,
              className: `flex-1`,
              'aria-label': `Save ${e.title}`,
              onClick: () => t(`PATCH`, a, { state: `saved` }, `Saved`),
              children: `Save`,
            }),
            J.jsx(E, {
              variant: `outline`,
              size: `sm`,
              className: `flex-1`,
              'aria-label': `Not this: ${e.title}`,
              onClick: () => r(!0),
              children: `Not this`,
            }),
          ],
        }),
    ],
  });
}
function tl({ deal: e, link: t }) {
  const n = I();
  const r = e.priceConfirmed ?? e.verified;
  return J.jsxs(`div`, {
    className: `min-w-0 flex-1`,
    children: [
      J.jsx(`a`, {
        href: t,
        target: `_blank`,
        rel: `noopener noreferrer`,
        className: `line-clamp-2 font-medium no-underline hover:underline`,
        children: e.title,
      }),
      J.jsxs(`p`, {
        children: [
          n(e.price, e.currency),
          ` `,
          e.was !== void 0 &&
            e.was > e.price &&
            J.jsxs(`s`, {
              className: `text-muted-foreground`,
              children: [
                J.jsx(`span`, { className: `sr-only`, children: `Before ` }),
                n(e.was, e.currency),
              ],
            }),
          ` `,
          J.jsx(`span`, { className: `text-muted-foreground`, children: e.shop }),
        ],
      }),
      !r && J.jsx(nl, { children: `Price not confirmed` }),
      e.size && e.inStock
        ? J.jsxs(`p`, { children: [e.size, ` in stock`] })
        : J.jsx(nl, { children: `Size not confirmed` }),
      J.jsx(`p`, { className: `text-muted-foreground`, children: F(_(e.reasons?.[0] ?? e.why)) }),
    ],
  });
}
var nl = ({ children: e }) =>
  J.jsxs(`p`, {
    className: `flex items-center gap-1.5 text-muted-foreground`,
    children: [
      J.jsx(`span`, {
        'aria-hidden': `true`,
        className: `grid size-4 shrink-0 place-items-center rounded-full border border-current text-[11px]`,
        children: `?`,
      }),
      e,
    ],
  });
var rl = ({ onPick: e, close: t }) =>
  J.jsxs(`div`, {
    role: `group`,
    'aria-label': `Why not?`,
    className: `min-w-0 flex-1`,
    onKeyDown: e => e.key === `Escape` && t(),
    children: [
      J.jsx(`p`, { className: `mb-2 font-medium`, children: `Why not?` }),
      J.jsxs(`div`, {
        className: `flex flex-wrap gap-1.5`,
        children: [
          dc.map(([t, n], r) =>
            J.jsx(
              E,
              {
                variant: `outline`,
                size: `sm`,
                autoFocus: r === 0,
                onClick: () => e(t),
                children: n,
              },
              t,
            ),
          ),
          J.jsx(E, { variant: `outline`, size: `sm`, onClick: () => e(), children: `Skip` }),
        ],
      }),
    ],
  });
var il = 80;
var al = 40;
var ol = e =>
  e
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, ``)
    .replace(/\/.*$/, ``)
    .slice(0, il);
function sl(e) {
  const [t, n] = q.useState(e);
  const [r, i] = q.useState(``);
  return {
    shops: t,
    typed: r,
    setTyped: i,
    add: () => {
      const e = ol(r);
      i(``);
      const a = t.some(t => t.toLowerCase() === e.toLowerCase());
      if (!e || a) {
        return t;
      }
      const o = [...t, e].slice(0, al);
      return (n(o), o);
    },
    remove: e => n(t.filter(t => t !== e)),
  };
}
function cl({ settings: e, close: t }) {
  const { act: n } = A();
  const [r, a] = q.useState(e.budget);
  const [o, s] = q.useState(!1);
  const c = sl(e.shops);
  const l = async () => {
    const e = c.add();
    s(!0);
    const i = await n(`PATCH`, `/api/settings`, { budget: r || null, shops: e }, `Saved`);
    s(!1), i && t();
  };
  return J.jsx(i, {
    title: `Budget and shops`,
    close: t,
    children: J.jsxs(`form`, {
      className: `grid gap-5`,
      onSubmit: e => {
        e.preventDefault(), l();
      },
      children: [
        J.jsx(`div`, {
          className: `w-1/2`,
          children: J.jsx(L, {
            label: `Max price, ${e.currency}`,
            children: J.jsx(B, { className: R, value: r, onChange: a, placeholder: `No limit` }),
          }),
        }),
        J.jsx(ll, { list: c }),
        J.jsxs(`div`, {
          className: `sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-background px-5 py-3`,
          children: [
            J.jsx(E, {
              type: `button`,
              variant: `outline`,
              size: `sm`,
              onClick: t,
              children: `Cancel`,
            }),
            J.jsx(E, { size: `sm`, disabled: o, children: `Save` }),
          ],
        }),
      ],
    }),
  });
}
function ll({ list: e }) {
  return J.jsxs(`div`, {
    className: `grid gap-2`,
    children: [
      J.jsxs(`div`, {
        className: `flex items-end gap-2`,
        children: [
          J.jsx(`div`, {
            className: `flex-1`,
            children: J.jsx(L, {
              label: `Shops first`,
              children: J.jsx(g, {
                value: e.typed,
                maxLength: il,
                autoComplete: `off`,
                autoCapitalize: `none`,
                placeholder: `arket.com`,
                className: z,
                onChange: t => e.setTyped(t.target.value),
                onKeyDown: t => {
                  t.key === `Enter` && (t.preventDefault(), e.add());
                },
              }),
            }),
          }),
          J.jsx(E, {
            type: `button`,
            variant: `outline`,
            size: `sm`,
            onClick: () => e.add(),
            children: `Add`,
          }),
        ],
      }),
      e.shops.length > 0 &&
        J.jsx(`div`, {
          className: `flex flex-wrap gap-2`,
          children: e.shops.map(t => J.jsx(ul, { shop: t, onRemove: () => e.remove(t) }, t)),
        }),
    ],
  });
}
var ul = ({ shop: e, onRemove: t }) =>
  J.jsxs(`span`, {
    className: `inline-flex h-11 items-center rounded-md border pl-3 text-sm pointer-fine:h-9`,
    children: [
      e,
      J.jsx(`button`, {
        type: `button`,
        className: `-my-px grid h-11 w-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9`,
        'aria-label': `Remove ${e}`,
        onClick: t,
        children: J.jsx(j, { name: `close`, size: 14 }),
      }),
    ],
  });
var dl = e => e.found ?? e.checked;
var eu = e => [...e].sort((e, t) => dl(t) - dl(e));
function tu() {
  const { s: e } = A();
  const t = or();
  const n = nu();
  const [r, i] = q.useState(!1);
  const a = b(e, `search`);
  const o = eu(e.deals.filter(e => e.state === `new`));
  return !a && !o.length
    ? null
    : J.jsxs(`section`, {
        'aria-label': `Finds`,
        children: [
          J.jsxs(`div`, {
            className: `mb-3 flex min-h-11 items-center gap-3`,
            children: [
              J.jsx(ru, { last: t?.last }),
              a &&
                J.jsx(E, {
                  variant: `ghost`,
                  size: `icon`,
                  'aria-label': `Budget and shops`,
                  title: `Budget and shops`,
                  onClick: () => i(!0),
                  children: J.jsx(j, { name: `sliders`, size: 18 }),
                }),
              J.jsx(iu, { search: n, canSearch: a, hasSearched: !!t?.last }),
            ],
          }),
          n.isSearching &&
            J.jsx(`div`, {
              className: `mb-5 bg-card p-4`,
              children: J.jsx(k, { label: `Searching shops. Takes a few minutes, you can leave.` }),
            }),
          o.length > 0 &&
            J.jsx(P, {
              className: `grid gap-x-4 max-sm:divide-y max-sm:border-t sm:grid-cols-3 sm:gap-y-8 lg:grid-cols-5`,
              children: o.map(e => J.jsx(el, { deal: e }, e.id)),
            }),
          !o.length &&
            !n.isSearching &&
            J.jsx(N, {
              title:
                t?.last?.found === 0
                  ? `Nothing new in your size that goes with your clothes`
                  : t?.last?.found
                    ? `You went through them all`
                    : `Searches shops for clothes in your size that go with what you own`,
              drawing: t?.last ? `searched` : `parcels`,
            }),
          r && J.jsx(cl, { settings: e.settings, close: () => i(!1) }),
        ],
      });
}
function nu() {
  const { s: e, act: t } = A();
  const [n, r] = q.useState(!1);
  const [i, a] = q.useState(!1);
  return {
    isSearching: n || e.notices.some(e => e.key === `deals:running`),
    isStopping: i,
    start: async () => {
      r(!0), await t(`POST`, `/api/deals/run`), r(!1);
    },
    stop: async () => {
      a(!0), await t(`POST`, `/api/deals/stop`), a(!1);
    },
  };
}
var ru = ({ last: e }) =>
  J.jsxs(`div`, {
    className: `min-w-0 flex-1`,
    children: [
      J.jsx(`h2`, { className: `text-base font-medium`, children: `Finds` }),
      e &&
        J.jsxs(`p`, {
          className: `text-[13px] text-muted-foreground`,
          children: [`Last search `, p(e.at)],
        }),
    ],
  });
var iu = ({ search: e, canSearch: t, hasSearched: n }) =>
  J.jsxs(J.Fragment, {
    children: [
      t &&
        !e.isSearching &&
        J.jsxs(E, {
          variant: `outline`,
          size: `sm`,
          onClick: e.start,
          children: [J.jsx(j, { name: `search`, size: 16 }), n ? `Find more` : `Find clothes`],
        }),
      e.isSearching &&
        J.jsxs(E, {
          variant: `outline`,
          size: `sm`,
          disabled: e.isStopping,
          onClick: e.stop,
          children: [J.jsx(j, { name: `close`, size: 16 }), `Stop`],
        }),
    ],
  });
var au = 5;
function ou({ watch: e, close: t }) {
  const { act: n } = A();
  const [r, i] = q.useState(``);
  const [a, o] = q.useState(e?.size ?? ``);
  const [s, c] = q.useState(e?.target);
  const [l, u] = q.useState(!1);
  const [d, f] = q.useState(``);
  const p = () =>
    n(
      `POST`,
      `/api/watches`,
      { url: Z(r), ...(a.trim() && { size: a.trim() }), ...(s && { target: s }) },
      `Added`,
    );
  const m = e =>
    n(`PATCH`, `/api/watches/${e}`, { size: a.trim() || null, target: s ?? null }, `Saved`);
  return {
    url: r,
    changeUrl: e => {
      i(e), f(``);
    },
    size: a,
    setSize: o,
    target: s,
    setTarget: c,
    isSaving: l,
    error: d,
    save: async () => {
      if (!e && !uc(r)) {
        f(`Paste a product link`);
        return;
      }
      u(!0);
      const n = await (e ? m(e.id) : p());
      u(!1), n && t();
    },
  };
}
function su({ watch: e, close: t }) {
  const { s: n } = A();
  const r = ou({ watch: e, close: t });
  return J.jsx(i, {
    title: e ? `Edit price alert` : `Add price alert`,
    close: t,
    children: J.jsxs(`form`, {
      noValidate: !0,
      className: `grid gap-5`,
      onSubmit: e => {
        e.preventDefault(), r.save();
      },
      children: [
        e
          ? J.jsx(`p`, { className: `text-sm`, children: e.title })
          : J.jsx(cu, { url: r.url, error: r.error, onChange: r.changeUrl }),
        J.jsxs(`div`, {
          className: `grid grid-cols-2 gap-3`,
          children: [
            J.jsx(L, {
              label: `Size`,
              children: J.jsx(g, {
                value: r.size,
                maxLength: 40,
                autoComplete: `off`,
                placeholder: `Any`,
                className: z,
                onChange: e => r.setSize(e.target.value),
              }),
            }),
            J.jsx(L, {
              label: `Below, ${e?.currency ?? n.settings.currency}`,
              children: J.jsx(B, {
                className: R,
                value: r.target,
                onChange: r.setTarget,
                placeholder: `Any drop`,
              }),
            }),
          ],
        }),
        e && J.jsx(lu, { watch: e }),
        J.jsxs(`div`, {
          className: `flex justify-end gap-2`,
          children: [
            J.jsx(E, {
              type: `button`,
              variant: `outline`,
              size: `sm`,
              onClick: t,
              children: `Cancel`,
            }),
            J.jsx(E, {
              size: `sm`,
              disabled: r.isSaving,
              children: r.isSaving ? J.jsx(k, { label: `Saving` }) : `Save`,
            }),
          ],
        }),
      ],
    }),
  });
}
var cu = ({ url: e, error: t, onChange: n }) =>
  J.jsxs(`div`, {
    children: [
      J.jsx(L, {
        label: `Product link`,
        children: J.jsx(g, {
          type: `url`,
          inputMode: `url`,
          autoComplete: `off`,
          autoFocus: !0,
          placeholder: `https://shop.com/product`,
          maxLength: 2e3,
          className: z,
          'aria-invalid': !!t,
          value: e,
          onChange: e => n(e.target.value),
        }),
      }),
      t &&
        J.jsx(`p`, {
          className: `mt-1.5 text-[13px] text-destructive`,
          role: `alert`,
          children: t,
        }),
    ],
  });
function lu({ watch: e }) {
  const t = I();
  const n = [...(e.prices ?? [])].reverse().slice(0, au);
  return n.length < 2
    ? null
    : J.jsx(`dl`, {
        className: `divide-y border-y text-sm`,
        children: n.map(({ at: n, price: r }) =>
          J.jsxs(
            `div`,
            {
              className: `flex justify-between py-2`,
              children: [
                J.jsx(`dt`, { className: `text-muted-foreground`, children: rn(n) }),
                J.jsx(`dd`, { children: t(r, e.currency) }),
              ],
            },
            n,
          ),
        ),
      });
}
var uu = ({ id: e, alt: t }) =>
  J.jsx(`span`, {
    className: `block h-14 w-11 shrink-0 overflow-hidden bg-tile`,
    children: J.jsx(cc, { id: e, alt: t, isSmall: !0 }),
  });
function du({ title: e, url: t }) {
  const n = lc(t);
  return n
    ? J.jsx(`a`, {
        href: n,
        target: `_blank`,
        rel: `noopener noreferrer`,
        className: `-my-3 block py-3 no-underline hover:underline`,
        children: J.jsx(`span`, { className: `line-clamp-2`, children: e }),
      })
    : e;
}
function ed({ price: e, before: t, currency: n }) {
  const r = I();
  return J.jsxs(J.Fragment, {
    children: [
      r(e, n),
      t !== void 0 &&
        t > e &&
        J.jsxs(`s`, {
          className: `block text-[13px] text-muted-foreground`,
          children: [J.jsx(`span`, { className: `sr-only`, children: `Before ` }), r(t, n)],
        }),
    ],
  });
}
var td = ({ title: e, children: t }) =>
  J.jsxs(ar, {
    children: [
      J.jsx(er, {
        asChild: !0,
        children: J.jsx(E, {
          variant: `ghost`,
          size: `icon`,
          className: `-mr-2`,
          'aria-label': `More for ${e}`,
          title: `More`,
          children: J.jsx(j, { name: `more`, size: 18 }),
        }),
      }),
      J.jsx(nr, { align: `end`, children: t }),
    ],
  });
var Q = e => e.state === `broken`;
var nd = e =>
  [...e].sort((e, t) => Number(Q(t)) - Number(Q(e)) || (t.created ?? 0) - (e.created ?? 0));
function rd() {
  const { s: e } = A();
  const [t, n] = q.useState(null);
  const r = nd(e.watches);
  return J.jsxs(`section`, {
    'aria-label': `Price alerts`,
    children: [
      J.jsx(V, {
        title: `Price alerts`,
        children: J.jsxs(E, {
          variant: `outline`,
          size: `sm`,
          'aria-label': `Add price alert`,
          onClick: () => n(`new`),
          children: [J.jsx(j, { name: `plus`, size: 16 }), `Add`],
        }),
      }),
      r.length > 0 &&
        J.jsx(P, {
          className: `divide-y border-y`,
          children: r.map(e => J.jsx(id, { watch: e, onEdit: () => n(e) }, e.id)),
        }),
      t && J.jsx(su, { watch: t === `new` ? void 0 : t, close: () => n(null) }),
    ],
  });
}
function id({ watch: e, onEdit: t }) {
  const { act: n } = A();
  const r = `/api/watches/${e.id}`;
  return J.jsxs(`li`, {
    className: `flex items-center gap-3 py-3`,
    children: [
      J.jsx(uu, { id: e.image }),
      J.jsxs(`div`, {
        className: `flex-1 text-sm`,
        children: [
          J.jsx(du, { title: e.title, url: e.url }),
          J.jsx(od, { watch: e }),
          J.jsx(sd, { watch: e }),
        ],
      }),
      J.jsx(`div`, { className: `text-right text-sm`, children: J.jsx(cd, { watch: e }) }),
      J.jsxs(td, {
        title: e.title,
        children: [
          Q(e) &&
            J.jsx(M, {
              onSelect: () => n(`PATCH`, r, { state: `on` }, `Reading`),
              children: `Try again`,
            }),
          J.jsx(M, { onSelect: t, children: `Edit` }),
          J.jsx(M, {
            variant: `destructive`,
            onSelect: () => n(`DELETE`, r, void 0, `Deleted`),
            children: `Delete`,
          }),
        ],
      }),
    ],
  });
}
function ad({ size: e, inStock: t }) {
  return !e || t === void 0 ? e : `${e} ${t ? `in stock` : `sold out`}`;
}
function od({ watch: e }) {
  const t = I();
  const n = e.target !== void 0 && `below ${t(e.target, e.currency)}`;
  const r = [ad(e), n].filter(Boolean).join(`, `);
  return (
    r && J.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: _(r) })
  );
}
function sd({ watch: e }) {
  return Q(e) || e.error
    ? J.jsx(`span`, {
        className: `block text-[13px] text-destructive`,
        children: Q(e) ? `Price not readable` : `Not read today`,
      })
    : e.state === `off` &&
        J.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: `Paused` });
}
function cd({ watch: e }) {
  return e.price === void 0
    ? !e.error && e.state === `on` && J.jsx(k, { label: `Reading` })
    : J.jsx(ed, { price: e.price, before: e.prices?.[0]?.price, currency: e.currency });
}
var ld = /^(replace|replace soon|buy again|buy another|wanted|look for)$/i;
var ud = e => e.tags.find(e => ld.test(e));
var dd = e => e.tags.filter(e => !ld.test(e));
function ef() {
  const { s: e } = A();
  const [t, n] = q.useState(!1);
  const r = e.items.filter(ud);
  return J.jsxs(`section`, {
    'aria-label': `Replace`,
    children: [
      J.jsx(V, {
        title: `Replace`,
        children: J.jsxs(E, {
          variant: `outline`,
          size: `sm`,
          'aria-label': `Add replacement`,
          onClick: () => n(!0),
          children: [J.jsx(j, { name: `plus`, size: 16 }), `Add`],
        }),
      }),
      r.length > 0 &&
        J.jsx(P, {
          className: `divide-y border-y`,
          children: r.map(e => J.jsx(tf, { item: e }, e.id)),
        }),
      t && J.jsx(nf, { close: () => n(!1) }),
    ],
  });
}
function tf({ item: e }) {
  const { act: t } = A();
  const n = /^replace/i.test(ud(e) ?? ``) ? `Replace` : `Buy again`;
  return J.jsxs(`li`, {
    className: `flex min-h-20 items-center gap-3 py-3`,
    children: [
      J.jsx(`span`, {
        className: `block h-14 w-11 shrink-0 bg-tile`,
        children: J.jsx(H, {
          item: e,
          width: 160,
          alt: ``,
          className: `size-full object-contain p-0.5`,
        }),
      }),
      J.jsxs(`p`, {
        className: `flex-1 text-sm`,
        children: [
          J.jsx(`a`, {
            href: sn(e),
            className: `-my-3 block py-3 no-underline hover:underline`,
            children: e.name,
          }),
          J.jsx(`span`, {
            className: `block text-[13px] text-muted-foreground`,
            children: [n, e.size].filter(Boolean).join(`, `),
          }),
        ],
      }),
      J.jsx(E, {
        variant: `ghost`,
        size: `icon`,
        className: `-mr-2`,
        'aria-label': `Remove ${e.name}`,
        title: `Remove`,
        onClick: () => t(`PATCH`, `/api/items/${e.id}`, { tags: dd(e) }, `Removed`),
        children: J.jsx(j, { name: `close`, size: 18 }),
      }),
    ],
  });
}
function nf({ close: e }) {
  const { s: t, act: n } = A();
  const [r, i] = q.useState(`replace`);
  const a = q.useMemo(
    () => t.items.filter(e => !ud(e) && S(e) !== `base`).sort((e, t) => t.total - e.total),
    [t.items],
  );
  return J.jsx(sr, {
    title: `Add replacement`,
    items: a,
    close: e,
    onPick: async t => {
      (await n(`PATCH`, `/api/items/${t.id}`, { tags: [...t.tags, r] }, `Added`)) && e();
    },
    children: J.jsx(`div`, {
      children: J.jsx(ri, {
        label: `Reason`,
        value: r,
        onChange: i,
        options: [
          [`replace`, `Replace`],
          [`buy again`, `Buy again`],
        ],
      }),
    }),
  });
}
function rf() {
  const { s: e } = A();
  const t = t => e.watches.some(e => e.id === t.watchId);
  const n = eu(e.deals.filter(e => e.state === `saved` && !t(e)));
  return n.length
    ? J.jsxs(`section`, {
        'aria-label': `Saved`,
        children: [
          J.jsx(V, { title: `Saved` }),
          J.jsx(P, {
            className: `divide-y border-y`,
            children: n.map(e => J.jsx(af, { deal: e }, e.id)),
          }),
        ],
      })
    : null;
}
function af({ deal: e }) {
  const { s: t } = A();
  const n = t.tryons.find(t => t.id === e.tryon && t.state === `ready`)?.media;
  return J.jsxs(`li`, {
    className: `flex items-center gap-3 py-3`,
    children: [
      J.jsx(uu, { id: n ?? e.image, alt: n ? `On you, made by AI` : `` }),
      J.jsxs(`div`, {
        className: `min-w-0 flex-1 text-sm`,
        children: [
          J.jsx(du, { title: e.title, url: e.url }),
          J.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: e.shop }),
          e.inStock === !1 &&
            J.jsx(`span`, {
              className: `block text-[13px] text-destructive`,
              children: e.size ? `Size ${e.size} sold out` : `Sold out`,
            }),
        ],
      }),
      J.jsx(`div`, {
        className: `text-right text-sm`,
        children: e.verified
          ? J.jsx(ed, { price: e.price, before: e.was, currency: e.currency })
          : J.jsx(`span`, { className: `text-muted-foreground`, children: `Price in shop` }),
      }),
      J.jsx(of, { deal: e }),
    ],
  });
}
function of({ deal: e }) {
  const { s: t, act: n } = A();
  const r = `/api/deals/${e.id}`;
  const i = b(t, `tryon`) && e.image && t.bodyPhotos.length > 0;
  const a = (e, t) => n(`PATCH`, r, { state: e }, t);
  return J.jsxs(td, {
    title: e.title,
    children: [
      J.jsx(M, {
        onSelect: async () => {
          (await n(`POST`, `/api/lookup`, { text: e.url })) &&
            (await a(`bought`, `Bought`), T(`add`));
        },
        children: `Bought it`,
      }),
      i &&
        J.jsx(M, {
          onSelect: () => n(`POST`, `${r}/tryon`, void 0, `Making picture`),
          children: `Try on`,
        }),
      J.jsx(M, {
        onSelect: () =>
          n(`POST`, `/api/watches`, { url: e.url, ...(e.size && { size: e.size }) }, `Added`),
        children: `Price alert`,
      }),
      J.jsx(M, {
        variant: `destructive`,
        onSelect: () => a(`hidden`, `Discarded`),
        children: `Discard`,
      }),
    ],
  });
}
var sf = ci.map(e => [lt[e], Object.keys(x).filter(t => x[t].slot === e)]);
function cf({ items: e, settings: t }, n) {
  const r = x[n].slot;
  const i = new Map();
  for (const t of e) {
    t.size && S(t) === r && i.set(t.size, (i.get(t.size) ?? 0) + (t.type === n ? 3 : 1));
  }
  const [a] = [...i].sort(([, e], [, t]) => t - e);
  return t.sizes[n] || t.sizes[r] || a?.[0];
}
var lf = e => ({
  type: `tee`,
  mode: `link`,
  url: ``,
  chart: ``,
  sizes: ds(cf(e, `tee`)).join(`, `),
  typedFits: {},
  readFits: null,
  selectedIndex: null,
  page: null,
  name: ``,
});
var uf = null;
var df = () => uf;
function ep(e) {
  const t = nc(e.sizes);
  return (t.length ? t : [``]).map(t => ({ size: t, fit: e.typedFits[t] }));
}
function tp(e) {
  if (e.mode !== `numbers`) {
    return e.readFits;
  }
  const t = ep(e);
  return t.some(({ fit: e }) => e && Object.values(e).some(Boolean)) ? t : null;
}
function np(e, t) {
  const n = tp(e);
  if (!n) {
    return null;
  }
  const { type: r } = e;
  const { body: i } = t.settings;
  const a = ii(t, { type: r });
  const o = n.map(e => ({ ...e, judged: li({ type: r, fit: e.fit }, i, a) }));
  const s = si(r, n, i, a);
  const c = Math.min(e.selectedIndex ?? s?.at ?? 0, o.length - 1);
  const l = n
    .filter(e => !e.fit)
    .map(e => e.note)
    .filter(e => !!e);
  return { sizes: o, advice: s, selectedIndex: c, selected: o[c], notes: [...new Set(l)] };
}
var rp = 2.54;
var ip = `#cbc4b7`;
var ap = e => Math.round(e * 10) / 10;
var op = e => (e.twice ? 2 : 1);
function sp({ type: e, sizes: t, fits: n, onChange: r }) {
  const i = ui();
  const [a, o] = q.useState(null);
  const s = q.useMemo(() => ea({ type: e, hex: ip }, { guide: !0, active: a }), [e, a]);
  return J.jsxs(`div`, {
    className: `grid items-start gap-6 md:grid-cols-[240px_minmax(0,1fr)]`,
    children: [
      J.jsx(`div`, {
        className: `grid place-items-center bg-tile p-3 [&>svg]:h-auto [&>svg]:max-h-72 [&>svg]:w-full`,
        dangerouslySetInnerHTML: { __html: s },
      }),
      J.jsxs(`table`, {
        className: `w-full text-sm`,
        children: [
          J.jsx(`thead`, {
            children: J.jsxs(`tr`, {
              children: [
                J.jsxs(`th`, {
                  scope: `col`,
                  className: `pb-2 text-left font-normal text-muted-foreground`,
                  children: [`Flat, `, i],
                }),
                t.map((e, t) =>
                  J.jsx(`th`, { scope: `col`, className: `pb-2 font-normal`, children: e }, t),
                ),
              ],
            }),
          }),
          J.jsx(`tbody`, {
            children: di(e).map((e, i) =>
              J.jsxs(
                `tr`,
                {
                  children: [
                    J.jsx(cp, { part: e, number: i + 1 }),
                    t.map((t, i) =>
                      J.jsx(lp, { part: e, size: t, fits: n, onChange: r, onActive: o }, i),
                    ),
                  ],
                },
                e.k,
              ),
            ),
          }),
        ],
      }),
    ],
  });
}
var cp = ({ part: e, number: t }) =>
  J.jsx(`th`, {
    scope: `row`,
    className: `py-1.5 pr-3 text-left font-normal`,
    children: J.jsxs(`span`, {
      className: `grid grid-cols-[1.25rem_minmax(0,1fr)]`,
      children: [
        J.jsx(`span`, { className: `text-muted-foreground`, children: t }),
        J.jsxs(`span`, {
          children: [
            e.label,
            J.jsx(`span`, {
              className: `block text-[13px] text-muted-foreground max-sm:hidden`,
              children: F(e.how),
            }),
          ],
        }),
      ],
    }),
  });
function lp({ part: e, size: t, fits: n, onChange: r, onActive: i }) {
  const a = ui();
  const o = a === `in` ? rp : 1;
  const s = op(e);
  const c = n[t]?.[e.k];
  return J.jsx(`td`, {
    className: `w-18 py-1.5 pl-2 sm:w-20`,
    children: J.jsx(
      B,
      {
        className: `${R} px-2! text-center`,
        'aria-label': `${e.label}${t ? `, ${t}` : ``}, ${a}`,
        value: c === void 0 ? void 0 : ap(c / s / o),
        onFocusCapture: () => i(e.k),
        onBlurCapture: () => i(null),
        onChange: i => {
          const a = i ? ap(i * o * s) : void 0;
          r({ ...n, [t]: { ...n[t], [e.k]: a } });
        },
      },
      a,
    ),
  });
}
var up = `Size  S  M  L
Chest  51  54  57
Length  69  71  73`;
function dp({ check: e }) {
  const { draft: t, change: n, page: r } = e;
  const i = t.mode === `link`;
  return J.jsxs(`form`, {
    noValidate: !0,
    className: `grid gap-4`,
    onSubmit: t => {
      t.preventDefault(), e.check();
    },
    children: [
      i && J.jsx(em, { url: t.url, onChange: n }),
      t.mode === `chart` && J.jsx(tm, { chart: t.chart, onChange: n }),
      J.jsxs(`div`, {
        className: `flex flex-wrap items-end gap-3`,
        children: [(!i || r) && J.jsx(nm, { check: e }), J.jsx(im, { check: e })],
      }),
      t.mode === `numbers` &&
        J.jsx(sp, {
          type: t.type,
          sizes: ep(t).map(({ size: e }) => e),
          fits: t.typedFits,
          onChange: e => n({ typedFits: e }),
        }),
      e.error && J.jsx(am, { check: e }),
    ],
  });
}
var em = ({ url: e, onChange: t }) =>
  J.jsx(L, {
    label: `Product link`,
    children: J.jsx(g, {
      type: `url`,
      inputMode: `url`,
      autoComplete: `off`,
      className: z,
      value: e,
      placeholder: `https://shop.com/product`,
      maxLength: 2e3,
      onChange: e => t({ url: e.target.value, readFits: null, selectedIndex: null }),
    }),
  });
var tm = ({ chart: e, onChange: t }) =>
  J.jsx(L, {
    label: `Size chart`,
    children: J.jsx(ni, {
      rows: 5,
      className: `min-h-32`,
      value: e,
      maxLength: 2e4,
      placeholder: up,
      onChange: e => t({ chart: e.target.value }),
    }),
  });
function nm({ check: e }) {
  const { draft: t, change: n, page: r } = e;
  return J.jsxs(J.Fragment, {
    children: [
      r &&
        J.jsx(`div`, {
          className: `flex-1 basis-60`,
          children: J.jsx(L, {
            label: `Name`,
            children: J.jsx(g, {
              value: t.name,
              autoComplete: `off`,
              maxLength: 120,
              className: `h-11 pointer-fine:h-9`,
              onChange: e => n({ name: e.target.value }),
            }),
          }),
        }),
      J.jsx(rm, { value: e.isTypeKnown ? t.type : ``, onChange: e.changeType }),
      J.jsx(`div`, {
        className: `w-32`,
        children: J.jsx(L, {
          label: `Sizes`,
          children: J.jsx(g, {
            value: t.sizes,
            autoComplete: `off`,
            autoCapitalize: `characters`,
            placeholder: `M, L`,
            maxLength: 60,
            className: z,
            onChange: e => n({ sizes: e.target.value, selectedIndex: null }),
          }),
        }),
      }),
    ],
  });
}
var rm = ({ value: e, onChange: t }) =>
  J.jsxs(`div`, {
    className: `grid w-40 gap-1.5 text-sm`,
    children: [
      J.jsx(`span`, { className: `font-medium`, 'aria-hidden': `true`, children: `Type` }),
      J.jsxs(r, {
        value: e,
        onValueChange: e => {
          e && t(e);
        },
        children: [
          J.jsx(o, {
            'aria-label': `Type`,
            className: `h-11! w-full pointer-fine:h-9!`,
            children: J.jsx(l, { placeholder: `Choose` }),
          }),
          J.jsx(et, {
            children: sf.map(([e, t]) =>
              J.jsxs(
                u,
                {
                  children: [
                    J.jsx(m, { children: e }),
                    t.map(e => J.jsx(f, { value: e, children: x[e].label }, e)),
                  ],
                },
                e,
              ),
            ),
          }),
        ],
      }),
    ],
  });
function im({ check: e }) {
  const { change: t, progress: n } = e;
  const { mode: r } = e.draft;
  const i = r === `numbers`;
  return J.jsxs(J.Fragment, {
    children: [
      !i && J.jsx(E, { size: `sm`, disabled: !!n, children: n ? J.jsx(k, { label: n }) : `Check` }),
      r !== `link` &&
        J.jsx(E, {
          type: `button`,
          variant: `outline`,
          size: `sm`,
          onClick: () => t({ mode: i ? `chart` : `numbers` }),
          children: i ? `Paste chart` : `Enter numbers`,
        }),
    ],
  });
}
function am({ check: e }) {
  const { error: t, draft: n, change: r } = e;
  if (!t) {
    return null;
  }
  const i = t.code && t.code !== `offline` && n.mode === `link`;
  return J.jsxs(`div`, {
    className: `flex flex-wrap items-center gap-3`,
    role: `alert`,
    children: [
      J.jsx(`p`, { className: `text-sm text-destructive`, children: F(t.text) }),
      i &&
        J.jsx(E, {
          type: `button`,
          variant: `outline`,
          size: `sm`,
          onClick: () => r({ mode: `chart` }),
          children: `Paste chart`,
        }),
    ],
  });
}
var om = ({ sizes: e, chosenIndex: t, onChoose: n }) =>
  J.jsx(`div`, {
    className: `flex flex-wrap gap-2`,
    role: `group`,
    'aria-label': `Size`,
    children: e.map(({ size: e, judged: r }, i) =>
      J.jsxs(
        `button`,
        {
          type: `button`,
          'aria-pressed': i === t,
          onClick: () => n(i),
          title: r.text,
          className: `inline-flex h-11 min-w-14 items-center justify-center gap-1.5 rounded-md border px-3 text-sm hover:border-foreground aria-pressed:border-foreground aria-pressed:outline-1 aria-pressed:outline-foreground pointer-fine:h-9`,
          children: [
            e,
            J.jsx(ra, { verdict: r.k }),
            J.jsx(`span`, { className: `sr-only`, children: r.text }),
          ],
        },
        i,
      ),
    ),
  });
function sm(e) {
  const { check: t, verdict: n, product: r } = e;
  const { sizes: i, advice: a, selected: o } = n;
  if (!a) {
    return J.jsx(cm, { ...e });
  }
  const s = i[a.at];
  return J.jsxs(J.Fragment, {
    children: [
      J.jsx(U, { verdict: s.judged.k, text: s.size ? F(a.text) : s.judged.text }),
      i.length > 1 &&
        J.jsx(om, {
          sizes: i,
          chosenIndex: n.selectedIndex,
          onChoose: e => t.change({ selectedIndex: e }),
        }),
      o.judged.k === `unknown`
        ? J.jsx(U, { verdict: `unknown`, text: o.judged.text })
        : J.jsx(lr, { item: r, judged: o.judged }),
    ],
  });
}
function cm({ check: e, verdict: t, name: n }) {
  const r = t.selected.judged.why === `body`;
  return J.jsxs(J.Fragment, {
    children: [
      J.jsx(U, { verdict: `unknown`, text: `Fit unknown` }),
      t.notes.map(e =>
        J.jsx(`p`, { className: `-mt-4 text-sm text-muted-foreground`, children: F(e) }, e),
      ),
      r
        ? J.jsx(`div`, {
            children: J.jsx(E, {
              asChild: !0,
              size: `sm`,
              children: J.jsx(`a`, { href: `#you-size`, children: `Add my size` }),
            }),
          })
        : J.jsxs(J.Fragment, {
            children: [
              e.draft.mode === `link` && J.jsx(lm, { change: e.change }),
              e.isTypeKnown && J.jsx(um, { check: e, name: n }),
            ],
          }),
    ],
  });
}
var lm = ({ change: e }) =>
  J.jsxs(`div`, {
    className: `flex flex-wrap gap-2`,
    children: [
      J.jsx(E, {
        type: `button`,
        variant: `outline`,
        size: `sm`,
        onClick: () => e({ mode: `chart`, readFits: null }),
        children: `Paste chart`,
      }),
      J.jsx(E, {
        type: `button`,
        variant: `outline`,
        size: `sm`,
        onClick: () => e({ mode: `numbers` }),
        children: `Enter numbers`,
      }),
    ],
  });
function um({ check: e, name: t }) {
  const { say: n } = A();
  const r = oi(e.draft.type, nc(e.draft.sizes), t);
  return J.jsx(ta, {
    type: `single`,
    collapsible: !0,
    className: `border-t`,
    children: J.jsxs(cr, {
      title: `Message to the shop`,
      children: [
        J.jsx(`p`, { children: r }),
        J.jsx(`div`, {
          children: J.jsx(E, {
            type: `button`,
            variant: `outline`,
            size: `sm`,
            onClick: async () => {
              const e = await na(r);
              n(e ? `Copied` : `Select and copy the text`);
            },
            children: `Copy`,
          }),
        }),
      ],
    }),
  });
}
function dm({ page: e, name: t, url: n, size: r }) {
  const { act: i } = A();
  const [a, o] = q.useState(!1);
  const { about: s } = e;
  return J.jsxs(`div`, {
    className: `flex gap-4`,
    children: [
      s &&
        J.jsx(`span`, {
          className: `block h-32 w-24 shrink-0 overflow-hidden bg-tile`,
          children: J.jsx(cc, { id: s.image, alt: ``, width: 480 }),
        }),
      J.jsxs(`div`, {
        className: `grid min-w-0 flex-1 content-start gap-3`,
        children: [
          s && J.jsx(eh, { about: s, name: t, url: n }),
          J.jsxs(`div`, {
            className: `flex flex-wrap gap-2`,
            children: [
              s &&
                J.jsx(E, {
                  type: `button`,
                  variant: `outline`,
                  size: `sm`,
                  onClick: () =>
                    i(`POST`, `/api/watches`, { url: n, ...(r && { size: r }) }, `Added`),
                  children: `Price alert`,
                }),
              J.jsx(E, {
                type: `button`,
                variant: `outline`,
                size: `sm`,
                disabled: a,
                onClick: async () => {
                  o(!0),
                    (await i(`POST`, `/api/lookup`, { text: n }, `Bought`)) &&
                      ((uf = null), T(`add`)),
                    o(!1);
                },
                children: a ? J.jsx(k, { label: `Adding` }) : `Bought it`,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
function eh({ about: e, name: t, url: n }) {
  const r = I();
  const i = lc(n);
  return J.jsxs(`div`, {
    className: `text-sm`,
    children: [
      i
        ? J.jsx(`a`, {
            href: i,
            target: `_blank`,
            rel: `noopener noreferrer`,
            className: `hit line-clamp-2 no-underline hover:underline`,
            children: t,
          })
        : t,
      J.jsx(`p`, {
        className: `text-[13px] text-muted-foreground`,
        children: [e.shop, e.item.colour].filter(Boolean).join(`, `),
      }),
      e.price !== void 0 && J.jsx(`p`, { className: `mt-1`, children: r(e.price, e.currency) }),
    ],
  });
}
var th = {
  jeans: `#2b3f66`,
  shirt: `#dfe5ee`,
  dress: `#3a3c42`,
  chinos: `#b7a27f`,
  trousers: `#4a4d55`,
  coat: `#3b3d42`,
};
var nh = `#5f6f86`;
var rh = 3.6;
var ih = 5;
var ah = ({ type: e, name: n, size: r, fit: i, about: a }) => ({
  brand: ``,
  colour: ``,
  hex: th[e] ?? nh,
  pattern: `plain`,
  texture: x[e].slot === `bottom` ? `twill` : `jersey`,
  comp: [],
  tags: [],
  status: `ready`,
  wears: 0,
  total: 0,
  photos: {},
  src: {},
  created: 0,
  updated: 0,
  ...a,
  type: e,
  name: n || `The ${t({ type: e })}`,
  size: r,
  fit: i,
  id: `check`,
});
function oh(e, t) {
  const n = e.items.filter(e => !e.home && !e.sport && e.status !== `away`);
  const r = (t.f ?? x[t.type].f) >= rh ? `smart` : `casual`;
  const i = S(t);
  const a = i === `outer` || i === `mid` ? 9 : 17;
  const o = en([...n, t], { ...it(e, r), temp: a, rain: !1 }, { lock: { [i]: t }, n: 3 });
  return [...new Set(o.flatMap(({ o: e }) => an(e)))]
    .filter(e => e.id !== t.id && S(e) !== `extra`)
    .slice(0, ih);
}
var sh = 5;
function ch({ product: e }) {
  const { s: t } = A();
  const { items: n } = t;
  const { type: r, hex: i } = e;
  const a = q.useMemo(() => n.filter(e => e.type === r && d(e.hex, i)).slice(0, sh), [n, r, i]);
  const o = q.useMemo(() => oh(t, e), [n, r, i]);
  return J.jsxs(J.Fragment, {
    children: [
      J.jsx(lh, { title: `You own`, items: a }),
      J.jsx(lh, { title: `Goes with`, items: o }),
    ],
  });
}
function lh({ title: e, items: t }) {
  return t.length
    ? J.jsxs(`div`, {
        children: [
          J.jsx(`h3`, { className: `mb-2 text-sm font-medium`, children: e }),
          J.jsx(`ul`, {
            className: `grid max-w-md grid-cols-5 gap-2`,
            'aria-label': e,
            children: t.map(e =>
              J.jsx(
                `li`,
                {
                  children: J.jsx(`a`, {
                    href: sn(e),
                    title: e.name,
                    'aria-label': e.name,
                    className: `relative block aspect-[4/5] bg-tile`,
                    children: J.jsx(H, { item: e, width: 240, alt: ``, isTile: !0 }),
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
async function uh(e, t) {
  return (await at(`POST`, `/api/fit/sizechart`, e, t)).data ?? {};
}
async function dh(e, t, n) {
  const r = await uh({ url: e }, n);
  const i = r.type && ai({ type: r.type }) ? r.type : void 0;
  const a = r.sizes ?? [];
  return {
    change: {
      page: { url: e, type: i, sizes: a, note: r.note, about: r.about },
      name: r.name ?? ``,
      typedFits: {},
      ...(i && { type: i, sizes: tc(cf(t, i), a).join(`, `) }),
    },
    isOtherThing: !!r.type && !i,
  };
}
async function eg(e, { type: t, sizes: n }, { signal: r, onStart: i }) {
  const a = [];
  for (const o of n) {
    i(o);
    const n = await uh({ ...e, type: t, size: o }, r);
    const s = Object.entries(n.fit ?? {}).filter(([, e]) => e);
    a.push({ size: o, note: n.note, ...(s.length && { fit: Object.fromEntries(s) }) });
  }
  return a;
}
async function tg(e, { state: t, signal: n, onProgress: r, onChange: i }) {
  const a = e.mode === `link`;
  const o = Z(e.url);
  let s = e;
  if (a && s.page?.url !== o) {
    r(`Reading`);
    const { change: e, isOtherThing: a } = await dh(o, t, n);
    if ((i(e), (s = { ...s, ...e }), a)) {
      return `Only clothes can be checked`;
    }
  }
  const c = nc(s.sizes);
  const l = a ? s.page?.note : void 0;
  return l
    ? (c.length ? c : [``]).map(e => ({ size: e, note: l }))
    : a && !s.page?.type
      ? `Choose the type`
      : c.length
        ? eg(
            a ? { url: o } : { text: s.chart },
            { type: s.type, sizes: c },
            { signal: n, onStart: e => r(`Reading ${e}`) },
          )
        : `Add a size`;
}
var ng = e => e.name === `AbortError`;
function rg({ mode: e, url: t, chart: n }) {
  return e === `link` && !uc(t)
    ? `Paste a product link`
    : e === `chart` && !/\d/.test(n)
      ? `Paste the size chart`
      : null;
}
function ig({ mode: e, url: t, page: n }) {
  return e === `link` && n?.url === Z(t) ? n : null;
}
function ag() {
  const {
    state: e,
    draft: t,
    change: n,
  } = (function () {
    const { s: e } = A();
    const [t, n] = q.useState(() => df() ?? lf(e));
    return {
      state: e,
      draft: t,
      change: e =>
        n(t => {
          var n = { ...t, ...e };
          return ((uf = n), n);
        }),
    };
  })();
  const [r, i] = q.useState(``);
  const [a, o] = q.useState(null);
  const s = q.useRef(null);
  const c = q.useRef(null);
  q.useEffect(() => () => s.current?.abort(), []), q.useEffect(() => o(null), [t.mode]);
  const l = t.mode === `link`;
  const u = Z(t.url);
  const d = ig(t);
  const f = !l || !!d?.type;
  const p = e => {
    n({ readFits: e, selectedIndex: null }),
      setTimeout(
        () =>
          (function (e) {
            e?.scrollIntoView({ behavior: ae() ? `auto` : `smooth`, block: `nearest` });
          })(c.current),
        60,
      );
  };
  const m = async (r = {}) => {
    const a = { ...t, ...r };
    const c = rg(a);
    if (c) {
      o({ text: c });
      return;
    }
    s.current?.abort();
    const l = new AbortController();
    (s.current = l), o(null), n({ ...r, readFits: null });
    try {
      const t = await tg(a, { state: e, signal: l.signal, onProgress: i, onChange: n });
      typeof t == `string` ? o({ text: t }) : p(t);
    } catch (e) {
      ng(e) || o({ text: e.message, code: e.code });
    } finally {
      s.current === l && i(``);
    }
  };
  return {
    draft: t,
    change: n,
    check: m,
    changeType: r => {
      const i = !f || x[r].slot !== x[t.type].slot;
      const a = cf(e, r);
      const o = {
        type: r,
        typedFits: {},
        readFits: null,
        selectedIndex: null,
        ...(i && { sizes: tc(a, d?.sizes ?? []).join(`, `) }),
        ...(d && { page: { ...d, type: r } }),
      };
      d ? m(o) : n(o);
    },
    url: u,
    page: d,
    isTypeKnown: f,
    progress: r,
    error: a,
    resultRef: c,
  };
}
function og() {
  const { s: e } = A();
  const t = ag();
  const { draft: n, page: r } = t;
  const i = np(n, e);
  const a = i?.selected;
  const o = r ? n.name.trim() : ``;
  const s = q.useMemo(
    () => ah({ type: n.type, name: o, size: a?.size ?? ``, fit: a?.fit, about: r?.about?.item }),
    [n.type, o, a?.size, a?.fit, r?.about],
  );
  return J.jsxs(`section`, {
    'aria-label': `Check`,
    className: `scroll-mt-20`,
    children: [
      J.jsx(V, {
        title: `Check`,
        children: J.jsx(ri, {
          label: `What to check`,
          value: n.mode === `link` ? `link` : `chart`,
          onChange: e => t.change({ mode: e }),
          options: [
            [`link`, `Shop link`],
            [`chart`, `Size chart`],
          ],
        }),
      }),
      J.jsxs(`div`, {
        className: `grid gap-6`,
        children: [
          J.jsx(dp, { check: t }),
          r && J.jsx(dm, { page: r, name: o, url: t.url, size: a?.size }),
          J.jsx(`div`, {
            ref: t.resultRef,
            className: `grid gap-6 empty:hidden`,
            'aria-live': `polite`,
            children: i && J.jsx(sm, { check: t, verdict: i, product: s, name: o }),
          }),
          r?.about?.item.hex && t.isTypeKnown && J.jsx(ch, { product: s }),
        ],
      }),
    ],
  });
}
function sg() {
  return J.jsxs(`div`, {
    className: `grid gap-12`,
    children: [
      J.jsxs(`div`, {
        className: `grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16`,
        children: [
          J.jsx(og, {}),
          J.jsxs(`div`, { className: `grid gap-10`, children: [J.jsx(rd, {}), J.jsx(ef, {})] }),
        ],
      }),
      J.jsx(tu, {}),
      J.jsx(rf, {}),
    ],
  });
}
var cg = q.memo(function ({
  item: e,
  line: t,
  isPicking: n,
  isOn: r,
  isFaded: i,
  isEager: a,
  onTap: o,
}) {
  return J.jsxs(`button`, {
    type: `button`,
    'data-id': e.id,
    'aria-pressed': r,
    onClick: t => o(e, t.shiftKey),
    className: `group press-picture -m-1 block self-start p-1 text-left [content-visibility:auto] [contain-intrinsic-size:auto_220px]`,
    children: [
      J.jsxs(`span`, {
        ...ut(e.id),
        className: O(
          `relative mb-2 grid aspect-[8/9] place-items-center bg-tile`,
          r && !n && `outline-2 outline-offset-1 outline-foreground`,
        ),
        children: [
          J.jsx(H, {
            item: e,
            width: 480,
            alt: ``,
            isEager: a,
            isTile: !0,
            className: O(`transition-opacity duration-300`, i && `opacity-40`),
          }),
          n && J.jsx(oa, { isOn: r }),
        ],
      }),
      J.jsx(`span`, { className: `block truncate text-sm`, children: e.name }),
      J.jsx(`span`, {
        className: `block min-h-5 truncate text-[13px] text-muted-foreground`,
        children: t,
      }),
    ],
  });
});
var lg = { query: ``, kind: ``, statuses: [], colours: [], sort: `type` };
var ug = [
  [`ready`, `Clean`],
  [`wash`, `Laundry`],
  [`home`, `At home`],
  [`away`, `Away`],
  [`unworn`, `Not worn in 6 months`],
  [`nofit`, `Does not fit`],
];
var dg = [
  [`type`, `Kind`],
  [`new`, `Newest`],
  [`most`, `Most worn`],
  [`least`, `Least worn`],
  [`cost`, `Cost per wear`],
];
var e_ = (e, t) => (e.includes(t) ? e.filter(e => e !== t) : [...e, t]);
var t_ = 180 * c;
var n_ = Object.keys(x);
var r_ = (e, t) => ne(e, t.now, t.settings).k;
var i_ = {
  ready: (e, t) => r_(e, t) === `ready`,
  wash: ca,
  home: e => !!e.home,
  away: (e, t) => r_(e, t) === `away`,
  unworn: function (e, t) {
    const n = e.last ?? e.bought ?? e.created;
    return !e.home && n < t.now - t_;
  },
  nofit: function (e, t) {
    if (!ai(e)) {
      return !1;
    }
    const n = li(e, t.settings.body, ii(t, e));
    return n.k === `bad` || (n.k === `warn` && n.by === `body`);
  },
};
function a_(e) {
  const t = e.code ?? ``;
  return [
    e.name,
    e.brand,
    e.colour,
    K(e.hex),
    tn(e).label,
    lt[S(e)],
    e.comp.map(e => e.fibre).join(` `),
    e.tags.join(` `),
    t,
    t.replace(/\W/g, ``),
    e.store ?? ``,
    e.pattern === `plain` ? `` : e.pattern,
    e.size,
  ]
    .join(` `)
    .toLowerCase();
}
function o_(e, t, n) {
  const r = t.query.split(/\s+/).filter(Boolean);
  return e.items.filter(
    i =>
      r.every(e => n.get(i.id).includes(e)) &&
      t.statuses.every(t => i_[t](i, e)) &&
      (!t.colours.length || t.colours.includes(K(i.hex))),
  );
}
var s_ = e => Math.round(e * 100) / 100;
function c_(e, t) {
  const n = a(e);
  if (n === void 0) {
    return 1 / 0;
  }
  const { currency: r } = t.settings;
  return ei(s_(n), e.currency ?? r, r, t.rates) ?? n;
}
var l_ = (e, t) =>
  W.indexOf(S(e)) - W.indexOf(S(t)) ||
  n_.indexOf(e.type) - n_.indexOf(t.type) ||
  rt(t.hex).l - rt(e.hex).l ||
  e.created - t.created;
function u_(e, t, n) {
  if (t === `type`) {
    return [...e].sort(l_);
  }
  const r = { new: e => -e.created, most: e => -e.total, least: e => e.total, cost: e => c_(e, n) }[
    t
  ];
  return [...e].sort((e, t) => r(e) - r(t) || e.name.localeCompare(t.name));
}
function d_(e, t, n) {
  if (t === `cost`) {
    const t = a(e);
    return t === void 0 ? `` : `${ur(n, s_(t), e.currency)} per wear`;
  }
  return t === `new` ? _(h(e.created)) : r_(e, n) === `ready` ? ee(e, n) : tt(e, n.settings);
}
var e1 = ({ name: e, hex: t, isOn: n, onClick: r }) =>
  J.jsx(`button`, {
    type: `button`,
    'aria-label': e,
    title: e,
    'aria-pressed': n,
    onClick: r,
    className: `group grid size-11 place-items-center pointer-fine:size-9`,
    children: J.jsx(`span`, {
      className: `size-7 rounded-full border border-input outline-offset-2 outline-foreground group-aria-pressed:outline-2`,
      style: { background: t },
    }),
  });
var t1 = ({ label: e, children: t }) =>
  J.jsx(`div`, { className: `flex flex-wrap gap-2`, role: `group`, 'aria-label': e, children: t });
var n1 = ({ view: e, change: t, colours: n }) =>
  J.jsxs(`div`, {
    role: `region`,
    'aria-label': `Filters`,
    className: `mb-4 flex flex-wrap items-center gap-x-6 gap-y-2`,
    children: [
      J.jsxs(t1, {
        label: `Status`,
        children: [
          J.jsx(G, {
            isOn: !e.statuses.length,
            onClick: () => t({ statuses: [] }),
            children: `All`,
          }),
          ug.map(([n, r]) =>
            J.jsx(
              G,
              {
                isOn: e.statuses.includes(n),
                onClick: () => t({ statuses: e_(e.statuses, n) }),
                children: r,
              },
              n,
            ),
          ),
        ],
      }),
      J.jsx(`div`, {
        className: `-mx-1 flex flex-wrap`,
        role: `group`,
        'aria-label': `Colour`,
        children: sa
          .filter(([e]) => n.has(e))
          .map(([n, r]) =>
            J.jsx(
              e1,
              {
                name: _(n),
                hex: r,
                isOn: e.colours.includes(n),
                onClick: () => t({ colours: e_(e.colours, n) }),
              },
              n,
            ),
          ),
      }),
      J.jsx(t1, {
        label: `Sort`,
        children: dg.map(([n, r]) =>
          J.jsx(G, { isOn: e.sort === n, onClick: () => t({ sort: n }), children: r }, n),
        ),
      }),
    ],
  });
var r1 = `h-11 shrink-0 font-normal pointer-fine:h-9`;
var i1 = ({ view: e, change: t, hasFocus: n }) =>
  J.jsx(ia, {
    className: `min-w-0 flex-1`,
    inputClassName: `h-11 pl-10`,
    hasFocus: n,
    value: e.query,
    onChange: e => t({ query: e }),
  });
function a1({ view: e, isOpen: t, onClick: n }) {
  const r = e.statuses.length + e.colours.length;
  return J.jsxs(E, {
    variant: t ? `default` : `outline`,
    className: r1,
    'aria-expanded': t,
    onClick: n,
    children: [`Filter`, r > 0 && ` (${r})`],
  });
}
function o1({ view: e, change: t }) {
  const n = e.statuses.includes(`ready`);
  return J.jsx(E, {
    variant: n ? `default` : `outline`,
    className: r1,
    'aria-pressed': n,
    onClick: () => t({ statuses: e_(e.statuses, `ready`) }),
    children: `Clean`,
  });
}
var s1 = ({ kind: e, isOn: t, onClick: n }) =>
  J.jsx(`button`, {
    type: `button`,
    'aria-pressed': t,
    onClick: n,
    className: `h-11 min-w-11 shrink-0 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 aria-pressed:bg-accent aria-pressed:text-foreground pointer-fine:h-9`,
    children: e ? aa[e] : `All`,
  });
function c1({
  view: e,
  change: t,
  hasFocus: n,
  isWide: r,
  kinds: i,
  isFiltering: a,
  onFilter: o,
  isPicking: s,
  onSelect: c,
}) {
  const l = J.jsx(a1, { view: e, isOpen: a, onClick: o });
  return J.jsxs(J.Fragment, {
    children: [
      !r &&
        J.jsxs(`div`, {
          className: `mb-2 flex gap-2`,
          children: [J.jsx(i1, { view: e, change: t, hasFocus: n }), l],
        }),
      J.jsxs(`div`, {
        className: `flex min-h-14 items-center gap-2`,
        children: [
          J.jsx(`div`, {
            className: `-ml-4 flex flex-1 overflow-x-auto pl-4 [scrollbar-width:none] lg:ml-0 lg:pl-0`,
            role: `group`,
            'aria-label': `Kind`,
            children: [``, ...i].map(n =>
              J.jsx(s1, { kind: n, isOn: e.kind === n, onClick: () => t({ kind: n }) }, n),
            ),
          }),
          r && J.jsxs(J.Fragment, { children: [l, J.jsx(o1, { view: e, change: t })] }),
          J.jsx(E, {
            variant: `outline`,
            className: r1,
            'aria-pressed': s,
            onClick: c,
            children: s ? `Cancel` : `Select`,
          }),
        ],
      }),
    ],
  });
}
var l1 = ({ actions: e, isDisabled: t }) =>
  J.jsxs(ar, {
    children: [
      J.jsx(er, {
        asChild: !0,
        children: J.jsx(E, {
          variant: `ghost`,
          size: `icon`,
          'aria-label': `More`,
          title: `More`,
          disabled: t,
          children: J.jsx(j, { name: `more` }),
        }),
      }),
      J.jsx(nr, {
        align: `end`,
        children: e.map(({ icon: e, label: t, isPossible: n, run: r }) =>
          J.jsxs(
            M,
            {
              disabled: !n,
              variant: e === `trash` ? `destructive` : `default`,
              className: `min-h-11 pointer-fine:min-h-9`,
              onSelect: r,
              children: [J.jsx(j, { name: e, size: 18 }), t],
            },
            t,
          ),
        ),
      }),
    ],
  });
function u1({ isWide: e, count: t, isAll: n, onAll: r, mainActions: i, moreActions: a }) {
  const o = q.useRef(null);
  return (
    s(o, (t, n) => (e ? null : ot(t, n))),
    J.jsxs(`div`, {
      ref: o,
      id: e ? void 0 : `dock`,
      role: `region`,
      'aria-label': `Selected`,
      className: e
        ? O(dn, `grid gap-3`)
        : `fixed inset-x-0 bottom-0 z-30 grid animate-sheet gap-1 border-t bg-background px-4 pt-1 pb-[calc(.75rem+env(safe-area-inset-bottom,0px))]`,
      children: [
        J.jsxs(`div`, {
          className: `flex min-h-11 items-center justify-between gap-3`,
          children: [
            J.jsxs(`h2`, {
              className: `text-base font-medium`,
              'aria-live': `polite`,
              children: [t, ` selected`],
            }),
            J.jsx(E, {
              variant: `link`,
              className: `px-0`,
              onClick: r,
              children: n && t ? `None` : `All`,
            }),
          ],
        }),
        J.jsxs(`div`, {
          className: `flex gap-2`,
          children: [
            i.map(({ icon: e, label: t, isPossible: n, run: r }, i) =>
              J.jsxs(
                E,
                {
                  variant: i ? `outline` : `default`,
                  className: `flex-1`,
                  disabled: !n,
                  onClick: r,
                  children: [J.jsx(j, { name: e, size: 18 }), t],
                },
                t,
              ),
            ),
            J.jsx(l1, { actions: a, isDisabled: !t }),
          ],
        }),
      ],
    })
  );
}
var d1 = 40;
function e0({ chosen: e, close: t, onChange: n }) {
  const { s: r } = A();
  const [a, o] = q.useState(``);
  const s = [...new Set(r.items.flatMap(e => e.tags))].sort();
  const c = e => {
    const t = e.trim().slice(0, d1);
    t && n({ tag: t }, `Tagged`);
  };
  return J.jsxs(i, {
    title: `Tag`,
    close: t,
    children: [
      J.jsxs(`form`, {
        className: `flex gap-2`,
        onSubmit: e => {
          e.preventDefault(), c(a);
        },
        children: [
          J.jsx(g, {
            autoFocus: !0,
            'aria-label': `Tag`,
            autoCapitalize: `none`,
            maxLength: d1,
            className: `h-11 flex-1 pointer-fine:h-10`,
            value: a,
            onChange: e => o(e.target.value),
            placeholder: `holiday`,
          }),
          J.jsx(E, { disabled: !a.trim(), children: `Add` }),
        ],
      }),
      s.length > 0 &&
        J.jsx(`div`, {
          className: `flex flex-wrap gap-2`,
          children: s.map(t => {
            const r = e.every(e => e.tags.includes(t));
            return J.jsx(
              G,
              {
                isOn: r,
                label: r ? `Remove ${t}` : `Add ${t}`,
                onClick: () => (r ? n({ untag: t }, `Tag removed`) : c(t)),
                children: t,
              },
              t,
            );
          }),
        }),
    ],
  });
}
var t0 = e => e.status === `basket` || e.status === `washing`;
var n0 = e => e.status === `away` || e.status === `repair`;
var r0 = e => e.map(e => e.id);
function i0(e, t, n) {
  const { act: r } = A();
  const i = r0(e);
  const a = e.length > 0;
  const o = async (e, n, i) => {
    (await r(`POST`, e, n, i)) && t();
  };
  const s = (e, t) => o(`/api/items/bulk`, { ids: i, ...e }, t);
  const c = a && e.every(e => !!e.home);
  const l = a && e.every(n0);
  const u = l ? `Back` : `Away`;
  const d = e.filter(e => t0(e) || e.wears > 0);
  const f = e.filter(e => !t0(e));
  return {
    mainActions: [
      {
        icon: `basket`,
        label: `Laundry`,
        isPossible: f.length > 0,
        run: () =>
          o(`/api/laundry/basket`, { ids: r0(f), on: !0 }, `${D(f.length, `item`)} in laundry`),
      },
      {
        icon: `ok`,
        label: `Clean`,
        isPossible: d.length > 0,
        run: () => o(`/api/laundry/dry`, { ids: r0(d) }, `${D(d.length, `item`)} clean`),
      },
    ],
    moreActions: [
      {
        icon: `home`,
        label: c ? `Not home` : `At home`,
        isPossible: a,
        run: () => s({ set: { home: !c } }, `Saved`),
      },
      {
        icon: `out`,
        label: u,
        isPossible: a,
        run: () => s({ set: { status: l ? `ready` : `away` } }, u),
      },
      { icon: `tag`, label: `Tag`, isPossible: a, run: n },
      {
        icon: `trash`,
        label: `Delete`,
        isPossible: a,
        run: () => s({ remove: !0 }, `${D(i.length, `item`)} deleted`),
      },
    ],
    changeTag: (e, t) => s(e, t),
  };
}
function a0(e) {
  const { s: t } = A();
  const { items: n } = t;
  const { kind: r, statuses: i, colours: a, sort: o } = e;
  const s = q.useDeferredValue(e.query.trim().toLowerCase());
  const c = q.useMemo(() => new Map(n.map(e => [e.id, a_(e)])), [n]);
  const l = q.useMemo(
    () => o_(t, { query: s, statuses: i, colours: a }, c),
    [n, c, s, i, a, t.now, t.settings],
  );
  return {
    shown: q.useMemo(() => u_(r ? l.filter(e => S(e) === r) : l, o, t), [l, r, o]),
    kindsOwned: q.useMemo(() => W.filter(e => n.some(t => S(t) === e)), [n]),
    coloursOwned: q.useMemo(() => new Set(n.map(e => K(e.hex))), [n]),
  };
}
var $ = null;
var o0 = () => $;
var s0 = [`touchstart`, `wheel`, `keydown`];
var c0 = 12;
var l0 = 90;
var u0 = e => document.querySelector(`[data-id="${CSS.escape(e)}"]`);
function d0({ id: e, top: t }) {
  let n = 0;
  let r = 0;
  let i = 0;
  const a = () => {
    cancelAnimationFrame(n);
    for (const e of s0) {
      removeEventListener(e, a);
    }
  };
  const o = () => {
    const s = u0(e);
    const c = s ? s.getBoundingClientRect().top - t : 0;
    Math.abs(c) > 1 ? (scrollBy({ top: c, behavior: `instant` }), (i = 0)) : i++,
      r++,
      i < c0 && r < l0 ? (n = requestAnimationFrame(o)) : a();
  };
  o();
  for (const e of s0) {
    addEventListener(e, a, { passive: !0 });
  }
  return a;
}
function ev(e, t) {
  const n = q.useRef($);
  q.useEffect(() => {
    if ((($ = null), n.current?.id)) {
      return d0(n.current);
    }
  }, []);
  const r = q.useRef({ view: e, id: t });
  (r.current = { view: e, id: t }),
    q.useEffect(() => {
      const e = e => {
        if (e.target.closest?.(`a[href^="#item-"]`)) {
          const { id: e } = r.current;
          $ = { ...r.current, top: u0(e)?.getBoundingClientRect().top ?? 0 };
        }
      };
      return (
        addEventListener(`click`, e, !0),
        () => {
          removeEventListener(`click`, e, !0),
            /^#(item-|add)/.test(location.hash)
              ? ($ ??= { view: r.current.view, id: ``, top: 0 })
              : ($ = null);
        }
      );
    }, []);
}
var tv = `[role=dialog],[role=menu],[role=listbox]`;
function nv(e, t) {
  q.useEffect(() => {
    if (!e) {
      return;
    }
    const n = e => {
      e.key === `Escape` && !document.querySelector(tv) && t();
    };
    return (addEventListener(`keydown`, n), () => removeEventListener(`keydown`, n));
  }, [e]);
}
function rv(e, t) {
  const [n, r] = q.useState(!1);
  const [i, a] = q.useState(new Set());
  const o = q.useRef(null);
  const s = q.useRef({ items: e, isPicking: n });
  s.current = { items: e, isPicking: n };
  const c = () => {
    r(!1), a(new Set()), (o.current = null);
  };
  return (
    nv(n, c),
    {
      isPicking: n,
      selected: i,
      setSelected: a,
      start: () => r(!0),
      stop: c,
      tap: q.useCallback((e, n) => {
        if (!s.current.isPicking) {
          t(e.id);
          return;
        }
        const r = o.current;
        (o.current = e.id),
          a(t => {
            const i = s.current.items;
            const a = i.findIndex(e => e.id === r);
            const o = i.findIndex(t => t.id === e.id);
            return n && a >= 0
              ? (function (e, t) {
                  return new Set([...e, ...t.map(e => e.id)]);
                })(t, i.slice(Math.min(a, o), Math.max(a, o) + 1))
              : (function (e, t) {
                  const n = new Set(e);
                  return (n.delete(t) || n.add(t), n);
                })(t, e.id);
          });
      }, []),
    }
  );
}
var iv = 12;
function av({ items: e, view: t, isWide: n, isPicking: r, isOn: i, onTap: a }) {
  const { s: o } = A();
  const s = new Set(ua(e, o));
  const c = le();
  return J.jsx(`div`, {
    ref: c,
    className: O(
      `grid gap-x-2 gap-y-4`,
      n ? `grid-cols-4 xl:grid-cols-6` : `grid-cols-3 sm:grid-cols-5`,
      r && !n && `pb-32`,
    ),
    children: e.map((e, n) =>
      J.jsx(
        cg,
        {
          item: e,
          line: d_(e, t.sort, o),
          isPicking: r,
          isOn: i(e),
          isFaded: s.has(e),
          onTap: a,
          isEager: n < iv,
        },
        e.id,
      ),
    ),
  });
}
var ov = () =>
  J.jsx(N, {
    title: `No clothes yet`,
    drawing: `empty`,
    children: J.jsx(E, {
      asChild: !0,
      children: J.jsxs(`a`, {
        href: `#add`,
        children: [J.jsx(j, { name: `plus` }), `Add clothes`],
      }),
    }),
  });
function sv({ view: e, change: t, isSearching: n }) {
  const { items: r } = A().s;
  const i = w();
  const [a, o] = q.useState(() => (i && o0()?.id) || ``);
  const [s, c] = q.useState(!1);
  const [l, u] = q.useState(!1);
  const { shown: d, kindsOwned: f, coloursOwned: p } = a0(e);
  ev(e, a);
  const { isPicking: m, selected: ee, setSelected: te, start: ne, stop: h, tap: re } = rv(d, o);
  const g = r.filter(e => ee.has(e.id));
  const { mainActions: _, moreActions: ie, changeTag: v } = i0(g, h, () => u(!0));
  if (!r.length) {
    return J.jsx(ov, {});
  }
  const y = r.find(e => e.id === a) ?? (i ? d[0] : void 0);
  const ae = g.length === d.length;
  return J.jsxs(J.Fragment, {
    children: [
      J.jsxs(`div`, {
        className: `col-start-1 min-w-0`,
        children: [
          J.jsx(c1, {
            view: e,
            change: t,
            hasFocus: n,
            isWide: i,
            kinds: f,
            isFiltering: s,
            onFilter: () => c(!s),
            isPicking: m,
            onSelect: m ? h : ne,
          }),
          J.jsx(st, { children: s && J.jsx(n1, { view: e, change: t, colours: p }) }),
          J.jsx(`span`, { className: `sr-only`, role: `status`, children: D(d.length, `item`) }),
          d.length > 0
            ? J.jsx(av, {
                items: d,
                view: e,
                isWide: i,
                isPicking: m,
                isOn: e => (m ? ee.has(e.id) : i && e === y),
                onTap: re,
              })
            : J.jsx(N, {
                title: `No results`,
                drawing: `searched`,
                children: J.jsx(E, {
                  variant: `outline`,
                  onClick: () => t({ ...lg, sort: e.sort }),
                  children: `Clear filters`,
                }),
              }),
        ],
      }),
      m &&
        J.jsx(u1, {
          isWide: i,
          count: g.length,
          isAll: ae,
          onAll: () => te(new Set(ae ? [] : d.map(e => e.id))),
          mainActions: _,
          moreActions: ie,
        }),
      !m &&
        y &&
        J.jsx(`div`, {
          className: i
            ? `sticky top-16 col-start-2 row-start-1 row-span-2 -my-1 max-h-[calc(100dvh-4rem)] -mr-3 overflow-y-auto py-1 pr-3 [scrollbar-width:none]`
            : ``,
          children: J.jsx(dr, { item: y, close: () => o(``) }, y.id),
        }),
      l &&
        J.jsx(e0, {
          chosen: g,
          close: () => u(!1),
          onChange: (e, t) => {
            u(!1), v(e, t);
          },
        }),
    ],
  });
}
var cv = [`outer`, `mid`, `top`];
var lv = [73, 62, 26];
var uv = [6, 61, 25];
var dv = {
  1: [[12, 3, 48]],
  2: [
    [3, 3, 45],
    [46, 1, 40],
  ],
  3: [
    [1, 3, 42],
    [34, 2, 37],
    [65, 1, 34],
  ],
};
function ey(e) {
  var t;
  const n = {
    ...(e.full
      ? ((t = { full: e.outer || e.mid ? [36, 8, 48] : [26, 5, 58] }),
        e.outer && (t.outer = [1, 3, 42]),
        e.mid && (t.mid = e.outer ? [68, 2, 31] : [2, 4, 40]),
        t)
      : (function (e) {
          const t = cv.filter(t => e[t]);
          const n = {};
          return (
            t.forEach((e, r) => {
              n[e] = dv[t.length][r];
            }),
            (n.bottom = t.length === 1 ? [50, 33, 43] : [37, 45, 38]),
            n
          );
        })(e)),
    shoes: lv,
    extra: uv,
  };
  return Object.entries(n).flatMap(([t, [n, r, i]]) => {
    const a = e[t];
    const o = { left: `${n}%`, top: `${r}%`, width: `${i}%` };
    return a ? [{ slot: t, item: a, style: o }] : [];
  });
}
function ty({ outfit: e, onPick: t, pictureWidth: n = 480 }) {
  return J.jsx(`div`, {
    className: `absolute inset-0 [container-type:size]`,
    children: J.jsx(`div`, {
      className: `absolute inset-0 m-auto aspect-[1.05] w-[min(100cqw,105cqh)] [&>*]:absolute [&>*]:block [&_img]:aspect-[5/6] [&_img]:w-full [&_img]:object-contain`,
      children: ey(e).map(({ slot: e, item: r, style: i }) =>
        t
          ? J.jsx(
              `button`,
              {
                type: `button`,
                style: i,
                onClick: () => t(e, r),
                'aria-label': `Change the ${r.name}`,
                children: J.jsx(H, { item: r, width: n, alt: ``, isEager: !0 }),
              },
              e,
            )
          : J.jsx(`span`, { style: i, children: J.jsx(H, { item: r, width: n, isEager: !0 }) }, e),
      ),
    }),
  });
}
function ny({ board: e, openId: t, onOpen: n }) {
  const { s: r } = A();
  const { items: i, settings: a, now: o } = r;
  const s = q.useMemo(() => ct(e.looks, { items: i, settings: a, now: o }), [e.looks, i, a, o]);
  const c = ({ id: e }) => {
    const { have: t, of: n } = s.get(e);
    return t === n ? `All ready` : `${t} of ${n} ready`;
  };
  return J.jsxs(`section`, {
    'aria-label': `Looks from Pinterest`,
    children: [
      J.jsx(V, { title: `From Pinterest`, note: e.name }),
      J.jsx(P, {
        className: `grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3 xl:grid-cols-4`,
        children: e.looks.map(e =>
          J.jsx(
            `li`,
            {
              children: J.jsxs(`button`, {
                type: `button`,
                'aria-pressed': e.id === t,
                onClick: () => n(e.id),
                className: `group block w-full press-picture text-left`,
                children: [
                  J.jsx(`span`, {
                    className: `mb-2 block aspect-[4/5] overflow-hidden bg-tile outline-offset-2 outline-foreground group-aria-pressed:outline-2`,
                    children: J.jsx(ti, { look: e }),
                  }),
                  J.jsx(`span`, {
                    className: `block text-[13px] text-muted-foreground`,
                    children: c(e),
                  }),
                ],
              }),
            },
            e.id,
          ),
        ),
      }),
    ],
  });
}
function ry(e, { matches: t, added: n }) {
  if (n.includes(e)) {
    return `Added`;
  }
  const r = t.find(t => t.item === e);
  return r?.inLaundry
    ? `${r.inLaundry.name} in laundry`
    : r?.isStandIn
      ? `Instead of ${de(r.wanted).toLowerCase()}`
      : ``;
}
function iy({ look: e, close: t }) {
  const { s: n } = A();
  const r = q.useMemo(() => y(e, n), [e, n]);
  const i = r.matches.filter(e => !e.item);
  return J.jsxs(ln, {
    title: `Wear this look`,
    close: t,
    children: [
      J.jsxs(`div`, {
        className: `grid grid-cols-2 gap-2`,
        children: [
          J.jsx(`span`, {
            className: `block aspect-[4/5] overflow-hidden bg-tile`,
            children: J.jsx(ti, { look: e }),
          }),
          r.items.length > 0 &&
            J.jsx(`span`, {
              className: `relative block aspect-[4/5] bg-tile`,
              'aria-hidden': `true`,
              children: J.jsx(ty, { outfit: nn(r.items), pictureWidth: 320 }),
            }),
        ],
      }),
      r.items.length > 0 &&
        J.jsxs(J.Fragment, {
          children: [
            J.jsx(ro, { look: { items: r.items, occ: e.style }, missing: [], close: t }),
            J.jsx(to, { items: r.items, describe: e => ry(e, r), hasNotesBelow: !0 }),
          ],
        }),
      i.length > 0 && J.jsx(ay, { look: e, missing: i }),
    ],
  });
}
function ay({ look: e, missing: t }) {
  return J.jsxs(`section`, {
    'aria-label': `Not in your clean clothes`,
    children: [
      J.jsx(`h3`, { className: `mb-2 text-sm font-medium`, children: `Missing` }),
      J.jsx(`ul`, {
        className: `divide-y border-y`,
        children: t.map(({ wanted: t, inLaundry: n }) =>
          J.jsx(oy, { look: e, piece: t, note: n && `${n.name} in laundry` }, t.type),
        ),
      }),
    ],
  });
}
function oy({ look: e, piece: t, note: n }) {
  const { s: r, act: i } = A();
  const a = de(t);
  const o = r.notices.some(e => e.key === `deals:running`);
  return J.jsxs(`li`, {
    className: `flex min-h-14 items-center gap-3 text-sm`,
    children: [
      J.jsx(`span`, {
        'aria-hidden': `true`,
        className: `size-6 shrink-0 rounded-full border`,
        style: { background: t.hex },
      }),
      J.jsxs(`span`, {
        className: `min-w-0 flex-1`,
        children: [
          a,
          n && J.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: n }),
        ],
      }),
      !n &&
        b(r, `search`) &&
        J.jsxs(E, {
          variant: `outline`,
          size: `sm`,
          'aria-label': `Find ${a.toLowerCase()}`,
          disabled: o,
          onClick: async () => {
            (await i(`POST`, `/api/deals/run`, { only: `look-${e.id}-${t.type}` })) &&
              T(`wardrobe-wanted`);
          },
          children: [J.jsx(j, { name: `search`, size: 16 }), `Find`],
        }),
    ],
  });
}
var sy = 5;
function cy({ outfit: e, items: t, isOpen: n, onOpen: r }) {
  const { s: i } = A();
  return J.jsxs(`button`, {
    type: `button`,
    'aria-pressed': n,
    onClick: r,
    className: `group w-full press-picture text-left`,
    children: [
      J.jsx(`span`, {
        'aria-hidden': `true`,
        className: `relative mb-2.5 block aspect-square bg-tile outline-offset-2 outline-foreground group-aria-pressed:outline-2`,
        children: J.jsx(ty, { outfit: nn(t), pictureWidth: 320 }),
      }),
      J.jsx(`span`, { className: `block truncate text-[15px]`, children: e.name }),
      J.jsx(`span`, {
        className: `block truncate text-sm text-muted-foreground`,
        children: da(t, i),
      }),
    ],
  });
}
function ly({ outfit: e, items: t, onOpen: n }) {
  const { s: r } = A();
  const i = an(nn(t));
  const a = ua(i, r);
  return J.jsxs(`button`, {
    type: `button`,
    onClick: n,
    className: `w-full press-row py-4 text-left`,
    children: [
      J.jsxs(`span`, {
        className: `mb-2 flex items-baseline justify-between gap-3`,
        children: [
          J.jsx(`span`, { className: `truncate text-[15px] font-medium`, children: e.name }),
          J.jsx(`span`, {
            className: `shrink-0 text-[13px] text-muted-foreground`,
            children: da(i, r),
          }),
        ],
      }),
      J.jsx(`span`, {
        className: `grid grid-cols-5 gap-1 sm:grid-cols-8`,
        children: i.slice(0, sy).map(e =>
          J.jsx(
            `span`,
            {
              className: `block aspect-[5/6] bg-tile p-1`,
              children: J.jsx(eo, { item: e, width: 240, isFaded: a.includes(e) }),
            },
            e.id,
          ),
        ),
      }),
    ],
  });
}
var uy = () =>
  J.jsx(N, {
    title: `No saved outfits`,
    drawing: `hangers`,
    children: J.jsx(E, {
      asChild: !0,
      children: J.jsxs(`a`, { href: `#today`, children: [J.jsx(j, { name: `today` }), `Today`] }),
    }),
  });
function dy() {
  const { s: e, byId: t } = A();
  const { outfits: n, board: r } = e;
  const i = w();
  const [a, o] = q.useState(``);
  const s = r?.looks ?? [];
  if (!n.length && !s.length) {
    return J.jsx(uy, {});
  }
  const c = e => e.ids.flatMap(e => t(e) ?? []);
  const l = i ? (n[0] ?? s[0]).id : ``;
  const u = [...n, ...s].some(({ id: e }) => e === a) ? a : l;
  const d = n.find(({ id: e }) => e === u);
  const f = s.find(({ id: e }) => e === u);
  const p = d && c(d);
  const m = () => o(``);
  return J.jsxs(J.Fragment, {
    children: [
      J.jsxs(`div`, {
        children: [
          n.length > 0 &&
            J.jsx(P, {
              className: i ? `mt-4 grid grid-cols-2 gap-x-2 gap-y-6 xl:grid-cols-3` : `divide-y`,
              children: n.map(e => {
                const t = { outfit: e, items: c(e), onOpen: () => o(e.id) };
                return J.jsx(
                  `li`,
                  { children: i ? J.jsx(cy, { ...t, isOpen: e === d }) : J.jsx(ly, { ...t }) },
                  e.id,
                );
              }),
            }),
          r &&
            s.length > 0 &&
            J.jsx(`div`, {
              className: n.length ? `mt-10` : `mt-2`,
              children: J.jsx(ny, { board: r, openId: u, onOpen: o }),
            }),
        ],
      }),
      (d || f) &&
        J.jsxs(`div`, {
          className: i
            ? `sticky top-16 col-start-2 row-start-1 row-span-2 -my-1 max-h-[calc(100dvh-4rem)] -mr-3 overflow-y-auto py-1 pr-3 [scrollbar-width:none]`
            : ``,
          children: [
            d &&
              p &&
              J.jsx(
                no,
                { look: { items: p, occ: la(p), saved: d }, title: d.name, close: m, onDeleted: m },
                d.id,
              ),
            f && J.jsx(iy, { look: f, close: m }, f.id),
          ],
        }),
    ],
  });
}
var e2 = [
  [`clothes`, `Clothes`],
  [`outfits`, `Outfits`],
  [`wanted`, `Wanted`],
];
var t2 = `h-11 flex-none px-3 max-[359px]:px-2 text-[15px] font-normal bg-transparent! duration-200 data-[state=active]:text-background! after:hidden`;
var n2 = e => (e === `wanted` || e === `outfits` ? e : `clothes`);
var r2 = e => T(e === `clothes` ? `wardrobe` : `wardrobe-${e}`);
function i2({ hasCounts: e }) {
  const { s: t } = A();
  const n = {
    clothes: t.items.length,
    outfits: t.outfits.length,
    wanted: t.deals.filter(e => e.state === `saved`).length,
  };
  return J.jsxs(ac, {
    className: `relative isolate h-auto! shrink-0 gap-1 max-[359px]:gap-0 rounded-none bg-transparent p-0`,
    children: [
      e2.map(([t, r]) =>
        J.jsxs(
          oc,
          {
            value: t,
            className: t2,
            children: [
              r,
              e && n[t] > 0 && J.jsx(`span`, { className: `text-[13px]`, children: n[t] }),
            ],
          },
          t,
        ),
      ),
      J.jsx(on, { chosen: `[data-state=active]`, className: `rounded-md bg-foreground` }),
    ],
  });
}
function a2({ isWide: e }) {
  const { drafts: t } = A().s;
  const n = t.filter(e => e.state !== `working`).length;
  const r = J.jsxs(`a`, {
    href: `#add`,
    'aria-label': n ? `Add, ${n} to review` : `Add`,
    children: [
      J.jsx(j, { name: `plus` }),
      e && `Add`,
      n > 0 &&
        J.jsx(`span`, { className: `absolute top-2 right-2 size-1.5 rounded-full bg-destructive` }),
    ],
  });
  return e
    ? J.jsx(E, { asChild: !0, variant: `outline`, className: `relative ml-auto h-11`, children: r })
    : J.jsx(E, {
        asChild: !0,
        variant: `ghost`,
        size: `icon`,
        title: `Add`,
        className: `relative ml-auto shrink-0`,
        children: r,
      });
}
function o2({ id: e }) {
  const { items: t } = A().s;
  const [n, r] = q.useState(() => o0()?.view ?? lg);
  const i = w();
  const a = n2(e);
  const o = e === `search`;
  const s = e => r(t => ({ ...t, ...e }));
  return J.jsxs(cn, {
    children: [
      J.jsx(`h1`, { className: `sr-only`, children: `Wardrobe` }),
      J.jsxs(rc, {
        value: a,
        onValueChange: r2,
        className: i && a !== `wanted` ? un : `block`,
        children: [
          i
            ? J.jsxs(`div`, {
                className: `flex min-h-11 items-center gap-3`,
                children: [
                  J.jsx(i2, { hasCounts: !0 }),
                  a === `clothes` && t.length > 0 && J.jsx(i1, { view: n, change: s, hasFocus: o }),
                  J.jsx(a2, { isWide: !0 }),
                ],
              })
            : J.jsxs(dt, { children: [J.jsx(i2, { hasCounts: !1 }), J.jsx(a2, { isWide: !1 })] }),
          J.jsx(sc, {
            value: `clothes`,
            className: `contents`,
            children: J.jsx(sv, { view: n, change: s, isSearching: o }),
          }),
          J.jsx(sc, { value: `outfits`, className: `contents`, children: J.jsx(dy, {}) }),
          J.jsx(sc, { value: `wanted`, className: i ? `mt-6` : ``, children: J.jsx(sg, {}) }),
        ],
      }),
    ],
  });
}

export { o2 as WardrobeScreen };
