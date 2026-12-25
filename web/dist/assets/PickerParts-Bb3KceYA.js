import { i } from './control-classes-DDazjIby.js';
import { t as n } from './EmptyState-BZ37cTmB.js';
import { t as r } from './GarmentPicture-DW-3Njxq.js';
import { fi as e, pi as t } from './index-BPINVgin.js';
import { n as a, r as o, t as s } from './TickMark-CVBKzP8w.js';

function c(e) {
  const t = e.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return t.length
    ? e => {
        const n = `${e.name} ${e.colour} ${e.brand} ${e.type}`.toLowerCase();
        return t.every(e => n.includes(e));
      }
    : null;
}
var l = e();
var u = ({ item: e, isOn: n, line: i, isRed: a, isDisabled: o, onTap: c }) =>
  l.jsxs(`button`, {
    type: `button`,
    'aria-pressed': n,
    disabled: o,
    onClick: c,
    title: e.name,
    className: `block w-full self-start text-left no-underline disabled:opacity-40`,
    children: [
      l.jsxs(`span`, {
        className: `relative mb-2 grid aspect-[4/5] place-items-center overflow-hidden bg-tile`,
        children: [l.jsx(r, { item: e, width: 480, alt: ``, isTile: !0 }), l.jsx(s, { isOn: n })],
      }),
      l.jsx(`span`, { className: `block truncate text-sm`, children: e.name }),
      l.jsx(`span`, {
        className: t(`block text-[13px]`, a ? `text-destructive` : `text-muted-foreground`),
        children: i || e.colour,
      }),
    ],
  });
var d = ({ isEmpty: e, children: t }) =>
  l.jsxs(`div`, {
    className: `grid min-h-[45dvh] grid-cols-2 content-start gap-x-2 gap-y-6 min-[430px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5`,
    children: [t, e && l.jsx(n, { title: `No results`, drawing: `searched` })],
  });
var f = ({ query: e, onQuery: t, kinds: n, kind: r, onKind: s }) =>
  l.jsxs(`div`, {
    className: `grid gap-1`,
    children: [
      l.jsx(a, {
        className: `block`,
        inputClassName: `${i} pl-10 font-normal`,
        value: e,
        onChange: t,
      }),
      l.jsx(`div`, {
        className: `-mx-5 flex gap-6 overflow-x-auto border-b px-5 [scrollbar-width:none]`,
        role: `group`,
        'aria-label': `Kind`,
        children: n.map(e =>
          l.jsx(
            `button`,
            {
              type: `button`,
              'aria-pressed': r === e,
              onClick: () => {
                t(``), s(e);
              },
              className: `hit-x tab-ring group h-11 shrink-0 text-sm text-muted-foreground hover:text-foreground aria-pressed:text-foreground`,
              children: l.jsx(`span`, {
                className: `grid h-full items-center border-b border-transparent group-aria-pressed:border-foreground`,
                children: e ? o[e] : `All`,
              }),
            },
            e,
          ),
        ),
      }),
    ],
  });

export { c as i, d as r, f as t, u as n };
