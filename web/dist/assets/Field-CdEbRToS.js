import { fi as e } from './index-BPINVgin.js';

var t = e();
function n({ label: e, hint: n, isUnsure: r, children: i }) {
  return t.jsxs(`label`, {
    className: `grid gap-1.5 text-sm`,
    children: [
      r
        ? t.jsxs(`span`, {
            className: `flex justify-between gap-2`,
            children: [e, t.jsx(`span`, { className: `font-normal text-warn`, children: `Check` })],
          })
        : e,
      i,
      n &&
        t.jsx(`span`, { className: `text-[13px] font-normal text-muted-foreground`, children: n }),
    ],
  });
}

export { n as t };
