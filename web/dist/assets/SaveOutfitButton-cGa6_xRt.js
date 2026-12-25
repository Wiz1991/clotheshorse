import { jr as a, gi as i, Y as n, ut as o, fi as r, wr as s, B as t } from './index-BPINVgin.js';
import { c, o as l } from './looks-DwMGs0o4.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as u } from './use-save-rVYJcPF2.js';

var d = e(i(), 1);
var f = r();
function p({ items: e, saved: r, close: i }) {
  const { act: l } = o();
  const [p, m] = d.useState(r?.name ?? c(e));
  const { isBusy: h, run: g } = u(
    () =>
      r
        ? l(`PATCH`, `/api/outfits/${encodeURIComponent(r.id)}`, { name: p }, `Saved`)
        : l(`POST`, `/api/outfits`, { name: p, ids: e.map(e => e.id) }, `Saved`),
    i,
  );
  return f.jsx(t, {
    title: r ? `Rename` : `Save outfit`,
    close: i,
    children: f.jsxs(`form`, {
      className: `flex gap-2`,
      onSubmit: e => {
        e.preventDefault(), g();
      },
      children: [
        f.jsx(n, {
          autoFocus: !0,
          'aria-label': `Name`,
          autoComplete: `off`,
          maxLength: 60,
          className: `h-11 flex-1`,
          value: p,
          onFocus: e => e.target.select(),
          onChange: e => m(e.target.value),
        }),
        f.jsxs(a, { disabled: h || !p.trim(), children: [f.jsx(s, { name: `ok` }), `Save`] }),
      ],
    }),
  });
}
function m({ items: e, className: t }) {
  const { s: n } = o();
  const [r, i] = d.useState(!1);
  const c = e.map(e => e.id);
  const u = n.outfits.some(e => l(e.ids, c));
  return n.role === `tablet` || c.length < 2
    ? null
    : f.jsxs(f.Fragment, {
        children: [
          f.jsxs(a, {
            variant: `outline`,
            className: t,
            disabled: u,
            onClick: () => i(!0),
            children: [
              f.jsx(s, { name: u ? `ok` : `heart`, size: 18 }),
              u ? `Saved` : `Save outfit`,
            ],
          }),
          r && f.jsx(p, { items: e, close: () => i(!1) }),
        ],
      });
}

export { m as t, p as n };
