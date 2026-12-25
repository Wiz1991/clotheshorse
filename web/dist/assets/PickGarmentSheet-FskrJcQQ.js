import { t as l } from './EmptyState-BZ37cTmB.js';
import { t as d } from './GarmentPicture-DW-3Njxq.js';
import {
  gi as a,
  wr as c,
  fi as i,
  B as n,
  pr as o,
  Y as r,
  ut as s,
  $n as t,
} from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as u } from './StateIcon-C67k4Bhm.js';

var f = e(a(), 1);
function p() {
  const { s: e } = s();
  const [t, n] = f.useState(null);
  return (
    f.useEffect(() => {
      const e = new AbortController();
      return (
        o(`GET`, `/api/finds`, void 0, e.signal)
          .then(e => n(e.data))
          .catch(() => {}),
        () => e.abort()
      );
    }, [e.rev]),
    t
  );
}
var m = i();
var h = 90;
function g(e) {
  const { title: r, items: i, selectedId: a, close: o, children: s } = e;
  const [c, u] = f.useState(``);
  const d = f.useMemo(
    () =>
      (function (e, n) {
        const r = n.trim().toLowerCase();
        return r
          ? e.filter(e => `${e.name} ${e.colour} ${e.brand} ${t(e)}`.toLowerCase().includes(r))
          : e;
      })(i, c),
    [i, c],
  );
  return m.jsxs(n, {
    title: r,
    close: o,
    isWide: !0,
    children: [
      s,
      m.jsx(_, { value: c, onChange: u }),
      m.jsx(`div`, {
        className: `-m-1 grid max-h-[calc(92dvh-13rem)] grid-cols-3 content-start gap-x-2 gap-y-5 overflow-y-auto p-1 sm:grid-cols-5 lg:grid-cols-6`,
        children: d.slice(0, h).map(t =>
          m.jsx(
            v,
            {
              item: t,
              line: e.describe ? e.describe(t) : t.colour,
              mark: e.getMark?.(t),
              isSelected: a === void 0 ? void 0 : a === t.id,
              onPick: e.onPick,
            },
            t.id,
          ),
        ),
      }),
      !d.length && m.jsx(l, { title: `No items`, drawing: `searched` }),
    ],
  });
}
var _ = ({ value: e, onChange: t }) =>
  m.jsxs(`label`, {
    className: `relative block`,
    children: [
      m.jsx(`span`, {
        className: `pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-foreground`,
        children: m.jsx(c, { name: `search`, size: 18 }),
      }),
      m.jsx(r, {
        type: `search`,
        'aria-label': `Search`,
        placeholder: `Search`,
        autoComplete: `off`,
        className: `h-11 pl-10 font-normal pointer-fine:h-9`,
        value: e,
        onChange: e => t(e.target.value),
      }),
    ],
  });
var v = ({ item: e, line: t, mark: n, isSelected: r, onPick: i }) =>
  m.jsxs(`button`, {
    type: `button`,
    'aria-pressed': r,
    className: `grid content-start text-left aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground`,
    onClick: () => i(e),
    children: [
      m.jsx(`span`, {
        className: `relative mb-1.5 block aspect-[4/5] overflow-hidden bg-tile`,
        children: m.jsx(d, { item: e, width: 240, alt: ``, isTile: !0 }),
      }),
      m.jsx(`span`, { className: `truncate text-[13px]`, children: e.name }),
      t &&
        m.jsxs(`span`, {
          className: `flex items-center gap-1 text-[13px] text-muted-foreground`,
          children: [
            n && m.jsx(u, { state: n }),
            m.jsx(`span`, { className: `truncate`, children: t }),
          ],
        }),
    ],
  });

export { g as t, p as n };
