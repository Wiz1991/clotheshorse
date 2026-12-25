import { Y as e, pi as n, wr as r, fi as t } from './index-BPINVgin.js';

var i = {
  top: `Tops`,
  mid: `Knitwear`,
  outer: `Coats`,
  full: `Dresses`,
  bottom: `Trousers`,
  shoes: `Shoes`,
  extra: `Accessories`,
  base: `Sleep and swim`,
};
var a = Object.keys(i);
var o = t();
function s(e) {
  e.key === `Enter` && (e.preventDefault(), e.currentTarget.blur());
}
var c = ({ value: t, onChange: i, className: a, inputClassName: c, hasFocus: l }) =>
  o.jsxs(`label`, {
    className: n(`relative`, a),
    children: [
      o.jsx(`span`, { className: `sr-only`, children: `Search` }),
      o.jsx(`span`, {
        className: `pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-foreground`,
        children: o.jsx(r, { name: `search`, size: 18 }),
      }),
      o.jsx(e, {
        type: `search`,
        autoFocus: l,
        enterKeyHint: `search`,
        autoComplete: `off`,
        autoCapitalize: `none`,
        spellCheck: !1,
        placeholder: `Search`,
        className: c,
        value: t,
        onChange: e => i(e.target.value),
        onKeyDown: s,
      }),
    ],
  });
var l = ({ isOn: e }) =>
  o.jsx(`span`, {
    className: n(
      `absolute top-2 left-2 grid size-6 place-items-center rounded-full border border-neutral-900 transition-colors duration-150 animate-tick [&_svg]:transition-[scale] [&_svg]:duration-(--snap-time) [&_svg]:ease-(--snap)`,
      e ? `bg-neutral-900 text-white` : `bg-white text-transparent [&_svg]:scale-40`,
    ),
    children: o.jsx(r, { name: `ok`, size: 14 }),
  });

export { a as i, c as n, i as r, l as t };
