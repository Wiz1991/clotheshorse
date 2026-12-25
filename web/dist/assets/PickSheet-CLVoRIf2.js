import { r as o } from './control-classes-DDazjIby.js';
import { jr as a, gi as i, dr as n, fi as r, B as t } from './index-BPINVgin.js';
import { n as c, r as l, i as s, t as u } from './PickerParts-Bb3KceYA.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { i as d } from './TickMark-CVBKzP8w.js';
import { t as f } from './use-save-rVYJcPF2.js';

var p = e(i(), 1);
var m = r();
function h({ title: e, items: r, describe: i, onSave: h, close: g }) {
  const [_, v] = p.useState([]);
  const [y, b] = p.useState(``);
  const [x, S] = p.useState(``);
  const { isBusy: C, run: w } = f(() => h(_), g);
  const T = s(y);
  const E = r.filter(T ?? (e => !x || n(e) === x));
  const D = d.filter(e => r.some(t => n(t) === e));
  const O = e => v(_.includes(e) ? _.filter(t => t !== e) : [..._, e]);
  return m.jsxs(t, {
    title: e,
    close: g,
    isWide: !0,
    children: [
      m.jsx(u, { query: y, onQuery: b, kinds: [``, ...D], kind: T ? null : x, onKind: S }),
      m.jsx(l, {
        isEmpty: !E.length,
        children: E.map(e => {
          const t = i?.(e);
          return m.jsx(
            c,
            {
              item: e,
              isOn: _.includes(e.id),
              line: t?.text,
              isRed: t?.isRed,
              onTap: () => O(e.id),
            },
            e.id,
          );
        }),
      }),
      m.jsxs(`div`, {
        className: o,
        children: [
          m.jsxs(`p`, {
            className: `mr-auto text-sm`,
            'aria-live': `polite`,
            children: [_.length, ` selected`],
          }),
          m.jsx(a, { variant: `outline`, onClick: g, children: `Cancel` }),
          m.jsx(a, { disabled: !_.length || C, onClick: w, children: `Add` }),
        ],
      }),
    ],
  });
}

export { h as t };
