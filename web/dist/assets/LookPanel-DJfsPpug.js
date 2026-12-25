import { t as g } from './GarmentPicture-DW-3Njxq.js';
import {
  gi as a,
  pi as c,
  yt as d,
  fi as i,
  ut as l,
  _r as n,
  jr as o,
  bt as r,
  jt as s,
  Pt as t,
  wr as u,
} from './index-BPINVgin.js';
import { t as h, s as m, r as p } from './looks-DwMGs0o4.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { n as _, t as v } from './SaveOutfitButton-cGa6_xRt.js';
import { n as f } from './SidePanel-DtH3FYyM.js';

var y = e(a(), 1);
var b = i();
var x = ({ item: e, width: t, isFaded: n }) =>
  b.jsx(g, {
    item: e,
    width: t,
    alt: ``,
    className: c(`size-full object-contain [&.photo]:object-cover`, n && `opacity-40`),
  });
var S = `flex min-h-18 w-full items-center gap-3 py-1.5 text-left no-underline`;
function C({ item: e, note: t, isFaded: n, hasNoteBelow: r, onSwap: i }) {
  const a = b.jsxs(b.Fragment, {
    children: [
      b.jsx(`span`, {
        className: `block h-16 w-13 shrink-0 bg-tile p-0.5`,
        children: b.jsx(x, { item: e, width: 160, isFaded: n }),
      }),
      b.jsxs(`span`, {
        className: `min-w-0 flex-1 text-sm`,
        children: [
          b.jsx(`span`, { className: `block truncate`, children: e.name }),
          r &&
            t &&
            b.jsx(`span`, { className: `block text-[13px] text-muted-foreground`, children: t }),
        ],
      }),
      b.jsx(`span`, {
        className: `text-[13px] text-muted-foreground`,
        children: i ? `Swap` : !r && t,
      }),
    ],
  });
  return i
    ? b.jsx(`button`, {
        type: `button`,
        'aria-label': `Swap ${e.name}`,
        className: S,
        onClick: i,
        children: a,
      })
    : b.jsx(`a`, { href: d(e), className: S, children: a });
}
var w = ({ items: e, describe: t, isFaded: n, hasNotesBelow: r, onSwap: i }) =>
  b.jsx(`ul`, {
    className: `divide-y border-t`,
    children: m(e).map(e =>
      b.jsx(
        `li`,
        {
          children: b.jsx(C, {
            item: e,
            isFaded: !!n?.(e),
            note: t(e),
            hasNoteBelow: !!r || !!i,
            onSwap: i && (() => i(e)),
          }),
        },
        e.id,
      ),
    ),
  });
function T({ look: e, missing: t, onWorn: n }) {
  const { act: r } = l();
  return t.length
    ? t.some(e => e.status === `basket` || e.status === `washing`)
      ? b.jsx(o, {
          asChild: !0,
          children: b.jsxs(`a`, {
            href: `#laundry`,
            children: [b.jsx(u, { name: `washing`, size: 18 }), `See laundry`],
          }),
        })
      : null
    : b.jsxs(o, {
        onClick: async () => {
          const t = e.items.map(e => e.id);
          (await r(`POST`, `/api/wear`, { ids: t, occ: e.occ }, `Wearing`)) && n();
        },
        children: [b.jsx(u, { name: `ok` }), `Wear today`],
      });
}
function E({ saved: e, onRename: t, onDeleted: n }) {
  const { act: r } = l();
  return b.jsxs(b.Fragment, {
    children: [
      b.jsxs(o, {
        variant: `outline`,
        onClick: t,
        children: [b.jsx(u, { name: `edit`, size: 18 }), `Rename`],
      }),
      b.jsxs(o, {
        variant: `outline`,
        onClick: async () => {
          const t = `/api/outfits/${encodeURIComponent(e.id)}`;
          (await r(`DELETE`, t, void 0, `Deleted`)) && n?.();
        },
        children: [b.jsx(u, { name: `trash`, size: 18 }), `Delete`],
      }),
    ],
  });
}
function D({ look: e, missing: t, close: i, onDeleted: a }) {
  const { s } = l();
  const [c, d] = y.useState(!1);
  const { items: f, saved: p } = e;
  return b.jsxs(b.Fragment, {
    children: [
      b.jsxs(`div`, {
        className: `grid gap-2`,
        children: [
          b.jsx(T, { look: e, missing: t, onWorn: i }),
          b.jsxs(`div`, {
            className: `flex gap-2 *:flex-1`,
            children: [
              r(s, `tryon`) &&
                b.jsx(o, {
                  asChild: !0,
                  variant: `outline`,
                  children: b.jsxs(`a`, {
                    href: n(f),
                    children: [b.jsx(u, { name: `person`, size: 18 }), `Try on`],
                  }),
                }),
              p
                ? b.jsx(E, { saved: p, onRename: () => d(!0), onDeleted: a })
                : b.jsx(v, { items: f }),
            ],
          }),
        ],
      }),
      c && b.jsx(_, { items: f, saved: p, close: () => d(!1) }),
    ],
  });
}
function O({ look: e, close: n, onDeleted: r }) {
  const { s: i } = l();
  const { items: a } = e;
  const o = p(a, i);
  const c = e => o.includes(e);
  return b.jsxs(b.Fragment, {
    children: [
      b.jsx(`p`, { className: `-mt-3 text-sm text-muted-foreground`, children: h(a, i) }),
      b.jsx(D, { look: e, missing: o, close: n, onDeleted: r }),
      b.jsx(w, { items: a, isFaded: c, describe: e => (c(e) ? s(e, i.settings) : t(e, i)) }),
    ],
  });
}
var k = ({ look: e, title: t, back: n, close: r, onDeleted: i }) =>
  b.jsx(f, {
    title: t,
    back: n,
    close: r,
    children: b.jsx(O, { look: e, close: r, onDeleted: i }),
  });

export { D as t, k as r, O as n, w as i, x as a };
