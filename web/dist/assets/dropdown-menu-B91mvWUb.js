import {
  Xr as _,
  Hr as a,
  ci as b,
  gi as C,
  Lr as c,
  ri as D,
  Pr as d,
  pi as E,
  Yr as ee,
  Qr as f,
  Wr as g,
  Vr as h,
  Gr as i,
  Mr as l,
  Ur as m,
  Br as n,
  si as ne,
  ti as O,
  Jr as o,
  Rr as p,
  Fr as r,
  zr as re,
  fi as S,
  Kr as s,
  oi as T,
  $r as t,
  qr as te,
  Nr as u,
  Zr as v,
  ii as w,
  ei as x,
  ai as y,
} from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var k = e(C(), 1);
var A = S();
var j = Object.defineProperty;
var M = (e, t) => j(e, `name`, { value: t, configurable: !0 });
var N = `rovingFocusGroup.onEntryFocus`;
var P = { bubbles: !1, cancelable: !0 };
var F = `RovingFocusGroup`;
var [I, ie, L] = O(F);
var [R, z] = w(F, [L]);
var B = { Vertical: `vertical`, Horizontal: `horizontal` };
var ae = { LTR: `ltr`, RTL: `rtl` };
var [V, oe] = R(F);
var se = k.forwardRef(
  M(function (e, t) {
    return A.jsx(I.Provider, {
      scope: e.__scopeRovingFocusGroup,
      children: A.jsx(I.Slot, {
        scope: e.__scopeRovingFocusGroup,
        children: A.jsx(ce, { ...e, ref: t }),
      }),
    });
  }, `RovingFocusGroup`),
);
var ce = k.forwardRef(
  M(function (e, n) {
    const {
      __scopeRovingFocusGroup: r,
      orientation: i,
      loop: a = !1,
      dir: o,
      currentTabStopId: s,
      defaultCurrentTabStopId: c,
      onCurrentTabStopIdChange: l,
      onEntryFocus: u,
      preventScrollOnEntryFocus: d = !1,
      ...f
    } = e;
    const p = k.useRef(null);
    const m = b(n, p);
    const h = _(o);
    const [g, v] = t({ prop: s, defaultProp: c ?? null, onChange: l, caller: F });
    const [S, C] = k.useState(!1);
    const w = ee(u);
    const T = ie(r);
    const E = k.useRef(!1);
    const [te, D] = k.useState(0);
    return (
      k.useEffect(() => {
        const e = p.current;
        if (e) {
          return (e.addEventListener(N, w), () => e.removeEventListener(N, w));
        }
      }, [w]),
      A.jsx(V, {
        scope: r,
        orientation: i,
        dir: h,
        loop: a,
        currentTabStopId: g,
        onItemFocus: k.useCallback(e => v(e), [v]),
        onItemShiftTab: k.useCallback(() => C(!0), []),
        onFocusableItemAdd: k.useCallback(() => D(e => e + 1), []),
        onFocusableItemRemove: k.useCallback(() => D(e => e - 1), []),
        children: A.jsx(y.div, {
          tabIndex: S || te === 0 ? -1 : 0,
          'data-orientation': i,
          ...f,
          ref: m,
          style: { outline: `none`, ...e.style },
          onMouseDown: x(e.onMouseDown, () => {
            E.current = !0;
          }),
          onFocus: x(e.onFocus, e => {
            const t = !E.current;
            if (e.target === e.currentTarget && t && !S) {
              const t = new CustomEvent(N, P);
              if ((e.currentTarget.dispatchEvent(t), !t.defaultPrevented)) {
                const e = T().filter(e => e.focusable);
                W(
                  [e.find(e => e.active), e.find(e => e.id === g), ...e]
                    .filter(Boolean)
                    .map(e => e.ref.current),
                  d,
                );
              }
            }
            E.current = !1;
          }),
          onBlur: x(e.onBlur, () => C(!1)),
        }),
      })
    );
  }, `RovingFocusGroupImpl`),
);
var le = `RovingFocusGroupItem`;
var H = k.forwardRef(
  M(function (e, t) {
    const {
      __scopeRovingFocusGroup: n,
      focusable: r = !0,
      active: i = !1,
      tabStopId: a,
      children: o,
      ...s
    } = e;
    const l = v();
    const u = a || l;
    const d = oe(le, n);
    const f = d.currentTabStopId === u;
    const p = ie(n);
    const { onFocusableItemAdd: m, onFocusableItemRemove: h, currentTabStopId: g } = d;
    const _ = c();
    return (
      D(() => {
        if (_ && r) {
          return (m(), () => h());
        }
      }, [_, r, m, h]),
      k.useEffect(() => {
        if (!_ && r) {
          return (m(), () => h());
        }
      }, [_, r, m, h]),
      A.jsx(I.ItemSlot, {
        scope: n,
        id: u,
        focusable: r,
        active: i,
        children: A.jsx(y.span, {
          tabIndex: f ? 0 : -1,
          'data-orientation': d.orientation,
          ...s,
          ref: t,
          onMouseDown: x(e.onMouseDown, e => {
            r ? d.onItemFocus(u) : e.preventDefault();
          }),
          onFocus: x(e.onFocus, () => d.onItemFocus(u)),
          onKeyDown: x(e.onKeyDown, e => {
            if (e.key === `Tab` && e.shiftKey) {
              d.onItemShiftTab();
              return;
            }
            if (e.target !== e.currentTarget) {
              return;
            }
            const t = de(e, d.orientation, d.dir);
            if (t !== void 0) {
              if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) {
                return;
              }
              e.preventDefault();
              let n = p()
                .filter(e => e.focusable)
                .map(e => e.ref.current);
              if (t === `last`) {
                n.reverse();
              } else if (t === `prev` || t === `next`) {
                t === `prev` && n.reverse();
                const r = n.indexOf(e.currentTarget);
                n = d.loop ? et(n, r + 1) : n.slice(r + 1);
              }
              setTimeout(() => W(n));
            }
          }),
          children: typeof o == `function` ? o({ isCurrentTabStop: f, hasTabStop: g != null }) : o,
        }),
      })
    );
  }, `RovingFocusGroupItem`),
);
var U = {
  ArrowLeft: `prev`,
  ArrowUp: `prev`,
  ArrowRight: `next`,
  ArrowDown: `next`,
  PageUp: `first`,
  Home: `first`,
  PageDown: `last`,
  End: `last`,
};
function ue(e, t) {
  return t === ae.RTL
    ? e === `ArrowLeft`
      ? `ArrowRight`
      : e === `ArrowRight`
        ? `ArrowLeft`
        : e
    : e;
}
M(ue, `getDirectionAwareKey`);
function de(e, t, n) {
  const r = ue(e.key, n);
  if (
    !(t === B.Vertical && [`ArrowLeft`, `ArrowRight`].includes(r)) &&
    !(t === B.Horizontal && [`ArrowUp`, `ArrowDown`].includes(r))
  ) {
    return U[r];
  }
}
M(de, `getFocusIntent`);
function W(e, t = !1) {
  const n = document.activeElement;
  for (const r of e) {
    if (r === n || (r.focus({ preventScroll: t }), document.activeElement !== n)) {
      return;
    }
  }
}
M(W, `focusFirst`);
function et(e, t) {
  return e.map((n, r) => e[(t + r) % e.length]);
}
M(et, `wrapArray`);
var tt = Object.defineProperty;
var G = (e, t) => tt(e, `name`, { value: t, configurable: !0 });
var K = [`Enter`, ` `];
var nt = [`ArrowDown`, `PageUp`, `Home`];
var rt = [`ArrowUp`, `PageDown`, `End`];
var it = [...nt, ...rt];
[...K], [...K];
var q = `Menu`;
var [at, ot, st] = O(q);
var [J, ct] = w(q, [st, r, z]);
var lt = r();
var ut = z();
var [dt, Y] = J(q);
var [en, tn] = J(q);
var nn = G(e => {
  const { __scopeMenu: t, open: n = !1, children: r, dir: i, onOpenChange: a, modal: o = !0 } = e;
  const s = lt(t);
  const [c, u] = k.useState(null);
  const d = k.useRef(!1);
  const f = ee(a);
  const p = _(i);
  return (
    k.useEffect(() => {
      const e = G(() => {
        (d.current = !0),
          document.addEventListener(`pointerdown`, t, { capture: !0, once: !0 }),
          document.addEventListener(`pointermove`, t, { capture: !0, once: !0 });
      }, `handleKeyDown`);
      const t = G(() => (d.current = !1), `handlePointer`);
      return (
        document.addEventListener(`keydown`, e, { capture: !0 }),
        () => {
          document.removeEventListener(`keydown`, e, { capture: !0 }),
            document.removeEventListener(`pointerdown`, t, { capture: !0 }),
            document.removeEventListener(`pointermove`, t, { capture: !0 });
        }
      );
    }, []),
    k.useEffect(() => {
      if (!n) {
        return;
      }
      const e = G(() => f(!1), `handleBlur`);
      return (window.addEventListener(`blur`, e), () => window.removeEventListener(`blur`, e));
    }, [n, f]),
    A.jsx(l, {
      ...s,
      children: A.jsx(dt, {
        scope: t,
        open: n,
        onOpenChange: f,
        content: c,
        onContentChange: u,
        children: A.jsx(en, {
          scope: t,
          onClose: k.useCallback(() => f(!1), [f]),
          isUsingKeyboardRef: d,
          dir: p,
          modal: o,
          children: r,
        }),
      }),
    })
  );
}, `Menu`);
var rn = k.forwardRef(
  G(function (e, t) {
    const { __scopeMenu: n, ...r } = e;
    const i = lt(n);
    return A.jsx(u, { ...i, ...r, ref: t });
  }, `MenuAnchor`),
);
var an = `MenuPortal`;
var [on, sn] = J(an, { forceMount: void 0 });
var cn = G(e => {
  const { __scopeMenu: t, forceMount: n, children: r, container: i } = e;
  const a = Y(an, t);
  return A.jsx(on, {
    scope: t,
    forceMount: n,
    children: A.jsx(f, {
      present: n || a.open,
      children: A.jsx(h, { asChild: !0, container: i, children: r }),
    }),
  });
}, `MenuPortal`);
var X = `MenuContent`;
var [ln, un] = J(X);
var dn = k.forwardRef(
  G(function (e, t) {
    const n = sn(X, e.__scopeMenu);
    const { forceMount: r = n.forceMount, ...i } = e;
    const a = Y(X, e.__scopeMenu);
    const o = tn(X, e.__scopeMenu);
    return A.jsx(at.Provider, {
      scope: e.__scopeMenu,
      children: A.jsx(f, {
        present: r || a.open,
        children: A.jsx(at.Slot, {
          scope: e.__scopeMenu,
          children: o.modal ? A.jsx(er, { ...i, ref: t }) : A.jsx(tr, { ...i, ref: t }),
        }),
      }),
    });
  }, `MenuContent`),
);
var er = k.forwardRef(
  G(function (e, t) {
    const n = Y(X, e.__scopeMenu);
    const r = k.useRef(null);
    const i = b(t, r);
    const o = m();
    return (
      k.useEffect(() => {
        const e = r.current;
        if (e) {
          const t = e.ownerDocument;
          const n = [...o.elements].filter(e => e.ownerDocument === t);
          const r = p(new Set([e, ...n]), t.body);
          const i = o.subscribe(e => {
            if (e.ownerDocument === t) {
              return r.keep(e);
            }
          });
          return () => {
            i(), r();
          };
        }
      }, [o]),
      A.jsx(a, {
        registry: o,
        children: A.jsx(rr, {
          ...e,
          ref: i,
          trapFocus: n.open,
          disableOutsidePointerEvents: n.open,
          disableOutsideScroll: !0,
          onFocusOutside: x(e.onFocusOutside, e => e.preventDefault(), {
            checkForDefaultPrevented: !1,
          }),
          onDismiss: () => n.onOpenChange(!1),
        }),
      })
    );
  }, `MenuRootContentModal`),
);
var tr = k.forwardRef(
  G(function (e, t) {
    const n = Y(X, e.__scopeMenu);
    return A.jsx(rr, {
      ...e,
      ref: t,
      trapFocus: !1,
      disableOutsidePointerEvents: !1,
      disableOutsideScroll: !1,
      onDismiss: () => n.onOpenChange(!1),
    });
  }, `MenuRootContentNonModal`),
);
var nr = ne(`MenuContent.ScrollLock`);
var rr = k.forwardRef(
  G(function (e, t) {
    const {
      __scopeMenu: r,
      loop: a = !1,
      trapFocus: c,
      onOpenAutoFocus: l,
      onCloseAutoFocus: u,
      disableOutsidePointerEvents: f,
      onEntryFocus: p,
      onEscapeKeyDown: m,
      onPointerDownOutside: h,
      onFocusOutside: _,
      onInteractOutside: ee,
      onDismiss: v,
      disableOutsideScroll: y,
      ...S
    } = e;
    const C = Y(X, r);
    const w = tn(X, r);
    const T = lt(r);
    const E = ut(r);
    const D = ot(r);
    const [ne, O] = k.useState(null);
    const j = k.useRef(null);
    const [M, N] = k.useState(null);
    s(M);
    const { nodes: P, registry: F } = te();
    const I = !!(c || y);
    const ie = b(t, j, C.onContentChange, N);
    const L = k.useRef(0);
    const R = k.useRef(``);
    const z = k.useRef(0);
    const B = k.useRef(null);
    const ae = k.useRef(`right`);
    const V = k.useRef(0);
    const oe = k.useMemo(() => (y ? [j, ...P.map(e => ({ current: e }))] : []), [j, P, y]);
    const ce = y ? re : k.Fragment;
    const le = y ? { as: nr, allowPinchZoom: !0, shards: oe } : void 0;
    const H = G(e => {
      const t = R.current + e;
      const n = D().filter(e => !e.disabled);
      const r = document.activeElement;
      const i = n.find(e => e.ref.current === r)?.textValue;
      const a = si(
        n.map(e => e.textValue),
        t,
        i,
      );
      const o = n.find(e => e.textValue === a)?.ref.current;
      function s(e) {
        (R.current = e),
          window.clearTimeout(L.current),
          e !== `` && (L.current = window.setTimeout(() => s(``), 1e3));
      }
      G(s, `updateSearch`), s(t), o && setTimeout(() => o.focus());
    }, `handleTypeaheadSearch`);
    k.useEffect(() => () => window.clearTimeout(L.current), []), n();
    const U = k.useCallback(e => {
      let t = ae.current;
      return (
        e.type === `pointerleave` &&
          e.clientX !== V.current &&
          (t = e.clientX > V.current ? `right` : `left`),
        t === B.current?.side && li(e, B.current?.area)
      );
    }, []);
    return A.jsx(ln, {
      scope: r,
      searchRef: R,
      onItemEnter: k.useCallback(
        e => {
          (!C.open || U(e)) && e.preventDefault();
        },
        [C.open, U],
      ),
      onItemLeave: k.useCallback(
        e => {
          C.open && !U(e) && (j.current?.focus(), O(null));
        },
        [C.open, U],
      ),
      onTriggerLeave: k.useCallback(
        e => {
          U(e) && e.preventDefault();
        },
        [U],
      ),
      pointerGraceTimerRef: z,
      onPointerGraceIntentChange: k.useCallback(e => {
        B.current = e;
      }, []),
      children: A.jsx(i, {
        registry: I ? F : null,
        children: A.jsx(ce, {
          ...le,
          children: A.jsx(g, {
            asChild: !0,
            trapped: c,
            branches: P,
            onMountAutoFocus: x(l, e => {
              e.preventDefault(), j.current?.focus({ preventScroll: !0 });
            }),
            onUnmountAutoFocus: u,
            children: A.jsx(o, {
              asChild: !0,
              disableOutsidePointerEvents: f,
              onEscapeKeyDown: m,
              onPointerDownOutside: h,
              onFocusOutside: _,
              onInteractOutside: ee,
              onDismiss: v,
              children: A.jsx(se, {
                asChild: !0,
                ...E,
                dir: w.dir,
                orientation: `vertical`,
                loop: a,
                currentTabStopId: ne,
                onCurrentTabStopIdChange: O,
                onEntryFocus: x(p, e => {
                  w.isUsingKeyboardRef.current || e.preventDefault();
                }),
                preventScrollOnEntryFocus: !0,
                children: A.jsx(d, {
                  role: `menu`,
                  'aria-orientation': `vertical`,
                  'data-state': ri(C.open),
                  'data-radix-menu-content': ``,
                  dir: w.dir,
                  ...T,
                  ...S,
                  ref: ie,
                  style: { outline: `none`, ...S.style },
                  onKeyDown: x(S.onKeyDown, e => {
                    const t = e.target.closest(`[data-radix-menu-content]`) === e.currentTarget;
                    const n = e.ctrlKey || e.altKey || e.metaKey;
                    const r = e.key.length === 1;
                    t && (e.key === `Tab` && e.preventDefault(), !n && r && H(e.key));
                    const i = j.current;
                    if (e.target !== i || !it.includes(e.key)) {
                      return;
                    }
                    e.preventDefault();
                    const a = D()
                      .filter(e => !e.disabled)
                      .map(e => e.ref.current);
                    rt.includes(e.key) && a.reverse(), ai(a);
                  }),
                  onBlur: x(e.onBlur, e => {
                    e.currentTarget.contains(e.target) ||
                      (window.clearTimeout(L.current), (R.current = ``));
                  }),
                  onPointerMove: x(
                    e.onPointerMove,
                    Z(e => {
                      const t = e.target;
                      const n = V.current !== e.clientX;
                      if (e.currentTarget.contains(t) && n) {
                        const t = e.clientX > V.current ? `right` : `left`;
                        (ae.current = t), (V.current = e.clientX);
                      }
                    }),
                  ),
                }),
              }),
            }),
          }),
        }),
      }),
    });
  }, `MenuContentImpl`),
);
var ir = `MenuItem`;
var ar = `menu.itemSelect`;
var or = k.forwardRef(
  G(function (e, t) {
    const { disabled: n = !1, onSelect: r, ...i } = e;
    const a = k.useRef(null);
    const o = tn(ir, e.__scopeMenu);
    const s = un(ir, e.__scopeMenu);
    const c = b(t, a);
    const l = k.useRef(!1);
    const u = G(() => {
      const e = a.current;
      if (!n && e) {
        const t = new CustomEvent(ar, { bubbles: !0, cancelable: !0 });
        e.addEventListener(ar, e => r?.(e), { once: !0 }),
          T(e, t),
          t.defaultPrevented ? (l.current = !1) : o.onClose();
      }
    }, `handleSelect`);
    return A.jsx(sr, {
      ...i,
      ref: c,
      disabled: n,
      onClick: x(e.onClick, u),
      onPointerDown: t => {
        e.onPointerDown?.(t), (l.current = !0);
      },
      onPointerUp: x(e.onPointerUp, e => {
        l.current || e.currentTarget?.click();
      }),
      onKeyDown: x(e.onKeyDown, e => {
        n ||
          e.target !== e.currentTarget ||
          ((s.searchRef.current === `` || e.key !== ` `) &&
            K.includes(e.key) &&
            (e.currentTarget.click(), e.preventDefault()));
      }),
    });
  }, `MenuItem`),
);
var sr = k.forwardRef(
  G(function (e, t) {
    const { __scopeMenu: n, disabled: r = !1, textValue: i, ...a } = e;
    const o = un(ir, n);
    const s = ut(n);
    const c = k.useRef(null);
    const l = b(t, c);
    const [u, d] = k.useState(!1);
    const [f, p] = k.useState(``);
    return (
      k.useEffect(() => {
        const e = c.current;
        e && p((e.textContent ?? ``).trim());
      }, [a.children]),
      A.jsx(at.ItemSlot, {
        scope: n,
        disabled: r,
        textValue: i ?? f,
        children: A.jsx(H, {
          asChild: !0,
          ...s,
          focusable: !r,
          children: A.jsx(y.div, {
            role: `menuitem`,
            'data-highlighted': u ? `` : void 0,
            'aria-disabled': r || void 0,
            'data-disabled': r ? `` : void 0,
            ...a,
            ref: l,
            onPointerMove: x(
              e.onPointerMove,
              Z(e => {
                r
                  ? o.onItemLeave(e)
                  : (o.onItemEnter(e),
                    e.defaultPrevented || e.currentTarget.focus({ preventScroll: !0 }));
              }),
            ),
            onPointerLeave: x(
              e.onPointerLeave,
              Z(e => o.onItemLeave(e)),
            ),
            onFocus: x(e.onFocus, () => d(!0)),
            onBlur: x(e.onBlur, () => d(!1)),
          }),
        }),
      })
    );
  }, `MenuItemImpl`),
);
var [cr, lr] = J(`MenuRadioGroup`, { value: void 0, onValueChange: G(() => {}, `onValueChange`) });
var [ur, dr] = J(`MenuItemIndicator`, { checked: !1 });
var ei = k.forwardRef(
  G(function (e, t) {
    const { __scopeMenu: n, ...r } = e;
    return A.jsx(y.div, { role: `separator`, 'aria-orientation': `horizontal`, ...r, ref: t });
  }, `MenuSeparator`),
);
var [ti, ni] = J(`MenuSub`);
function ri(e) {
  return e ? `open` : `closed`;
}
G(ri, `getOpenState`);
function ii(e) {
  return e === `indeterminate`;
}
G(ii, `isIndeterminate`),
  G(function (e) {
    return ii(e) ? `indeterminate` : e ? `checked` : `unchecked`;
  }, `getCheckedState`);
function ai(e) {
  const t = document.activeElement;
  for (const n of e) {
    if (n === t || (n.focus(), document.activeElement !== t)) {
      return;
    }
  }
}
G(ai, `focusFirst`);
function oi(e, t) {
  return e.map((n, r) => e[(t + r) % e.length]);
}
G(oi, `wrapArray`);
function si(e, t, n) {
  const r = t.length > 1 && Array.from(t).every(e => e === t[0]) ? t[0] : t;
  const i = n ? e.indexOf(n) : -1;
  let a = oi(e, Math.max(i, 0));
  r.length === 1 && (a = a.filter(e => e !== n));
  const o = a.find(e => e.toLowerCase().startsWith(r.toLowerCase()));
  return o === n ? void 0 : o;
}
G(si, `getNextMatch`);
function ci(e, t) {
  const { x: n, y: r } = e;
  let i = !1;
  for (let e = 0, a = t.length - 1; e < t.length; a = e++) {
    const o = t[e];
    const s = t[a];
    const c = o.x;
    const l = o.y;
    const u = s.x;
    const d = s.y;
    l > r != d > r && n < ((u - c) * (r - l)) / (d - l) + c && (i = !i);
  }
  return i;
}
G(ci, `isPointInPolygon`);
function li(e, t) {
  return t ? ci({ x: e.clientX, y: e.clientY }, t) : !1;
}
G(li, `isPointerInGraceArea`);
function Z(e) {
  return t => (t.pointerType === `mouse` ? e(t) : void 0);
}
G(Z, `whenMouse`);
var ui = Object.defineProperty;
var Q = (e, t) => ui(e, `name`, { value: t, configurable: !0 });
var di = `DropdownMenu`;
var [ea, ta] = w(di, [ct]);
var $ = ct();
var [na, ra] = ea(di);
var ia = Q(e => {
  const {
    __scopeDropdownMenu: n,
    children: r,
    dir: i,
    open: a,
    defaultOpen: o,
    onOpenChange: s,
    modal: c = !0,
  } = e;
  const l = $(n);
  const u = k.useRef(null);
  const [d, f] = t({ prop: a, defaultProp: o ?? !1, onChange: s, caller: di });
  return A.jsx(na, {
    scope: n,
    triggerId: v(),
    triggerRef: u,
    contentId: v(),
    open: d,
    onOpenChange: f,
    onOpenToggle: k.useCallback(() => f(e => !e), [f]),
    modal: c,
    children: A.jsx(nn, { ...l, open: d, onOpenChange: f, dir: i, modal: c, children: r }),
  });
}, `DropdownMenu`);
var aa = `DropdownMenuTrigger`;
var oa = k.forwardRef(
  Q(function (e, t) {
    const { __scopeDropdownMenu: n, disabled: r = !1, ...i } = e;
    const a = ra(aa, n);
    const o = $(n);
    const s = b(t, a.triggerRef);
    return A.jsx(rn, {
      asChild: !0,
      ...o,
      children: A.jsx(y.button, {
        type: `button`,
        id: a.triggerId,
        'aria-haspopup': `menu`,
        'aria-expanded': a.open,
        'aria-controls': a.open ? a.contentId : void 0,
        'data-state': a.open ? `open` : `closed`,
        'data-disabled': r ? `` : void 0,
        disabled: r,
        ...i,
        ref: s,
        onPointerDown: x(e.onPointerDown, e => {
          !r &&
            e.button === 0 &&
            e.ctrlKey === !1 &&
            (a.onOpenToggle(), a.open || e.preventDefault());
        }),
        onKeyDown: x(e.onKeyDown, e => {
          r ||
            ([`Enter`, ` `].includes(e.key) && a.onOpenToggle(),
            e.key === `ArrowDown` && a.onOpenChange(!0),
            [`Enter`, ` `, `ArrowDown`].includes(e.key) && e.preventDefault());
        }),
      }),
    });
  }, `DropdownMenuTrigger`),
);
var sa = Q(e => {
  const { __scopeDropdownMenu: t, ...n } = e;
  const r = $(t);
  return A.jsx(cn, { ...r, ...n });
}, `DropdownMenuPortal`);
var ca = `DropdownMenuContent`;
var la = k.forwardRef(
  Q(function (e, t) {
    const { __scopeDropdownMenu: n, ...r } = e;
    const i = ra(ca, n);
    const a = $(n);
    const o = k.useRef(!1);
    return A.jsx(dn, {
      id: i.contentId,
      'aria-labelledby': i.triggerId,
      ...a,
      ...r,
      ref: t,
      onCloseAutoFocus: x(e.onCloseAutoFocus, e => {
        o.current || i.triggerRef.current?.focus(), (o.current = !1), e.preventDefault();
      }),
      onInteractOutside: x(e.onInteractOutside, e => {
        const t = e.detail.originalEvent;
        const n = t.button === 0 && t.ctrlKey === !0;
        const r = t.button === 2 || n;
        (!i.modal || r) && (o.current = !0);
      }),
      style: {
        ...e.style,
        '--radix-dropdown-menu-content-transform-origin': `var(--radix-popper-transform-origin)`,
        '--radix-dropdown-menu-content-available-width': `var(--radix-popper-available-width)`,
        '--radix-dropdown-menu-content-available-height': `var(--radix-popper-available-height)`,
        '--radix-dropdown-menu-trigger-width': `var(--radix-popper-anchor-width)`,
        '--radix-dropdown-menu-trigger-height': `var(--radix-popper-anchor-height)`,
      },
    });
  }, `DropdownMenuContent`),
);
var ua = k.forwardRef(
  Q(function (e, t) {
    const { __scopeDropdownMenu: n, ...r } = e;
    const i = $(n);
    return A.jsx(or, { ...i, ...r, ref: t });
  }, `DropdownMenuItem`),
);
var da = k.forwardRef(
  Q(function (e, t) {
    const { __scopeDropdownMenu: n, ...r } = e;
    const i = $(n);
    return A.jsx(ei, { ...i, ...r, ref: t });
  }, `DropdownMenuSeparator`),
);
function eo({ ...e }) {
  return A.jsx(ia, { 'data-slot': `dropdown-menu`, ...e });
}
function to({ ...e }) {
  return A.jsx(oa, { 'data-slot': `dropdown-menu-trigger`, ...e });
}
function no({ className: e, sideOffset: t = 4, ...n }) {
  return A.jsx(sa, {
    children: A.jsx(la, {
      'data-slot': `dropdown-menu-content`,
      sideOffset: t,
      className: E(
        `z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-[8rem] origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95`,
        e,
      ),
      ...n,
    }),
  });
}
function ro({ className: e, inset: t, variant: n = `default`, ...r }) {
  return A.jsx(ua, {
    'data-slot': `dropdown-menu-item`,
    'data-inset': t,
    'data-variant': n,
    className: E(
      `relative flex min-h-11 cursor-default items-center gap-2 rounded-sm pointer-fine:min-h-8 px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[inset]:pl-8 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground data-[variant=destructive]:*:[svg]:text-destructive!`,
      e,
    ),
    ...r,
  });
}
function io({ className: e, ...t }) {
  return A.jsx(da, {
    'data-slot': `dropdown-menu-separator`,
    className: E(`-mx-1 my-1 h-px bg-border`, e),
    ...t,
  });
}

export { eo as t, H as s, io as i, no as n, ro as r, se as o, to as a, z as c };
