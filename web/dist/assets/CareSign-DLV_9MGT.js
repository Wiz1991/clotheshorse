import { fi as e, pi as t } from './index-BPINVgin.js';

var n = e();
var r = () => n.jsx(`path`, { d: `M5 3l30 28M35 3L5 31` });
var i = () => n.jsx(`path`, { d: `M6 3h28v28H6z` });
var a = () =>
  n.jsx(`path`, {
    d: `M3 8l4 22h26l4-22M3 11c3-3 6-3 8.500 0s6 3 8.500 0 6-3 8.500 0 6 3 8.500 0`,
  });
var o = () => n.jsx(`path`, { d: `M4 27c1-8 6-12 14-12h13l4 12zM12 8h16c2 0 2.500 2 3 7` });
var s = ({ heat: e, y: t }) =>
  (e === 2 ? [17, 23] : [20]).map(e =>
    n.jsx(`circle`, { cx: e, cy: t, r: `1.500`, fill: `currentColor`, stroke: `none` }, e),
  );
var c = ({ heat: e }) =>
  n.jsxs(n.Fragment, {
    children: [
      n.jsx(i, {}),
      n.jsx(`circle`, { cx: `20`, cy: `17`, r: `10` }),
      n.jsx(s, { heat: e, y: 17 }),
    ],
  });
var l = {
  low: n.jsx(c, { heat: 1 }),
  normal: n.jsx(c, { heat: 2 }),
  hang: n.jsxs(n.Fragment, {
    children: [n.jsx(i, {}), n.jsx(`path`, { d: `M6 5c6 9 22 9 28 0` })],
  }),
  flat: n.jsxs(n.Fragment, { children: [n.jsx(i, {}), n.jsx(`path`, { d: `M12 17h16` })] }),
  iron: n.jsx(o, {}),
  cool: n.jsxs(n.Fragment, { children: [n.jsx(o, {}), n.jsx(s, { heat: 1, y: 21.5 })] }),
  medium: n.jsxs(n.Fragment, { children: [n.jsx(o, {}), n.jsx(s, { heat: 2, y: 21.5 })] }),
  noiron: n.jsxs(n.Fragment, { children: [n.jsx(o, {}), n.jsx(r, {})] }),
};
var u = ({ className: e, children: t }) =>
  n.jsx(`svg`, {
    viewBox: `0 0 40 34`,
    className: e,
    'aria-hidden': `true`,
    fill: `none`,
    stroke: `currentColor`,
    strokeWidth: 1.6,
    strokeLinejoin: `round`,
    strokeLinecap: `round`,
    children: t,
  });
var d = ({ name: e, className: r = `h-6 w-7` }) =>
  n.jsx(u, { className: t(`shrink-0`, r), children: l[e] });
var f = ({ y: e, size: t, children: r }) =>
  n.jsx(`text`, {
    x: `20`,
    y: e,
    textAnchor: `middle`,
    fontSize: t,
    fill: `currentColor`,
    stroke: `none`,
    children: r,
  });
function p({ care: e }) {
  return e.wash === `wool`
    ? n.jsx(`path`, { d: `M9 31.400h22M9 33.400h22` })
    : e.mild
      ? n.jsx(`path`, { d: `M9 32.600h22` })
      : null;
}
function m({ care: e }) {
  switch (e.wash) {
    case `dryclean`:
      return n.jsxs(n.Fragment, {
        children: [
          n.jsx(`circle`, { cx: `20`, cy: `17`, r: `13` }),
          n.jsx(f, { y: `23`, size: `17`, children: `P` }),
        ],
      });
    case `wipe`:
      return n.jsxs(n.Fragment, { children: [n.jsx(a, {}), n.jsx(r, {})] });
    case `hand`:
      return n.jsxs(n.Fragment, {
        children: [
          n.jsx(a, {}),
          n.jsx(`path`, { d: `M12 24l5-9c1-1.600 3-.8 2.500 1l-1 3h7.500c1.500 0 2 2 .5 2.500` }),
        ],
      });
    default:
      return n.jsxs(n.Fragment, {
        children: [
          n.jsx(a, {}),
          n.jsx(f, { y: `25.500`, size: `13`, children: e.temp ?? 30 }),
          n.jsx(p, { care: e }),
        ],
      });
  }
}
var h = () =>
  n.jsxs(n.Fragment, { children: [n.jsx(`path`, { d: `M20 4l15 26H5z` }), n.jsx(r, {})] });
function g(e) {
  return e.tumble ? (e.heat === 2 ? `normal` : `low`) : e.wash === `wool` ? `flat` : `hang`;
}
function _(e, t) {
  switch (e) {
    case `wash`:
      return n.jsx(m, { care: t });
    case `dry`:
      return l[g(t)];
    case `iron`:
      return l[t.iron > 1 ? `medium` : `cool`];
    case `bleach`:
      return n.jsx(h, {});
  }
}
var v = ({ step: e, care: t }) => n.jsx(u, { className: `h-6 w-7 shrink-0`, children: _(e, t) });

export { d as t, v as n };
