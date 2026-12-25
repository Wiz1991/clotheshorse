import { fi as e, wr as i, pi as n, ut as r, jr as t } from './index-BPINVgin.js';

var a = e();
function o({ item: e, outing: o, className: s, size: c = `sm`, onSent: l }) {
  const { act: u } = r();
  return a.jsxs(t, {
    variant: `outline`,
    size: c,
    className: n(`gap-1.5 font-normal`, s),
    'aria-label': `${e.name}: laundry`,
    onClick: () => {
      u(`POST`, `/api/piece`, { id: e.id, to: `basket`, outing: o }, `In laundry`), l?.();
    },
    children: [a.jsx(i, { name: `basket`, size: 16 }), `Laundry`],
  });
}

export { o as t };
