import { o as C, c as S, t as T, s as w, a as x } from './BodyPhotos-Cd7IVVqf.js';
import { t as v } from './EmptyState-BZ37cTmB.js';
import { a as D, s as k, i as O } from './fitcheck-CpO9aEoR.js';
import { t as E } from './GarmentPicture-DW-3Njxq.js';
import {
  fi as a,
  gt as c,
  pi as d,
  s as f,
  yt as g,
  wr as h,
  f as i,
  jr as l,
  ut as m,
  bt as n,
  gi as o,
  ui as p,
  dr as r,
  gr as s,
  Zn as t,
  on as u,
} from './index-BPINVgin.js';
import { s as y } from './looks-DwMGs0o4.js';
import { t as _ } from './Page-DWNbRQQS.js';
import { t as b } from './PiecePicker-o9VKmuAR.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as L } from './SegmentedControl-9NDyjg3V.js';
import { r as ee } from './SidePanel-DtH3FYyM.js';
import { t as R } from './StateIcon-C67k4Bhm.js';
import {
  a as A,
  r as F,
  t as I,
  c as j,
  i as M,
  n as N,
  u as ne,
  o as P,
  s as te,
} from './TriedOn-NteJTv9l.js';
import { n as z } from './Verdict-B5hWVYhw.js';

var B = e(o(), 1);
var V = (e, { settings: t }) => t.sizes[e.type] || t.sizes[r(e)];
var H = e => e.trim().toUpperCase().replace(/\s/g, ``);
function U(e, t) {
  if (O(e)) {
    const n = k(e, t.settings.body, D(t, e));
    if (n.k !== `unknown`) {
      return { k: n.k, text: `${n.text}, measured` };
    }
  }
  const n = V(e, t);
  return e.size
    ? n
      ? H(n) === H(e.size)
        ? { k: `ok`, text: `${e.size}, your usual size` }
        : { k: `unknown`, text: `${e.size}, you usually wear ${n}` }
      : { k: `unknown`, text: `${e.size}, fit unknown` }
    : { k: `unknown`, text: `Fit unknown` };
}
var W = a();
var G = ({ isWide: e, ...t }) => (e ? W.jsx(Y, { ...t }) : W.jsx(J, { ...t }));
var K = ({ item: e, width: t }) =>
  W.jsx(E, {
    item: e,
    width: t,
    alt: ``,
    className: d(`size-full object-contain [&.photo]:object-cover`, !F(e) && `opacity-40`),
  });
function q({ item: e }) {
  const { s: t } = m();
  return W.jsx(`span`, {
    className: `block text-[13px] text-muted-foreground`,
    children: F(e) ? U(e, t).text : `No photo, left out`,
  });
}
var J = ({ items: e, onSwap: t, onAdd: n }) =>
  W.jsxs(`ul`, {
    className: `divide-y border-b`,
    children: [
      e.map(e =>
        W.jsx(
          `li`,
          {
            children: W.jsxs(`button`, {
              type: `button`,
              'aria-label': `Swap ${e.name}`,
              onClick: () => t(e),
              className: `flex min-h-[67px] w-full items-center gap-3 py-1.5 text-left`,
              children: [
                W.jsx(`span`, {
                  className: `block h-[54px] w-11 shrink-0 bg-tile p-0.5`,
                  children: W.jsx(K, { item: e, width: 160 }),
                }),
                W.jsxs(`span`, {
                  className: `min-w-0 flex-1`,
                  children: [
                    W.jsx(`span`, { className: `block truncate text-[15px]`, children: e.name }),
                    W.jsx(q, { item: e }),
                  ],
                }),
                W.jsx(`span`, { className: `text-sm text-muted-foreground`, children: `Swap` }),
              ],
            }),
          },
          e.id,
        ),
      ),
      W.jsx(`li`, {
        children: W.jsxs(`button`, {
          type: `button`,
          onClick: n,
          className: `flex min-h-12 w-full items-center gap-2 text-left text-[15px]`,
          children: [W.jsx(h, { name: `plus`, size: 18 }), `Add piece`],
        }),
      }),
    ],
  });
var Y = ({ items: e, onSwap: t, onAdd: n }) =>
  W.jsxs(`ul`, {
    className: `grid grid-cols-3 gap-x-2 gap-y-5`,
    children: [
      e.map(e =>
        W.jsx(
          `li`,
          {
            children: W.jsxs(`button`, {
              type: `button`,
              'aria-label': `Swap ${e.name}`,
              onClick: () => t(e),
              className: `group block w-full text-left`,
              children: [
                W.jsx(`span`, {
                  className: `mb-2 block aspect-square bg-tile p-[6%]`,
                  children: W.jsx(K, { item: e, width: 640 }),
                }),
                W.jsx(`span`, {
                  className: `block truncate text-sm underline-offset-4 group-hover:underline`,
                  children: e.name,
                }),
                W.jsx(q, { item: e }),
              ],
            }),
          },
          e.id,
        ),
      ),
      W.jsx(`li`, {
        children: W.jsxs(`button`, {
          type: `button`,
          onClick: n,
          className: `grid aspect-square w-full place-content-center justify-items-center gap-2 border border-dashed text-sm text-muted-foreground hover:text-foreground`,
          children: [W.jsx(h, { name: `plus` }), `Add piece`],
        }),
      }),
    ],
  });
function X({ chosenId: e, onChoose: t }) {
  const { s: n } = m();
  const r = A(n);
  return r.length > 1 || (r.length === 1 && r[0].id !== e)
    ? W.jsxs(`section`, {
        'aria-label': `Earlier`,
        children: [
          W.jsx(`h2`, { className: `mb-2 font-medium`, children: `Earlier` }),
          W.jsx(`ul`, {
            className: `grid grid-cols-3 gap-2 sm:grid-cols-4`,
            children: r.map(n =>
              W.jsx(
                `li`,
                {
                  className: `min-w-0`,
                  children: W.jsx(`button`, {
                    type: `button`,
                    'aria-pressed': n.id === e,
                    className: `block w-full text-left`,
                    onClick: () => t(n.id),
                    children: W.jsx(I, {
                      tried: n,
                      isChosen: n.id === e,
                      className: `aspect-[2/3]`,
                    }),
                  }),
                },
                n.id,
              ),
            ),
          }),
        ],
      })
    : null;
}
var re = [`front`, `threequarter`, `side`, `back`];
function ie({ items: e, isSending: t, onSend: r }) {
  const { s: i } = m();
  const [a, o] = B.useState(`front`);
  const s = S(!0)?.tryon;
  const c = ne(i.bodyPhotos);
  const u = e => (e === `front` ? c : void 0) ?? C(i.bodyPhotos, e);
  const d = re.filter(u);
  const p = d.includes(a) ? a : d[0];
  const g = p && u(p);
  const _ = e.some(F);
  return n(i, `tryon`)
    ? W.jsxs(`div`, {
        className: `grid gap-3`,
        children: [
          !g &&
            W.jsxs(`section`, {
              'aria-label': `Your photo`,
              children: [
                W.jsx(`h2`, { className: `mb-2 font-medium`, children: `Your photo` }),
                W.jsx(T, { kinds: [`front`, `threequarter`], className: `grid-cols-2 max-w-64` }),
              ],
            }),
          d.length > 1 &&
            W.jsxs(`div`, {
              className: `grid gap-1.5`,
              children: [
                W.jsx(`p`, { className: `text-sm text-muted-foreground`, children: `Seen from` }),
                W.jsx(L, {
                  label: `Seen from`,
                  value: p,
                  onChange: o,
                  options: d.map(e => [e, x[e]]),
                }),
              ],
            }),
          W.jsx(l, {
            className: `h-12 text-base lg:h-11 lg:text-[15px]`,
            disabled: !g || !_ || t,
            onClick: () => g && r(g.id),
            children: t
              ? W.jsx(f, { label: `Sending` })
              : W.jsxs(W.Fragment, {
                  children: [W.jsx(h, { name: `person`, size: 18 }), `Try on`],
                }),
          }),
          W.jsx(`p`, {
            className: `text-[13px] text-muted-foreground`,
            children: g
              ? e.length && !_
                ? `These clothes have no photo yet`
                : `Sends your photo${C(i.bodyPhotos, `face`) ? ` and face` : ``}${s ? ` to ${s}` : ``}. About 1 minute`
              : `Add a front photo first`,
          }),
          g &&
            !c &&
            p === `front` &&
            W.jsx(l, {
              asChild: !0,
              variant: `outline`,
              children: W.jsx(`a`, { href: `#you-photos`, children: `Make a studio photo first` }),
            }),
        ],
      })
    : null;
}
function ae({ tried: e, items: t, onRetry: r, onDeleted: i, isSending: a }) {
  const { s: o, act: c } = m();
  if (e.state === `working`) {
    return null;
  }
  const u = e.state === `ready`;
  return W.jsxs(`div`, {
    className: `grid grid-cols-2 gap-2`,
    children: [
      u && W.jsx(oe, { tried: e }),
      u &&
        W.jsxs(l, {
          variant: `outline`,
          disabled: t.length < 2 && !o.wearing,
          onClick: async () => {
            const e = { ids: t.map(e => e.id), occ: o.wearing?.occ ?? `casual` };
            (await c(`POST`, `/api/wear`, e, `Wearing`)) && s(`today`);
          },
          children: [W.jsx(h, { name: `ok`, size: 18 }), `Wear this`],
        }),
      n(o, `tryon`) &&
        W.jsxs(l, {
          variant: u ? `outline` : `default`,
          disabled: a,
          onClick: r,
          children: [W.jsx(h, { name: `refresh`, size: 18 }), `Try again`],
        }),
      W.jsxs(l, {
        variant: `outline`,
        onClick: async () => {
          (await c(`DELETE`, `/api/tryon/${e.id}`, void 0, `Deleted`)) && i();
        },
        children: [W.jsx(h, { name: `trash`, size: 18 }), `Delete`],
      }),
    ],
  });
}
function oe({ tried: e }) {
  const { act: t } = m();
  const n = !!e.keep;
  return W.jsxs(l, {
    variant: n ? `default` : `outline`,
    'aria-pressed': n,
    onClick: () => t(`PATCH`, `/api/tryon/${e.id}`, { keep: !n }, n ? `Removed` : `Kept`),
    children: [W.jsx(h, { name: n ? `ok` : `heart`, size: 18 }), n ? `Kept` : `Keep`],
  });
}
function se({ item: e }) {
  const { s: t } = m();
  const n = U(e, t);
  return W.jsx(`li`, {
    children: W.jsxs(`a`, {
      href: `${g(e)}/fit`,
      className: `flex min-h-[67px] items-center gap-3 py-1.5 no-underline`,
      children: [
        W.jsx(`span`, {
          className: `block h-[54px] w-11 shrink-0 bg-tile p-0.5`,
          children: W.jsx(E, {
            item: e,
            width: 160,
            alt: ``,
            className: `size-full object-contain [&.photo]:object-cover`,
          }),
        }),
        W.jsxs(`span`, {
          className: `min-w-0`,
          children: [
            W.jsx(`span`, { className: `block truncate text-[15px]`, children: e.name }),
            W.jsxs(`span`, {
              className: `flex items-center gap-1.5 text-[13px] text-muted-foreground`,
              children: [W.jsx(z, { verdict: n.k }), n.text],
            }),
          ],
        }),
      ],
    }),
  });
}
function ce({ items: e, tried: n }) {
  const r = n.checks?.filter(e => !e.ok) ?? [];
  return W.jsxs(W.Fragment, {
    children: [
      W.jsx(`h2`, { className: `mb-2 font-medium`, children: `Fit` }),
      W.jsx(`ul`, {
        className: `divide-y border-y`,
        'aria-label': `Fit`,
        children: e.map(e => W.jsx(se, { item: e }, e.id)),
      }),
      r.length > 0 &&
        W.jsx(`ul`, {
          className: `mt-3 grid gap-1 text-[13px]`,
          'aria-label': `Changed in the picture`,
          children: r.map(e =>
            W.jsxs(
              `li`,
              {
                className: `flex items-start gap-2 [&>svg]:mt-0.5`,
                children: [W.jsx(R, { state: `warn` }), t((e.note || e.name).replace(/\.$/, ``))],
              },
              e.name,
            ),
          ),
        }),
      n.state === `ready` &&
        W.jsx(`p`, {
          className: `mt-3 text-[13px] text-muted-foreground`,
          children: `Worked out from sizes. The picture only shows the style.`,
        }),
    ],
  });
}
var Z = `relative aspect-[2/3] w-full overflow-hidden`;
var Q = ({ title: e, text: t }) =>
  W.jsxs(`div`, {
    className: d(Z, `grid place-content-center justify-items-center gap-1 bg-card p-6 text-center`),
    children: [e, W.jsx(`p`, { className: `text-sm text-muted-foreground`, children: t })],
  });
function le({ tried: e, name: t }) {
  if (e.state === `ready` && e.media) {
    return W.jsxs(`figure`, {
      className: d(Z, `bg-tile`),
      children: [
        W.jsx(`img`, {
          src: c(e.media, 1100),
          alt: `${t} on you, made by AI`,
          className: `absolute inset-0 size-full object-contain`,
        }),
        W.jsx(`figcaption`, {
          className: `absolute top-2 left-2 rounded-sm bg-black/75 px-2 py-1 text-[13px] text-white`,
          children: `AI picture`,
        }),
      ],
    });
  }
  if (e.state === `working`) {
    const t = W.jsxs(W.Fragment, {
      children: [
        W.jsx(f, {}),
        W.jsx(`p`, {
          className: `mt-3 text-[15px]`,
          role: `status`,
          children: e.step || `Making the picture`,
        }),
      ],
    });
    return W.jsx(Q, { title: t, text: `About 1 minute. You can leave.` });
  }
  return W.jsx(Q, {
    title: W.jsxs(W.Fragment, {
      children: [
        W.jsx(h, { name: `warn` }),
        W.jsx(`p`, {
          className: `mt-2 text-[15px] font-medium`,
          role: `alert`,
          children: `No picture this time`,
        }),
      ],
    }),
    text: e.error?.replace(/\.$/, ``) ?? `Try again`,
  });
}
var $ = ({ items: e, onBack: t }) =>
  W.jsxs(W.Fragment, {
    children: [
      W.jsx(l, {
        variant: `ghost`,
        size: `icon`,
        className: `-ml-3 shrink-0`,
        'aria-label': `Back`,
        title: `Back`,
        onClick: t,
        children: W.jsx(h, { name: `back` }),
      }),
      W.jsx(`h1`, {
        className: `truncate text-base font-medium lg:text-lg`,
        children: e.length ? P(e) : `Try on`,
      }),
    ],
  });
function ue(e) {
  const { s: t, act: n } = m();
  const [r, i] = B.useState(e);
  const [a, o] = B.useState(!1);
  return {
    tried: t.tryons.find(e => e.id === r),
    chosenId: r,
    setChosenId: i,
    isSending: a,
    send: async (e, t) => {
      o(!0);
      const r = await n(`POST`, `/api/tryon`, { ids: e, ...(t && { photo: t }) });
      o(!1), r && i(r.data.id);
    },
  };
}
function de({ id: e, part: t }) {
  const { s: n } = m();
  const a = i();
  const { askFirst: o, sheet: c } = w();
  const [l, f] = B.useState(() => (e ? e.split(`,`) : M(n)));
  const [h, g] = B.useState(null);
  const { tried: v, chosenId: x, setChosenId: S, isSending: C, send: T } = ue(t);
  const E = N(n, v ? v.ids : l);
  const D = y(E.filter(e => r(e) !== `base`));
  B.useEffect(() => {
    scrollTo(0, 0);
  }, [x]);
  const O = () => {
    v && !t ? S(``) : history.length > 1 ? history.back() : s(`today`);
  };
  const k = e => {
    const t = D.filter(F).map(e => e.id);
    o(() => T(t, e));
  };
  const A = W.jsx($, { items: D, onBack: O });
  const I =
    v &&
    W.jsx(ae, {
      tried: v,
      items: D,
      onRetry: () => o(() => T(v.ids, te(n, v))),
      onDeleted: () => S(``),
      isSending: C,
    });
  return W.jsxs(_, {
    children: [
      W.jsxs(`div`, {
        className: a ? ee : `grid gap-5`,
        children: [
          a
            ? W.jsx(`div`, { className: `mb-3 flex min-h-11 items-center`, children: A })
            : W.jsx(p, { isAlone: !0, children: A }),
          W.jsx(`div`, {
            className: `min-w-0`,
            children: v
              ? W.jsxs(`div`, {
                  className: `grid items-start gap-6 sm:grid-cols-2 lg:gap-8`,
                  children: [
                    W.jsx(le, { tried: v, name: P(D) }),
                    W.jsx(`div`, {
                      className: `max-sm:order-2`,
                      children: W.jsx(ce, { items: D, tried: v }),
                    }),
                    !a && W.jsx(`div`, { className: `max-sm:order-1 sm:col-span-2`, children: I }),
                  ],
                })
              : W.jsx(et, { items: D, isWide: a, onPick: g }),
          }),
          W.jsxs(`section`, {
            'aria-label': `Try on`,
            className: d(
              a &&
                `sticky top-16 col-start-2 row-start-1 row-span-2 -my-1 max-h-[calc(100dvh-4rem)] -mr-3 overflow-y-auto py-1 pr-3 [scrollbar-width:none]`,
              `grid gap-8`,
              a && `pt-14`,
            ),
            children: [
              v ? a && I : W.jsx(ie, { items: D, isSending: C, onSend: k }),
              W.jsx(X, { chosenId: x, onChoose: S }),
            ],
          }),
        ],
      }),
      c,
      h &&
        W.jsx(b, {
          title: `Clothes`,
          start: j(D),
          firstKind: h === `any` ? void 0 : h,
          context: u(n, `casual`),
          checkAvailability: () => ({ k: `yes` }),
          onSave: async e => (f(e), !0),
          close: () => g(null),
        }),
    ],
  });
}
function et({ items: e, isWide: t, onPick: n }) {
  return e.length
    ? W.jsxs(W.Fragment, {
        children: [
          W.jsx(`h2`, { className: `sr-only`, children: `Clothes` }),
          W.jsx(G, { items: e, isWide: t, onSwap: e => n(r(e)), onAdd: () => n(`any`) }),
        ],
      })
    : W.jsx(v, {
        title: `Choose clothes`,
        drawing: `mirror`,
        children: W.jsxs(l, {
          onClick: () => n(`any`),
          children: [W.jsx(h, { name: `wardrobe` }), `Choose`],
        }),
      });
}

export { de as TryOnScreen };
