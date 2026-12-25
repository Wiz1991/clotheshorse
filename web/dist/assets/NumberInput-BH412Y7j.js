import { pi as i, fi as n, gi as r, Y as t } from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var a = e(r(), 1);
var o = n();
function s({ className: e, ...t }) {
  return o.jsx(`textarea`, {
    'data-slot': `textarea`,
    className: i(
      `flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40`,
      e,
    ),
    ...t,
  });
}
var c = `h-11 md:text-base pointer-fine:h-9 md:pointer-fine:text-sm`;
function l({ value: e, onChange: n, isMultiline: r, className: l, ...u }) {
  const [d, f] = a.useState(e);
  const p = a.useRef(!1);
  a.useEffect(() => {
    p.current || f(e);
  }, [e]);
  const m = {
    value: d,
    onFocus: () => {
      p.current = !0;
    },
    onBlur: () => {
      p.current = !1;
    },
    onChange: e => {
      f(e.target.value), n(e.target.value);
    },
  };
  return r
    ? o.jsx(s, {
        id: u.id,
        ...m,
        rows: 2,
        maxLength: u.maxLength,
        placeholder: u.placeholder,
        className: i(`md:text-base md:pointer-fine:text-sm`, l),
      })
    : o.jsx(t, { type: `text`, autoComplete: `off`, ...u, ...m, className: i(c, l) });
}
var u = ({ value: e, onChange: t, digits: n, ...r }) =>
  o.jsx(l, {
    inputMode: `decimal`,
    ...r,
    value: (function (e, t) {
      return e === void 0 ? `` : t && e % 1 ? e.toFixed(t) : String(e);
    })(e, n),
    onChange: e =>
      t(
        (function (e) {
          const t = Number.parseFloat(e.replace(/[^\d.,-]/g, ``).replace(`,`, `.`));
          return Number.isFinite(t) && t >= 0 ? t : void 0;
        })(e),
      ),
  });

export { c as n, l as r, s as i, u as t };
