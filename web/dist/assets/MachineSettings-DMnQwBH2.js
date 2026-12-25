import { Ht as e, zt as i, fi as n, pi as r, Lt as t } from './index-BPINVgin.js';

var a = n();
function o({ load: t, isBig: n }) {
  return t.k === `clean` || t.k === `wipe`
    ? a.jsx(`p`, { className: n ? `text-xl` : `text-sm`, children: e(t) })
    : a.jsx(`dl`, {
        className: `grid grid-cols-2 gap-x-6 gap-y-3`,
        children: t.set ? a.jsx(s, { setting: t.set, isBig: n }) : a.jsx(c, { load: t, isBig: n }),
      });
}
var s = ({ setting: { programme: e, temp: n, spin: r }, isBig: o }) =>
  a.jsxs(a.Fragment, {
    children: [
      a.jsx(l, { name: `Programme`, isBig: o, children: e.name }),
      a.jsx(l, { name: `Temperature`, isBig: o, children: t(n) }),
      r !== void 0 && a.jsx(l, { name: `Spin`, isBig: o, children: r ? `${r} rpm` : `Off` }),
      e.minutes && a.jsx(l, { name: `Time`, isBig: o, children: i(e.minutes) }),
    ],
  });
function c({ load: n, isBig: r }) {
  const i = n.none || n.k === `hand`;
  return a.jsxs(a.Fragment, {
    children: [
      a.jsx(l, { name: `Wash`, isBig: r, children: i ? `By hand` : e(n).split(` · `)[0] }),
      a.jsxs(l, { name: `Temperature`, isBig: r, children: [i && `Up to `, t(n.temp ?? 30)] }),
      !i && n.spin && a.jsxs(l, { name: `Spin`, isBig: r, children: [`Up to `, n.spin, ` rpm`] }),
    ],
  });
}
var l = ({ name: e, isBig: t, children: n }) =>
  a.jsxs(`div`, {
    className: `min-w-0`,
    children: [
      a.jsx(`dt`, {
        className: r(`text-muted-foreground`, t ? `text-base` : `text-[13px]`),
        children: e,
      }),
      a.jsx(`dd`, {
        className: r(
          `font-medium [overflow-wrap:anywhere]`,
          t ? `text-3xl leading-tight` : `text-xl leading-snug`,
        ),
        children: n,
      }),
    ],
  });

export { o as t };
