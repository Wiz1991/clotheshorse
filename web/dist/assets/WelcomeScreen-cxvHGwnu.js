import { n as C, t as re, i as S, r as w } from './accordion-CwMtDQt4.js';
import { t as _, r as g, n as h } from './BodyPhotos-Cd7IVVqf.js';
import { t as ie } from './Field-CdEbRToS.js';
import { f as D } from './figure-Bpbd1S1v.js';
import {
  fi as a,
  hr as c,
  ut as d,
  wr as f,
  di as i,
  jr as l,
  Y as n,
  gi as o,
  z as p,
  bt as r,
  gr as s,
  J as t,
  pi as u,
} from './index-BPINVgin.js';
import {
  h as b,
  g as ee,
  v as ne,
  n as te,
  _ as v,
  y as x,
  c as y,
} from './LookReading-BPwqPV-U.js';
import { t as E } from './NumberInput-BH412Y7j.js';
import { r as ae, n as T } from './PinPicture-DYI73WiH.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as m } from './use-arrival-BjjxERNK.js';

var O = e(o(), 1);
var k = a();
function A() {
  const { s: e } = d();
  return k.jsxs(`div`, {
    className: `grid gap-8`,
    children: [k.jsx(v, {}, e.settings.look.note), k.jsx(ne, {})],
  });
}
var j = [
  {
    start: `photo`,
    icon: `plus`,
    title: `Your own clothes`,
    note: `Photos, barcode, shop link or receipt`,
  },
  { start: `mail`, icon: `mail`, title: `Order emails`, note: `Finds clothes bought online` },
  {
    start: `sample`,
    icon: `wardrobe`,
    title: `Sample wardrobe`,
    note: `A made-up wardrobe, removable`,
  },
];
var M = ({ isBusy: e, onStart: t }) =>
  k.jsxs(k.Fragment, {
    children: [
      k.jsx(c, { name: `empty`, className: `mx-auto mb-3` }),
      k.jsx(`ul`, {
        className: `divide-y border-y`,
        children: j.map(({ start: n, icon: r, title: i, note: a }) =>
          k.jsx(
            `li`,
            {
              children: k.jsxs(`button`, {
                type: `button`,
                disabled: e,
                onClick: () => t(n),
                className: `flex w-full items-center gap-4 py-3 text-left underline-offset-4 disabled:opacity-50 [&:hover_.t]:underline`,
                children: [
                  k.jsx(f, { name: r }),
                  k.jsxs(`span`, {
                    className: `flex-1`,
                    children: [
                      k.jsx(`span`, { className: `t block text-sm`, children: i }),
                      k.jsx(`span`, {
                        className: `block text-[13px] text-muted-foreground`,
                        children: a,
                      }),
                    ],
                  }),
                  k.jsx(f, { name: `next`, size: 18, stroke: `var(--muted-foreground)` }),
                ],
              }),
            },
            n,
          ),
        ),
      }),
    ],
  });
var N = [`chest`, `waist`, `hip`, `inseam`];
var P = 2.54;
var F = 1920;
var I = 13;
function L(e, t, n) {
  const r = e.body[n];
  return r === void 0 ? t[n] : (r ?? void 0);
}
var R = (e, t) => (e.born === void 0 ? t : (e.born ?? void 0));
function z(e, t) {
  const [n, r] = y[e];
  return t !== void 0 && (t < n || t > r);
}
var B = e => e !== void 0 && (e < F || e > new Date().getFullYear() - I);
function V(e, { body: t, look: n }) {
  const r = [`height`, ...N];
  return B(R(e, n.born)) || r.some(n => z(n, L(e, t, n)));
}
var H = (e, t) => (t === `in` ? Math.round((e / P) * 4) / 4 : Math.round(e * 10) / 10);
var U = (e, t) => Math.round(e * (t === `in` ? P : 1) * 10) / 10;
var W = (e, t) => String(Math.round(e / (t === `in` ? P : 1)));
function G(e, t) {
  const n = { ...e };
  for (const [e, r] of Object.entries(t)) {
    r === null ? delete n[e] : (n[e] = r);
  }
  return n;
}
function K(e, t) {
  return {
    ...(Object.keys(e.body).length && { body: G(t.body, e.body) }),
    ...(Object.keys(e.sizes).length && {
      sizes: (function (e, t) {
        const n = Object.entries({ ...e, ...t })
          .map(([e, t]) => [e, t.trim()])
          .filter(([, e]) => e);
        return Object.fromEntries(n);
      })(t.sizes, e.sizes),
    }),
    ...(e.born !== void 0 && { look: { born: e.born } }),
    ...(e.dept && { dept: e.dept }),
  };
}
var q = `${T} aria-invalid:border-destructive`;
function J({ part: e, value: t, onChange: n, onLeave: r, wasTried: i, example: a }) {
  const o = D();
  const s = x.find(([t]) => t === e)[1];
  return k.jsxs(`label`, {
    className: `grid content-start gap-1.5 text-sm`,
    children: [
      s,
      k.jsxs(`span`, {
        className: `relative`,
        children: [
          k.jsx(
            E,
            {
              className: u(T, `pr-9 aria-invalid:border-destructive`),
              value: t === void 0 ? void 0 : H(t, o),
              onChange: e => n(e ? U(e, o) : null),
              onBlurCapture: r,
              'aria-label': `${s}, ${o}`,
              'aria-invalid': i && z(e, t),
              placeholder: a ? W(a, o) : void 0,
            },
            o,
          ),
          k.jsx(`span`, {
            className: `pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[13px] font-normal text-muted-foreground`,
            'aria-hidden': `true`,
            children: o,
          }),
        ],
      }),
    ],
  });
}
var oe = `fit-step`;
var se = { body: {}, sizes: {} };
var ce = 175;
var le = [
  { kind: `top`, label: `Top`, example: `M` },
  { kind: `bottom`, label: `Bottoms`, example: `32` },
  { kind: `shoes`, label: `Shoes`, example: `43` },
];
function ue({ draft: e = se, onChange: t, onSaved: n }) {
  const { s: r, act: i } = d();
  const { settings: a } = r;
  const [o, s] = O.useState(!1);
  const c = async t => {
    if ((t.preventDefault(), V(e, a))) {
      s(!0);
      return;
    }
    const r = K(e, a);
    (!(Object.keys(r).length > 0) || (await i(`PATCH`, `/api/settings`, r, `Saved`))) && n();
  };
  const l = (n, r) =>
    k.jsx(
      J,
      {
        part: n,
        value: L(e, a.body, n),
        onChange: r => t({ ...e, body: { ...e.body, [n]: r } }),
        onLeave: () => s(!0),
        wasTried: o,
        example: r,
      },
      n,
    );
  const u = R(e, a.look.born);
  const f = N.some(t => L(e, a.body, t));
  return k.jsxs(`form`, {
    id: oe,
    noValidate: !0,
    onSubmit: c,
    className: `grid gap-5`,
    children: [
      k.jsxs(`div`, {
        className: `flex flex-wrap justify-between gap-x-4 gap-y-5 text-sm`,
        children: [
          k.jsx(Y, {
            title: `Department`,
            children: k.jsx(ee, { value: e.dept ?? a.dept, onChange: n => t({ ...e, dept: n }) }),
          }),
          k.jsx(Y, { title: `Units`, children: k.jsx(b, {}) }),
        ],
      }),
      k.jsxs(`div`, {
        className: `grid grid-cols-2 gap-3`,
        children: [
          l(`height`, ce),
          k.jsxs(`label`, {
            className: `grid content-start gap-1.5 text-sm`,
            children: [
              `Birth year`,
              k.jsx(E, {
                className: q,
                inputMode: `numeric`,
                value: u,
                onChange: n => t({ ...e, born: n ?? null }),
                onBlurCapture: () => s(!0),
                'aria-invalid': o && B(u),
                placeholder: `1999`,
              }),
            ],
          }),
        ],
      }),
      k.jsx(de, {
        sizes: { ...a.sizes, ...e.sizes },
        onChange: (n, r) => t({ ...e, sizes: { ...e.sizes, [n]: r } }),
      }),
      k.jsx(et, { isOpen: f, children: N.map(e => l(e)) }),
    ],
  });
}
var Y = ({ title: e, children: t }) =>
  k.jsxs(`div`, {
    className: `grid gap-1.5`,
    children: [k.jsx(`span`, { className: `font-medium`, 'aria-hidden': `true`, children: e }), t],
  });
var de = ({ sizes: e, onChange: t }) =>
  k.jsxs(`fieldset`, {
    children: [
      k.jsx(`legend`, { className: `mb-1.5 text-sm font-medium`, children: `Usual sizes` }),
      k.jsx(`div`, {
        className: `grid grid-cols-3 gap-3`,
        children: le.map(({ kind: r, label: i, example: a }) =>
          k.jsx(
            ie,
            {
              label: i,
              children: k.jsx(n, {
                className: ae,
                value: e[r] ?? ``,
                maxLength: 40,
                autoComplete: `off`,
                autoCapitalize: `characters`,
                placeholder: a,
                onChange: e => t(r, e.target.value),
              }),
            },
            r,
          ),
        ),
      }),
    ],
  });
var et = ({ isOpen: e, children: t }) =>
  k.jsx(re, {
    type: `single`,
    collapsible: !0,
    defaultValue: e ? `tape` : void 0,
    className: `border-y`,
    children: k.jsxs(w, {
      value: `tape`,
      className: `-mx-1`,
      children: [
        k.jsx(S, {
          className: `items-center px-1 py-3 font-normal hover:no-underline`,
          children: `Measurements`,
        }),
        k.jsx(C, {
          children: k.jsx(`div`, { className: `grid grid-cols-2 gap-3 px-1`, children: t }),
        }),
      ],
    }),
  });
var tt = () => isSecureContext && `geolocation` in navigator;
function nt({ welcome: e }) {
  const { s: n } = d();
  const { place: r } = n.settings;
  return k.jsxs(k.Fragment, {
    children: [
      r &&
        k.jsxs(`p`, {
          className: `flex items-center gap-2 text-sm`,
          children: [k.jsx(f, { name: `ok`, size: 16 }), r.name],
        }),
      k.jsx(t, { onPick: e.savePlace, hasSuggestion: !r }),
      tt() &&
        k.jsx(l, {
          type: `button`,
          variant: `outline`,
          size: `sm`,
          className: `justify-self-start`,
          disabled: e.isBusy,
          onClick: e.locate,
          children: e.isLocating ? `Locating` : `Use location`,
        }),
    ],
  });
}
var X = ({ bodyPhotos: e }) => g.filter(t => e.some(e => e.kind === t)).length;
function rt({ onCamera: e }) {
  const { s: t } = d();
  const n = X(t) > 0;
  return k.jsxs(k.Fragment, {
    children: [
      k.jsx(_, { kinds: g, className: `grid-cols-3` }),
      k.jsxs(`div`, {
        className: `flex flex-wrap gap-2`,
        children: [
          k.jsx(l, {
            type: `button`,
            variant: n ? `outline` : `default`,
            onClick: () => e(`camera`),
            children: n ? `Retake` : `Take photos`,
          }),
          k.jsx(l, {
            type: `button`,
            variant: `outline`,
            onClick: () => e(`files`),
            children: `Choose photos`,
          }),
        ],
      }),
      n && k.jsx(`div`, { className: `mt-3`, children: k.jsx(te, {}) }),
    ],
  });
}
var Z = `dresser.welcome`;
function it(e) {
  try {
    const t = sessionStorage.getItem(Z) ?? `null`;
    const n = JSON.parse(t);
    if (n?.who === e && n.step >= 1 && n.step <= 5) {
      return n;
    }
  } catch {}
  return { who: e, step: 1 };
}
var at = { mail: `add-email`, photo: `add`, sample: `today`, none: `today` };
var ot = 12e3;
var st = 36e5;
var Q = e => Math.round(e * 100) / 100;
function ct() {
  const { s: e, act: t, say: n } = d();
  const [r, i] = O.useState(() => it(e.who ?? ``));
  const [a, o] = O.useState(null);
  const { step: c } = r;
  const l = e =>
    i(t => {
      const n = { ...t, ...e };
      return (
        (function (e) {
          try {
            sessionStorage.setItem(Z, JSON.stringify(e));
          } catch {}
        })(n),
        n
      );
    });
  const u = async e => {
    o(e);
    const n =
      e === `sample`
        ? await t(`POST`, `/api/sample`, void 0, `Sample added`)
        : await t(`PATCH`, `/api/settings`, { onboarded: !0 });
    o(null),
      n &&
        ((function () {
          try {
            sessionStorage.removeItem(Z);
          } catch {}
        })(),
        s(at[e]));
  };
  const f = () => (c < 5 ? l({ step: c + 1 }) : u(`none`));
  const m = async ({ name: e, lat: n, lon: r, code: i }) => {
    o(`place`);
    const a = i && p(i);
    const s = await t(`PATCH`, `/api/settings`, {
      place: { name: e, lat: n, lon: r },
      ...(a && { country: i, currency: a }),
    });
    o(null), s && l({ step: 5 });
  };
  return {
    step: c,
    fit: r.fit,
    isBusy: a !== null,
    isLocating: a === `here`,
    change: l,
    goNext: f,
    start: u,
    savePlace: m,
    locate: () => {
      o(`here`),
        navigator.geolocation.getCurrentPosition(
          ({ coords: e }) => m({ name: `My area`, lat: Q(e.latitude), lon: Q(e.longitude) }),
          e => {
            o(null);
            const t = e.code === 1 ? `Location is off` : `No location found`;
            n(`${t}. Type a town`, { bad: !0 });
          },
          { timeout: ot, maximumAge: st },
        );
    },
  };
}
var lt = ({ step: e, canClose: t }) =>
  k.jsxs(k.Fragment, {
    children: [
      k.jsxs(`div`, {
        className: `mb-8 flex min-h-11 items-center justify-between gap-4`,
        children: [
          k.jsx(i, { size: 32, title: `Komoda` }),
          k.jsxs(`span`, {
            className: u(`text-sm text-muted-foreground`, t && `mr-9`),
            children: [e, ` of `, 5],
          }),
        ],
      }),
      t &&
        k.jsx(l, {
          asChild: !0,
          variant: `ghost`,
          size: `icon`,
          title: `Close`,
          className: `absolute top-3 right-2 lg:top-[calc(12vh-.5rem)]`,
          children: k.jsx(`a`, {
            href: `#you-settings`,
            'aria-label': `Close`,
            children: k.jsx(f, { name: `close` }),
          }),
        }),
    ],
  });
var $ = () => k.jsxs(k.Fragment, { children: [k.jsx(f, { name: `next`, size: 18 }), `Next`] });
function ut({ welcome: e, isDone: t }) {
  const { step: n, isBusy: r, change: i, goNext: a } = e;
  const o = n === 2;
  const s = n === 3;
  return k.jsxs(`div`, {
    className: `mt-8 flex items-center justify-between`,
    children: [
      n > 1
        ? k.jsx(l, {
            type: `button`,
            variant: `ghost`,
            className: `-ml-4 px-4`,
            disabled: r,
            onClick: () => i({ step: n - 1 }),
            children: `Back`,
          })
        : k.jsx(`span`, {}),
      k.jsxs(`div`, {
        className: `flex gap-2`,
        children: [
          !t &&
            k.jsx(l, {
              type: `button`,
              variant: `ghost`,
              className: u(`px-4`, !o && !s && `-mr-4`),
              disabled: r,
              onClick: a,
              children: `Skip`,
            }),
          (t || s) && k.jsx(l, { type: `button`, onClick: a, children: k.jsx($, {}) }),
          o && k.jsx(l, { form: `fit-step`, children: k.jsx($, {}) }),
        ],
      }),
    ],
  });
}
var dt = {
  1: {
    title: `Photos of you`,
    reason: `For trying clothes on. They stay on your server until you use them.`,
  },
  2: { title: `Fit`, reason: `To tell what will fit you.` },
  3: { title: `Style`, reason: `For outfits and what to buy.` },
  4: { title: `Location`, reason: `For the weather.` },
  5: { title: `Add clothes` },
};
function en() {
  const { s: e } = d();
  const t = ct();
  const [n, i] = O.useState(null);
  const { step: a } = t;
  const o = (function (e) {
    const t = O.useRef(null);
    const n = O.useRef(!0);
    return (
      O.useEffect(() => {
        n.current ? (n.current = !1) : (t.current?.focus({ preventScroll: !0 }), scrollTo(0, 0));
      }, [e]),
      t
    );
  })(a);
  const s = m(a);
  const { title: c, reason: l } = dt[a];
  const u = (a === 1 && X(e) > 0) || (a === 4 && !!e.settings.place);
  return k.jsxs(`div`, {
    className: `relative mx-auto w-full max-w-md overflow-x-clip px-4 pt-5 pb-16 lg:pt-[12vh]`,
    children: [
      k.jsx(lt, { step: a, canClose: e.settings.onboarded }),
      k.jsxs(`div`, {
        ref: s,
        children: [
          k.jsxs(`div`, {
            className: `mb-5 grid gap-1`,
            children: [
              k.jsx(`h1`, {
                ref: o,
                tabIndex: -1,
                className: `text-2xl font-medium outline-none`,
                children: c,
              }),
              l && k.jsx(`p`, { className: `text-[15px] text-muted-foreground`, children: l }),
            ],
          }),
          k.jsx(`div`, {
            className: `grid gap-3`,
            children: k.jsx(tn, { welcome: t, onCamera: i }),
          }),
        ],
      }),
      k.jsx(ut, { welcome: t, isDone: u }),
      n &&
        k.jsx(h, {
          startsWithFiles: n === `files`,
          close: () => i(null),
          onSaved: () => {
            i(null), r(e, `read`) || t.change({ step: 2 });
          },
        }),
    ],
  });
}
function tn({ welcome: e, onCamera: t }) {
  switch (e.step) {
    case 1:
      return k.jsx(rt, { onCamera: t });
    case 2:
      return k.jsx(ue, {
        draft: e.fit,
        onChange: t => e.change({ fit: t }),
        onSaved: () => e.change({ step: 3, fit: void 0 }),
      });
    case 3:
      return k.jsx(A, {});
    case 4:
      return k.jsx(nt, { welcome: e });
    default:
      return k.jsx(M, { isBusy: e.isBusy, onStart: e.start });
  }
}

export { en as WelcomeScreen };
