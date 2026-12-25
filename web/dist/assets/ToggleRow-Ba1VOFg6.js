import { fi as e, k as t } from './index-BPINVgin.js';

var n = e();
var r = ({ isOn: e, onChange: r, children: i }) =>
  n.jsxs(`label`, {
    className: `flex min-h-11 cursor-pointer items-center justify-between gap-4 text-[15px]`,
    children: [n.jsx(`span`, { children: i }), n.jsx(t, { checked: e, onCheckedChange: r })],
  });

export { r as t };
