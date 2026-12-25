import { t as e } from './GarmentPicture-DW-3Njxq.js';
import { pi as n, fi as t } from './index-BPINVgin.js';

var r = t();
function i({ isBig: e, isRow: t }) {
  return t ? `aspect-[4/5] w-11 min-w-0` : e ? `h-20 w-16` : `h-14 w-11`;
}
function a({ items: t, isBig: a, isRow: o, max: s = 99, className: c }) {
  const l = n(i({ isBig: a, isRow: o }), `block bg-tile p-0.5`);
  const u = t.length - s;
  return r.jsxs(`span`, {
    className: n(`flex`, !o && `flex-wrap`, `gap-1`, c),
    role: `img`,
    'aria-label': t.map(e => e.name).join(`, `),
    children: [
      t.slice(0, s).map(t =>
        r.jsx(
          `span`,
          {
            className: l,
            title: t.name,
            children: r.jsx(e, {
              item: t,
              width: a ? 240 : 160,
              alt: ``,
              className: `size-full object-contain [&.photo]:object-cover`,
            }),
          },
          t.id,
        ),
      ),
      u > 0 &&
        r.jsxs(`span`, {
          className: n(
            o ? `self-center` : `h-14`,
            `grid w-7 shrink-0 place-items-center text-[13px] text-muted-foreground`,
          ),
          children: [`+`, u],
        }),
    ],
  });
}

export { a as t };
