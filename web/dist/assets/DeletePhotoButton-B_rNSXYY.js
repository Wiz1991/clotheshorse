import { i as ae, t as ce, n as oe, r as se } from './accordion-CwMtDQt4.js';
import { r as le } from './colour-D8ukEE10.js';
import {
  rr as _,
  N as a,
  Xn as c,
  cr as d,
  ar as ee,
  dr as f,
  pi as g,
  jr as h,
  M as i,
  sr as ie,
  Y as l,
  fi as m,
  F as n,
  gi as ne,
  P as o,
  er as p,
  I as r,
  j as re,
  Un as s,
  A as t,
  fn as te,
  Yn as u,
  ut as v,
  wr as y,
} from './index-BPINVgin.js';
import { r as C, n as S, t as w } from './NumberInput-BH412Y7j.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as b } from './SegmentedControl-9NDyjg3V.js';
import { t as x } from './ToggleRow-Ba1VOFg6.js';

var ue = e => Object.fromEntries(Object.entries(e).map(([e, t]) => [e, t === void 0 ? null : t]));
var T = e(ne(), 1);
var E = m();
var D = [
  [`laundry`, `Laundry`],
  [`worn`, `Worn`],
  [`wardrobe`, `Wardrobe`],
];
var O = e => _({ ...e, after: void 0 });
function de({ item: e }) {
  const { act: t } = v();
  const n = O(e);
  return E.jsxs(`div`, {
    className: `flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm`,
    children: [
      E.jsx(`span`, { children: `After wearing` }),
      E.jsx(b, {
        label: `After wearing`,
        value: _(e),
        onChange: r => t(`PATCH`, `/api/items/${e.id}`, { after: r === n ? null : r }, `Saved`),
        options: D,
      }),
    ],
  });
}
var k = ({ options: e }) =>
  e.map(([e, t]) =>
    E.jsx(a, { value: e, className: `min-h-11 pointer-fine:min-h-8`, children: t }, e),
  );
var A = ({ value: e, onChange: a, options: s = [], groups: c, placeholder: l, ...u }) =>
  E.jsxs(t, {
    value: e,
    onValueChange: e => e && a(e),
    children: [
      E.jsx(n, {
        ...u,
        className: `h-11! w-full border-input text-base dark:bg-input/30 pointer-fine:h-9! pointer-fine:text-sm`,
        children: E.jsx(r, { placeholder: l }),
      }),
      E.jsx(re, {
        position: `popper`,
        className: `max-h-80`,
        children: c
          ? c.map(([e, t]) =>
              E.jsxs(i, { children: [E.jsx(o, { children: e }), E.jsx(k, { options: t })] }, e),
            )
          : E.jsx(k, { options: s }),
      }),
    ],
  });
var j = `grid grid-cols-2 gap-x-3 gap-y-4`;
var M = ({ id: e, isMissing: t }) =>
  E.jsx(`span`, {
    id: e,
    className: g(`text-xs font-medium`, t ? `text-destructive` : `text-warn`),
    children: t ? `Required` : `Check`,
  });
function N({ label: e, needsCheck: t, isMissing: n, isWide: r, children: i }) {
  const a = T.useId();
  const o = `${a}m`;
  const s = t || n;
  const c = { id: a, ...(s && { 'aria-describedby': o }), ...(n && { 'aria-invalid': !0 }) };
  return E.jsxs(`div`, {
    className: g(`grid content-start gap-1.5`, r && `col-span-full`),
    children: [
      E.jsxs(`div`, {
        className: `flex items-baseline gap-2`,
        children: [
          E.jsx(`label`, { htmlFor: a, className: `block text-sm`, children: e }),
          s && E.jsx(M, { id: o, isMissing: n }),
        ],
      }),
      i(c),
    ],
  });
}
var P = ({ label: e, children: t }) =>
  E.jsxs(`div`, {
    className: `flex min-h-11 items-center justify-between gap-4 text-sm`,
    children: [E.jsx(`span`, { className: `flex items-baseline gap-2`, children: e }), t],
  });
var F = 30;
var I = [20, 30, 40, 60, 90];
var L = `gentle`;
var R = [
  [`machine`, `Machine`],
  [L, `Machine, gentle`],
  [`wool`, `Wool cycle`],
  [`hand`, `By hand`],
  [`dryclean`, `Dry clean`],
  [`wipe`, `Wipe`],
];
var z = e => e !== `wipe` && e !== `dryclean`;
function B({ form: e }) {
  const t = s(e.item);
  const n = z(t.wash);
  const r = t.temp ?? F;
  const i = n =>
    e.change({
      care: (function (e, t) {
        const { temp: n, ...r } = { ...e, ...t };
        return z(r.wash) ? { ...r, temp: n ?? F } : { ...r, tumble: !1 };
      })(t, n),
    });
  return E.jsxs(E.Fragment, {
    children: [
      E.jsxs(`div`, {
        className: j,
        children: [
          E.jsx(N, {
            label: `Wash`,
            needsCheck: e.needsCheck(`care`),
            isWide: !n,
            children: e =>
              E.jsx(A, {
                ...e,
                value: t.wash === `machine` && t.mild ? L : t.wash,
                onChange: e =>
                  i(
                    e === L
                      ? { wash: `machine`, mild: !0 }
                      : { wash: e, mild: e !== `machine` && void 0 },
                  ),
                options: R,
              }),
          }),
          n &&
            E.jsx(N, {
              label: `Temperature`,
              children: e =>
                E.jsx(A, {
                  ...e,
                  value: String(r),
                  onChange: e => i({ temp: Number(e) }),
                  options: (function (e) {
                    return [...new Set([...I, e])]
                      .sort((e, t) => e - t)
                      .map(e => [String(e), `${e}°`]);
                  })(r),
                }),
            }),
        ],
      }),
      t.wash !== `wipe` &&
        E.jsx(P, {
          label: `Iron`,
          children: E.jsx(b, {
            label: `Iron`,
            value: String(t.iron),
            onChange: e => i({ iron: Number(e) }),
            options: [
              [`0`, `No`],
              [`1`, `Cool`],
              [`2`, `Medium`],
            ],
          }),
        }),
      n && E.jsx(et, { care: t, onChange: i }),
      n &&
        E.jsx(`div`, {
          children: E.jsx(x, {
            isOn: t.bleach,
            onChange: e => i({ bleach: e }),
            children: E.jsx(`span`, { className: `text-sm font-normal`, children: `Bleach` }),
          }),
        }),
    ],
  });
}
var V = {
  no: { tumble: !1, heat: void 0 },
  low: { tumble: !0, heat: 1 },
  normal: { tumble: !0, heat: 2 },
};
function H({ tumble: e, heat: t }) {
  return e ? (t === 2 ? `normal` : `low`) : `no`;
}
var et = ({ care: e, onChange: t }) =>
  E.jsx(P, {
    label: `Tumble dry`,
    children: E.jsx(b, {
      label: `Tumble dry`,
      value: H(e),
      onChange: e => t(V[e]),
      options: [
        [`no`, `No`],
        [`low`, `Low`],
        [`normal`, `Normal`],
      ],
    }),
  });
function tt({ form: { item: e, change: t } }) {
  const n = O(e);
  return E.jsx(P, {
    label: `After wearing`,
    children: E.jsx(b, {
      label: `After wearing`,
      value: _(e),
      onChange: e => t({ after: e === n ? void 0 : e }),
      options: D,
    }),
  });
}
var nt = `#8a8d94`;
function rt({ tie: e, colour: t, hex: n, onChange: r }) {
  const i = e => {
    const t = le(e);
    r({ colour: e, ...(t && { hex: t }) });
  };
  return E.jsxs(`span`, {
    className: `relative`,
    children: [
      E.jsx(C, {
        ...e,
        className: `pr-11`,
        value: t,
        onChange: i,
        maxLength: 60,
        placeholder: `Navy`,
      }),
      E.jsx(`input`, {
        type: `color`,
        'aria-label': `Exact colour`,
        className: `absolute top-0 right-0 size-11 min-h-0 cursor-pointer appearance-none rounded-md border-0 bg-transparent p-3 pointer-fine:size-9 pointer-fine:p-2.5 [&::-moz-color-swatch]:rounded-full [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-foreground/25 [&::-webkit-color-swatch-wrapper]:p-0`,
        value: /^#[0-9a-f]{6}$/i.test(n) ? n : nt,
        onChange: e => r({ hex: e.target.value }),
      }),
    ],
  });
}
var U = { fibre: `` };
var it = e => !!e.fibre.trim() && e.pct !== void 0 && e.pct > 0 && e.pct <= 100;
var W = e => (e.length ? e : [U]);
function at(e, t) {
  const [n, r] = T.useState(() => W(e));
  const i = T.useRef(JSON.stringify(e));
  T.useEffect(() => {
    const t = JSON.stringify(e);
    t !== i.current && ((i.current = t), r(W(e)));
  }, [e]);
  const a = e => {
    r(e);
    const n = e
      .filter(it)
      .map(({ fibre: e, pct: t }) => ({ fibre: e.trim().toLowerCase(), pct: t }));
    (i.current = JSON.stringify(n)), t(n);
  };
  const o = n.reduce((e, t) => e + (t.fibre ? (t.pct ?? 0) : 0), 0);
  const s = (e, t) => a(n.map((n, r) => (r === e ? { ...n, ...t } : n)));
  return {
    rows: n,
    total: o,
    nameFibre: (e, t) => {
      const r = (t && Math.max(0, 100 - o)) || void 0;
      s(e, { fibre: t, pct: n[e].pct ?? r });
    },
    setShare: (e, t) => s(e, { pct: t }),
    remove: e => a(n.length > 1 ? n.filter((t, n) => n !== e) : [U]),
    add: () => {
      const e = o && o < 100 ? 100 - o : void 0;
      r([...n, { fibre: ``, pct: e }]);
    },
  };
}
var G = `dresser-fibres`;
var ot = 8;
var st = [
  `cotton`,
  `organic cotton`,
  `wool`,
  `merino wool`,
  `cashmere`,
  `linen`,
  `silk`,
  `viscose`,
  `lyocell`,
  `modal`,
  `polyester`,
  `polyamide`,
  `nylon`,
  `acrylic`,
  `elastane`,
  `alpaca`,
  `mohair`,
  `leather`,
  `suede`,
  `down`,
];
function ct({ value: e, onChange: t, needsCheck: n }) {
  const { rows: r, total: i, nameFibre: a, setShare: o, remove: s, add: c } = at(e, t);
  const l = r.some(e => e.fibre) && Math.round(i) !== 100;
  return E.jsxs(`div`, {
    className: `col-span-full grid gap-1.5`,
    role: `group`,
    'aria-label': `Material`,
    children: [
      E.jsxs(`div`, {
        className: `flex items-baseline gap-2 text-sm`,
        children: [
          E.jsx(`span`, { className: `font-medium`, children: `Material` }),
          n && E.jsx(M, {}),
        ],
      }),
      r.map((e, t) =>
        E.jsx(
          lt,
          {
            row: e,
            number: t + 1,
            onName: e => a(t, e),
            onShare: e => o(t, e),
            onRemove: r.length > 1 || e.fibre ? () => s(t) : void 0,
          },
          t,
        ),
      ),
      E.jsx(`datalist`, { id: G, children: st.map(e => E.jsx(`option`, { value: e }, e)) }),
      l &&
        E.jsxs(`div`, {
          className: `flex min-h-9 items-center justify-between gap-3`,
          children: [
            r.length < ot &&
              E.jsx(h, {
                type: `button`,
                variant: `link`,
                size: `sm`,
                className: `px-0 font-normal`,
                onClick: c,
                children: `Add fibre`,
              }),
            E.jsxs(`span`, {
              className: `text-[13px] text-warn`,
              role: `status`,
              children: [`Total `, Math.round(i), `%`],
            }),
          ],
        }),
    ],
  });
}
var lt = ({ row: e, number: t, onName: n, onShare: r, onRemove: i }) =>
  E.jsxs(`div`, {
    className: `flex gap-2`,
    children: [
      E.jsx(C, {
        'aria-label': `Fibre ${t}`,
        list: G,
        autoCapitalize: `none`,
        maxLength: 40,
        placeholder: `Cotton`,
        value: e.fibre,
        onChange: n,
      }),
      E.jsxs(`span`, {
        className: `relative w-20 shrink-0`,
        children: [
          E.jsx(w, {
            'aria-label': `Percent of fibre ${t}`,
            placeholder: `100`,
            className: `pr-7`,
            value: e.pct,
            onChange: r,
          }),
          E.jsx(`span`, {
            className: `pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground`,
            'aria-hidden': `true`,
            children: `%`,
          }),
        ],
      }),
      i &&
        E.jsx(h, {
          type: `button`,
          variant: `ghost`,
          size: `icon`,
          'aria-label': `Remove ${e.fibre || `fibre`}`,
          title: `Remove`,
          onClick: i,
          children: E.jsx(y, { name: `close`, size: 16 }),
        }),
    ],
  });
var K = ({ isOn: e, isSquare: t, ...n }) =>
  E.jsx(`button`, {
    type: `button`,
    ...n,
    'aria-pressed': e,
    className: g(
      `h-11`,
      t && `min-w-11`,
      `rounded-md border px-3 text-sm hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background pointer-fine:h-9`,
      t && `pointer-fine:min-w-9`,
    ),
  });
function ut({ value: e, onChange: t, sizes: n, tie: r }) {
  const [i, a] = T.useState(!!e && !n.includes(e));
  const o = e => {
    a(!1), t(e);
  };
  return E.jsxs(`div`, {
    className: `flex flex-wrap gap-2`,
    children: [
      n.map((t, n) =>
        E.jsx(
          K,
          {
            ...(n === 0 && !i ? r : {}),
            isSquare: !0,
            isOn: !i && t === e,
            'aria-label': `Size ${t}`,
            onClick: () => o(t),
            children: t,
          },
          t,
        ),
      ),
      E.jsx(K, { isSquare: !0, isOn: i, onClick: () => a(!0), children: `Other` }),
      i && E.jsx(C, { ...r, className: `w-28`, maxLength: 40, value: e, onChange: t }),
    ],
  });
}
var q = `dresser-brands`;
var J = `dresser-sizes`;
var dt = 20;
var en = 8;
var tn = [`top`, `mid`, `outer`, `bottom`, `full`, `shoes`, `extra`, `base`];
var nn = [`GBP`, `EUR`, `USD`, `SEK`, `DKK`, `NOK`, `CHF`, `PLN`, `CAD`, `AUD`, `JPY`];
var rn = tn.map(e => {
  const t = Object.keys(d).filter(t => d[t].slot === e);
  return [ie[e], t.map(e => [e, d[e].label])];
});
var an = e => [...new Set(e.map(e => e.brand).filter(Boolean))].sort();
function on({ settings: e, items: t }, n, r) {
  const i = Object.entries(e.sizes)
    .filter(([e]) => e.toLowerCase() === n || e.toLowerCase() === r)
    .map(([, e]) => e);
  const a = t.filter(e => r && f(e) === r).map(e => e.size);
  return [...new Set([...i, ...a].filter(Boolean))].slice(0, en);
}
var Y = ({ id: e, words: t }) =>
  E.jsx(`datalist`, { id: e, children: t.map(e => E.jsx(`option`, { value: e }, e)) });
function sn({ form: e, sizes: t, extra: n }) {
  const { s: r } = v();
  const { item: i, type: a, change: o, needsCheck: s, isMissing: c } = e;
  const l = a ? f(i) : null;
  return E.jsxs(E.Fragment, {
    children: [
      E.jsxs(`div`, {
        className: j,
        children: [
          E.jsx(N, {
            label: `Name`,
            needsCheck: s(`name`),
            isMissing: c(`name`),
            isWide: !0,
            children: e =>
              E.jsx(C, {
                ...e,
                value: i.name,
                onChange: e => o({ name: e }),
                maxLength: 120,
                placeholder: `Oxford shirt`,
              }),
          }),
          E.jsx(N, {
            label: `Type`,
            needsCheck: s(`type`),
            isMissing: c(`type`),
            isWide: !!t?.length,
            children: e =>
              E.jsx(A, {
                ...e,
                placeholder: `Select`,
                value: a ?? ``,
                onChange: e => o({ type: e }),
                groups: rn,
              }),
          }),
          E.jsx(cn, { form: e, sizes: t, group: l }),
          E.jsx(N, {
            label: `Brand`,
            needsCheck: s(`brand`),
            children: e =>
              E.jsx(C, {
                ...e,
                value: i.brand,
                onChange: e => o({ brand: e }),
                maxLength: 60,
                list: q,
              }),
          }),
          E.jsx(N, {
            label: `Colour`,
            needsCheck: s(`colour`),
            children: e => E.jsx(rt, { tie: e, colour: i.colour, hex: i.hex, onChange: o }),
          }),
          E.jsx(ct, { value: i.comp, onChange: e => o({ comp: e }), needsCheck: s(`comp`) }),
          n && E.jsx(`div`, { className: `col-span-full`, children: n }),
          E.jsx(ln, { form: e }),
        ],
      }),
      E.jsx(Y, { id: q, words: an(r.items) }),
      E.jsx(Y, { id: J, words: on(r, a, l) }),
    ],
  });
}
function cn({ form: { item: e, change: t, needsCheck: n }, sizes: r, group: i }) {
  const a = e => t({ size: e });
  return E.jsx(N, {
    label: `Size`,
    needsCheck: n(`size`),
    isWide: !!r?.length,
    children: t => {
      var n;
      return r?.length
        ? E.jsx(ut, { tie: t, sizes: r.slice(0, dt), value: e.size, onChange: a })
        : E.jsx(C, {
            ...t,
            value: e.size,
            onChange: a,
            maxLength: 40,
            list: J,
            autoCapitalize: `characters`,
            placeholder: (n = i) === `shoes` ? `EU 43` : n === `bottom` ? `32/32` : `M`,
          });
    },
  });
}
function ln({ form: { item: e, change: t, needsCheck: n } }) {
  const { s: r } = v();
  const i = r.settings.currency;
  const a = e.currency ?? i;
  const o = [...new Set([a, i, ...nn])];
  return E.jsxs(E.Fragment, {
    children: [
      E.jsx(N, {
        label: `Price`,
        needsCheck: n(`price`),
        children: n =>
          E.jsx(w, {
            ...n,
            digits: 2,
            value: e.price,
            onChange: e => t({ price: e, currency: a }),
            placeholder: `39.90`,
          }),
      }),
      E.jsx(N, {
        label: `Currency`,
        children: e =>
          E.jsx(A, {
            ...e,
            value: a,
            onChange: e => t({ currency: e }),
            options: o.map(e => [e, e]),
          }),
      }),
    ],
  });
}
var un = 30;
var dn = 40;
var er = 12;
var tr = 60;
var X = e => e.toLocaleDateString(`sv`);
var nr = e => new Date(`${e}T12:00`).getTime();
function Z(e, t, n) {
  const r = e.split(`,`).map(e => e.trim().slice(0, n));
  return [...new Set(r.filter(Boolean))].slice(0, t);
}
var rr = ({ form: e, hasOwnPage: t }) =>
  E.jsxs(`div`, {
    className: g(j, `border-t pt-5`),
    children: [
      E.jsx(ir, { form: e }),
      E.jsx(N, {
        label: `Description`,
        isWide: !0,
        children: t =>
          E.jsx(C, {
            ...t,
            isMultiline: !0,
            value: e.item.look ?? ``,
            onChange: t => e.change({ look: t }),
            maxLength: 300,
            placeholder: p({ ...e.item, look: void 0 }),
          }),
      }),
      E.jsx(N, {
        label: `You call it`,
        isWide: !0,
        children: t =>
          E.jsx(C, {
            ...t,
            value: (e.item.calls ?? []).join(`, `),
            onChange: t => e.change({ calls: Z(t, er, tr) }),
            autoCapitalize: `none`,
            placeholder: `my Berlin shirt`,
          }),
      }),
      !t && E.jsx(ar, { form: e }),
    ],
  });
function ir({ form: { item: e, change: t, needsCheck: n } }) {
  const r = e => {
    const n = (function (e) {
      const t = e.trim();
      const n = !t || /^https?:\/\//i.test(t) ? t : `https://${t}`;
      return !n || /^https?:\/\/[^\s.]+\.[^\s.]\S+$/i.test(n) ? n : null;
    })(e);
    n !== null && t({ url: n });
  };
  return E.jsxs(E.Fragment, {
    children: [
      E.jsx(N, {
        label: `Bought`,
        children: n =>
          E.jsx(l, {
            ...n,
            type: `date`,
            className: `${S} appearance-none max-[359px]:px-2 max-[359px]:text-sm`,
            max: X(new Date()),
            value: e.bought ? X(new Date(e.bought)) : ``,
            onChange: ({ target: e }) => t({ bought: e.value ? nr(e.value) : void 0 }),
          }),
      }),
      E.jsx(N, {
        label: `Shop`,
        children: n =>
          E.jsx(C, { ...n, value: e.store ?? ``, onChange: e => t({ store: e }), maxLength: 80 }),
      }),
      E.jsx(N, {
        label: `Code`,
        needsCheck: n(`code`),
        children: n =>
          E.jsx(C, {
            ...n,
            value: e.code ?? ``,
            onChange: e => t({ code: e }),
            maxLength: 60,
            autoCapitalize: `characters`,
          }),
      }),
      E.jsx(N, {
        label: `Link`,
        children: t =>
          E.jsx(C, {
            ...t,
            type: `url`,
            inputMode: `url`,
            value: e.url ?? ``,
            onChange: r,
            placeholder: `https://`,
          }),
      }),
    ],
  });
}
var ar = ({ form: { item: e, change: t } }) =>
  E.jsxs(E.Fragment, {
    children: [
      E.jsx(N, {
        label: `Tags`,
        isWide: !0,
        children: n =>
          E.jsx(C, {
            ...n,
            value: e.tags.join(`, `),
            onChange: e => t({ tags: Z(e, un, dn) }),
            autoCapitalize: `none`,
            placeholder: `work, summer`,
          }),
      }),
      E.jsx(N, {
        label: `Notes`,
        isWide: !0,
        children: n =>
          E.jsx(C, {
            ...n,
            isMultiline: !0,
            value: e.notes ?? ``,
            onChange: e => t({ notes: e }),
            maxLength: 2e3,
          }),
      }),
    ],
  });
var or = [
  [`plain`, `Plain`],
  [`stripe`, `Stripe`],
  [`check`, `Check`],
  [`print`, `Print`],
  [`colourblock`, `Colour block`],
];
var sr = [
  [`jersey`, `Jersey`],
  [`rib`, `Rib`],
  [`cable`, `Cable knit`],
  [`waffle`, `Waffle`],
  [`knit`, `Smooth knit`],
  [`cord`, `Corduroy`],
  [`twill`, `Twill`],
  [`denim`, `Denim`],
  [`oxford`, `Oxford`],
  [`melange`, `Marl or melange`],
  [`fleece`, `Fleece`],
  [`leather`, `Leather`],
  [`satin`, `Satin`],
  [`linen`, `Linen`],
];
var Q = [
  [`rain`, `Rainproof`],
  [`sport`, `Sport`],
  [`home`, `Home only`],
];
var cr = ({ form: e }) =>
  E.jsxs(`div`, {
    className: `grid gap-2 border-t pt-5`,
    children: [
      E.jsxs(`div`, {
        className: j,
        children: [
          E.jsx(N, {
            label: `Pattern`,
            children: t =>
              E.jsx(A, {
                ...t,
                value: e.item.pattern,
                onChange: t => e.change({ pattern: t }),
                options: or,
              }),
          }),
          E.jsx(N, {
            label: `Fabric`,
            children: t =>
              E.jsx(A, {
                ...t,
                value: e.item.texture,
                onChange: t => e.change({ texture: t }),
                options: sr,
              }),
          }),
        ],
      }),
      E.jsx(lr, { form: e }),
      E.jsx(dr, { form: e }),
      E.jsx(`div`, {
        children: Q.map(([t, n]) =>
          E.jsx(
            x,
            {
              isOn: !!e.item[t],
              onChange: n => e.change({ [t]: n }),
              children: E.jsx(`span`, { className: `text-sm font-normal`, children: n }),
            },
            t,
          ),
        ),
      }),
    ],
  });
function lr({ form: { item: e, change: t } }) {
  const n = e.styles?.length ? e.styles : te(e);
  const r = e => {
    t({ styles: c.filter(t => (t === e ? !n.includes(e) : n.includes(t))) });
  };
  return E.jsxs(`div`, {
    className: `grid gap-1.5`,
    role: `group`,
    'aria-label': `Styles`,
    children: [
      E.jsx(`span`, { className: `text-sm font-medium`, children: `Styles` }),
      E.jsx(`div`, {
        className: `flex flex-wrap gap-2`,
        children: c.map(e =>
          E.jsx(K, { isOn: n.includes(e), onClick: () => r(e), children: u[e].label }, e),
        ),
      }),
    ],
  });
}
var ur = { light: 0.7, warm: 1.35 };
var $ = e => ee({ ...e, warm: void 0 });
function dr({ form: { item: e, change: t } }) {
  return E.jsx(P, {
    label: `Warmth`,
    children: E.jsx(b, {
      label: `Warmth`,
      value: (function (e) {
        const t = $(e);
        return e.warm === void 0
          ? `usual`
          : e.warm < t * 0.9
            ? `light`
            : e.warm > t * 1.1
              ? `warm`
              : `usual`;
      })(e),
      onChange: n => {
        t(n === `usual` ? { warm: void 0 } : { warm: Math.round($(e) * ur[n] * 100) / 100 });
      },
      options: [
        [`light`, `Lighter`],
        [`usual`, `Usual`],
        [`warm`, `Warmer`],
      ],
    }),
  });
}
var ei = [
  `name`,
  `brand`,
  `type`,
  `colour`,
  `comp`,
  `care`,
  `size`,
  `price`,
  `fit`,
  `code`,
  `look`,
  `styles`,
];
var ti = e => ei.includes(e);
var ni = e => ({
  id: ``,
  type: `tee`,
  name: ``,
  brand: ``,
  colour: ``,
  hex: `#8a8d94`,
  pattern: `plain`,
  texture: `jersey`,
  size: ``,
  comp: [],
  tags: [],
  status: `ready`,
  wears: 0,
  total: 0,
  photos: {},
  src: {},
  created: 0,
  updated: 0,
  ...e,
});
function ri({ value: e, onChange: t, unsure: n = [], missing: r = [] }) {
  const [i, a] = T.useState([]);
  return {
    item: ni(e),
    type: e.type,
    change: n => {
      const r = Object.keys(n);
      a(e => [...new Set([...e, ...r])]);
      const i = r.filter(ti);
      if (!i.length) {
        t(n);
        return;
      }
      const o = Object.fromEntries(i.map(e => [e, `you`]));
      t({ ...n, src: { ...e.src, ...o } });
    },
    needsCheck: e => n.includes(e) && !i.includes(e),
    isMissing: e => r.includes(e),
  };
}
var ii = [
  `care`,
  `code`,
  `after`,
  `f`,
  `warm`,
  `pattern`,
  `texture`,
  `bought`,
  `store`,
  `url`,
  `notes`,
  `tags`,
];
function ai({ needsCheck: e }) {
  const t = ii.filter(e).join();
  const [n, r] = T.useState(!!t);
  return (
    T.useEffect(() => {
      t && r(!0);
    }, [t]),
    [n, r]
  );
}
function oi({ sizes: e, extra: t, hasOwnPage: n, ...r }) {
  const i = ri(r);
  const [a, o] = ai(i);
  return E.jsxs(`div`, {
    className: `grid gap-2`,
    children: [
      E.jsx(sn, { form: i, sizes: e, extra: t }),
      E.jsx(ce, {
        type: `single`,
        collapsible: !0,
        value: a ? `more` : ``,
        onValueChange: e => o(!!e),
        className: `mt-3 border-t`,
        children: E.jsxs(se, {
          value: `more`,
          className: `border-b!`,
          children: [
            E.jsx(ae, {
              className: `items-center py-4 font-normal hover:no-underline`,
              children: `More`,
            }),
            E.jsxs(oe, {
              className: `grid gap-5 px-px pb-6`,
              children: [
                E.jsxs(`div`, {
                  className: `grid gap-2`,
                  children: [E.jsx(B, { form: i }), !n && E.jsx(tt, { form: i })],
                }),
                E.jsx(cr, { form: i }),
                E.jsx(rr, { form: i, hasOwnPage: n }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
var si = ({ label: e, onClick: t }) =>
  E.jsx(`button`, {
    type: `button`,
    className: `absolute top-0 right-0 grid size-11 place-items-center`,
    'aria-label': e,
    title: `Delete`,
    onClick: t,
    children: E.jsx(`span`, {
      className: `grid size-7 place-items-center rounded-full bg-black/60 text-white`,
      children: E.jsx(y, { name: `close`, size: 16 }),
    }),
  });

export { de as r, oi as n, si as t, ue as i };
