import { fi as e, wr as t } from './index-BPINVgin.js';
import { t as n } from './StateIcon-C67k4Bhm.js';

var r = e();
var i = ({ verdict: e }) =>
  e === `unknown`
    ? r.jsx(t, { name: `minus`, size: 16, stroke: `var(--muted-foreground)` })
    : r.jsx(n, { state: e });
var a = ({ verdict: e, text: t }) =>
  r.jsxs(`p`, {
    className: `flex items-start gap-2 text-base font-medium [&>svg]:mt-1`,
    role: `status`,
    children: [r.jsx(i, { verdict: e }), t],
  });

export { a as t, i as n };
