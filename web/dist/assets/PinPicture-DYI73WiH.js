import { wr as i, gi as n, ht as r, fi as t } from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as a } from './use-soft-arrival-CJhy6wF_.js';

var o = `h-11 pointer-fine:h-9`;
var s = `${o} w-full rounded-md border border-input bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30`;
var c = e(n(), 1);
var l = t();
function u({ look: e }) {
  const [t, n] = c.useState(!1);
  const o = a();
  return t
    ? l.jsx(`span`, {
        className: `grid size-full place-items-center text-neutral-500`,
        children: l.jsx(i, { name: `photo`, size: 24 }),
      })
    : l.jsx(`img`, {
        src: r(e.id),
        alt: e.about,
        loading: `lazy`,
        decoding: `async`,
        onLoad: o,
        onError: () => n(!0),
        className: `size-full object-cover`,
      });
}

export { o as r, s as n, u as t };
