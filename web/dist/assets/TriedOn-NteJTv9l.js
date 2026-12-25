import {
  gt as a,
  pi as c,
  wt as d,
  yn as f,
  gi as i,
  ut as l,
  dr as n,
  ln as o,
  fi as r,
  on as s,
  _n as t,
  wr as u,
} from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var p = e(i(), 1);
var m = [`relaxed`, `pocket`, `walking`, `turned`];
var h = e => !e.deal && !e.ids.length;
var g = e => e.find(e => e.kind === `studio`);
var _ = e => Object.fromEntries(e.map(e => [n(e), e]));
var v = e => (e.length === 1 ? e[0].name : t(_(e)));
var y = ({ bodyPhotos: e }, { photo: t }) => {
  const n = e.find(({ id: e }) => e === t);
  return n && n.kind !== `front` && n.kind !== `studio` ? n.id : void 0;
};
var b = (e, t) => t.flatMap(t => e.items.find(e => e.id === t) ?? []);
var x = e => e.tryons.filter(e => !e.deal && !h(e)).sort((e, t) => t.created - e.created);
var S = ({ photos: e }) => !!(e?.shop || e?.flat || e?.front);
function C(e) {
  if (e.wearing) {
    return e.wearing.ids;
  }
  const t = o(e.items, s(e, `casual`)).ready[0];
  return t ? f(t.o).map(e => e.id) : [];
}
var w = r();
function T({ tried: e, isChosen: t, className: n, children: r }) {
  const { s: i } = l();
  const o = p.useMemo(() => {
    const t = b(i, e.ids);
    return t.length ? v(t) : `Outfit`;
  }, [i.items, e.ids]);
  return w.jsxs(w.Fragment, {
    children: [
      w.jsx(`span`, {
        className: c(
          `mb-1.5 grid place-items-center overflow-hidden bg-tile text-neutral-600`,
          n,
          t && `outline-2 outline-offset-2 outline-foreground`,
        ),
        children:
          e.state === `ready` && e.media
            ? w.jsx(`img`, {
                src: a(e.media, 480),
                alt: ``,
                loading: `lazy`,
                className: `size-full object-cover object-top`,
              })
            : w.jsx(u, { name: e.state === `failed` ? `warn` : `more`, size: 18 }),
      }),
      w.jsx(`span`, { className: `block truncate text-[13px]`, children: o }),
      w.jsx(`span`, { className: `block text-xs text-muted-foreground`, children: d(e.created) }),
      r,
    ],
  });
}

export { _ as c, b as n, C as i, g as u, h as d, m as l, S as r, T as t, v as o, x as a, y as s };
