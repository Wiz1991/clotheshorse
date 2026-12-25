import { fi as e } from './index-BPINVgin.js';

var t = e();
var n = ({ title: e, note: n, children: r }) =>
  t.jsxs(`div`, {
    className: `mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2`,
    children: [
      t.jsxs(`h2`, {
        className: `flex items-baseline gap-2 text-base font-medium`,
        children: [
          e,
          n &&
            t.jsx(`span`, { className: `text-sm font-normal text-muted-foreground`, children: n }),
        ],
      }),
      r && t.jsx(`div`, { className: `flex items-center gap-2`, children: r }),
    ],
  });

export { n as t };
