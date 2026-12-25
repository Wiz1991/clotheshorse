import {
  Zr as a,
  ei as c,
  ii as d,
  ni as f,
  Xr as i,
  fi as l,
  ri as m,
  Or as n,
  ai as o,
  pi as p,
  Qr as r,
  ci as s,
  $r as t,
  gi as u,
} from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var h = e(u(), 1);
var g = l();
var _ = Object.defineProperty;
var v = (e, t) => _(e, `name`, { value: t, configurable: !0 });
var y = `Collapsible`;
var [b, x] = d(y);
var [S, C] = b(y);
var w = h.forwardRef(
  v(function (e, n) {
    const {
      __scopeCollapsible: r,
      open: i,
      defaultOpen: s,
      disabled: c,
      onOpenChange: l,
      ...u
    } = e;
    const [d, f] = t({ prop: i, defaultProp: s ?? !1, onChange: l, caller: y });
    return g.jsx(S, {
      scope: r,
      disabled: c,
      contentId: a(),
      open: d,
      onOpenToggle: h.useCallback(() => f(e => !e), [f]),
      children: g.jsx(o.div, {
        'data-state': k(d),
        'data-disabled': c ? `` : void 0,
        ...u,
        ref: n,
      }),
    });
  }, `Collapsible`),
);
var T = `CollapsibleTrigger`;
var E = h.forwardRef(
  v(function (e, t) {
    const { __scopeCollapsible: n, ...r } = e;
    const i = C(T, n);
    return g.jsx(o.button, {
      type: `button`,
      'aria-controls': i.open ? i.contentId : void 0,
      'aria-expanded': i.open || !1,
      'data-state': k(i.open),
      'data-disabled': i.disabled ? `` : void 0,
      disabled: i.disabled,
      ...r,
      ref: t,
      onClick: c(e.onClick, i.onOpenToggle),
    });
  }, `CollapsibleTrigger`),
);
var D = `CollapsibleContent`;
var O = h.forwardRef(
  v(function (e, t) {
    const { forceMount: n, ...i } = e;
    const a = C(D, e.__scopeCollapsible);
    return g.jsx(r, {
      present: n || a.open,
      children: ({ present: e }) => g.jsx(ee, { ...i, ref: t, present: e }),
    });
  }, `CollapsibleContent`),
);
var ee = h.forwardRef(
  v(function (e, t) {
    const { __scopeCollapsible: n, present: r, children: i, ...a } = e;
    const c = C(D, n);
    const [l, u] = h.useState(r);
    const d = h.useRef(null);
    const f = s(t, d);
    const p = h.useRef(void 0);
    const _ = p.current;
    const v = h.useRef(void 0);
    const y = v.current;
    const b = c.open || l;
    const x = h.useRef(b);
    const S = h.useRef(void 0);
    return (
      h.useEffect(() => {
        const e = requestAnimationFrame(() => (x.current = !1));
        return () => cancelAnimationFrame(e);
      }, []),
      m(() => {
        const e = d.current;
        if (e) {
          (S.current = S.current || {
            transitionDuration: e.style.transitionDuration,
            animationName: e.style.animationName,
          }),
            (e.style.transitionDuration = `0s`),
            (e.style.animationName = `none`);
          const t = e.getBoundingClientRect();
          (p.current = t.height),
            (v.current = t.width),
            x.current ||
              ((e.style.transitionDuration = S.current.transitionDuration),
              (e.style.animationName = S.current.animationName)),
            u(r);
        }
      }, [c.open, r]),
      g.jsx(o.div, {
        'data-state': k(c.open),
        'data-disabled': c.disabled ? `` : void 0,
        id: c.contentId,
        hidden: !b,
        ...a,
        ref: f,
        style: {
          '--radix-collapsible-content-height': _ === void 0 ? void 0 : `${_}px`,
          '--radix-collapsible-content-width': y === void 0 ? void 0 : `${y}px`,
          ...e.style,
        },
        children: b && i,
      })
    );
  }, `CollapsibleContentImpl`),
);
function k(e) {
  return e ? `open` : `closed`;
}
v(k, `getState`);
var A = Object.defineProperty;
var j = (e, t) => A(e, `name`, { value: t, configurable: !0 });
var M = { Single: `single`, Multiple: `multiple` };
var N = { Vertical: `vertical`, Horizontal: `horizontal` };
var P = { LTR: `ltr`, RTL: `rtl` };
var F = `Accordion`;
var te = [`Home`, `End`, `ArrowDown`, `ArrowUp`, `ArrowLeft`, `ArrowRight`];
var [I, { useGetCollection: ne, createCollectionScope: re }] = f(F);
var [L, ie] = d(F, [re, x]);
var R = x();
var z = h.forwardRef(
  j(function (e, t) {
    const { type: n, ...r } = e;
    const i = r;
    const a = r;
    return g.jsx(I.Provider, {
      scope: e.__scopeAccordion,
      children: n === M.Multiple ? g.jsx(G, { ...a, ref: t }) : g.jsx(W, { ...i, ref: t }),
    });
  }, `Accordion`),
);
var [B, V] = L(F);
var [H, U] = L(F, { collapsible: !1 });
var W = h.forwardRef(
  j(function (e, n) {
    const {
      value: r,
      defaultValue: i,
      onValueChange: a = j(() => {}, `onValueChange`),
      collapsible: o = !1,
      ...s
    } = e;
    const [c, l] = t({ prop: r, defaultProp: i ?? ``, onChange: a, caller: F });
    return g.jsx(B, {
      scope: e.__scopeAccordion,
      value: h.useMemo(() => (c ? [c] : []), [c]),
      onItemOpen: l,
      onItemClose: h.useCallback(() => o && l(``), [o, l]),
      children: g.jsx(H, {
        scope: e.__scopeAccordion,
        collapsible: o,
        children: g.jsx(J, { ...s, ref: n }),
      }),
    });
  }, `AccordionImplSingle`),
);
var G = h.forwardRef(
  j(function (e, n) {
    const { value: r, defaultValue: i, onValueChange: a = j(() => {}, `onValueChange`), ...o } = e;
    const [s, c] = t({ prop: r, defaultProp: i ?? [], onChange: a, caller: F });
    const l = h.useCallback(e => c((t = []) => [...t, e]), [c]);
    const u = h.useCallback(e => c((t = []) => t.filter(t => t !== e)), [c]);
    return g.jsx(B, {
      scope: e.__scopeAccordion,
      value: s,
      onItemOpen: l,
      onItemClose: u,
      children: g.jsx(H, {
        scope: e.__scopeAccordion,
        collapsible: !0,
        children: g.jsx(J, { ...o, ref: n }),
      }),
    });
  }, `AccordionImplMultiple`),
);
var [K, q] = L(F);
var J = h.forwardRef(
  j(function (e, t) {
    const { __scopeAccordion: n, disabled: r, dir: a, orientation: l = N.Vertical, ...u } = e;
    const d = h.useRef(null);
    const f = s(d, t);
    const p = ne(n);
    const m = i(a) === P.LTR;
    const _ = c(e.onKeyDown, e => {
      if (!te.includes(e.key)) {
        return;
      }
      const t = p();
      const n = e.target;
      const r = t.filter(([, e]) => !e.element.disabled);
      const i = r.findIndex(([, e]) => e.element === n);
      const a = r.size;
      if (i === -1) {
        return;
      }
      e.preventDefault();
      let o = i;
      const s = a - 1;
      const c = j(() => {
        (o = i + 1) > s && (o = 0);
      }, `moveNext`);
      const u = j(() => {
        (o = i - 1) < 0 && (o = s);
      }, `movePrev`);
      switch (e.key) {
        case `Home`:
          o = 0;
          break;
        case `End`:
          o = s;
          break;
        case `ArrowRight`:
          l === N.Horizontal && (m ? c() : u());
          break;
        case `ArrowDown`:
          l === N.Vertical && c();
          break;
        case `ArrowLeft`:
          l === N.Horizontal && (m ? u() : c());
          break;
        case `ArrowUp`:
          l === N.Vertical && u();
      }
      const d = o % a;
      r.at(d)?.element.focus();
    });
    return g.jsx(K, {
      scope: n,
      disabled: r,
      direction: a,
      orientation: l,
      children: g.jsx(I.Slot, {
        scope: n,
        children: g.jsx(o.div, { ...u, 'data-orientation': l, ref: f, onKeyDown: r ? void 0 : _ }),
      }),
    });
  }, `AccordionImpl`),
);
var Y = `AccordionItem`;
var [ae, X] = L(Y);
var Z = h.forwardRef(
  j(function (e, t) {
    const { __scopeAccordion: n, value: r, ...i } = e;
    const o = q(Y, n);
    const s = V(Y, n);
    const c = R(n);
    const l = a();
    const u = (r && s.value.includes(r)) || !1;
    const d = o.disabled || e.disabled;
    return g.jsx(ae, {
      scope: n,
      open: u,
      disabled: d,
      triggerId: l,
      children: g.jsx(w, {
        'data-orientation': o.orientation,
        'data-state': $(u),
        ...c,
        ...i,
        ref: t,
        disabled: d,
        open: u,
        onOpenChange: e => {
          e ? s.onItemOpen(r) : s.onItemClose(r);
        },
      }),
    });
  }, `AccordionItem`),
);
var oe = `AccordionHeader`;
var se = h.forwardRef(
  j(function (e, t) {
    const { __scopeAccordion: n, ...r } = e;
    const i = q(F, n);
    const a = X(oe, n);
    return g.jsx(o.h3, {
      'data-orientation': i.orientation,
      'data-state': $(a.open),
      'data-disabled': a.disabled ? `` : void 0,
      ...r,
      ref: t,
    });
  }, `AccordionHeader`),
);
var Q = `AccordionTrigger`;
var ce = h.forwardRef(
  j(function (e, t) {
    const { __scopeAccordion: n, ...r } = e;
    const i = q(F, n);
    const a = X(Q, n);
    const o = U(Q, n);
    const s = R(n);
    return g.jsx(I.ItemSlot, {
      scope: n,
      children: g.jsx(E, {
        'aria-disabled': (a.open && !o.collapsible) || void 0,
        'data-orientation': i.orientation,
        id: a.triggerId,
        ...s,
        ...r,
        ref: t,
      }),
    });
  }, `AccordionTrigger`),
);
var le = `AccordionContent`;
var ue = h.forwardRef(
  j(function (e, t) {
    const { __scopeAccordion: n, ...r } = e;
    const i = q(F, n);
    const a = X(le, n);
    const o = R(n);
    return g.jsx(O, {
      role: `region`,
      'aria-labelledby': a.triggerId,
      'data-orientation': i.orientation,
      ...o,
      ...r,
      ref: t,
      style: {
        '--radix-accordion-content-height': `var(--radix-collapsible-content-height)`,
        '--radix-accordion-content-width': `var(--radix-collapsible-content-width)`,
        ...e.style,
      },
    });
  }, `AccordionContent`),
);
function $(e) {
  return e ? `open` : `closed`;
}
j($, `getState`);
function de({ ...e }) {
  return g.jsx(z, { 'data-slot': `accordion`, ...e });
}
function et({ className: e, ...t }) {
  return g.jsx(Z, {
    'data-slot': `accordion-item`,
    className: p(`border-b last:border-b-0`, e),
    ...t,
  });
}
function tt({ className: e, children: t, ...r }) {
  return g.jsx(se, {
    className: `flex`,
    children: g.jsxs(ce, {
      'data-slot': `accordion-trigger`,
      className: p(
        `flex flex-1 items-start justify-between gap-4 rounded-md py-4 text-left text-sm font-medium transition-all outline-none hover:underline focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&[data-state=open]>svg]:rotate-180`,
        e,
      ),
      ...r,
      children: [
        t,
        g.jsx(n, {
          className: `pointer-events-none size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-transform duration-(--move-time) ease-(--move)`,
        }),
      ],
    }),
  });
}
function nt({ className: e, children: t, ...n }) {
  return g.jsx(ue, {
    'data-slot': `accordion-content`,
    className: `overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down`,
    ...n,
    children: g.jsx(`div`, { className: p(`pt-0 pb-4`, e), children: t }),
  });
}

export { de as t, et as r, nt as n, tt as i };
