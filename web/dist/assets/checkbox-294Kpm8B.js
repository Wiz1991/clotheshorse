import {
  ai as a,
  fi as c,
  kr as d,
  pi as f,
  Qr as i,
  gi as l,
  Ir as n,
  ci as o,
  Lr as r,
  ei as s,
  $r as t,
  ii as u,
} from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var p = e(l(), 1);
var m = c();
var h = Object.defineProperty;
var g = (e, t) => h(e, `name`, { value: t, configurable: !0 });
var _ = `Checkbox`;
var [v, y] = u(_);
var [b, x] = v(_);
function S(e) {
  const {
    __scopeCheckbox: n,
    checked: i,
    children: a,
    defaultChecked: o,
    disabled: s,
    form: c,
    name: l,
    onCheckedChange: u,
    required: d,
    value: f = `on`,
    internal_do_not_use_render: h,
  } = e;
  const [g, v] = t({ prop: i, defaultProp: o ?? !1, onChange: u, caller: _ });
  const [y, x] = p.useState(null);
  const [S, C] = p.useState(null);
  const [w, T] = p.useState(null);
  const E = r();
  const D = y ? !!c || !!y.closest(`form`) : !E;
  const O = {
    checked: g,
    disabled: s,
    setChecked: v,
    control: y,
    setControl: x,
    name: l,
    form: c,
    value: f,
    userClick: w,
    onUserClick: T,
    required: d,
    defaultChecked: !j(o) && o,
    isFormControl: D,
    bubbleInput: S,
    setBubbleInput: C,
  };
  return m.jsx(b, { scope: n, ...O, children: A(h) ? h(O) : a });
}
g(S, `CheckboxProvider`);
var C = `CheckboxTrigger`;
var w = p.forwardRef(
  g(function ({ __scopeCheckbox: e, onKeyDown: t, onClick: n, ...r }, i) {
    const {
      control: c,
      value: l,
      disabled: u,
      checked: d,
      required: f,
      setControl: h,
      setChecked: _,
      onUserClick: v,
      isFormControl: y,
      bubbleInput: b,
    } = x(C, e);
    const S = o(i, h);
    const w = p.useRef(d);
    return (
      p.useEffect(() => {
        const e = c?.form;
        if (e) {
          const t = g(() => _(w.current), `reset`);
          return (e.addEventListener(`reset`, t), () => e.removeEventListener(`reset`, t));
        }
      }, [c, _]),
      m.jsx(a.button, {
        type: `button`,
        role: `checkbox`,
        'aria-checked': j(d) ? `mixed` : d,
        'aria-required': f,
        'data-state': M(d),
        'data-disabled': u ? `` : void 0,
        disabled: u,
        value: l,
        ...r,
        ref: S,
        onKeyDown: s(t, e => {
          e.key === `Enter` && e.preventDefault();
        }),
        onClick: s(n, e => {
          const t = e.isPropagationStopped();
          v({ requestedChecked: j(d) ? !0 : !d, hasConsumerStoppedPropagation: t }),
            _(e => (j(e) ? !0 : !e)),
            b && y && (t || e.stopPropagation());
        }),
      })
    );
  }, `CheckboxTrigger`),
);
var T = p.forwardRef(
  g(function (e, t) {
    const {
      __scopeCheckbox: n,
      name: r,
      checked: i,
      defaultChecked: a,
      required: o,
      disabled: s,
      value: c,
      onCheckedChange: l,
      form: u,
      ...d
    } = e;
    return m.jsx(S, {
      __scopeCheckbox: n,
      checked: i,
      defaultChecked: a,
      disabled: s,
      required: o,
      onCheckedChange: l,
      name: r,
      form: u,
      value: c,
      internal_do_not_use_render: ({ isFormControl: e }) =>
        m.jsxs(m.Fragment, {
          children: [
            m.jsx(w, { ...d, ref: t, __scopeCheckbox: n }),
            e && m.jsx(k, { __scopeCheckbox: n }),
          ],
        }),
    });
  }, `Checkbox`),
);
var E = `CheckboxIndicator`;
var D = p.forwardRef(
  g(function (e, t) {
    const { __scopeCheckbox: n, forceMount: r, ...o } = e;
    const s = x(E, n);
    return m.jsx(i, {
      present: r || j(s.checked) || s.checked === !0,
      children: m.jsx(a.span, {
        'data-state': M(s.checked),
        'data-disabled': s.disabled ? `` : void 0,
        ...o,
        ref: t,
        style: { pointerEvents: `none`, ...e.style },
      }),
    });
  }, `CheckboxIndicator`),
);
var O = `CheckboxBubbleInput`;
var k = p.forwardRef(
  g(function ({ __scopeCheckbox: e, onClick: t, ...r }, i) {
    const {
      control: c,
      userClick: l,
      checked: u,
      defaultChecked: d,
      required: f,
      disabled: h,
      name: g,
      value: _,
      form: v,
      bubbleInput: y,
      setBubbleInput: b,
    } = x(O, e);
    const S = o(i, b);
    const C = n(c);
    const w = p.useRef(!1);
    const T = p.useRef(u);
    const E = p.useRef(l);
    const D = p.useRef(null);
    p.useEffect(() => {
      const e = y;
      if (!e) {
        return;
      }
      const t = window.HTMLInputElement.prototype;
      const n = Object.getOwnPropertyDescriptor(t, `checked`).set;
      if (!n) {
        return;
      }
      const r = T.current !== u;
      T.current = u;
      const i = l !== null && l !== E.current;
      if (((E.current = l), i)) {
        (D.current = r ? null : l),
          r && ((e.indeterminate = j(u)), n.call(e, !j(u) && u)),
          e.dispatchEvent(new Event(`click`, { bubbles: !l.hasConsumerStoppedPropagation }));
      } else if (r) {
        const t = D.current;
        D.current = null;
        const r = t?.requestedChecked === u;
        (w.current = !0),
          (e.indeterminate = j(u)),
          n.call(e, !j(u) && u),
          e.dispatchEvent(new Event(`click`, { bubbles: !(r && t.hasConsumerStoppedPropagation) })),
          (w.current = !1);
      }
    }, [y, u, l]);
    const k = p.useRef(!j(u) && u);
    return m.jsx(a.input, {
      type: `checkbox`,
      'aria-hidden': !0,
      defaultChecked: d ?? k.current,
      required: f,
      disabled: h,
      name: g,
      value: _,
      form: v,
      ...r,
      tabIndex: -1,
      ref: S,
      onClick: s(t, e => {
        w.current && e.stopPropagation();
      }),
      style: {
        ...r.style,
        ...C,
        position: `absolute`,
        pointerEvents: `none`,
        opacity: 0,
        margin: 0,
        transform: `translateX(-100%)`,
      },
    });
  }, `CheckboxBubbleInput`),
);
function A(e) {
  return typeof e == `function`;
}
g(A, `isFunction`);
function j(e) {
  return e === `indeterminate`;
}
g(j, `isIndeterminate`);
function M(e) {
  return j(e) ? `indeterminate` : e ? `checked` : `unchecked`;
}
g(M, `getState`);
function N({ className: e, ...t }) {
  return m.jsx(T, {
    'data-slot': `checkbox`,
    className: f(
      `peer size-4 shrink-0 rounded-[4px] border border-input transition-[background-color,border-color,box-shadow,scale] outline-none active:scale-90 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:bg-input/30 dark:aria-invalid:ring-destructive/40 dark:data-[state=checked]:bg-primary`,
      e,
    ),
    ...t,
    children: m.jsx(D, {
      'data-slot': `checkbox-indicator`,
      className: `grid place-content-center text-current data-[state=checked]:animate-tick`,
      children: m.jsx(d, { className: `size-3.5` }),
    }),
  });
}

export { N as t };
