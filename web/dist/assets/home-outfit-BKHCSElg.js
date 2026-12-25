import { Ar as e, Jn as n, fi as r, Dr as t } from './index-BPINVgin.js';

var i = {
  name: `calendar-days`,
  size: 24,
  node: [
    [`path`, { d: `M8 2v3`, key: `1ioesn` }],
    [`path`, { d: `M16 2v3`, key: `otl347` }],
    [`rect`, { x: `3`, y: `3`, width: `18`, height: `18`, rx: `2`, key: `h1oib` }],
    [`path`, { d: `M3 9h18`, key: `1pudct` }],
    [`path`, { d: `M8 13h.01`, key: `1sbv64` }],
    [`path`, { d: `M12 13h.01`, key: `y0uutt` }],
    [`path`, { d: `M16 13h.01`, key: `wip0gl` }],
    [`path`, { d: `M8 17h.01`, key: `p3bg7i` }],
    [`path`, { d: `M12 17h.01`, key: `p32p05` }],
    [`path`, { d: `M16 17h.01`, key: `ql8jdd` }],
  ],
};
i.node;
var a = e(i);
var o = {
  name: `coffee`,
  size: 24,
  node: [
    [`path`, { d: `M10 2v2`, key: `7u0qdc` }],
    [`path`, { d: `M14 2v2`, key: `6buw04` }],
    [
      `path`,
      {
        d: `M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1`,
        key: `pwadti`,
      },
    ],
    [`path`, { d: `M6 2v2`, key: `colzsn` }],
  ],
};
o.node;
var s = e(o);
var c = {
  name: `dumbbell`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z`,
        key: `9m4mmf`,
      },
    ],
    [`path`, { d: `m2.5 21.5 1.4-1.4`, key: `17g3f0` }],
    [`path`, { d: `m20.1 3.9 1.4-1.4`, key: `1qn309` }],
    [
      `path`,
      {
        d: `M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z`,
        key: `1t2c92`,
      },
    ],
    [`path`, { d: `m9.6 14.4 4.8-4.8`, key: `6umqxw` }],
  ],
};
c.node;
var l = e(c);
var u = {
  name: `wine`,
  size: 24,
  node: [
    [`path`, { d: `M8 22h8`, key: `rmew8v` }],
    [`path`, { d: `M7 10h10`, key: `1101jm` }],
    [`path`, { d: `M12 15v7`, key: `t2xh3l` }],
    [
      `path`,
      { d: `M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5`, key: `yyk1i3` },
    ],
  ],
};
u.node;
var d = e(u);
var f = r();
var p =
  e =>
  ({ size: t }) =>
    f.jsx(e, { size: t, strokeWidth: 1.5, 'aria-hidden': `true` });
var m =
  e =>
  ({ size: t }) =>
    f.jsx(`svg`, {
      width: t,
      height: t,
      viewBox: `0 0 24 24`,
      fill: `none`,
      stroke: `currentColor`,
      strokeWidth: 1.5,
      strokeLinecap: `round`,
      strokeLinejoin: `round`,
      'aria-hidden': `true`,
      children: e,
    });
var h = m(
  f.jsxs(f.Fragment, {
    children: [
      f.jsx(`path`, { d: `M2 6c.5 2.6 2 4 4.5 4h11c2.5 0 4-1.4 4.5-4` }),
      f.jsx(`path`, { d: `M7 10v3M17 10v3` }),
      f.jsx(`circle`, { cx: `7`, cy: `15.5`, r: `2.5` }),
      f.jsx(`circle`, { cx: `17`, cy: `15.5`, r: `2.5` }),
    ],
  }),
);
var g = m(
  f.jsxs(f.Fragment, {
    children: [
      f.jsx(`path`, {
        d: `M9.5 10 3.7 6.200A1.1 1.1 0 0 0 2 7.100v9.800a1.1 1.1 0 0 0 1.7.9L9.5 14M14.5 10l5.8-3.800a1.1 1.1 0 0 1 1.7.9v9.800a1.1 1.1 0 0 1-1.7.9L14.5 14`,
      }),
      f.jsx(`rect`, { x: `9.5`, y: `9`, width: `5`, height: `6`, rx: `1.2` }),
    ],
  }),
);
var _ = { casual: p(s), street: h, smartcasual: p(d), smart: g, sporty: p(l) };
var v = p(t);
var y = p(a);
function b({ occ: e, planId: t }) {
  return e ? _[e] : t ? y : v;
}
function x(e) {
  const t = e.day.findLast(t => t.home && !t.end && n(t.at) === n(e.now));
  return {
    on: t,
    items: [...new Set([...(t?.ids ?? []), ...e.settings.homeSet])]
      .map(t => e.items.find(e => e.id === t))
      .filter(e => !!e),
  };
}

export { _ as n, b as r, x as t };
