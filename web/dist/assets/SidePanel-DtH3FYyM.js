import {
  fi as a,
  wr as c,
  f as i,
  V as n,
  gi as o,
  ct as r,
  jr as s,
  B as t,
} from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var l = e(o(), 1);
var u = a();
var d = `grid grid-cols-[minmax(0,1fr)_380px] grid-rows-[auto_1fr] items-start gap-x-10`;
var f = `sticky top-16 col-start-2 row-start-1 row-span-2 -my-1 max-h-[calc(100dvh-4rem)] -mr-3 overflow-y-auto py-1 pr-3 [scrollbar-width:none]`;
function p({ title: e, link: a, back: o, close: d, children: f, heading: p = `h2` }) {
  const m = i();
  if (
    (function (e, t) {
      const { isOpen: n } = r();
      const i = l.useRef(n);
      const a = !e && n && !i.current;
      return (
        l.useEffect(() => {
          (i.current = n), a && t();
        }, [n]),
        a
      );
    })(m, d)
  ) {
    return null;
  }
  const h =
    o &&
    u.jsxs(s, {
      variant: `ghost`,
      className: `-ml-3 justify-self-start font-normal text-muted-foreground`,
      onClick: o.go,
      children: [u.jsx(c, { name: `back`, size: 18 }), o.name],
    });
  return m
    ? u.jsxs(`section`, {
        'aria-label': e,
        className: `grid gap-4`,
        children: [
          h,
          u.jsxs(`div`, {
            className: `flex min-h-11 items-center justify-between gap-3`,
            children: [u.jsx(p, { className: `truncate text-base font-medium`, children: e }), a],
          }),
          u.jsx(n, { value: !0, children: f }),
        ],
      })
    : u.jsxs(t, { title: e, close: d, children: [h, f] });
}

export { d as r, f as t, p as n };
