import { fi as e, jr as t } from './index-BPINVgin.js';

var n = e();
var r = ({ isOn: e = !1, onClick: r, children: i, label: a }) =>
  n.jsx(t, {
    type: `button`,
    variant: e ? `default` : `outline`,
    size: `sm`,
    className: `font-normal`,
    'aria-pressed': e,
    'aria-label': a,
    onClick: r,
    children: i,
  });

export { r as t };
