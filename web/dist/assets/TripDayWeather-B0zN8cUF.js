import { _ as e, fi as n, h as r, en as t } from './index-BPINVgin.js';
import { n as i } from './trip-words-rL4kg-ko.js';

var a = n();
function o({ trip: n, day: o }) {
  const s = t(n, o);
  return s
    ? a.jsxs(`span`, {
        className: `flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground tabular-nums`,
        title: e(s),
        children: [
          a.jsx(r, { sky: s, size: 16 }),
          a.jsxs(`span`, { className: `sr-only`, children: [e(s), `, `] }),
          i(s),
        ],
      })
    : null;
}

export { o as t };
