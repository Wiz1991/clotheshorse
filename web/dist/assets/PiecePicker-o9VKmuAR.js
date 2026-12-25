import { r as d } from './control-classes-DDazjIby.js';
import { t as f } from './GarmentStrip-BlHNe66j.js';
import {
  hn as a,
  ut as c,
  gi as i,
  xn as l,
  dr as n,
  jr as o,
  fi as r,
  pi as s,
  B as t,
  yn as u,
} from './index-BPINVgin.js';
import { r as _, n as g, i as h, t as v } from './PickerParts-Bb3KceYA.js';
import { t as m, a as p } from './plan-words-DChp50la.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { i as y } from './TickMark-CVBKzP8w.js';
import { t as b } from './use-save-rVYJcPF2.js';

var x = e(i(), 1);
var S = { yes: 0, wash: 1, no: 2 };
function C(e, t) {
  const r = n(t);
  const i = { ...e, [r]: t };
  return (
    r === `full` && (delete i.top, delete i.bottom),
    (r === `top` || r === `bottom`) && delete i.full,
    i
  );
}
function w(e, t, r) {
  const i = u(t).map(e => e.id);
  return e.filter(e => {
    if (n(e) === `base`) {
      return !1;
    }
    const t = !e.sport || r.occ === `sporty` || n(e) === `shoes`;
    return (!e.home && t) || i.includes(e.id);
  });
}
function T(e, t, n, r) {
  return e
    .map(e => ({ item: e, availability: r(e), score: a(C(t, e), n) }))
    .sort((e, t) => S[e.availability.k] - S[t.availability.k] || t.score - e.score);
}
function E(e, t) {
  return e
    .map(e => ({ item: e, availability: t(e) }))
    .filter(e => e.availability.k !== `yes`)
    .sort((e, t) => (e.availability.by ?? 0) - (t.availability.by ?? 0))
    .at(0);
}
var D = ({ k: e, by: t }, n) => e === `no` || (e === `wash` && p(t, n));
var O = e => !!e.full || (!!l(e) && !!e.bottom);
var k = r();
function A({ outfit: e, obstacle: t }) {
  const { s: n } = c();
  const r = O(e);
  const i = r && !(t && D(t.availability, n.now));
  const a = l(e) ? `Add trousers` : `Add a top`;
  return k.jsxs(`p`, {
    className: s(
      `flex min-w-0 items-baseline gap-2 text-[13px] empty:hidden max-sm:basis-full sm:order-1`,
      i ? `text-muted-foreground` : `text-destructive`,
    ),
    'aria-live': `polite`,
    children: [
      !r && a,
      r &&
        t &&
        k.jsxs(k.Fragment, {
          children: [
            k.jsx(`span`, { className: `truncate text-foreground`, children: t.item.name }),
            k.jsx(`span`, { className: `shrink-0`, children: m(t.availability, t.item) }),
          ],
        }),
    ],
  });
}
function j({
  title: e,
  start: r,
  firstKind: i,
  context: a,
  checkAvailability: l,
  onSave: p,
  close: S,
}) {
  const { s: j } = c();
  const [M, N] = x.useState(r);
  const [P, F] = x.useState(i ?? (r.full ? `full` : r.mid ? `mid` : `top`));
  const [I, L] = x.useState(``);
  const R = u(M);
  const { isBusy: z, run: B } = b(() => p(R.map(e => e.id)), S);
  const V = x.useMemo(() => w(j.items, r, a), [j.items]);
  const H = h(I);
  const U = x.useMemo(() => T(V.filter(H ?? (e => n(e) === P)), M, a, l), [V, P, I]);
  return k.jsxs(t, {
    title: e,
    close: S,
    isWide: !0,
    children: [
      k.jsx(v, {
        query: I,
        onQuery: L,
        kinds: y.filter(e => V.some(t => n(t) === e)),
        kind: H ? null : P,
        onKind: F,
      }),
      k.jsx(_, {
        isEmpty: !U.length,
        children: U.map(({ item: e, availability: t }) => {
          const r = n(e);
          const i = M[r]?.id === e.id;
          return k.jsx(
            g,
            {
              item: e,
              isOn: i,
              isDisabled: t.k === `no` && !i,
              line: m(t, e),
              isRed: D(t, j.now),
              onTap: () =>
                N(
                  i
                    ? (function (e, t) {
                        const n = { ...e };
                        return (delete n[t], n);
                      })(M, r)
                    : C(M, e),
                ),
            },
            e.id,
          );
        }),
      }),
      k.jsxs(`div`, {
        className: s(d, `flex-wrap`),
        children: [
          k.jsx(A, { outfit: M, obstacle: E(R, l) }),
          k.jsx(f, { items: R, isRow: !0, className: `mr-auto min-w-0 flex-1` }),
          k.jsx(o, {
            variant: `outline`,
            className: `order-2 max-sm:hidden`,
            onClick: S,
            children: `Cancel`,
          }),
          k.jsx(o, { className: `order-3`, disabled: !O(M) || z, onClick: B, children: `Save` }),
        ],
      }),
    ],
  });
}

export { j as t };
