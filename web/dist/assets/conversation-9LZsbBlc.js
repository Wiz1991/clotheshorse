import { gi as a, pr as c, fr as i, st as l, mr as o, fi as r, nt as s } from './index-BPINVgin.js';
import { n as e, t as n, r as t } from './rolldown-runtime-BLXQ4ufn.js';

var u = `vercel.ai.error`;
var d = Symbol.for(u);
var f = class e extends Error {
  constructor({ name: e, message: t, cause: n }) {
    super(t), (this[d] = !0), (this.name = e), (this.cause = n);
  }
  static isInstance(t) {
    return e.hasMarker(t, u);
  }
  static hasMarker(e, t) {
    const n = Symbol.for(t);
    return typeof e == `object` && !!e && n in e && typeof e[n] == `boolean` && e[n] === !0;
  }
};
var p = `AI_APICallError`;
var m = `vercel.ai.error.${p}`;
var h = Symbol.for(m);
var g = class extends f {
  constructor({
    message: e,
    url: t,
    requestBodyValues: n,
    statusCode: r,
    responseHeaders: i,
    responseBody: a,
    cause: o,
    isRetryable: s = r != null && (r === 408 || r === 409 || r === 429 || r >= 500),
    data: c,
  }) {
    super({ name: p, message: e, cause: o }),
      (this[h] = !0),
      (this.url = t),
      (this.requestBodyValues = n),
      (this.statusCode = r),
      (this.responseHeaders = i),
      (this.responseBody = a),
      (this.isRetryable = s),
      (this.data = c);
  }
  static isInstance(e) {
    return f.hasMarker(e, m);
  }
};
var _ = `AI_EmptyResponseBodyError`;
var v = `vercel.ai.error.${_}`;
var y = Symbol.for(v);
var b = class extends f {
  constructor({ message: e = `Empty response body` } = {}) {
    super({ name: _, message: e }), (this[y] = !0);
  }
  static isInstance(e) {
    return f.hasMarker(e, v);
  }
};
function ee(e) {
  return e == null
    ? `unknown error`
    : typeof e == `string`
      ? e
      : e instanceof Error
        ? e.toString()
        : JSON.stringify(e);
}
var te = `AI_InvalidArgumentError`;
var ne = `vercel.ai.error.${te}`;
var re = Symbol.for(ne);
var ie = class extends f {
  constructor({ message: e, cause: t, argument: n }) {
    super({ name: te, message: e, cause: t }), (this[re] = !0), (this.argument = n);
  }
  static isInstance(e) {
    return f.hasMarker(e, ne);
  }
};
var ae = `AI_JSONParseError`;
var oe = `vercel.ai.error.${ae}`;
var se = Symbol.for(oe);
var ce = class extends f {
  constructor({ text: e, cause: t }) {
    super({
      name: ae,
      message: `JSON parsing failed: Text: ${e}.
Error message: ${ee(t)}`,
      cause: t,
    }),
      (this[se] = !0),
      (this.text = e);
  }
  static isInstance(e) {
    return f.hasMarker(e, oe);
  }
};
var le = `AI_TypeValidationError`;
var ue = `vercel.ai.error.${le}`;
var de = Symbol.for(ue);
var x = class e extends f {
  constructor({ value: e, cause: t, context: n }) {
    let r = `Type validation failed`;
    if ((n?.field && (r += ` for ${n.field}`), n?.entityName || n?.entityId)) {
      r += ` (`;
      const e = [];
      n.entityName && e.push(n.entityName),
        n.entityId && e.push(`id: "${n.entityId}"`),
        (r += e.join(`, `)),
        (r += `)`);
    }
    super({
      name: le,
      message: `${r}: Value: ${JSON.stringify(e)}.
Error message: ${ee(t)}`,
      cause: t,
    }),
      (this[de] = !0),
      (this.value = e),
      (this.context = n);
  }
  static isInstance(e) {
    return f.hasMarker(e, ue);
  }
  static wrap({ value: t, cause: n, context: r }) {
    return e.isInstance(n) &&
      n.value === t &&
      n.context?.field === r?.field &&
      n.context?.entityName === r?.entityName &&
      n.context?.entityId === r?.entityId
      ? n
      : new e({ value: t, cause: n, context: r });
  }
};
var et = `AI_UnsupportedFunctionalityError`;
var tt = `vercel.ai.error.${et}`;
var nt = Symbol.for(tt);
var rt = class extends f {
  constructor({ functionality: e, message: t = `'${e}' functionality not supported.` }) {
    super({ name: et, message: t }), (this[nt] = !0), (this.functionality = e);
  }
  static isInstance(e) {
    return f.hasMarker(e, tt);
  }
};
new TextDecoder();
var { btoa: it, atob: at } = globalThis;
Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype), Symbol.toStringTag)
  .get,
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, `byteLength`).get;
function S(e) {
  if (e == null) {
    return {};
  }
  const t = {};
  if (e instanceof Headers) {
    e.forEach((e, n) => {
      t[n.toLowerCase()] = e;
    });
  } else {
    Array.isArray(e) || (e = Object.entries(e));
    for (const [n, r] of e) {
      r != null && (t[n.toLowerCase()] = r);
    }
  }
  return t;
}
var ot = ({
  prefix: e,
  size: t = 16,
  alphabet: n = `0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz`,
  separator: r = `-`,
} = {}) => {
  const i = () => {
    const e = n.length;
    const r = Array(t);
    for (let i = 0; i < t; i++) {
      r[i] = n[(Math.random() * e) | 0];
    }
    return r.join(``);
  };
  if (e == null) {
    return i;
  }
  if (n.includes(r)) {
    throw new ie({
      argument: `separator`,
      message: `The separator "${r}" must not be part of the alphabet "${n}".`,
    });
  }
  return () => `${e}${r}${i()}`;
};
var st;
var ct = () => ((st ??= ot()), st());
var lt =
  /"(?:_|\\u005[Ff])(?:_|\\u005[Ff])(?:p|\\u0070)(?:r|\\u0072)(?:o|\\u006[Ff])(?:t|\\u0074)(?:o|\\u006[Ff])(?:_|\\u005[Ff])(?:_|\\u005[Ff])"\s*:/;
var ut =
  /"(?:c|\\u0063)(?:o|\\u006[Ff])(?:n|\\u006[Ee])(?:s|\\u0073)(?:t|\\u0074)(?:r|\\u0072)(?:u|\\u0075)(?:c|\\u0063)(?:t|\\u0074)(?:o|\\u006[Ff])(?:r|\\u0072)"\s*:/;
function dt(e) {
  const t = JSON.parse(e);
  return typeof t != `object` || !t || (lt.test(e) === !1 && ut.test(e) === !1) ? t : en(t);
}
function en(e) {
  let t = [e];
  for (; t.length; ) {
    const e = t;
    t = [];
    for (const n of e) {
      if (
        Object.prototype.hasOwnProperty.call(n, `__proto__`) ||
        (Object.prototype.hasOwnProperty.call(n, `constructor`) &&
          n.constructor !== null &&
          typeof n.constructor == `object` &&
          Object.prototype.hasOwnProperty.call(n.constructor, `prototype`))
      ) {
        throw SyntaxError(`Object contains forbidden prototype property`);
      }
      for (const e in n) {
        const r = n[e];
        r && typeof r == `object` && t.push(r);
      }
    }
  }
  return e;
}
function tn(e) {
  const { stackTraceLimit: t } = Error;
  try {
    Error.stackTraceLimit = 0;
  } catch {
    return dt(e);
  }
  try {
    return dt(e);
  } finally {
    Error.stackTraceLimit = t;
  }
}
async function C(e) {
  return (typeof e == `function` && (e = e()), e);
}
function nn(e) {
  const t = Object.values(e).filter(e => typeof e == `number`);
  return Object.entries(e)
    .filter(([e, n]) => t.indexOf(+e) === -1)
    .map(([e, t]) => t);
}
function rn(e, t = `|`) {
  return e.map(e => rr(e)).join(t);
}
function an(e, t) {
  return typeof t == `bigint` ? t.toString() : t;
}
var on = class {
  constructor(e) {
    (this._getter = e), (this._value = void 0);
  }
  get value() {
    const e = this._getter;
    return (e !== void 0 && ((this._value = e()), (this._getter = void 0)), this._value);
  }
};
function sn(e) {
  return new on(e);
}
function cn(e) {
  const t = +!!e.startsWith(`^`);
  const n = e.endsWith(`$`) ? e.length - 1 : e.length;
  return e.slice(t, n);
}
function ln(e, t, n) {
  Object.defineProperty(e, t, { value: n, writable: !0, enumerable: !0, configurable: !0 });
}
var un = `captureStackTrace` in Error ? Error.captureStackTrace : (...e) => {};
function dn(e) {
  return typeof e == `object` && !!e && !Array.isArray(e);
}
function er(e) {
  if (dn(e) === !1) {
    return !1;
  }
  const t = e.constructor;
  if (t === void 0 || typeof t != `function`) {
    return !0;
  }
  const n = t.prototype;
  return dn(n) !== !1 && Object.prototype.hasOwnProperty.call(n, `isPrototypeOf`) !== !1;
}
var tr = new Set([`string`, `number`, `symbol`]);
function nr(e) {
  return e.replace(/[.*+?^${}()|[\]\\]/g, `\\$&`);
}
function w(e) {
  const t = e;
  if (!t) {
    return {};
  }
  if (typeof t == `string`) {
    return { error: () => t };
  }
  if (t?.message !== void 0) {
    if (t?.error !== void 0) {
      throw Error('Cannot specify both `message` and `error` params');
    }
    t.error = t.message;
  }
  return (delete t.message, typeof t.error == `string` ? { ...t, error: () => t.error } : t);
}
function rr(e) {
  return typeof e == `bigint` ? e.toString() + `n` : typeof e == `string` ? `"${e}"` : `${e}`;
}
var ir = {
  safeint: [-(2 ** 53 - 1), 2 ** 53 - 1],
  int32: [-0x80000000, 0x7fffffff],
  uint32: [0, 0xffffffff],
  float32: [-34028234663852886e22, 34028234663852886e22],
  float64: [-Number.MAX_VALUE, Number.MAX_VALUE],
};
function T(e, t = 0) {
  if (e.aborted === !0) {
    return !0;
  }
  for (let n = t; n < e.issues.length; n++) {
    if (e.issues[n]?.continue !== !0) {
      return !0;
    }
  }
  return !1;
}
function ar(e, t = 0) {
  if (e.aborted === !0) {
    return !0;
  }
  for (let n = t; n < e.issues.length; n++) {
    if (e.issues[n]?.continue === !1) {
      return !0;
    }
  }
  return !1;
}
function E(e, t) {
  return t.map(t => {
    var n;
    return ((n = t).path ?? (n.path = []), t.path.unshift(e), t);
  });
}
function D(e) {
  return typeof e == `string` ? e : e?.message;
}
function or(e) {
  const t = [];
  for (const n of e ?? []) {
    const e = n._zod.def;
    if (!/_(length|size)$|_equals$/.test(e.check)) {
      break;
    }
    const r = e.maximum ?? e.length ?? e.size;
    r >= 0 && t.push([r, n]);
  }
  return t;
}
function sr(e, t, n) {
  var r;
  for (let i = t; i < e.length; i++) {
    (r = e[i]).schema ?? (r.schema = n);
  }
}
function O(e, t, n) {
  var r;
  const i = e.inst?._zod?.traits;
  i?.has(`$ZodType`) &&
    (i.has(`$ZodCheck`) ? ((r = e).schema ?? (r.schema = e.inst)) : (e.schema = e.inst));
  const a = e.schema === e.inst ? void 0 : e.schema?._zod.def?.error;
  const o = e.message
    ? e.message
    : (D(e.inst?._zod.def?.error?.(e)) ??
      D(a?.(e)) ??
      D(t?.error?.(e)) ??
      D(n.customError?.(e)) ??
      D(n.localeError?.(e)) ??
      `Invalid input`);
  const s = {};
  for (const t of Object.keys(e)) {
    t !== `inst` &&
      t !== `schema` &&
      t !== `continue` &&
      t !== `input` &&
      t !== `__proto__` &&
      (s[t] = e[t]);
  }
  return ((s.path ??= []), (s.message = o), t?.reportInput && (s.input = e.input), s);
}
function cr(e) {
  const t = typeof e;
  switch (t) {
    case `number`:
      return Number.isNaN(e) ? `nan` : `number`;
    case `object`: {
      if (e === null) {
        return `null`;
      }
      if (Array.isArray(e)) {
        return `array`;
      }
      const t = e;
      if (
        t &&
        Object.getPrototypeOf(t) !== Object.prototype &&
        `constructor` in t &&
        t.constructor
      ) {
        return t.constructor.name;
      }
    }
  }
  return t;
}
function lr(...e) {
  const [t, n, r] = e;
  return typeof t == `string` ? { message: t, code: `custom`, input: n, inst: r } : { ...t };
}
function ur(e, t) {
  for (const n in t) {
    const r = Object.getOwnPropertyDescriptor(t, n);
    r.get ? Object.defineProperty(e, n, { ...r, enumerable: !1 }) : dr(e, n, r.value);
  }
}
function k(e, t, n, r = !0) {
  return (
    Object.defineProperty(e, t, { configurable: !0, writable: !0, enumerable: r, value: n }), n
  );
}
function dr(e, t, n) {
  Object.defineProperty(e, t, {
    configurable: !0,
    get() {
      return this == null ? n : k(this, t, n.bind(this));
    },
    set(e) {
      k(this, t, e);
    },
  });
}
var ei;
var A = !1;
var ti = {
  configurable: !0,
  get() {
    A = !0;
  },
};
function j(e, t, n) {
  const r = Object.getPrototypeOf(e._zod);
  t in r && ei !== e._zod
    ? (ei = void 0)
    : ((ei = e._zod),
      Object.defineProperty(r, t, {
        configurable: !0,
        get() {
          Object.defineProperty(this, t, ti);
          const e = A;
          A = !1;
          try {
            const r = n(this);
            return (
              A
                ? delete this[t]
                : Object.defineProperty(this, t, { configurable: !0, writable: !0, value: r }),
              (A ||= e),
              r
            );
          } catch (n) {
            throw (delete this[t], (A ||= e), n);
          }
        },
        set(e) {
          Object.defineProperty(this, t, { configurable: !0, writable: !0, value: e });
        },
      }));
}
function ni(e, t, n, r) {
  const i = (function (e, t) {
    const n = Object.getPrototypeOf(e);
    return t in n ? void 0 : n;
  })(e, t);
  i &&
    Object.defineProperty(i, t, {
      configurable: !0,
      get() {
        const e = { configurable: !0, writable: !0, enumerable: r, value: void 0 };
        return (
          Object.defineProperty(this, t, e),
          (e.value = n(this)),
          Object.defineProperty(this, t, e),
          e.value
        );
      },
      set(e) {
        Object.defineProperty(this, t, { configurable: !0, writable: !0, enumerable: r, value: e });
      },
    });
}
var ri;
var ii = Object.freeze({ status: `aborted` });
var ai = { value: void 0, enumerable: !1 };
var oi = `captureStackTrace` in Error ? Error : null;
function si(e) {
  const t = oi;
  if (t) {
    const n = t.stackTraceLimit;
    if (typeof n == `number`) {
      try {
        t.stackTraceLimit = 0;
      } catch {
        return ((oi = null), new e());
      }
      try {
        return new e();
      } finally {
        t.stackTraceLimit = n;
      }
    }
  }
  return new e();
}
function M(e, t, n, r) {
  function i(e) {
    (this.def = e), (this.constr = u), (this.traits = new Set());
  }
  i.prototype = {};
  const a = n;
  const o = a && new WeakSet();
  function s(n, r) {
    if (!n._zod) {
      ai.value = new i(r);
      try {
        Object.defineProperty(n, '_zod', ai);
      } finally {
        ai.value = void 0;
      }
    } else if (n._zod.traits.has(e)) {
      return;
    }
    if ((n._zod.traits.add(e), t(n, r), o)) {
      const e = Object.getPrototypeOf(n);
      const t = n._zod.constr.prototype;
      let r = e;
      for (; r && r !== t; ) {
        r = Object.getPrototypeOf(r);
      }
      const i = r ?? e;
      o.has(i) || (o.add(i), ur(i, a));
    }
    const s = u.prototype;
    for (const e in s) {
      Object.prototype.hasOwnProperty.call(s, e) && (e in n || (n[e] = s[e].bind(n)));
    }
  }
  const c = r?.Parent ?? Object;
  class l extends c {}
  Object.defineProperty(l, 'name', { value: e });
  function u(e) {
    const t = r?.Parent ? si(l) : this;
    s(t, e);
    const n = t._zod.deferred;
    if (n) {
      for (const e of n) {
        e();
      }
      t._zod.deferred = void 0;
    }
    const i = globalThis.__zod_globalConfig?.postProcessor;
    return (i && i(t), t);
  }
  return (
    Object.defineProperty(u, 'init', { value: s }),
    Object.defineProperty(u, Symbol.hasInstance, {
      value: t => (r?.Parent && t instanceof r.Parent ? !0 : t?._zod?.traits?.has(e)),
    }),
    Object.defineProperty(u, 'name', { value: e }),
    u
  );
}
var N = class extends Error {
  constructor() {
    super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
  }
};
var ci = class extends Error {
  constructor(e) {
    super(`Encountered unidirectional transform during encode: ${e}`),
      (this.name = `ZodEncodeError`);
  }
};
(ri = globalThis).__zod_globalConfig ?? (ri.__zod_globalConfig = {});
var P = globalThis.__zod_globalConfig;
function F(e) {
  return (e && Object.assign(P, e), P);
}
var li = {
  get: function () {
    const e = this._zod;
    return ((e.message ??= JSON.stringify(e.def, an, 2)), e.message);
  },
  set: function (e) {
    this._zod.message = e;
  },
  enumerable: !0,
  configurable: !0,
};
var ui = { value: void 0, enumerable: !1 };
var di = new WeakSet([Object.prototype, Error.prototype]);
var ea = (e, t) => {
  (e.name = `$ZodError`),
    (ui.value = t),
    Object.defineProperty(e, 'issues', ui),
    (ui.value = void 0),
    Object.defineProperty(e, 'message', li);
  const n = Object.getPrototypeOf(e);
  di.has(n) ||
    (di.add(n),
    Object.defineProperty(n, 'toString', {
      configurable: !0,
      enumerable: !1,
      get() {
        const e = () => this.message;
        return (
          Object.defineProperty(this, 'toString', { value: e, configurable: !0, writable: !0 }), e
        );
      },
      set(e) {
        Object.defineProperty(this, 'toString', { value: e, configurable: !0, writable: !0 });
      },
    }));
};
var ta = M(`$ZodError`, ea);
var na = M(`$ZodError`, ea, void 0, { Parent: Error });
function ra(e, t, n) {
  return (
    Object.prototype.hasOwnProperty.call(e, t) ||
      (t === `__proto__`
        ? Object.defineProperty(e, t, {
            value: n(),
            writable: !0,
            enumerable: !0,
            configurable: !0,
          })
        : (e[t] = n())),
    e[t]
  );
}
function ia(e, t = e => e.message) {
  const n = {};
  const r = [];
  for (const i of e.issues) {
    i.path.length > 0 ? ra(n, i.path[0], () => []).push(t(i)) : r.push(t(i));
  }
  return { formErrors: r, fieldErrors: n };
}
function aa(e, t = e => e.message) {
  const n = { _errors: [] };
  const r = (e, i = []) => {
    for (const a of e.issues) {
      if (a.code === `invalid_union` && a.errors.length) {
        a.errors.map(e => r({ issues: e }, [...i, ...a.path]));
      } else if (a.code === `invalid_key`) {
        r({ issues: a.issues }, [...i, ...a.path]);
      } else if (a.code === `invalid_element`) {
        r({ issues: a.issues }, [...i, ...a.path]);
      } else {
        const e = [...i, ...a.path];
        if (e.length === 0) {
          n._errors.push(t(a));
        } else {
          let r = n;
          let i = 0;
          for (; i < e.length; ) {
            const n = e[i];
            const o = i === e.length - 1;
            if (n === `_errors`) {
              o && r._errors.push(t(a)), i++;
              continue;
            }
            Object.prototype.hasOwnProperty.call(r, n) ||
              Object.defineProperty(r, n, {
                value: { _errors: [] },
                enumerable: !0,
                writable: !0,
                configurable: !0,
              });
            const s = r[n];
            o && s._errors.push(t(a)), (r = s), i++;
          }
        }
      }
    }
  };
  return (r(e), n);
}
var oa = (e => {
  const t = (n, r, i, a) => {
    const o = i ? { ...i, async: !1 } : { async: !1 };
    const s = n._zod.run({ value: r, issues: [] }, o);
    if (s instanceof Promise) {
      throw new N();
    }
    if (s.issues.length) {
      const n = new (a?.Err ?? e)(s.issues.map(e => O(e, o, F())));
      throw (un(n, a?.callee ?? t), n);
    }
    return s.value;
  };
  return t;
})(na);
var sa = (e => {
  const t = async (n, r, i, a) => {
    const o = i ? { ...i, async: !0 } : { async: !0 };
    let s = n._zod.run({ value: r, issues: [] }, o);
    if ((s instanceof Promise && (s = await s), s.issues.length)) {
      const n = new (a?.Err ?? e)(s.issues.map(e => O(e, o, F())));
      throw (un(n, a?.callee ?? t), n);
    }
    return s.value;
  };
  return t;
})(na);
var ca = (e => (t, n, r) => {
  const i = r ? { ...r, async: !1 } : { async: !1 };
  const a = t._zod.run({ value: n, issues: [] }, i);
  if (a instanceof Promise) {
    throw new N();
  }
  return a.issues.length ? la(e, a.issues, i) : { success: !0, data: a.value };
})(na);
function la(e, t, n) {
  let r;
  return {
    success: !1,
    get error() {
      return (r || ((r = new e(t.map(e => O(e, n, F())))), (n = t = void 0)), r);
    },
    set error(e) {
      (r = e), (n = t = void 0);
    },
  };
}
var ua = e => async (t, n, r) => {
  const i = r ? { ...r, async: !0 } : { async: !0 };
  let a = t._zod.run({ value: n, issues: [] }, i);
  return (
    a instanceof Promise && (a = await a),
    a.issues.length ? la(e, a.issues, i) : { success: !0, data: a.value }
  );
};
var da = ua(na);
var eo = /^[\s\S]{0,}$/;
var to = /^-?\d+(?:\.\d+)?$/;
var no = /^(?:true|false)$/i;
var ro = M(`$ZodCheck`, (e, t) => {
  var n;
  (e._zod ??= {}), (e._zod.def = t), (n = e._zod).onattach ?? (n.onattach = []);
});
var io = { number: `number`, bigint: `bigint`, object: `date` };
var ao = M(`$ZodCheckGreaterThan`, (e, t) => {
  ro.init(e, t);
  const n = io[typeof t.value];
  e._zod.check = r => {
    (t.inclusive ? r.value >= t.value : r.value > t.value) ||
      r.issues.push({
        origin: io[typeof r.value] ?? n,
        code: `too_small`,
        minimum: typeof t.value == `object` ? t.value.getTime() : t.value,
        input: r.value,
        inclusive: t.inclusive,
        inst: e,
        continue: !t.abort,
      });
  };
});
var oo = M(`$ZodCheckNumberFormat`, (e, t) => {
  ro.init(e, t), (t.format = t.format || `float64`);
  const n = t.format?.includes(`int`);
  const r = n ? `int` : `number`;
  const [i, a] = ir[t.format];
  e._zod.check = o => {
    const s = o.value;
    if (n) {
      if (!Number.isInteger(s)) {
        o.issues.push({
          expected: r,
          format: t.format,
          code: `invalid_type`,
          continue: !1,
          input: s,
          inst: e,
        });
        return;
      }
      if (!Number.isSafeInteger(s)) {
        s > 0
          ? o.issues.push({
              input: s,
              code: `too_big`,
              maximum: 2 ** 53 - 1,
              note: `Integers must be within the safe integer range.`,
              inst: e,
              origin: r,
              inclusive: !0,
              continue: !t.abort,
            })
          : o.issues.push({
              input: s,
              code: `too_small`,
              minimum: -(2 ** 53 - 1),
              note: `Integers must be within the safe integer range.`,
              inst: e,
              origin: r,
              inclusive: !0,
              continue: !t.abort,
            });
        return;
      }
    }
    s < i &&
      o.issues.push({
        origin: `number`,
        input: s,
        code: `too_small`,
        minimum: i,
        inclusive: !0,
        inst: e,
        continue: !t.abort,
      }),
      s > a &&
        o.issues.push({
          origin: `number`,
          input: s,
          code: `too_big`,
          maximum: a,
          inclusive: !0,
          inst: e,
          continue: !t.abort,
        });
  };
});
var so = { major: 4, minor: 6, patch: 7 };
var I = M(
  `$ZodType`,
  (e, t) => {
    var n;
    (e ??= {}), (e._zod.def = t), (e._zod.bag = e._zod.bag || {}), (e._zod.version = so);
    const r = e._zod.def.checks;
    const i = e._zod.traits.has(`$ZodCheck`) ? [e, ...(r ?? [])] : r?.length ? [...r] : [];
    for (const t of i) {
      for (const n of t._zod.onattach) {
        n(e);
      }
    }
    if (i.length === 0) {
      (n = e._zod).deferred ?? (n.deferred = []),
        e._zod.deferred?.push(() => {
          e._zod.run = e._zod.parse;
        });
    } else {
      const t = (t, n, r) => {
        if (t.memo) {
          return t;
        }
        let i = T(t);
        let a;
        for (const o of n) {
          if (o._zod.def.when) {
            if (ar(t) || !o._zod.def.when(t)) {
              continue;
            }
          } else if (i) {
            continue;
          }
          const n = t.issues.length;
          const s = o._zod.check(t);
          if (s instanceof Promise && r?.async === !1) {
            throw new N();
          }
          if (a || s instanceof Promise) {
            a = (a ?? Promise.resolve()).then(async () => {
              await s, t.issues.length !== n && (sr(t.issues, n, e), (i ||= T(t, n)));
            });
          } else {
            if (t.issues.length === n) {
              continue;
            }
            sr(t.issues, n, e), (i ||= T(t, n));
          }
        }
        return a ? a.then(() => t) : t;
      };
      const n = (n, r, a) => {
        if (T(n)) {
          return ((n.aborted = !0), n);
        }
        const o = t(r, i, a);
        if (o instanceof Promise) {
          if (a.async === !1) {
            throw new N();
          }
          return o.then(t => e._zod.parse(t, a));
        }
        return e._zod.parse(o, a);
      };
      e._zod.run = (r, a) => {
        if (a.skipChecks) {
          return e._zod.parse(r, a);
        }
        if (a.direction === `backward`) {
          const t = e._zod.parse({ value: r.value, issues: [] }, { ...a, skipChecks: !0 });
          return t instanceof Promise ? t.then(e => n(e, r, a)) : n(t, r, a);
        }
        const o = e._zod.parse(r, a);
        if (o instanceof Promise) {
          if (a.async === !1) {
            throw new N();
          }
          return o.then(e => t(e, i, a));
        }
        return t(o, i, a);
      };
    }
  },
  {
    get '~standard'() {
      return (function (e, t, n) {
        return k(e, t, n, !1);
      })(this, `~standard`, uo(this));
    },
    set '~standard'(e) {
      k(this, `~standard`, e);
    },
  },
);
var co = (e, t) =>
  e.issues.length ? { issues: e.issues.map(e => O(e, t, F())) } : { value: e.value };
async function lo(e, t) {
  const n = { async: !0 };
  return co(await e._zod.run({ value: t, issues: [] }, n), n);
}
function uo(e) {
  return {
    validate: t => {
      const n = { async: !1 };
      try {
        const r = e._zod.run({ value: t, issues: [] }, n);
        if (!(r instanceof Promise)) {
          return co(r, n);
        }
      } catch {}
      return lo(e, t);
    },
    vendor: `zod`,
    version: 1,
  };
}
var es = M(`$ZodString`, (e, t) => {
  I.init(e, t),
    (e._zod.pattern = t.pattern ?? eo),
    (e._zod.parse = (n, r) => {
      if (t.coerce) {
        try {
          n.value = String(n.value);
        } catch {}
      }
      return (
        typeof n.value == `string` ||
          n.issues.push({ expected: `string`, code: `invalid_type`, input: n.value, inst: e }),
        n
      );
    });
});
var ts = M(`$ZodNumber`, (e, t) => {
  I.init(e, t),
    (e._zod.pattern = to),
    (e._zod.parse = (n, r) => {
      if (t.coerce) {
        try {
          n.value = Number(n.value);
        } catch {}
      }
      const i = n.value;
      if (typeof i == `number` && !Number.isNaN(i) && Number.isFinite(i)) {
        return n;
      }
      const a =
        typeof i == `number`
          ? Number.isNaN(i)
            ? `NaN`
            : Number.isFinite(i)
              ? void 0
              : String(i)
          : void 0;
      return (
        n.issues.push({
          expected: `number`,
          code: `invalid_type`,
          input: i,
          inst: e,
          ...(a ? { received: a } : {}),
        }),
        n
      );
    });
});
var ns = M(`$ZodNumberFormat`, (e, t) => {
  oo.init(e, t), ts.init(e, t);
});
var rs = M(`$ZodBoolean`, (e, t) => {
  I.init(e, t),
    (e._zod.pattern = no),
    (e._zod.parse = (n, r) => {
      if (t.coerce) {
        try {
          n.value = !!n.value;
        } catch {}
      }
      const i = n.value;
      return (
        typeof i == `boolean` ||
          n.issues.push({ expected: `boolean`, code: `invalid_type`, input: i, inst: e }),
        n
      );
    });
});
var is = M(`$ZodUnknown`, (e, t) => {
  I.init(e, t), (e._zod.parse = e => e);
});
function as(e, t) {
  const n = or(e._zod.def.checks);
  if (!n.length) {
    return;
  }
  const r = Math.min(...n.map(e => e[0]));
  const i = e._zod.parse;
  e._zod.parse = (n, a) => {
    const o = t(n.value);
    if (o > r && !a?.skipChecks && a?.direction !== `backward`) {
      for (const [t, r] of or(e._zod.def.checks)) {
        if (o > t && r._zod.def.when(n)) {
          const t = n.issues.length;
          return (r._zod.check(n), (n.issues[t].continue = !1), sr(n.issues, t, e), n);
        }
      }
    }
    return i(n, a);
  };
}
var os = e => (Array.isArray(e) ? e.length : -1);
function ss(e, t, n) {
  e.issues.length && t.issues.push(...E(n, e.issues)), (t.value[n] = e.value);
}
var cs = M(`$ZodArray`, (e, t) => {
  I.init(e, t);
  const n = P.memoizer;
  n?.attach(e),
    (e._zod.parse = (r, i) => {
      const a = r.value;
      if (!Array.isArray(a)) {
        return (r.issues.push({ expected: `array`, code: `invalid_type`, input: a, inst: e }), r);
      }
      r.value = n ? n.alloc(e, r, Array(a.length), i) : Array(a.length);
      const o = [];
      const s = i?.abortEarly;
      for (let e = 0; e < a.length; e++) {
        const n = a[e];
        const c = t.element._zod.run({ value: n, issues: [] }, i);
        if (c instanceof Promise) {
          o.push(c.then(t => ss(t, r, e)));
        } else if ((ss(c, r, e), s && c.issues.length !== 0 && T(c))) {
          break;
        }
      }
      return o.length ? Promise.all(o).then(() => r) : r;
    }),
    as(e, os);
});
function L(e, t, n, r, i, a) {
  const o = n in r;
  const s = a === `optional`;
  if (o || !s || i !== `optional`) {
    if (e.issues.length) {
      if (i !== void 0 && s && !o) {
        return;
      }
      t.issues.push(...E(n, e.issues));
    }
    !o && i === void 0
      ? e.issues.length ||
        t.issues.push({ code: `invalid_type`, expected: `nonoptional`, input: void 0, path: [n] })
      : e.value === void 0
        ? (o || (i === `defaulted` && !s)) && (t.value[n] = void 0)
        : (t.value[n] = e.value);
  }
}
var ls = [];
function us(e) {
  const t = Object.keys(e.shape);
  const n = Object.getOwnPropertySymbols(e.shape);
  const r = n.length ? n : ls;
  const i = r.length ? [...t, ...r] : t;
  for (const t of i) {
    if (!e.shape?.[t]?._zod?.traits?.has(`$ZodType`)) {
      throw Error(`Invalid element at key "${String(t)}": expected a Zod schema`);
    }
  }
  const a = (function (e) {
    return Object.keys(e).filter(
      t => e[t]._zod.optin !== void 0 && e[t]._zod.optout === `optional`,
    );
  })(e.shape);
  return {
    ...e,
    allKeys: i,
    symbolKeys: r,
    keySet: new Set(t),
    numKeys: t.length,
    optionalKeys: new Set(a),
  };
}
function ds(e, t, n, r, i, a, o) {
  const s = [];
  const c = i.keySet;
  const l = i.catchall._zod;
  const u = l.def.type;
  const d = l.optin;
  const f = l.optout;
  let p = 0;
  for (const i in t) {
    if (o && n.issues.length !== p) {
      if (T(n, p)) {
        break;
      }
      p = n.issues.length;
    }
    if (c.has(i)) {
      continue;
    }
    if (i === `__proto__`) {
      u === `never` && s.push(i);
      continue;
    }
    if (u === `never`) {
      s.push(i);
      continue;
    }
    const a = l.run({ value: t[i], issues: [] }, r);
    a instanceof Promise ? e.push(a.then(e => L(e, n, i, t, d, f))) : L(a, n, i, t, d, f);
  }
  return (
    s.length &&
      n.issues.push({ code: `unrecognized_keys`, keys: s, input: t, inst: a, continue: !0 }),
    e.length ? Promise.all(e).then(() => n) : n
  );
}
var ec = M(`$ZodObject`, (e, t) => {
  I.init(e, t);
  const n = Object.getOwnPropertyDescriptor(t, `shape`);
  const r = n?.get ? n.get.raw : (t.shape ?? {});
  if (r) {
    const e = () => {
      const n = { ...r };
      return (Object.defineProperty(t, 'shape', { value: n }), (e.raw = n), n);
    };
    (e.raw = r), Object.defineProperty(t, 'shape', { get: e });
  }
  const i = sn(() => us(t));
  j(e, `propValues`, e => {
    const t = e.def.shape;
    const n = {};
    for (const e in t) {
      const r = t[e]._zod;
      if (r.values) {
        Object.prototype.hasOwnProperty.call(n, e) || ln(n, e, new Set());
        for (const t of r.values) {
          n[e].add(t);
        }
        r.optin !== void 0 && n[e].add(void 0);
      }
    }
    return n;
  });
  const a = dn;
  const o = t.catchall;
  let s;
  const c = P.memoizer;
  c?.attach(e),
    (e._zod.parse = (t, n) => {
      s ??= i.value;
      const r = t.value;
      if (!a(r)) {
        return (t.issues.push({ expected: `object`, code: `invalid_type`, input: r, inst: e }), t);
      }
      t.value = c ? c.alloc(e, t, {}, n) : {};
      const l = [];
      const u = s.shape;
      const d = n?.abortEarly;
      let f = t.issues.length;
      for (const e of s.allKeys) {
        if (d && t.issues.length !== f) {
          if (T(t, f)) {
            break;
          }
          f = t.issues.length;
        }
        if (e === `__proto__`) {
          continue;
        }
        const i = u[e];
        const a = i._zod.optin;
        const o = i._zod.optout;
        const s = i._zod.run({ value: r[e], issues: [] }, n);
        s instanceof Promise ? l.push(s.then(n => L(n, t, e, r, a, o))) : L(s, t, e, r, a, o);
      }
      return o ? ds(l, r, t, n, i.value, e, d === !0) : l.length ? Promise.all(l).then(() => t) : t;
    });
});
function tc(e, t, n, r) {
  for (const n of e) {
    if (n.issues.length === 0) {
      return ((t.value = n.value), t);
    }
  }
  const i = e.filter(e => !T(e));
  return i.length === 1
    ? ((t.value = i[0].value), i[0])
    : (t.issues.push({
        code: `invalid_union`,
        input: t.value,
        inst: n,
        errors: e.map(e => e.issues.map(e => O(e, r, F()))),
      }),
      t);
}
var nc = M(`$ZodUnion`, (e, t) => {
  I.init(e, t),
    j(e, `optin`, e =>
      e.def.options.some(e => e._zod.optin === `defaulted`)
        ? `defaulted`
        : e.def.options.some(e => e._zod.optin !== void 0)
          ? `optional`
          : void 0,
    ),
    j(e, `optout`, e =>
      e.def.options.some(e => e._zod.optout === `optional`) ? `optional` : void 0,
    ),
    j(e, `values`, e => {
      if (e.def.options.every(e => e._zod.values)) {
        return new Set(e.def.options.flatMap(e => Array.from(e._zod.values)));
      }
    }),
    j(e, `pattern`, e => {
      if (e.def.options.every(e => e._zod.pattern)) {
        const t = e.def.options.map(e => e._zod.pattern);
        return RegExp(`^(${t.map(e => cn(e.source)).join(`|`)})$`);
      }
    });
  const n = t.options.length === 1 ? t.options[0]._zod.run : null;
  e._zod.parse = (r, i) => {
    if (n) {
      return n(r, i);
    }
    let a = !1;
    const o = [];
    for (const e of t.options) {
      const t = e._zod.run({ value: r.value, issues: [] }, i);
      if (t instanceof Promise) {
        o.push(t), (a = !0);
      } else {
        if (t.issues.length === 0) {
          return t;
        }
        o.push(t);
      }
    }
    return a ? Promise.all(o).then(t => tc(t, r, e, i)) : tc(o, r, e, i);
  };
});
function rc(e) {
  const t = new Map();
  for (const n of e.options) {
    const r = n._zod.propValues?.[e.discriminator];
    if (!r || r.size === 0) {
      throw Error(`Invalid discriminated union option at index "${e.options.indexOf(n)}"`);
    }
    for (const e of r) {
      if (t.has(e)) {
        if (e !== void 0) {
          throw Error(`Duplicate discriminator value "${String(e)}"`);
        }
        t.set(e, null);
      } else {
        t.set(e, n);
      }
    }
  }
  return t;
}
var ic = M(`$ZodDiscriminatedUnion`, (e, t) => {
  (t.inclusive = !1), nc.init(e, t);
  const n = e._zod.parse;
  j(e, `propValues`, e => {
    const t = {};
    let n = 0;
    for (const r of e.def.options) {
      const i = r._zod.propValues;
      if (!i || Object.keys(i).length === 0) {
        throw Error(`Invalid discriminated union option at index "${e.def.options.indexOf(r)}"`);
      }
      i[e.def.discriminator]?.has(void 0) && n++;
      for (const [e, n] of Object.entries(i)) {
        Object.prototype.hasOwnProperty.call(t, e) || ln(t, e, new Set());
        for (const r of n) {
          t[e].add(r);
        }
      }
    }
    return (!e.def.unionFallback && n > 1 && t[e.def.discriminator]?.delete(void 0), t);
  }),
    t.options.forEach((e, n) => {
      const r = (function (e) {
        const t = Object.getOwnPropertyDescriptor(e, `shape`);
        return t?.get ? t.get.raw : t?.value;
      })(e._zod.def);
      if (r && !Object.prototype.hasOwnProperty.call(r, t.discriminator)) {
        throw Error(`Invalid discriminated union option at index "${n}"`);
      }
    });
  const r = sn(() => rc(t));
  e._zod.parse = (i, a) => {
    const o = i.value;
    if (!dn(o)) {
      return (i.issues.push({ code: `invalid_type`, expected: `object`, input: o, inst: e }), i);
    }
    const s = o?.[t.discriminator];
    const c = r.value.get(s);
    return c && (s !== void 0 || a.direction !== `backward`)
      ? c._zod.run(i, a)
      : t.unionFallback || a.direction === `backward`
        ? n(i, a)
        : (i.issues.push({
            code: `invalid_union`,
            errors: [],
            note: `No matching discriminator`,
            discriminator: t.discriminator,
            options: Array.from(r.value.keys()).filter(e => r.value.get(e) !== null),
            input: o,
            path: [t.discriminator],
            inst: e,
          }),
          i);
  };
});
var ac = M(`$ZodRecord`, (e, t) => {
  I.init(e, t);
  const n = P.memoizer;
  n?.attach(e),
    (e._zod.parse = (r, i) => {
      const a = r.value;
      if (!er(a)) {
        return (r.issues.push({ expected: `record`, code: `invalid_type`, input: a, inst: e }), r);
      }
      const o = [];
      const s = t.keyType._zod.values;
      if (s && !t.partial) {
        r.value = n ? n.alloc(e, r, {}, i) : {};
        const c = new Set();
        let l;
        for (const n of s) {
          if (typeof n == `string` || typeof n == `number` || typeof n == `symbol`) {
            if ((c.add(typeof n == `number` ? n.toString() : n), n === `__proto__`)) {
              continue;
            }
            const s = t.keyType._zod.run({ value: n, issues: [] }, i);
            if (s instanceof Promise) {
              throw Error(`Async schemas not supported in object keys currently`);
            }
            if (s.issues.length) {
              r.issues.push({
                code: `invalid_key`,
                origin: `record`,
                issues: s.issues.map(e => O(e, i, F())),
                input: n,
                path: [n],
                inst: e,
              });
              continue;
            }
            const l = s.value;
            if (l === `__proto__`) {
              continue;
            }
            const u = t.valueType._zod.run({ value: a[n], issues: [] }, i);
            u instanceof Promise
              ? o.push(
                  u.then(e => {
                    e.issues.length && r.issues.push(...E(n, e.issues)), (r.value[l] = e.value);
                  }),
                )
              : (u.issues.length && r.issues.push(...E(n, u.issues)), (r.value[l] = u.value));
          }
        }
        for (const e in a) {
          if (!c.has(e)) {
            if (t.mode === `loose`) {
              if (e === `__proto__`) {
                continue;
              }
              r.value[e] = a[e];
            } else {
              (l ??= []).push(e);
            }
          }
        }
        l &&
          l.length > 0 &&
          r.issues.push({ code: `unrecognized_keys`, input: a, inst: e, keys: l, continue: !0 });
      } else {
        r.value = n ? n.alloc(e, r, {}, i) : {};
        let c;
        for (const n of Reflect.ownKeys(a)) {
          if (n === `__proto__` || !Object.prototype.propertyIsEnumerable.call(a, n)) {
            continue;
          }
          let l = t.keyType._zod.run({ value: n, issues: [] }, i);
          if (l instanceof Promise) {
            throw Error(`Async schemas not supported in object keys currently`);
          }
          if (typeof n == `string` && to.test(n) && l.issues.length) {
            const e = t.keyType._zod.run({ value: Number(n), issues: [] }, i);
            if (e instanceof Promise) {
              throw Error(`Async schemas not supported in object keys currently`);
            }
            e.issues.length === 0 && (l = e);
          }
          if (l.issues.length) {
            t.mode === `loose`
              ? (r.value[n] = a[n])
              : s
                ? (c ??= []).push(n)
                : r.issues.push({
                    code: `invalid_key`,
                    origin: `record`,
                    issues: l.issues.map(e => O(e, i, F())),
                    input: n,
                    path: [n],
                    inst: e,
                  });
            continue;
          }
          const u = l.value;
          if (u === `__proto__`) {
            continue;
          }
          const d = t.valueType._zod.run({ value: a[n], issues: [] }, i);
          d instanceof Promise
            ? o.push(
                d.then(e => {
                  e.issues.length && r.issues.push(...E(n, e.issues)), (r.value[u] = e.value);
                }),
              )
            : (d.issues.length && r.issues.push(...E(n, d.issues)), (r.value[u] = d.value));
        }
        c &&
          c.length > 0 &&
          r.issues.push({ code: `unrecognized_keys`, input: a, inst: e, keys: c, continue: !0 });
      }
      return o.length ? Promise.all(o).then(() => r) : r;
    });
});
var oc = M(`$ZodEnum`, (e, t) => {
  I.init(e, t);
  const n = nn(t.entries);
  const r = new Set(n);
  (e._zod.values = r),
    j(e, `pattern`, e => {
      const t = nn(e.def.entries).filter(e => tr.has(typeof e));
      return RegExp(t.length ? `^(${t.map(e => nr(e.toString())).join(`|`)})$` : `^[^\\s\\S]$`);
    }),
    (e._zod.parse = (t, i) => {
      const a = t.value;
      return (
        r.has(a) || t.issues.push({ code: `invalid_value`, values: n, input: a, inst: e }), t
      );
    });
});
var sc = M(`$ZodLiteral`, (e, t) => {
  I.init(e, t);
  const n = new Set(t.values);
  (e._zod.values = n),
    j(e, `pattern`, e => {
      const t = e.def.values;
      return RegExp(
        t.length
          ? `^(${t.map(e => (typeof e == `string` ? nr(e) : e ? nr(e.toString()) : String(e))).join(`|`)})$`
          : `^[^\\s\\S]$`,
      );
    }),
    (e._zod.parse = (r, i) => {
      const a = r.value;
      return (
        n.has(a) || r.issues.push({ code: `invalid_value`, values: t.values, input: a, inst: e }), r
      );
    });
});
var cc = M(`$ZodTransform`, (e, t) => {
  I.init(e, t),
    (e._zod.optin = `optional`),
    P.memoizer?.guard(e),
    (e._zod.parse = (n, r) => {
      if (r.direction === `backward`) {
        throw new ci(e.constructor.name);
      }
      const i = t.transform(n.value, n);
      if (r.async) {
        return (i instanceof Promise ? i : Promise.resolve(i)).then(e => ((n.value = e), n));
      }
      if (i instanceof Promise) {
        throw new N();
      }
      return ((n.value = i), n);
    });
});
function lc(e, t) {
  return ((e.value = t.issues.length ? void 0 : t.value), e);
}
var uc = M(`$ZodOptional`, (e, t) => {
  I.init(e, t),
    j(e, `optin`, e => (e.def.innerType._zod.optin === `defaulted` ? `defaulted` : `optional`)),
    (e._zod.optout = `optional`),
    j(e, `values`, e => {
      const t = e.def.innerType._zod.values;
      return t ? new Set([...t, void 0]) : void 0;
    }),
    j(e, `pattern`, e => {
      const t = e.def.innerType._zod.pattern;
      return t ? RegExp(`^(${cn(t.source)})?$`) : void 0;
    }),
    (e._zod.parse = (e, n) => {
      if (e.value === void 0) {
        if (t.innerType._zod.optin !== `defaulted`) {
          return e;
        }
        const r = t.innerType._zod.run({ value: e.value, issues: [] }, n);
        return r instanceof Promise ? r.then(t => lc(e, t)) : lc(e, r);
      }
      return t.innerType._zod.run(e, n);
    });
});
var dc = M(`$ZodPipe`, (e, t) => {
  I.init(e, t),
    j(e, `values`, e => e.def.in._zod.values),
    j(e, `optin`, e => e.def.in._zod.optin),
    j(e, `optout`, e => e.def.out._zod.optout),
    j(e, `propValues`, e => e.def.in._zod.propValues),
    (e._zod.parse = (e, n) => {
      if (n.direction === `backward`) {
        const r = t.out._zod.run(e, n);
        return r instanceof Promise ? r.then(e => el(e, t.in, n)) : el(r, t.in, n);
      }
      const r = t.in._zod.run(e, n);
      return r instanceof Promise ? r.then(e => el(e, t.out, n)) : el(r, t.out, n);
    });
});
function el(e, t, n) {
  return e.issues.some(e => e.code !== `unrecognized_keys`)
    ? ((e.aborted = !0), e)
    : t._zod.run({ value: e.value, issues: e.issues }, n);
}
var tl = M(`$ZodCustom`, (e, t) => {
  ro.init(e, t),
    I.init(e, t),
    (e._zod.parse = (e, t) => e),
    (e._zod.check = n => {
      const r = n.value;
      const i = t.fn(r);
      if (i instanceof Promise) {
        return i.then(t => nl(t, n, r, e));
      }
      nl(i, n, r, e);
    });
});
function nl(e, t, n, r) {
  if (!e) {
    const e = {
      code: `custom`,
      input: n,
      inst: r,
      path: [...(r._zod.def.path ?? [])],
      continue: !r._zod.def.abort,
    };
    r._zod.def.params && (e.params = r._zod.def.params), t.issues.push(lr(e));
  }
}
var rl = () => {
  const e = {
    string: { unit: `characters`, verb: `to have` },
    file: { unit: `bytes`, verb: `to have` },
    array: { unit: `items`, verb: `to have` },
    set: { unit: `items`, verb: `to have` },
    map: { unit: `entries`, verb: `to have` },
  };
  function t(t) {
    return e[t] ?? null;
  }
  const n = {
    regex: `input`,
    email: `email address`,
    url: `URL`,
    emoji: `emoji`,
    uuid: `UUID`,
    uuidv4: `UUIDv4`,
    uuidv6: `UUIDv6`,
    nanoid: `nanoid`,
    guid: `GUID`,
    cuid: `cuid`,
    cuid2: `cuid2`,
    ulid: `ULID`,
    xid: `XID`,
    ksuid: `KSUID`,
    datetime: `ISO datetime`,
    date: `ISO date`,
    time: `ISO time`,
    duration: `ISO duration`,
    ipv4: `IPv4 address`,
    ipv6: `IPv6 address`,
    mac: `MAC address`,
    cidrv4: `IPv4 range`,
    cidrv6: `IPv6 range`,
    base64: `base64-encoded string`,
    base64url: `base64url-encoded string`,
    json_string: `JSON string`,
    e164: `E.164 number`,
    currency_code: `currency code`,
    credit_card: `credit card number`,
    iban: `IBAN`,
    jwt: `JWT`,
    template_literal: `input`,
  };
  const r = { nan: `NaN` };
  function i(e, t) {
    return e === `number` && typeof t == `number` && !Number.isFinite(t) ? String(t) : (r[e] ?? e);
  }
  return e => {
    switch (e.code) {
      case `invalid_type`:
        return `Invalid input: expected ${i(e.expected)}, received ${i(cr(e.input), e.input)}`;
      case `invalid_value`:
        return e.values.length === 1
          ? `Invalid input: expected ${rr(e.values[0])}`
          : `Invalid option: expected one of ${rn(e.values, `|`)}`;
      case `too_big`: {
        const n = e.exact ? `exactly ` : e.inclusive ? `<=` : `<`;
        const r = t(e.origin);
        return r
          ? `Too big: expected ${e.origin ?? `value`} to have ${n}${e.maximum.toString()} ${r.unit ?? `elements`}`
          : `Too big: expected ${e.origin ?? `value`} to be ${n}${e.maximum.toString()}`;
      }
      case `too_small`: {
        const n = e.exact ? `exactly ` : e.inclusive ? `>=` : `>`;
        const r = t(e.origin);
        return r
          ? `Too small: expected ${e.origin} to have ${n}${e.minimum.toString()} ${r.unit}`
          : `Too small: expected ${e.origin} to be ${n}${e.minimum.toString()}`;
      }
      case `invalid_format`: {
        const t = e;
        return t.format === `starts_with`
          ? `Invalid string: must start with "${t.prefix}"`
          : t.format === `ends_with`
            ? `Invalid string: must end with "${t.suffix}"`
            : t.format === `includes`
              ? `Invalid string: must include "${t.includes}"`
              : t.format === `regex`
                ? `Invalid string: must match pattern ${t.pattern}`
                : `Invalid ${n[t.format] ?? e.format}`;
      }
      case `not_multiple_of`:
        return `Invalid number: must be a multiple of ${e.divisor}`;
      case `unrecognized_keys`:
        return `Unrecognized key${e.keys.length > 1 ? `s` : ``}: ${rn(e.keys, `, `)}`;
      case `invalid_key`:
        return `Invalid key in ${e.origin}`;
      case `invalid_union`:
        return e.options && Array.isArray(e.options) && e.options.length > 0
          ? `Invalid discriminator value. Expected ${e.options.map(e => `'${e}'`).join(` | `)}`
          : e.inclusive === !1
            ? `Invalid input: more than one option matched`
            : `Invalid input`;
      case `invalid_element`:
        return `Invalid value in ${e.origin}`;
      default:
        return `Invalid input`;
    }
  };
};
function il() {
  return { localeError: rl() };
}
function al(e) {
  return ((e.checks &&= [...e.checks]), e);
}
function ol(e) {
  return (function (e, t) {
    return new ao({ check: `greater_than`, ...w(t), value: e, inclusive: !0 });
  })(0, e);
}
var sl = new WeakSet([Object.prototype, Error.prototype]);
function cl(e, t, n) {
  Object.defineProperty(e, t, {
    configurable: !0,
    enumerable: !1,
    get() {
      const e = n(this);
      return (Object.defineProperty(this, t, { value: e, configurable: !0, writable: !0 }), e);
    },
    set(e) {
      Object.defineProperty(this, t, { value: e, configurable: !0, writable: !0 });
    },
  });
}
var ll = ua(
  M(
    `ZodError`,
    (e, t) => {
      ta.init(e, t), (e.name = `ZodError`);
      const n = Object.getPrototypeOf(e);
      sl.has(n) ||
        (sl.add(n),
        cl(n, `format`, e => t => aa(e, t)),
        cl(n, `flatten`, e => t => ia(e, t)),
        cl(n, `addIssue`, e => t => {
          e.issues.push(t), (e.message = JSON.stringify(e.issues, an, 2));
        }),
        cl(n, `addIssues`, e => t => {
          e.issues.push(...t), (e.message = JSON.stringify(e.issues, an, 2));
        }),
        Object.defineProperty(n, 'isEmpty', {
          configurable: !0,
          enumerable: !1,
          get() {
            return this.issues.length === 0;
          },
        }));
    },
    void 0,
    { Parent: Error },
  ),
);
var ul = class extends Error {
  constructor(e, t) {
    super(e),
      (this.name = `ParseError`),
      (this.type = t.type),
      (this.field = t.field),
      (this.value = t.value),
      (this.line = t.line);
  }
};
var dl = 10;
var eu = 13;
var R = 32;
function tu(e) {}
function nu(e) {
  if (typeof e == `function`) {
    throw TypeError(
      '`config` must be an object, got a function instead. Did you mean `createParser({onEvent: fn})`?',
    );
  }
  const { onEvent: t = tu, onError: n = tu, onRetry: r = tu, onComment: i, maxBufferSize: a } = e;
  const o = [];
  let s = 0;
  let c = !0;
  let l;
  let u = ``;
  let d = 0;
  let f;
  let p = !1;
  function m() {
    a !== void 0 &&
      (s + u.length <= a ||
        ((p = !0),
        (o.length = 0),
        (s = 0),
        (l = void 0),
        (u = ``),
        (d = 0),
        (f = void 0),
        n(
          new ul(`Buffered data exceeded max buffer size of ${a} characters`, {
            type: `max-buffer-size-exceeded`,
          }),
        )));
  }
  function h(e) {
    let n = 0;
    if (e.indexOf(`\r`) === -1) {
      let r = e.indexOf(
        `
`,
        n,
      );
      for (; r !== -1; ) {
        if (n === r) {
          d > 0 && t({ id: l, event: f, data: u }),
            (l = void 0),
            (u = ``),
            (d = 0),
            (f = void 0),
            (n = r + 1),
            (r = e.indexOf(
              `
`,
              n,
            ));
          continue;
        }
        const i = e.charCodeAt(n);
        if (ru(e, n, i)) {
          const i = e.charCodeAt(n + 5) === R ? n + 6 : n + 5;
          const a = e.slice(i, r);
          if (d === 0 && e.charCodeAt(r + 1) === dl) {
            t({ id: l, event: f, data: a }),
              (l = void 0),
              (u = ``),
              (f = void 0),
              (n = r + 2),
              (r = e.indexOf(
                `
`,
                n,
              ));
            continue;
          }
          (u =
            d === 0
              ? a
              : `${u}
${a}`),
            d++;
        } else {
          iu(e, n, i)
            ? (f = e.slice(e.charCodeAt(n + 6) === R ? n + 7 : n + 6, r) || void 0)
            : g(e, n, r);
        }
        (n = r + 1),
          (r = e.indexOf(
            `
`,
            n,
          ));
      }
      return e.slice(n);
    }
    for (; n < e.length; ) {
      const t = e.indexOf(`\r`, n);
      const r = e.indexOf(
        `
`,
        n,
      );
      let i = -1;
      if (
        (t !== -1 && r !== -1
          ? (i = t < r ? t : r)
          : t === -1
            ? r !== -1 && (i = r)
            : (i = t === e.length - 1 ? -1 : t),
        i === -1)
      ) {
        break;
      }
      g(e, n, i), (n = i + 1), e.charCodeAt(n - 1) === eu && e.charCodeAt(n) === dl && n++;
    }
    return e.slice(n);
  }
  function g(e, n, r) {
    if (n === r) {
      d > 0 && t({ id: l, event: f, data: u }), (l = void 0), (u = ``), (d = 0), (f = void 0);
      return;
    }
    const a = e.charCodeAt(n);
    if (ru(e, n, a)) {
      const t = e.charCodeAt(n + 5) === R ? n + 6 : n + 5;
      const i = e.slice(t, r);
      (u =
        d === 0
          ? i
          : `${u}
${i}`),
        d++;
      return;
    }
    if (iu(e, n, a)) {
      f = e.slice(e.charCodeAt(n + 6) === R ? n + 7 : n + 6, r) || void 0;
      return;
    }
    if (a === 105 && e.charCodeAt(n + 1) === 100 && e.charCodeAt(n + 2) === 58) {
      const t = e.slice(e.charCodeAt(n + 3) === R ? n + 4 : n + 3, r);
      t.includes(`\0`) || (l = t);
      return;
    }
    if (a === 58) {
      if (i) {
        const t = e.slice(n, r);
        i(t.slice(e.charCodeAt(n + 1) === R ? 2 : 1));
      }
      return;
    }
    const o = e.slice(n, r);
    const s = o.indexOf(`:`);
    if (s === -1) {
      _(o, ``, o);
      return;
    }
    const c = o.slice(0, s);
    const p = o.charCodeAt(s + 1) === R ? 2 : 1;
    _(c, o.slice(s + p), o);
  }
  function _(e, t, i) {
    switch (e) {
      case `event`:
        f = t || void 0;
        break;
      case `data`:
        (u =
          d === 0
            ? t
            : `${u}
${t}`),
          d++;
        break;
      case `id`:
        t.includes(`\0`) || (l = t);
        break;
      case `retry`:
        /^\d+$/.test(t)
          ? r(parseInt(t, 10))
          : n(
              new ul(`Invalid \`retry\` value: "${t}"`, {
                type: `invalid-retry`,
                value: t,
                line: i,
              }),
            );
        break;
      default:
        n(
          new ul(`Unknown field "${e.length > 20 ? `${e.slice(0, 20)}…` : e}"`, {
            type: `unknown-field`,
            field: e,
            value: t,
            line: i,
          }),
        );
    }
  }
  return {
    feed: function (e) {
      if (p) {
        throw Error(
          'Cannot feed parser: it was terminated after exceeding the configured max buffer size. Call `reset()` to resume parsing.',
        );
      }
      if (
        (c &&
          ((c = !1),
          e.charCodeAt(0) === 239 &&
            e.charCodeAt(1) === 187 &&
            e.charCodeAt(2) === 191 &&
            (e = e.slice(3))),
        o.length === 0)
      ) {
        const t = h(e);
        t !== `` && (o.push(t), (s = t.length)), m();
        return;
      }
      if (
        e.indexOf(`
`) === -1 &&
        e.indexOf(`\r`) === -1
      ) {
        o.push(e), (s += e.length), m();
        return;
      }
      o.push(e);
      const t = o.join(``);
      (o.length = 0), (s = 0);
      const n = h(t);
      n !== `` && (o.push(n), (s = n.length)), m();
    },
    reset: function (e = {}) {
      if (e.consume && o.length > 0) {
        const e = o.join(``);
        g(e, 0, e.length);
      }
      (c = !0), (l = void 0), (u = ``), (d = 0), (f = void 0), (o.length = 0), (s = 0), (p = !1);
    },
  };
}
function ru(e, t, n) {
  return (
    n === 100 &&
    e.charCodeAt(t + 1) === 97 &&
    e.charCodeAt(t + 2) === 116 &&
    e.charCodeAt(t + 3) === 97 &&
    e.charCodeAt(t + 4) === 58
  );
}
function iu(e, t, n) {
  return (
    n === 101 &&
    e.charCodeAt(t + 1) === 118 &&
    e.charCodeAt(t + 2) === 101 &&
    e.charCodeAt(t + 3) === 110 &&
    e.charCodeAt(t + 4) === 116 &&
    e.charCodeAt(t + 5) === 58
  );
}
var au = class extends TransformStream {
  constructor({ onError: e, onRetry: t, onComment: n, maxBufferSize: r } = {}) {
    let i;
    super({
      start(a) {
        i = nu({
          onEvent: e => {
            a.enqueue(e);
          },
          onError(t) {
            typeof e == `function` && e(t),
              (e === `terminate` || t.type === `max-buffer-size-exceeded`) && a.error(t);
          },
          onRetry: t,
          onComment: n,
          maxBufferSize: r,
        });
      },
      transform(e) {
        i.feed(e);
      },
    });
  }
};
var ou = Symbol.for(`vercel.ai.schema`);
function su(e, { validate: t } = {}) {
  return {
    [ou]: !0,
    _type: void 0,
    get jsonSchema() {
      return (typeof e == `function` && (e = e()), e);
    },
    validate: t,
  };
}
function cu(e) {
  return (
    typeof e == `object` && !!e && ou in e && e[ou] === !0 && `jsonSchema` in e && `validate` in e
  );
}
async function lu(e, t) {
  F().localeError || F(il());
  const n = await ll(e, t);
  return n.success ? { success: !0, value: n.data } : { success: !1, error: n.error };
}
async function uu(e, t) {
  const n = await e.safeParseAsync(t);
  return n.success ? { success: !0, value: n.data } : { success: !1, error: n.error };
}
async function du(e, t) {
  const n = await e[`~standard`].validate(t);
  return n.issues === void 0 && `value` in n
    ? { success: !0, value: n.value }
    : { success: !1, error: new x({ value: t, cause: n.issues }) };
}
async function ed(e, t) {
  if (cu(e)) {
    return e.validate == null ? { success: !0, value: t } : e.validate(t);
  }
  if (
    (typeof e == `object` || typeof e == `function`) &&
    e !== null &&
    `~standard` in e &&
    typeof e[`~standard`] == `object` &&
    e[`~standard`] !== null
  ) {
    if (e[`~standard`].vendor === `zod`) {
      const n = e;
      return (function (e) {
        return `_zod` in e;
      })(n)
        ? lu(n, t)
        : uu(n, t);
    }
    return du(e, t);
  }
  if (typeof e == `function`) {
    const n = e();
    return cu(n)
      ? n.validate == null
        ? { success: !0, value: t }
        : n.validate(t)
      : { success: !1, error: new x({ value: t, cause: Error(`Invalid lazy schema.`) }) };
  }
  return { success: !1, error: new x({ value: t, cause: Error(`Invalid schema.`) }) };
}
async function td({ value: e, schema: t, context: n }) {
  const r = await nd({ value: e, schema: t, context: n });
  if (!r.success) {
    throw x.wrap({ value: e, cause: r.error, context: n });
  }
  return r.value;
}
async function nd({ value: e, schema: t, context: n }) {
  try {
    const r = await ed(t, e);
    return r.success
      ? { success: !0, value: r.value, rawValue: e }
      : { success: !1, error: x.wrap({ value: e, cause: r.error, context: n }), rawValue: e };
  } catch (t) {
    return { success: !1, error: x.wrap({ value: e, cause: t, context: n }), rawValue: e };
  }
}
async function rd({ text: e, schema: t }) {
  try {
    const n = tn(e);
    return t == null ? { success: !0, value: n, rawValue: n } : await nd({ value: n, schema: t });
  } catch (t) {
    return {
      success: !1,
      error: ce.isInstance(t) ? t : new ce({ text: e, cause: t }),
      rawValue: void 0,
    };
  }
}
var id = 67108864;
function ad({ stream: e, schema: t, maxEventSize: n = id }) {
  return e
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(new au({ maxBufferSize: n }))
    .pipeThrough(
      new TransformStream({
        async transform({ data: e }, n) {
          e !== `[DONE]` && n.enqueue(await rd({ text: e, schema: t }));
        },
      }),
    );
}
var od = `AI_InvalidArgumentError`;
var sd = `vercel.ai.error.${od}`;
var cd = Symbol.for(sd);
var ld = class extends f {
  constructor({ parameter: e, value: t, message: n }) {
    super({ name: od, message: `Invalid argument for parameter ${e}: ${n}` }),
      (this[cd] = !0),
      (this.parameter = e),
      (this.value = t);
  }
  static isInstance(e) {
    return f.hasMarker(e, sd);
  }
};
var ud = `AI_UIMessageStreamError`;
var dd = `vercel.ai.error.${ud}`;
var ef = Symbol.for(dd);
var z = class extends f {
  constructor({ chunkType: e, chunkId: t, message: n }) {
    super({ name: ud, message: n }), (this[ef] = !0), (this.chunkType = e), (this.chunkId = t);
  }
  static isInstance(e) {
    return f.hasMarker(e, dd);
  }
};
function tf(e, t) {
  if (e === void 0 && t === void 0) {
    return;
  }
  if (e === void 0) {
    return t;
  }
  if (t === void 0) {
    return e;
  }
  const n = { ...e };
  for (const r in t) {
    if (
      r !== `__proto__` &&
      r !== `constructor` &&
      r !== `prototype` &&
      Object.prototype.hasOwnProperty.call(t, r)
    ) {
      const i = t[r];
      if (i === void 0) {
        continue;
      }
      const a = r in e ? e[r] : void 0;
      const o =
        typeof i == `object` &&
        !!i &&
        !Array.isArray(i) &&
        !(i instanceof Date) &&
        !(i instanceof RegExp);
      const s =
        typeof a == `object` &&
        !!a &&
        !Array.isArray(a) &&
        !(a instanceof Date) &&
        !(a instanceof RegExp);
      n[r] = o && s ? tf(a, i) : i;
    }
  }
  return n;
}
function nf(e) {
  const t = [`ROOT`];
  let n = -1;
  let r = null;
  let i = 0;
  function a(e) {
    return (e >= `0` && e <= `9`) || (e >= `A` && e <= `F`) || (e >= `a` && e <= `f`);
  }
  function o(e, i, a) {
    switch (e) {
      case `"`:
        (n = i), t.pop(), t.push(a), t.push(`INSIDE_STRING`);
        break;
      case `f`:
      case `t`:
      case `n`:
        (n = i), (r = i), t.pop(), t.push(a), t.push(`INSIDE_LITERAL`);
        break;
      case `-`:
        t.pop(), t.push(a), t.push(`INSIDE_NUMBER`);
        break;
      case `0`:
      case `1`:
      case `2`:
      case `3`:
      case `4`:
      case `5`:
      case `6`:
      case `7`:
      case `8`:
      case `9`:
        (n = i), t.pop(), t.push(a), t.push(`INSIDE_NUMBER`);
        break;
      case `{`:
        (n = i), t.pop(), t.push(a), t.push(`INSIDE_OBJECT_START`);
        break;
      case `[`:
        (n = i), t.pop(), t.push(a), t.push(`INSIDE_ARRAY_START`);
    }
  }
  function s(e, r) {
    switch (e) {
      case `,`:
        t.pop(), t.push(`INSIDE_OBJECT_AFTER_COMMA`);
        break;
      case `}`:
        (n = r), t.pop();
    }
  }
  function c(e, r) {
    switch (e) {
      case `,`:
        t.pop(), t.push(`INSIDE_ARRAY_AFTER_COMMA`);
        break;
      case `]`:
        (n = r), t.pop();
    }
  }
  for (let l = 0; l < e.length; l++) {
    const u = e[l];
    switch (t[t.length - 1]) {
      case `ROOT`:
        o(u, l, `FINISH`);
        break;
      case `INSIDE_OBJECT_START`:
        switch (u) {
          case `"`:
            t.pop(), t.push(`INSIDE_OBJECT_KEY`);
            break;
          case `}`:
            (n = l), t.pop();
        }
        break;
      case `INSIDE_OBJECT_AFTER_COMMA`:
        u === `"` && (t.pop(), t.push(`INSIDE_OBJECT_KEY`));
        break;
      case `INSIDE_OBJECT_KEY`:
        u === `"` && (t.pop(), t.push(`INSIDE_OBJECT_AFTER_KEY`));
        break;
      case `INSIDE_OBJECT_AFTER_KEY`:
        u === `:` && (t.pop(), t.push(`INSIDE_OBJECT_BEFORE_VALUE`));
        break;
      case `INSIDE_OBJECT_BEFORE_VALUE`:
        o(u, l, `INSIDE_OBJECT_AFTER_VALUE`);
        break;
      case `INSIDE_OBJECT_AFTER_VALUE`:
        s(u, l);
        break;
      case `INSIDE_STRING`:
        switch (u) {
          case `"`:
            t.pop(), (n = l);
            break;
          case `\\`:
            t.push(`INSIDE_STRING_ESCAPE`);
            break;
          default:
            n = l;
        }
        break;
      case `INSIDE_ARRAY_START`:
        u === `]` ? ((n = l), t.pop()) : o(u, l, `INSIDE_ARRAY_AFTER_VALUE`);
        break;
      case `INSIDE_ARRAY_AFTER_VALUE`:
        switch (u) {
          case `,`:
            t.pop(), t.push(`INSIDE_ARRAY_AFTER_COMMA`);
            break;
          case `]`:
            (n = l), t.pop();
            break;
          default:
            n = l;
        }
        break;
      case `INSIDE_ARRAY_AFTER_COMMA`:
        o(u, l, `INSIDE_ARRAY_AFTER_VALUE`);
        break;
      case `INSIDE_STRING_ESCAPE`:
        t.pop(), u === `u` ? ((i = 0), t.push(`INSIDE_STRING_UNICODE_ESCAPE`)) : (n = l);
        break;
      case `INSIDE_STRING_UNICODE_ESCAPE`:
        a(u) && ++i === 4 && (t.pop(), (n = l));
        break;
      case `INSIDE_NUMBER`:
        switch (u) {
          case `0`:
          case `1`:
          case `2`:
          case `3`:
          case `4`:
          case `5`:
          case `6`:
          case `7`:
          case `8`:
          case `9`:
            n = l;
            break;
          case `e`:
          case `E`:
          case `-`:
          case `.`:
            break;
          case `,`:
            t.pop(),
              t[t.length - 1] === `INSIDE_ARRAY_AFTER_VALUE` && c(u, l),
              t[t.length - 1] === `INSIDE_OBJECT_AFTER_VALUE` && s(u, l);
            break;
          case `}`:
            t.pop(), t[t.length - 1] === `INSIDE_OBJECT_AFTER_VALUE` && s(u, l);
            break;
          case `]`:
            t.pop(), t[t.length - 1] === `INSIDE_ARRAY_AFTER_VALUE` && c(u, l);
            break;
          default:
            t.pop();
        }
        break;
      case `INSIDE_LITERAL`: {
        const i = e.substring(r, l + 1);
        !`false`.startsWith(i) && !`true`.startsWith(i) && !`null`.startsWith(i)
          ? (t.pop(),
            t[t.length - 1] === `INSIDE_OBJECT_AFTER_VALUE`
              ? s(u, l)
              : t[t.length - 1] === `INSIDE_ARRAY_AFTER_VALUE` && c(u, l))
          : (n = l);
      }
    }
  }
  let l = e.slice(0, n + 1);
  for (let n = t.length - 1; n >= 0; n--) {
    switch (t[n]) {
      case `INSIDE_STRING`:
        l += `"`;
        break;
      case `INSIDE_OBJECT_KEY`:
      case `INSIDE_OBJECT_AFTER_KEY`:
      case `INSIDE_OBJECT_AFTER_COMMA`:
      case `INSIDE_OBJECT_START`:
      case `INSIDE_OBJECT_BEFORE_VALUE`:
      case `INSIDE_OBJECT_AFTER_VALUE`:
        l += `}`;
        break;
      case `INSIDE_ARRAY_START`:
      case `INSIDE_ARRAY_AFTER_COMMA`:
      case `INSIDE_ARRAY_AFTER_VALUE`:
        l += `]`;
        break;
      case `INSIDE_LITERAL`: {
        const t = e.substring(r, e.length);
        `true`.startsWith(t)
          ? (l += `true`.slice(t.length))
          : `false`.startsWith(t)
            ? (l += `false`.slice(t.length))
            : `null`.startsWith(t) && (l += `null`.slice(t.length));
      }
    }
  }
  return l;
}
async function rf(e) {
  if (e === void 0) {
    return { value: void 0, state: `undefined-input` };
  }
  let t = await rd({ text: e });
  return t.success
    ? { value: t.value, state: `successful-parse` }
    : (t = await rd({ text: nf(e) })).success
      ? { value: t.value, state: `repaired-parse` }
      : { value: void 0, state: `failed-parse` };
}
new TextEncoder();
var B = Symbol(`invalid`);
function af(e, t, n) {
  switch (typeof e) {
    case `string`:
    case `boolean`:
      return e;
    case `number`:
      return Number.isFinite(e) ? e : B;
    case `object`: {
      if (e === null) {
        return e;
      }
      if (n.has(e)) {
        return B;
      }
      n.add(e);
      const r = Array.isArray(e) ? of(e, t, n) : sf(e, t, n);
      return (n.delete(e), r);
    }
    default:
      return B;
  }
}
function of(e, t, n) {
  let r;
  for (let i = 0; i < e.length; i++) {
    const a = e[i];
    t.push(i);
    const o = af(a, t, n);
    if (o === B) {
      return B;
    }
    t.pop(), r == null ? o !== a && (r = e.slice(0, i)).push(o) : r.push(o);
  }
  return r ?? e;
}
function sf(e, t, n) {
  if (!lf(e) || uf(e)) {
    return B;
  }
  const r = Object.keys(e);
  let i;
  for (let a = 0; a < r.length; a++) {
    const o = r[a];
    if (o === `__proto__`) {
      i ??= cf(e, r, a);
      continue;
    }
    const s = e[o];
    let c = s;
    if (s !== void 0) {
      if ((t.push(o), (c = af(s, t, n)) === B)) {
        return B;
      }
      t.pop();
    }
    i == null ? c !== s && ((i = cf(e, r, a)), (i[o] = c)) : (i[o] = c);
  }
  return i ?? e;
}
function cf(e, t, n) {
  const r = {};
  for (let i = 0; i < n; i++) {
    r[t[i]] = e[t[i]];
  }
  return r;
}
function lf(e) {
  const t = e.constructor;
  if (typeof t != `function`) {
    return !0;
  }
  const n = t.prototype;
  return typeof n == `object` && !!n && Object.prototype.hasOwnProperty.call(n, `isPrototypeOf`);
}
function uf(e) {
  const t = Object.getOwnPropertySymbols(e);
  for (let n = 0; n < t.length; n++) {
    if (Object.prototype.propertyIsEnumerable.call(e, t[n])) {
      return !0;
    }
  }
  return !1;
}
function V() {
  return Object.create(null);
}
function df(e) {
  return e.type.startsWith(`tool-`);
}
function H(e) {
  return df(e) || e.type === `dynamic-tool`;
}
function ep(e) {
  return e.type.split(`-`).slice(1).join(`-`);
}
async function tp({ stream: e, onError: t, abortSignal: n }) {
  const r = e.getReader();
  const i = () => {
    r.cancel().catch(() => {});
  };
  n?.aborted ? i() : n?.addEventListener(`abort`, i, { once: !0 });
  try {
    for (;;) {
      const { done: e } = await r.read();
      if (e) {
        break;
      }
    }
  } catch (e) {
    t?.(e);
  } finally {
    n?.removeEventListener(`abort`, i), r.releaseLock();
  }
}
function np() {
  let e;
  let t;
  return {
    promise: new Promise((n, r) => {
      (e = n), (t = r);
    }),
    resolve: e,
    reject: t,
  };
}
var { atob: rp } = globalThis;
var ip = class {
  constructor() {
    (this.queue = []), (this.isProcessing = !1), (this.idleWaiters = []);
  }
  async processQueue() {
    if (!this.isProcessing) {
      this.isProcessing = !0;
      try {
        for (; this.queue.length > 0; ) {
          await this.queue[0](), this.queue.shift();
        }
      } finally {
        this.isProcessing = !1;
        for (const e of this.idleWaiters.splice(0)) {
          e();
        }
      }
    }
  }
  async run(e) {
    return new Promise((t, n) => {
      this.queue.push(async () => {
        try {
          await e(), t();
        } catch (e) {
          n(e);
        }
      }),
        this.processQueue();
    });
  }
  async waitForIdle() {
    (this.isProcessing || this.queue.length !== 0) &&
      (await new Promise(e => {
        this.idleWaiters.push(e);
      }));
  }
};
async function ap(e) {
  if (e == null) {
    return [];
  }
  if (!globalThis.FileList || !(e instanceof globalThis.FileList)) {
    throw new rt({
      functionality: `FileList`,
      message: `FileList is not supported in the current environment`,
    });
  }
  return Promise.all(
    Array.from(e).map(async e => {
      const { name: t, type: n } = e;
      return {
        type: `file`,
        mediaType: n,
        filename: t,
        url: await new Promise((t, n) => {
          const r = new FileReader();
          (r.onload = e => {
            t(e.target?.result);
          }),
            (r.onerror = e => n(e)),
            r.readAsDataURL(e);
        }),
      };
    }),
  );
}
var U = M(
  `ZodMiniType`,
  (e, t) => {
    if (!e._zod) {
      throw Error(`Uninitialized schema in ZodMiniType.`);
    }
    I.init(e, t), (e.def = t), (e.type = t.type);
  },
  {
    get with() {
      return this.check;
    },
    set with(e) {
      k(this, `with`, e);
    },
    parse(e, t) {
      return oa(this, e, t, { callee: this.parse });
    },
    parseAsync(e, t) {
      return sa(this, e, t, { callee: this.parseAsync });
    },
    safeParse(e, t) {
      return ca(this, e, t);
    },
    safeParseAsync(e, t) {
      return da(this, e, t);
    },
    check(...e) {
      const t = this.def;
      return this.clone(
        {
          ...t,
          checks: [
            ...(t.checks ?? []),
            ...e.map(e =>
              typeof e == `function`
                ? { _zod: { check: e, def: { check: `custom` }, onattach: [] } }
                : e,
            ),
          ],
        },
        { parent: !0 },
      );
    },
    clone(e, t) {
      return (function (e, t, n) {
        const r = new e._zod.constr(t ?? e._zod.def);
        return ((!t || n?.parent) && (r._zod.parent = e), r);
      })(this, e, t);
    },
    brand() {
      return this;
    },
    register(e, t) {
      return (e.add(this, t), this);
    },
    apply(e, ...t) {
      return t.length === 0 ? e(this) : e(this, ...t);
    },
  },
);
var op = M(`ZodMiniString`, (e, t) => {
  es.init(e, t), U.init(e, t);
});
function W(e) {
  return (function (e, t) {
    return new e(al({ type: `string`, ...w(t) }));
  })(op, e);
}
var sp = M(`ZodMiniNumber`, (e, t) => {
  ts.init(e, t), U.init(e, t);
});
function cp(e) {
  return (function (e, t) {
    return new e(al({ type: `number`, checks: [], ...w(t) }));
  })(sp, e);
}
var lp = M(`ZodMiniNumberFormat`, (e, t) => {
  ns.init(e, t), sp.init(e, t);
});
function up(e) {
  return (function (e, t) {
    return new e({ type: `number`, check: `number_format`, abort: !1, format: `safeint`, ...w(t) });
  })(lp, e);
}
var dp = M(`ZodMiniBoolean`, (e, t) => {
  rs.init(e, t), U.init(e, t);
});
function G(e) {
  return (function (e, t) {
    return new e({ type: `boolean`, ...w(t) });
  })(dp, e);
}
var em = M(`ZodMiniUnknown`, (e, t) => {
  is.init(e, t), U.init(e, t);
});
function K() {
  return (function (e) {
    return new e({ type: `unknown` });
  })(em);
}
var tm = M(`ZodMiniArray`, (e, t) => {
  cs.init(e, t), U.init(e, t);
});
function nm(e, t) {
  return new tm({ type: `array`, element: e, ...w(t) });
}
var rm = M(`ZodMiniObject`, (e, t) => {
  ec.init(e, t), U.init(e, t), ni(e, `shape`, e => e._zod.def.shape, !1);
});
function q(e, t) {
  return new rm({ type: `object`, shape: e ?? {}, ...w(t) });
}
function J(e, t) {
  return new rm({ type: `object`, shape: e, catchall: K(), ...w(t) });
}
var im = M(`ZodMiniUnion`, (e, t) => {
  nc.init(e, t), U.init(e, t);
});
function am(e, t) {
  return new im({ type: `union`, options: e, ...w(t) });
}
var om = M(`ZodMiniDiscriminatedUnion`, (e, t) => {
  ic.init(e, t), U.init(e, t);
});
var sm = M(`ZodMiniRecord`, (e, t) => {
  ac.init(e, t), U.init(e, t);
});
function cm(e, t, n) {
  return !t || !t._zod
    ? new sm({ type: `record`, keyType: W(), valueType: e, ...w(t) })
    : new sm({ type: `record`, keyType: e, valueType: t, ...w(n) });
}
var lm = M(`ZodMiniEnum`, (e, t) => {
  oc.init(e, t), U.init(e, t), (e.options = [...e._zod.values]);
});
function um(e, t) {
  return new lm({
    type: `enum`,
    entries: Array.isArray(e) ? Object.fromEntries(e.map(e => [e, e])) : e,
    ...w(t),
  });
}
var dm = M(`ZodMiniLiteral`, (e, t) => {
  sc.init(e, t), U.init(e, t);
});
function Y(e, t) {
  return new dm({ type: `literal`, values: Array.isArray(e) ? e : [e], ...w(t) });
}
var eh = M(`ZodMiniTransform`, (e, t) => {
  cc.init(e, t), U.init(e, t);
});
function th(e) {
  return new eh({ type: `transform`, transform: e });
}
var nh = M(`ZodMiniOptional`, (e, t) => {
  uc.init(e, t), U.init(e, t);
});
function X(e) {
  return new nh({ type: `optional`, innerType: e });
}
var rh = M(`ZodMiniPipe`, (e, t) => {
  dc.init(e, t), U.init(e, t);
});
function Z(e, t) {
  return new rh({ type: `pipe`, in: e, out: t });
}
var ih = M(`ZodMiniCustom`, (e, t) => {
  tl.init(e, t), U.init(e, t);
});
function ah(e, t) {
  return (function (e, t, n) {
    const r = w(n);
    return ((r.abort ??= !0), new e({ type: `custom`, check: `custom`, fn: t, ...r }));
  })(ih, e ?? (() => !0), t);
}
function oh(e) {
  return Z(
    nm(K()),
    th((t, n) => {
      const r = [];
      for (const [i, a] of t.entries()) {
        const t = ca(e(a), a);
        if (!t.success) {
          for (const e of t.error.issues) {
            n.issues.push({ ...e, path: [i, ...e.path] });
          }
          return ii;
        }
        r.push(t.data);
      }
      return r;
    }),
  );
}
function sh(e) {
  return q({
    source: (function (e, t, n) {
      return new om({ type: `union`, options: t, discriminator: e, ...w(n) });
    })(`sourceType`, [
      q({
        type: Y(`source`),
        sourceType: Y(`url`),
        id: W(),
        url: W(),
        title: X(W()),
        providerMetadata: X(e),
      }),
      q({
        type: Y(`source`),
        sourceType: Y(`document`),
        id: W(),
        mediaType: W(),
        title: W(),
        filename: X(W()),
        providerMetadata: X(e),
      }),
    ]),
    startIndex: X(cp().check(up()).check(ol())),
    endIndex: X(cp().check(up()).check(ol())),
    citedText: X(W()),
  });
}
function ch(e) {
  return (
    F().localeError || F(il()),
    su(
      () => {
        throw Error(`JSON Schema conversion is not supported for this internal validator.`);
      },
      {
        validate: async t => {
          const n = await ll(e, t);
          return n.success ? { success: !0, value: n.data } : { success: !1, error: n.error };
        },
      },
    )
  );
}
function lh() {
  const e = Z(
    K(),
    th((e, t) => {
      const n = (function (e) {
        const t = [];
        const n = af(e, t, new Set());
        return n === B ? { success: !1, path: t } : { success: !0, value: n };
      })(e);
      return n.success
        ? n.value
        : (t.issues.push({
            code: `custom`,
            message: `Invalid JSON value. Expected null, a string, a finite number, a boolean, an array, or an object.`,
            input: e,
            path: n.path,
          }),
          ii);
    }),
  );
  const t = ah();
  return {
    jsonValueSchema: e,
    toolMetadataSchema: Z(e, cm(W(), t)),
    providerMetadataSchema: Z(e, cm(W(), cm(W(), t))),
  };
}
var uh = (function (e) {
  let t;
  return () => (t ??= e());
})(() => {
  const { toolMetadataSchema: e, providerMetadataSchema: t } = lh();
  const n = sh(t);
  return ch(
    am([
      J({ type: Y(`text-start`), id: W(), providerMetadata: X(t) }),
      J({ type: Y(`text-delta`), id: W(), delta: W(), providerMetadata: X(t) }),
      J({ type: Y(`text-end`), id: W(), citations: X(nm(n)), providerMetadata: X(t) }),
      J({ type: Y(`error`), errorText: W() }),
      J({
        type: Y(`tool-input-start`),
        toolCallId: W(),
        toolName: W(),
        inputEncoding: X(um([`json`, `text`])),
        providerExecuted: X(G()),
        providerMetadata: X(t),
        toolMetadata: X(e),
        dynamic: X(G()),
        title: X(W()),
      }),
      J({ type: Y(`tool-input-delta`), toolCallId: W(), inputTextDelta: W() }),
      J({
        type: Y(`tool-input-available`),
        toolCallId: W(),
        toolName: W(),
        input: K(),
        providerExecuted: X(G()),
        providerMetadata: X(t),
        toolMetadata: X(e),
        dynamic: X(G()),
        title: X(W()),
      }),
      J({
        type: Y(`tool-input-error`),
        toolCallId: W(),
        toolName: W(),
        input: K(),
        providerExecuted: X(G()),
        providerMetadata: X(t),
        toolMetadata: X(e),
        dynamic: X(G()),
        errorText: W(),
        title: X(W()),
      }),
      J({
        type: Y(`tool-approval-request`),
        approvalId: W(),
        toolCallId: W(),
        approvalDescriptor: X(K()),
        inputSchemaInput: X(K()),
        reason: X(W()),
        isAutomatic: X(G()),
        signature: X(W()),
      }),
      J({
        type: Y(`tool-approval-response`),
        approvalId: W(),
        approved: G(),
        reason: X(W()),
        providerExecuted: X(G()),
        providerMetadata: X(t),
      }),
      J({
        type: Y(`tool-output-available`),
        toolCallId: W(),
        output: K(),
        providerExecuted: X(G()),
        providerMetadata: X(t),
        toolMetadata: X(e),
        dynamic: X(G()),
        preliminary: X(G()),
      }),
      J({
        type: Y(`tool-output-error`),
        toolCallId: W(),
        errorText: W(),
        providerExecuted: X(G()),
        providerMetadata: X(t),
        toolMetadata: X(e),
        dynamic: X(G()),
      }),
      J({ type: Y(`tool-output-denied`), toolCallId: W() }),
      J({ type: Y(`reasoning-start`), id: W(), providerMetadata: X(t) }),
      J({ type: Y(`reasoning-delta`), id: W(), delta: W(), providerMetadata: X(t) }),
      J({ type: Y(`reasoning-end`), id: W(), providerMetadata: X(t) }),
      J({
        type: Y(`custom`),
        kind: Z(
          W(),
          th(e => e),
        ),
        providerMetadata: X(t),
      }),
      J({ type: Y(`source-url`), sourceId: W(), url: W(), title: X(W()), providerMetadata: X(t) }),
      J({
        type: Y(`source-document`),
        sourceId: W(),
        mediaType: W(),
        title: W(),
        filename: X(W()),
        providerMetadata: X(t),
      }),
      J({ type: Y(`file`), filename: X(W()), url: W(), mediaType: W(), providerMetadata: X(t) }),
      J({ type: Y(`reasoning-file`), url: W(), mediaType: W(), providerMetadata: X(t) }),
      J({
        type: Y(`steering-message`),
        id: W(),
        parts: nm(
          am([
            J({ type: Y(`text`), text: W(), providerMetadata: X(t) }),
            J({
              type: Y(`file`),
              mediaType: W(),
              url: W(),
              filename: X(W()),
              providerReference: X(cm(W(), W())),
              providerMetadata: X(t),
            }),
          ]),
        ),
      }),
      J({
        type: ah(e => typeof e == `string` && e.startsWith(`data-`), {
          message: `Type must start with "data-"`,
        }),
        id: X(W()),
        data: K(),
        transient: X(G()),
      }),
      J({ type: Y(`start-step`) }),
      J({
        type: Y(`finish-step`),
        ...(function (e) {
          const t = q({
            type: Y(`tool-result`),
            toolCallId: W(),
            toolName: W(),
            output: q({ type: Y(`text`), value: W() }),
            providerOptions: X(e),
          });
          const n = W();
          return { runningToolResults: X(oh(() => t)), lateToolCallIds: X(oh(() => n)) };
        })(t),
      }),
      J({ type: Y(`reset-step`) }),
      J({ type: Y(`start`), messageId: X(W()), messageMetadata: X(K()) }),
      J({
        type: Y(`finish`),
        finishReason: X(
          um([`stop`, `length`, `content-filter`, `tool-calls`, `error`, `interrupted`, `other`]),
        ),
        messageMetadata: X(K()),
      }),
      J({ type: Y(`abort`), reason: X(W()) }),
      J({ type: Y(`message-metadata`), messageMetadata: K() }),
    ]),
  );
});
function dh(e) {
  return e.type.startsWith(`data-`);
}
async function eg({ response: e, url: t, fallbackMessage: n }) {
  const r = await e.text();
  return new g({
    message: r || n,
    url: t,
    requestBodyValues: void 0,
    statusCode: e.status,
    responseBody: r,
  });
}
function tg(e, t) {
  const n = e.search(/[?#]/);
  const r = n === -1 ? e : e.slice(0, n);
  const i = n === -1 ? `` : e.slice(n);
  return `${r.endsWith(`/`) && t.startsWith(`/`) ? r.slice(0, -1) : r}${t}${i}`;
}
var ng = class {
  constructor({
    api: e = `/api/chat`,
    credentials: t,
    headers: n,
    body: r,
    fetch: i,
    prepareSendMessagesRequest: a,
    prepareReconnectToStreamRequest: o,
  }) {
    (this.api = e),
      (this.credentials = t),
      (this.headers = n),
      (this.body = r),
      (this.fetch = i),
      (this.prepareSendMessagesRequest = a),
      (this.prepareReconnectToStreamRequest = o);
  }
  async sendMessages({ abortSignal: e, ...t }) {
    const n = await C(this.body);
    const r = await C(this.headers);
    const i = await C(this.credentials);
    const a = { ...S(r), ...S(t.headers) };
    const o = await this.prepareSendMessagesRequest?.({
      api: this.api,
      id: t.chatId,
      messages: t.messages,
      body: { ...n, ...t.body },
      headers: a,
      credentials: i,
      requestMetadata: t.metadata,
      trigger: t.trigger,
      messageId: t.messageId,
    });
    const s = o?.api ?? this.api;
    const c = o?.headers === void 0 ? a : S(o.headers);
    const l =
      o?.body === void 0
        ? {
            ...n,
            ...t.body,
            id: t.chatId,
            messages: t.messages,
            trigger: t.trigger,
            messageId: t.messageId,
          }
        : o.body;
    const u = o?.credentials ?? i;
    const d = await (this.fetch ?? globalThis.fetch)(s, {
      method: `POST`,
      headers: { 'content-type': `application/json`, ...c },
      body: JSON.stringify(l),
      credentials: u,
      signal: e,
    });
    if (!d.ok) {
      throw await eg({
        response: d,
        url: s,
        fallbackMessage: `Failed to fetch the chat response.`,
      });
    }
    if (!d.body) {
      throw new b({ message: `The response body is empty.` });
    }
    return this.processResponseStream(d.body);
  }
  async reconnectToStream(e) {
    const t = await C(this.body);
    const n = await C(this.headers);
    const r = await C(this.credentials);
    const i = { ...S(n), ...S(e.headers) };
    const a = await this.prepareReconnectToStreamRequest?.({
      api: this.api,
      id: e.chatId,
      body: { ...t, ...e.body },
      headers: i,
      credentials: r,
      requestMetadata: e.metadata,
    });
    let o = a?.api;
    if (o == null) {
      if (e.chatId === `.` || e.chatId === `..`) {
        throw new ld({
          parameter: `chatId`,
          value: e.chatId,
          message: `Chat IDs must not be "." or ".." when using the default reconnect URL.`,
        });
      }
      o = tg(this.api, `/${encodeURIComponent(e.chatId)}/stream`);
    }
    const s = a?.headers === void 0 ? i : S(a.headers);
    const c = a?.credentials ?? r;
    const l = await (this.fetch ?? globalThis.fetch)(o, {
      method: `GET`,
      headers: s,
      credentials: c,
      signal: e.abortSignal,
    });
    if (l.status === 204) {
      return null;
    }
    if (!l.ok) {
      throw await eg({
        response: l,
        url: o,
        fallbackMessage: `Failed to fetch the chat response.`,
      });
    }
    if (!l.body) {
      throw new b({ message: `The response body is empty.` });
    }
    return this.processResponseStream(l.body);
  }
};
var rg = class extends ng {
  constructor({ resumeStreamIsReplay: e = !0, ...t } = {}) {
    super(t), (this.resumeStreamIsReplay = e);
  }
  processResponseStream(e) {
    return ad({ stream: e, schema: uh }).pipeThrough(
      new TransformStream({
        async transform(e, t) {
          if (!e.success) {
            throw e.error;
          }
          t.enqueue(e.value);
        },
      }),
    );
  }
};
TransformStream;
function ig(e) {
  return e.type === `step-start`;
}
function ag({ lastMessage: e, messageId: t }) {
  const n = e?.role === `assistant` ? e : { id: t, metadata: void 0, role: `assistant`, parts: [] };
  const r = V();
  const i = n.parts.findLastIndex(ig);
  let a = 0;
  for (const e of n.parts.slice(i + 1)) {
    if (!H(e)) {
      continue;
    }
    const t = a;
    df(e) && a++,
      e.state === `input-streaming` &&
        (r[e.toolCallId] = {
          text: e.rawInput ?? ``,
          inputEncoding: e.inputEncoding,
          index: t,
          toolName: e.type === `dynamic-tool` ? e.toolName : ep(e),
          dynamic: e.type === `dynamic-tool`,
          title: e.title,
          toolMetadata: e.toolMetadata,
        });
  }
  return { message: n, activeTextParts: V(), activeReasoningParts: V(), partialToolCalls: r };
}
function og({
  stream: e,
  messageMetadataSchema: t,
  dataPartSchemas: n,
  runUpdateMessageJob: r,
  onError: i,
  onToolCall: a,
  onData: o,
  resetStateOnMessageIdChange: s = !1,
  resetStateOnFirstMessageStart: c = !1,
}) {
  let l = !0;
  return e.pipeThrough(
    new TransformStream({
      async transform(e, u) {
        await r(async ({ state: r, write: d }) => {
          function f() {
            const e = r.message.parts;
            const t = e.findLastIndex(ig);
            return e.slice(t + 1);
          }
          function p(e) {
            let t = f()
              .filter(H)
              .find(t => t.toolCallId === e);
            if (t == null) {
              const n = r.message.parts;
              for (let r = n.length - 1; r >= 0; r--) {
                const i = n[r];
                if (H(i) && i.toolCallId === e) {
                  t = i;
                  break;
                }
              }
            }
            if (t == null) {
              throw new z({
                chunkType: `tool-invocation`,
                chunkId: e,
                message: `No tool invocation found for tool call ID "${e}".`,
              });
            }
            return t;
          }
          function m(e) {
            const t = r.message.parts.filter(H).find(t => t.approval?.id === e);
            if (t == null) {
              throw new z({
                chunkType: `tool-approval-response`,
                chunkId: e,
                message: `No tool invocation found for approval ID "${e}".`,
              });
            }
            return t;
          }
          function h(e, t) {
            const n = t ?? f().find(t => df(t) && t.toolCallId === e.toolCallId);
            const i = e;
            const a = n;
            if (n != null) {
              (n.state = e.state),
                (a.type = `tool-${e.toolName}`),
                (a.input = i.input),
                (a.output = i.output),
                (a.errorText = i.errorText),
                (a.rawInput = i.rawInput),
                i.inputEncoding == null
                  ? delete a.inputEncoding
                  : (a.inputEncoding = i.inputEncoding),
                (a.preliminary = i.preliminary),
                e.title !== void 0 && (a.title = e.title),
                e.toolMetadata !== void 0 && (a.toolMetadata = e.toolMetadata),
                (a.providerExecuted = i.providerExecuted ?? n.providerExecuted);
              const t = i.providerMetadata;
              if (t != null) {
                if (e.state === `output-available` || e.state === `output-error`) {
                  const e = n;
                  e.resultProviderMetadata = t;
                } else {
                  n.callProviderMetadata = t;
                }
              }
            } else {
              r.message.parts.push({
                type: `tool-${e.toolName}`,
                toolCallId: e.toolCallId,
                state: e.state,
                title: e.title,
                ...(e.toolMetadata === void 0 ? {} : { toolMetadata: e.toolMetadata }),
                input: i.input,
                ...(i.inputEncoding == null ? {} : { inputEncoding: i.inputEncoding }),
                output: i.output,
                rawInput: i.rawInput,
                errorText: i.errorText,
                providerExecuted: i.providerExecuted,
                preliminary: i.preliminary,
                ...(i.providerMetadata != null &&
                (e.state === `output-available` || e.state === `output-error`)
                  ? { resultProviderMetadata: i.providerMetadata }
                  : {}),
                ...(i.providerMetadata != null &&
                e.state !== `output-available` &&
                e.state !== `output-error`
                  ? { callProviderMetadata: i.providerMetadata }
                  : {}),
              });
            }
          }
          function g(e, t) {
            const n =
              t ?? f().find(t => t.type === `dynamic-tool` && t.toolCallId === e.toolCallId);
            const i = e;
            const a = n;
            if (n != null) {
              (n.state = e.state),
                (a.toolName = e.toolName),
                (a.input = i.input),
                (a.output = i.output),
                (a.errorText = i.errorText),
                (a.rawInput = i.rawInput),
                i.inputEncoding == null
                  ? delete a.inputEncoding
                  : (a.inputEncoding = i.inputEncoding),
                (a.preliminary = i.preliminary),
                e.title !== void 0 && (a.title = e.title),
                e.toolMetadata !== void 0 && (a.toolMetadata = e.toolMetadata),
                (a.providerExecuted = i.providerExecuted ?? n.providerExecuted);
              const t = i.providerMetadata;
              if (t != null) {
                if (e.state === `output-available` || e.state === `output-error`) {
                  const e = n;
                  e.resultProviderMetadata = t;
                } else {
                  n.callProviderMetadata = t;
                }
              }
            } else {
              r.message.parts.push({
                type: `dynamic-tool`,
                toolName: e.toolName,
                toolCallId: e.toolCallId,
                state: e.state,
                input: i.input,
                ...(i.inputEncoding == null ? {} : { inputEncoding: i.inputEncoding }),
                output: i.output,
                errorText: i.errorText,
                preliminary: i.preliminary,
                providerExecuted: i.providerExecuted,
                title: e.title,
                ...(e.toolMetadata === void 0 ? {} : { toolMetadata: e.toolMetadata }),
                ...(i.providerMetadata != null &&
                (e.state === `output-available` || e.state === `output-error`)
                  ? { resultProviderMetadata: i.providerMetadata }
                  : {}),
                ...(i.providerMetadata != null &&
                e.state !== `output-available` &&
                e.state !== `output-error`
                  ? { callProviderMetadata: i.providerMetadata }
                  : {}),
              });
            }
          }
          async function _(e) {
            if (e != null) {
              const n = r.message.metadata == null ? e : tf(r.message.metadata, e);
              t != null &&
                (await td({
                  value: n,
                  schema: t,
                  context: { field: `message.metadata`, entityId: r.message.id },
                })),
                (r.message.metadata = n);
            }
          }
          switch (e.type) {
            case `text-start`: {
              const t = {
                type: `text`,
                text: ``,
                providerMetadata: e.providerMetadata,
                state: `streaming`,
              };
              (r.activeTextParts[e.id] = t), r.message.parts.push(t), d();
              break;
            }
            case `text-delta`: {
              const t = r.activeTextParts[e.id];
              if (t == null) {
                throw new z({
                  chunkType: `text-delta`,
                  chunkId: e.id,
                  message: `Received text-delta for missing text part with ID "${e.id}". Ensure a "text-start" chunk is sent before any "text-delta" chunks.`,
                });
              }
              (t.text += e.delta),
                (t.providerMetadata = e.providerMetadata ?? t.providerMetadata),
                d();
              break;
            }
            case `text-end`: {
              const t = r.activeTextParts[e.id];
              if (t == null) {
                throw new z({
                  chunkType: `text-end`,
                  chunkId: e.id,
                  message: `Received text-end for missing text part with ID "${e.id}". Ensure a "text-start" chunk is sent before any "text-end" chunks.`,
                });
              }
              (t.state = `done`),
                e.citations != null && (t.citations = e.citations),
                (t.providerMetadata = e.providerMetadata ?? t.providerMetadata),
                delete r.activeTextParts[e.id],
                d();
              break;
            }
            case `custom`: {
              const t = { type: `custom`, kind: e.kind, providerMetadata: e.providerMetadata };
              r.message.parts.push(t), d();
              break;
            }
            case `reasoning-start`: {
              const t = {
                type: `reasoning`,
                id: e.id,
                text: ``,
                providerMetadata: e.providerMetadata,
                state: `streaming`,
              };
              (r.activeReasoningParts[e.id] = t), r.message.parts.push(t), d();
              break;
            }
            case `reasoning-delta`: {
              const t = r.activeReasoningParts[e.id];
              if (t == null) {
                throw new z({
                  chunkType: `reasoning-delta`,
                  chunkId: e.id,
                  message: `Received reasoning-delta for missing reasoning part with ID "${e.id}". Ensure a "reasoning-start" chunk is sent before any "reasoning-delta" chunks.`,
                });
              }
              (t.text += e.delta),
                (t.providerMetadata = e.providerMetadata ?? t.providerMetadata),
                d();
              break;
            }
            case `reasoning-end`: {
              const t = r.activeReasoningParts[e.id];
              if (t == null) {
                throw new z({
                  chunkType: `reasoning-end`,
                  chunkId: e.id,
                  message: `Received reasoning-end for missing reasoning part with ID "${e.id}". Ensure a "reasoning-start" chunk is sent before any "reasoning-end" chunks.`,
                });
              }
              (t.providerMetadata = e.providerMetadata ?? t.providerMetadata),
                (t.state = `done`),
                delete r.activeReasoningParts[e.id],
                d();
              break;
            }
            case `file`:
            case `reasoning-file`:
              r.message.parts.push({
                type: e.type,
                mediaType: e.mediaType,
                url: e.url,
                ...(e.type === `file` && e.filename != null ? { filename: e.filename } : {}),
                ...(e.providerMetadata == null ? {} : { providerMetadata: e.providerMetadata }),
              }),
                d();
              break;
            case `source-url`:
              r.message.parts.push({
                type: `source-url`,
                sourceId: e.sourceId,
                url: e.url,
                title: e.title,
                providerMetadata: e.providerMetadata,
              }),
                d();
              break;
            case `source-document`:
              r.message.parts.push({
                type: `source-document`,
                sourceId: e.sourceId,
                mediaType: e.mediaType,
                title: e.title,
                filename: e.filename,
                providerMetadata: e.providerMetadata,
              }),
                d();
              break;
            case `tool-input-start`: {
              const t = f().filter(df);
              (r.partialToolCalls[e.toolCallId] = {
                text: ``,
                inputEncoding: e.inputEncoding,
                toolName: e.toolName,
                index: t.length,
                dynamic: e.dynamic,
                title: e.title,
                toolMetadata: e.toolMetadata,
              }),
                e.dynamic
                  ? g({
                      toolCallId: e.toolCallId,
                      toolName: e.toolName,
                      state: `input-streaming`,
                      inputEncoding: e.inputEncoding,
                      input: void 0,
                      providerExecuted: e.providerExecuted,
                      title: e.title,
                      toolMetadata: e.toolMetadata,
                      providerMetadata: e.providerMetadata,
                    })
                  : h({
                      toolCallId: e.toolCallId,
                      toolName: e.toolName,
                      state: `input-streaming`,
                      inputEncoding: e.inputEncoding,
                      input: void 0,
                      providerExecuted: e.providerExecuted,
                      title: e.title,
                      toolMetadata: e.toolMetadata,
                      providerMetadata: e.providerMetadata,
                    }),
                d();
              break;
            }
            case `tool-input-delta`: {
              const t = r.partialToolCalls[e.toolCallId];
              if (t == null) {
                throw new z({
                  chunkType: `tool-input-delta`,
                  chunkId: e.toolCallId,
                  message: `Received tool-input-delta for missing tool call with ID "${e.toolCallId}". Ensure a "tool-input-start" chunk is sent before any "tool-input-delta" chunks.`,
                });
              }
              t.text += e.inputTextDelta;
              const n = t.inputEncoding === `text` ? t.text : (await rf(t.text)).value;
              t.dynamic
                ? g({
                    toolCallId: e.toolCallId,
                    toolName: t.toolName,
                    state: `input-streaming`,
                    inputEncoding: t.inputEncoding,
                    input: n,
                    rawInput: t.text,
                    title: t.title,
                    toolMetadata: t.toolMetadata,
                  })
                : h({
                    toolCallId: e.toolCallId,
                    toolName: t.toolName,
                    state: `input-streaming`,
                    inputEncoding: t.inputEncoding,
                    input: n,
                    rawInput: t.text,
                    title: t.title,
                    toolMetadata: t.toolMetadata,
                  }),
                d();
              break;
            }
            case `tool-input-available`:
              e.dynamic
                ? g({
                    toolCallId: e.toolCallId,
                    toolName: e.toolName,
                    state: `input-available`,
                    input: e.input,
                    providerExecuted: e.providerExecuted,
                    providerMetadata: e.providerMetadata,
                    title: e.title,
                    toolMetadata: e.toolMetadata,
                  })
                : h({
                    toolCallId: e.toolCallId,
                    toolName: e.toolName,
                    state: `input-available`,
                    input: e.input,
                    providerExecuted: e.providerExecuted,
                    providerMetadata: e.providerMetadata,
                    title: e.title,
                    toolMetadata: e.toolMetadata,
                  }),
                d(),
                a && !e.providerExecuted && (await a({ toolCall: e }));
              break;
            case `tool-input-error`: {
              const t = f()
                .filter(H)
                .find(t => t.toolCallId === e.toolCallId);
              (t == null ? e.dynamic : t.type === `dynamic-tool`)
                ? g({
                    toolCallId: e.toolCallId,
                    toolName: e.toolName,
                    state: `output-error`,
                    input: e.input,
                    errorText: e.errorText,
                    providerExecuted: e.providerExecuted,
                    providerMetadata: e.providerMetadata,
                    toolMetadata: e.toolMetadata,
                  })
                : h({
                    toolCallId: e.toolCallId,
                    toolName: e.toolName,
                    state: `output-error`,
                    input: e.input,
                    errorText: e.errorText,
                    providerExecuted: e.providerExecuted,
                    providerMetadata: e.providerMetadata,
                    toolMetadata: e.toolMetadata,
                  }),
                d();
              break;
            }
            case `tool-approval-request`: {
              const t = p(e.toolCallId);
              (t.state = `approval-requested`),
                (t.approval = {
                  id: e.approvalId,
                  ...(e.approvalDescriptor == null ? {} : { descriptor: e.approvalDescriptor }),
                  ...(Object.prototype.hasOwnProperty.call(e, `inputSchemaInput`)
                    ? { inputSchemaInput: e.inputSchemaInput }
                    : {}),
                  ...(e.reason == null ? {} : { requestReason: e.reason }),
                  ...(e.isAutomatic === !0 ? { isAutomatic: !0 } : {}),
                  ...(e.signature == null ? {} : { signature: e.signature }),
                }),
                d();
              break;
            }
            case `tool-approval-response`: {
              const t = m(e.approvalId);
              const n = t.approval == null ? { id: e.approvalId } : t.approval;
              (t.state = `approval-responded`),
                (t.approval = {
                  ...n,
                  id: e.approvalId,
                  approved: e.approved,
                  ...(e.reason == null ? {} : { reason: e.reason }),
                }),
                e.providerExecuted != null && (t.providerExecuted = e.providerExecuted),
                e.providerMetadata != null && (t.callProviderMetadata = e.providerMetadata),
                d();
              break;
            }
            case `tool-output-denied`: {
              const t = p(e.toolCallId);
              (t.state = `output-denied`), d();
              break;
            }
            case `tool-output-available`:
            case `tool-output-error`: {
              const t = p(e.toolCallId);
              const n = {
                toolCallId: e.toolCallId,
                input: t.input,
                providerExecuted: e.providerExecuted,
                providerMetadata: e.providerMetadata,
                title: t.title,
                toolMetadata: e.toolMetadata ?? t.toolMetadata,
                ...(e.type === `tool-output-available`
                  ? { state: `output-available`, output: e.output, preliminary: e.preliminary }
                  : {
                      state: `output-error`,
                      errorText: e.errorText,
                      ...(t.type !== `dynamic-tool` && `rawInput` in t
                        ? { rawInput: t.rawInput }
                        : {}),
                    }),
              };
              t.type === `dynamic-tool`
                ? g({ ...n, toolName: t.toolName }, t)
                : h({ ...n, toolName: ep(t) }, t),
                d();
              break;
            }
            case `steering-message`:
              r.message.parts.push({ type: `steering-message`, id: e.id, parts: e.parts }), d();
              break;
            case `start-step`:
              r.message.parts.push({ type: `step-start` });
              break;
            case `finish-step`: {
              const { runningToolResults: t, lateToolCallIds: n } = e;
              if (t || n) {
                const e = r.message.parts;
                const i = (t = e.length) => e.findLast((e, n) => n < t && ig(e));
                for (const n of t ?? []) {
                  const t = i(e.findLastIndex(e => H(e) && e.toolCallId === n.toolCallId));
                  t && (t.runningToolResults ??= []).push(n);
                }
                if (n) {
                  const e = i();
                  e && (e.lateToolCallIds ??= []).push(...n);
                }
                d();
              }
              break;
            }
            case `reset-step`: {
              const e = f();
              (r.activeTextParts = V()),
                (r.activeReasoningParts = V()),
                (r.partialToolCalls = V()),
                e.length > 0 &&
                  (r.message.parts.splice(r.message.parts.length - e.length, e.length), d());
              break;
            }
            case `start`: {
              const t = (c && l) || (s && e.messageId != null && e.messageId !== r.message.id);
              (l = !1),
                t &&
                  Object.assign(
                    r,
                    ag({ lastMessage: void 0, messageId: e.messageId ?? r.message.id }),
                    { finishReason: void 0 },
                  ),
                e.messageId != null && (r.message.id = e.messageId),
                await _(e.messageMetadata),
                (t || e.messageId != null || e.messageMetadata != null) && d({ updateStatus: !1 });
              break;
            }
            case `finish`:
              e.finishReason != null && (r.finishReason = e.finishReason),
                await _(e.messageMetadata),
                e.messageMetadata != null && d();
              break;
            case `message-metadata`:
              await _(e.messageMetadata), e.messageMetadata != null && d();
              break;
            case `error`:
              i?.(Error(e.errorText));
              break;
            default:
              if (dh(e)) {
                const t = n?.[e.type.slice(5)];
                if (t != null) {
                  const n = r.message.parts.findIndex(
                    t => `id` in t && `data` in t && t.id === e.id && t.type === e.type,
                  );
                  const i = n >= 0 ? n : r.message.parts.length;
                  await td({
                    value: e.data,
                    schema: t,
                    context: {
                      field: `message.parts[${i}].data`,
                      entityName: e.type,
                      entityId: e.id,
                    },
                  });
                }
                const i = e;
                if (i.transient) {
                  o?.(i);
                  break;
                }
                const a =
                  i.id == null
                    ? void 0
                    : r.message.parts.find(e => i.type === e.type && i.id === e.id);
                a == null ? r.message.parts.push(i) : (a.data = i.data), o?.(i), d();
              }
          }
          u.enqueue(e);
        });
      },
    }),
  );
}
var sg = class {
  get id() {
    return (this._id ??= this.generateId());
  }
  constructor({
    generateId: e = ct,
    id: t,
    transport: n = new rg(),
    messageMetadataSchema: r,
    dataPartSchemas: i,
    state: a,
    onError: o,
    onToolCall: s,
    onFinish: c,
    onData: l,
    sendAutomaticallyWhen: u,
    experimental_queue: d = !1,
  }) {
    (this.queuedMessagesFallback = []),
      (this.queuedMessageOptions = new Map()),
      (this.isQueuePaused = !1),
      (this.pendingAutomaticDecisions = []),
      (this.pendingMessagePreparations = new Set()),
      (this.interruptedMessageIds = new Set()),
      (this.activeResponse = void 0),
      (this.activeResumeRequest = void 0),
      (this.resumableStreamState = void 0),
      (this.jobExecutor = new ip()),
      (this.activeStopCount = 0),
      (this.stopGeneration = 0),
      (this.experimental_removeQueuedMessage = e => {
        this.queuedMessageOptions.delete(e),
          this.setQueuedMessages(this.experimental_queuedMessages.filter(t => t.id !== e));
      }),
      (this.experimental_sendQueuedMessageNow = async e => {
        const t = this.experimental_queuedMessages.find(t => t.id === e);
        if (t == null) {
          return;
        }
        this.setQueuedMessages([t, ...this.experimental_queuedMessages.filter(t => t.id !== e)]);
        const n = this.stopGeneration + 1;
        await this.stop(),
          n === this.stopGeneration &&
            (await this.resumeQueue({
              skipWaitForUser: !0,
              options: this.queuedMessageOptions.get(e),
            }));
      }),
      (this.sendMessage = async (e, t) => {
        if (e == null) {
          let e = this.pendingApprovalMessageId;
          if (e == null) {
            e = this.lastMessage?.id;
            for (let t = this.state.messages.length - 1; t >= 0; t--) {
              const n = this.state.messages[t];
              if (
                n.role === `assistant` &&
                n.parts.some(e => H(e) && e.state === `approval-responded`)
              ) {
                e = n.id;
                break;
              }
            }
          }
          const n =
            e != null && e === this.pendingApprovalMessageId
              ? this.state.messages.findIndex(t => t.id === e)
              : -1;
          await this.makeRequestForToolApproval({ messageId: e, messageIndex: n, ...t });
          return;
        }
        let n;
        if (`text` in e || `files` in e) {
          const t = new AbortController();
          let r;
          this.pendingMessagePreparations.add(t);
          try {
            r = Array.isArray(e.files) ? e.files : await ap(e.files);
          } finally {
            this.pendingMessagePreparations.delete(t);
          }
          if (t.signal.aborted) {
            return;
          }
          n = {
            parts: [
              ...r,
              ...(`text` in e && e.text != null ? [{ type: `text`, text: e.text }] : []),
            ],
          };
        } else {
          n = e;
        }
        if (
          this.queueEnabled &&
          e.messageId == null &&
          (this.isRequestInProgress() ||
            this.isWaitingForUser() ||
            this.experimental_queuedMessages.length > 0)
        ) {
          const r = {
            ...n,
            id: n.id ?? this.generateId(),
            role: n.role ?? `user`,
            metadata: e.metadata,
          };
          t != null && this.queuedMessageOptions.set(r.id, t),
            this.setQueuedMessages([...this.experimental_queuedMessages, r]),
            await this.resumeQueue({ skipWaitForUser: this.isQueuePaused, options: t });
        } else {
          if (e.messageId != null) {
            const t = this.clearQueueForHistoryChange();
            t != null && (await t);
            const r = this.state.messages.findIndex(t => t.id === e.messageId);
            if (r === -1) {
              throw new ld({
                parameter: `message.messageId`,
                value: e.messageId,
                message: `message with id ${e.messageId} not found`,
              });
            }
            if (this.state.messages[r].role !== `user`) {
              throw new ld({
                parameter: `message.messageId`,
                value: e.messageId,
                message: `message with id ${e.messageId} is not a user message`,
              });
            }
            (this.state.messages = this.state.messages.slice(0, r + 1)),
              this.state.replaceMessage(r, {
                id: e.messageId,
                ...n,
                role: n.role ?? `user`,
                metadata: e.metadata,
              });
          } else {
            this.state.pushMessage({
              ...n,
              id: n.id ?? this.generateId(),
              role: n.role ?? `user`,
              metadata: e.metadata,
            });
          }
          (this.isQueuePaused = !1),
            await this.makeRequest({ trigger: `submit-message`, messageId: e.messageId, ...t });
        }
      }),
      (this.regenerate = async ({ messageId: e, ...t } = {}) => {
        const n = this.clearQueueForHistoryChange();
        n != null && (await n);
        const r =
          e == null
            ? this.state.messages.length - 1
            : this.state.messages.findIndex(t => t.id === e);
        if (r === -1) {
          throw new ld({ parameter: `messageId`, value: e, message: `message ${e} not found` });
        }
        (this.state.messages = this.state.messages.slice(
          0,
          this.messages[r].role === `assistant` ? r : r + 1,
        )),
          await this.makeRequest({ trigger: `regenerate-message`, messageId: e, ...t });
      }),
      (this.resumeStream = async (e = {}) => {
        await this.makeRequest({ trigger: `resume-stream`, ...e });
      }),
      (this[`~resumeStreamIfDisconnected`] = async ({ shouldResume: e = () => !0 } = {}) => {
        const t = this.activeResponse;
        (this.resumableStreamState == null &&
          t != null &&
          (await t.completionPromise, this.resumableStreamState !== t.state)) ||
          (this.resumableStreamState != null && e() && (await this.resumeStream()));
      }),
      (this.clearError = () => {
        this.status === `error` &&
          ((this.state.error = void 0), this.setStatus({ status: `ready` }));
      }),
      (this.addToolApprovalResponse = async ({ id: e, approved: t, reason: n, options: r }) =>
        this.jobExecutor.run(async () => {
          const i = this.stopGeneration;
          const a = this.state.messages;
          const o = r =>
            H(r) && r.state === `approval-requested` && r.approval.id === e
              ? {
                  ...r,
                  state: `approval-responded`,
                  approval: { ...r.approval, id: e, approved: t, reason: n },
                }
              : r;
          const s = a.findIndex(t =>
            t.parts.some(t => H(t) && t.state === `approval-requested` && t.approval.id === e),
          );
          if (s !== -1) {
            const e = a[s];
            this.state.replaceMessage(s, { ...e, parts: e.parts.map(o) }),
              (this.pendingApprovalMessageId = e.id);
          }
          if (
            (this.activeResponse &&
              (this.activeResponse.state.message.parts =
                this.activeResponse.state.message.parts.map(o)),
            s !== -1 &&
              this.status !== `streaming` &&
              this.status !== `submitted` &&
              this.sendAutomaticallyWhen)
          ) {
            const e = await this.shouldSendAutomatically(a[s].id);
            if (e) {
              this.runAutomaticRequest(() => {
                const e = s === -1 ? this.lastMessage?.id : a[s].id;
                return this.makeRequestForToolApproval({ messageId: e, messageIndex: s, ...r });
              }, e);
              return;
            }
          }
          this.settleQueue({ stopGeneration: i });
        })),
      (this.addToolOutput = async ({
        state: e,
        toolCallId: t,
        output: n,
        errorText: r,
        options: i,
      }) =>
        this.jobExecutor.run(async () => {
          const a = this.stopGeneration;
          const o = this.state.messages;
          const s = i => {
            if (!H(i) || i.toolCallId !== t) {
              return i;
            }
            const { approval: a, ...o } = i;
            const s = a?.approved === !0 ? { approval: { ...a, approved: a.approved } } : {};
            return e === `output-error`
              ? { ...o, ...s, state: e, input: i.input, output: void 0, errorText: r }
              : {
                  ...o,
                  ...s,
                  state: `output-available`,
                  input: i.input,
                  output: n,
                  errorText: void 0,
                };
          };
          const c = o.findIndex(e => e.parts.some(e => H(e) && e.toolCallId === t));
          if (c !== -1) {
            const e = o[c];
            this.state.replaceMessage(c, { ...e, parts: e.parts.map(s) });
          }
          if (
            (this.activeResponse &&
              (this.activeResponse.state.message.parts =
                this.activeResponse.state.message.parts.map(s)),
            c !== -1 &&
              this.status !== `streaming` &&
              this.status !== `submitted` &&
              this.sendAutomaticallyWhen)
          ) {
            const e = await this.shouldSendAutomatically(o[c].id);
            if (e) {
              this.runAutomaticRequest(
                () => this.makeRequest({ trigger: `submit-message`, messageId: o[c].id, ...i }),
                e,
              );
              return;
            }
          }
          this.settleQueue({ stopGeneration: a });
        })),
      (this.addToolResult = this.addToolOutput),
      (this.stop = async () => {
        this.activeStopCount++, this.stopGeneration++, (this.deferredApprovalSend = void 0);
        try {
          const e = this.activeResumeRequest;
          const t = this.activeResponse;
          for (const e of this.pendingMessagePreparations) {
            e.abort();
          }
          e?.abortController.abort(),
            t?.abortController.abort(),
            await Promise.all([e?.completionPromise, t?.completionPromise]),
            await this.jobExecutor.waitForIdle(),
            (this.isQueuePaused = !0);
        } finally {
          this.activeStopCount--;
        }
      }),
      (this.dispose = async () => {
        await this.stop(), this.transport.close?.();
      }),
      (this._id = t),
      (this.transport = n),
      (this.generateId = e),
      (this.messageMetadataSchema = r),
      (this.dataPartSchemas = i),
      (this.state = a),
      (this.onError = o),
      (this.onToolCall = s),
      (this.onFinish = c),
      (this.onData = l),
      (this.sendAutomaticallyWhen = u),
      (this.queueEnabled = d);
  }
  get status() {
    return this.state.status;
  }
  setStatus({ status: e, error: t }) {
    this.status === e
      ? this.error !== t && (this.state.error = t)
      : ((this.state.status = e), (this.state.error = t));
  }
  get error() {
    return this.state.error;
  }
  get messages() {
    return this.state.messages;
  }
  get lastMessage() {
    return this.state.messages[this.state.messages.length - 1];
  }
  get experimental_queuedMessages() {
    return this.state.experimental_queuedMessages ?? this.queuedMessagesFallback;
  }
  setQueuedMessages(e) {
    `experimental_queuedMessages` in this.state
      ? (this.state.experimental_queuedMessages = e)
      : (this.queuedMessagesFallback = e);
  }
  async resumeQueue({ skipWaitForUser: e, options: t }) {
    if (((this.isQueuePaused = !1), this.hasUnsentApprovalResponse())) {
      if (!this.isRequestInProgress()) {
        await this.sendMessage(void 0, t);
        return;
      }
      this.deferredApprovalSend = { options: t };
    }
    await this.settleQueue({ skipWaitForUser: e });
  }
  clearQueueForHistoryChange() {
    if (
      this.queueEnabled &&
      (this.queuedMessageOptions.clear(),
      this.setQueuedMessages([]),
      (this.deferredApprovalSend = void 0),
      this.isRequestInProgress())
    ) {
      return this.stop();
    }
  }
  isRequestInProgress() {
    return (
      this.pendingAutomaticDecisions.includes(this.stopGeneration) ||
      this.activeResponse != null ||
      this.status === `submitted` ||
      this.status === `streaming`
    );
  }
  isWaitingForUser() {
    const e = this.lastMessage;
    return (
      e?.role === `assistant` &&
      e.parts.some(
        e =>
          H(e) &&
          (e.state === `approval-requested` ||
            e.state === `approval-responded` ||
            (!e.providerExecuted &&
              (e.state === `input-streaming` || e.state === `input-available`))),
      )
    );
  }
  hasUnsentApprovalResponse() {
    const e = this.lastMessage;
    return (
      e?.role === `assistant` &&
      e.parts.some(e => H(e) && e.state === `approval-responded`) &&
      !e.parts.some(
        e =>
          H(e) &&
          (e.state === `approval-requested` ||
            (!e.providerExecuted &&
              (e.state === `input-streaming` || e.state === `input-available`))),
      )
    );
  }
  async settleQueue({ stopGeneration: e = this.stopGeneration, skipWaitForUser: t = !1 } = {}) {
    if (
      this.isQueuePaused ||
      this.isRequestInProgress() ||
      this.activeStopCount > 0 ||
      e !== this.stopGeneration
    ) {
      return;
    }
    const n = this.deferredApprovalSend;
    if (((this.deferredApprovalSend = void 0), n != null && this.hasUnsentApprovalResponse())) {
      await this.sendMessage(void 0, n.options);
      return;
    }
    const [r, ...i] = this.experimental_queuedMessages;
    if (r == null || (!t && this.isWaitingForUser())) {
      return;
    }
    const a = this.queuedMessageOptions.get(r.id);
    this.queuedMessageOptions.delete(r.id),
      this.setQueuedMessages(i),
      this.state.pushMessage(r),
      await this.makeRequest({ trigger: `submit-message`, ...a });
  }
  set messages(e) {
    this.state.messages = e;
  }
  async shouldSendAutomatically(e = this.lastMessage?.id) {
    const t = e => e != null && this.interruptedMessageIds.has(e);
    if (!this.sendAutomaticallyWhen || t(e) || t(this.lastMessage?.id)) {
      return !1;
    }
    const n = this.stopGeneration;
    let r;
    this.pendingAutomaticDecisions.push(n);
    try {
      r = await this.sendAutomaticallyWhen({ messages: this.state.messages });
    } finally {
      this.pendingAutomaticDecisions.splice(this.pendingAutomaticDecisions.indexOf(n), 1);
    }
    return r && !t(e) && !t(this.lastMessage?.id);
  }
  async runAutomaticRequest(e, t) {
    const n = this.stopGeneration;
    const r = this.activeStopCount > 0;
    return !(t ?? (await this.shouldSendAutomatically())) ||
      r ||
      n !== this.stopGeneration ||
      this.activeStopCount > 0
      ? !1
      : (await e(), !0);
  }
  async makeRequestForToolApproval({ messageId: e, messageIndex: t, ...n }) {
    this.deferredApprovalSend = void 0;
    const r = e != null && e === this.pendingApprovalMessageId;
    r && (this.pendingApprovalMessageId = void 0),
      await this.makeRequest({ trigger: `submit-message`, messageId: e, ...n }),
      r &&
        this.status === `error` &&
        this.pendingApprovalMessageId == null &&
        (this.pendingApprovalMessageId = this.state.messages[t]?.id ?? e);
  }
  async makeRequest(e) {
    const t = np();
    try {
      await this.makeRequestImpl({ ...e, completionPromise: t.promise });
    } finally {
      t.resolve();
    }
  }
  async makeRequestImpl({
    trigger: e,
    metadata: t,
    headers: n,
    body: r,
    messageId: i,
    completionPromise: a,
  }) {
    e !== `resume-stream` && (this.resumableStreamState = void 0);
    const o = new AbortController();
    const s = e === `resume-stream` ? { abortController: o, completionPromise: a } : void 0;
    s && (this.activeResumeRequest?.abortController.abort(), (this.activeResumeRequest = s));
    const c = () => s == null || this.activeResumeRequest === s;
    const l = () => {
      this.activeResumeRequest === s && (this.activeResumeRequest = void 0);
    };
    let u;
    if (e === `resume-stream`) {
      try {
        const e = await this.transport.reconnectToStream({
          chatId: this.id,
          abortSignal: o.signal,
          metadata: t,
          headers: n,
          body: r,
        });
        if (o.signal.aborted || !c()) {
          await e?.cancel().catch(() => {}),
            c() && (this.setStatus({ status: `ready` }), (this.resumableStreamState = void 0)),
            l();
          return;
        }
        if (e == null) {
          this.setStatus({ status: `ready` }), (this.resumableStreamState = void 0), l();
          return;
        }
        u = e;
      } catch (e) {
        if (o.signal.aborted || e.name === `AbortError`) {
          c() && (this.setStatus({ status: `ready` }), (this.resumableStreamState = void 0)), l();
          return;
        }
        if (!c()) {
          return;
        }
        this.onError && e instanceof Error && this.onError(e),
          this.setStatus({ status: `error`, error: e }),
          l();
        return;
      }
    }
    this.setStatus({ status: `submitted`, error: void 0 });
    const d = this.lastMessage;
    const f =
      e === `submit-message` && i != null
        ? this.state.messages.findIndex(e => e.id === i)
        : this.state.messages.length - 1;
    const p = f === -1 ? d : this.state.messages[f];
    const m = p?.id;
    const h =
      e === `resume-stream` &&
      p?.role === `assistant` &&
      p.parts.some(
        e =>
          H(e) &&
          (e.state === `input-streaming` ||
            (e.state === `input-available` && e.providerExecuted) ||
            e.state === `approval-responded`),
      )
        ? this.state.snapshot(p)
        : void 0;
    const g = f !== -1 && f < this.state.messages.length - 1 && p?.role === `assistant`;
    let _ = !1;
    let v = !1;
    let y = !1;
    let b;
    try {
      const s = {
        state:
          e === `resume-stream` && this.resumableStreamState != null
            ? this.resumableStreamState
            : ag({
                lastMessage:
                  e === `resume-stream`
                    ? h
                    : e === `regenerate-message`
                      ? void 0
                      : this.state.snapshot(p),
                messageId: this.generateId(),
              }),
        abortController: o,
        completionPromise: a,
      };
      let l;
      if (
        ((b = s),
        s.abortController.signal.addEventListener(`abort`, () => {
          _ = !0;
        }),
        (this.activeResponse = s),
        (l =
          e === `resume-stream`
            ? u
            : await this.transport.sendMessages({
                chatId: this.id,
                messages: this.state.messages,
                abortSignal: s.abortController.signal,
                metadata: t,
                headers: n,
                body: r,
                trigger: e,
                messageId: i,
              })),
        await tp({
          stream: og({
            stream: l,
            resetStateOnMessageIdChange: e === `resume-stream`,
            resetStateOnFirstMessageStart:
              e === `resume-stream` && this.transport.resumeStreamIsReplay,
            onToolCall: this.onToolCall,
            onData: this.onData,
            messageMetadataSchema: this.messageMetadataSchema,
            dataPartSchemas: this.dataPartSchemas,
            runUpdateMessageJob: e =>
              this.jobExecutor.run(() =>
                s.abortController.signal.aborted
                  ? Promise.resolve()
                  : e({
                      state: s.state,
                      write: ({ updateStatus: e = !0 } = {}) => {
                        if (s.abortController.signal.aborted) {
                          return;
                        }
                        e && this.setStatus({ status: `streaming` });
                        const t = this.state.messages.findLastIndex(
                          e => e.id === s.state.message.id,
                        );
                        if (t !== -1) {
                          this.state.replaceMessage(t, s.state.message);
                        } else if (g) {
                          const e = this.state.messages.findLastIndex(e => e.id === m);
                          e === -1
                            ? this.state.pushMessage(s.state.message)
                            : this.state.replaceMessage(e, s.state.message);
                        } else {
                          this.state.pushMessage(s.state.message);
                        }
                      },
                    }),
              ),
            onError: e => {
              throw e;
            },
          }),
          abortSignal: s.abortController.signal,
          onError: e => {
            throw e;
          },
        }),
        _)
      ) {
        return (
          c() &&
            (this.setStatus({ status: `ready` }),
            this.resumableStreamState === s.state && (this.resumableStreamState = void 0)),
          null
        );
      }
      c() &&
        (this.setStatus({ status: `ready` }),
        this.resumableStreamState === s.state && (this.resumableStreamState = void 0));
    } catch (e) {
      if (_ || e.name === `AbortError`) {
        return (
          (_ = !0),
          c() &&
            (this.setStatus({ status: `ready` }),
            this.resumableStreamState === b?.state && (this.resumableStreamState = void 0)),
          null
        );
      }
      if (!c()) {
        return null;
      }
      if (((y = !0), e instanceof TypeError)) {
        const t = e.message.toLowerCase();
        v =
          t.includes(`fetch`) ||
          t.includes(`network`) ||
          t === `load failed` ||
          t === `error in input stream`;
      }
      v
        ? (this.resumableStreamState = b?.state)
        : this.resumableStreamState === b?.state && (this.resumableStreamState = void 0),
        this.onError && e instanceof Error && this.onError(e),
        this.setStatus({ status: `error`, error: e });
    } finally {
      try {
        if (b) {
          const { message: e, finishReason: t } = b.state;
          t === `interrupted`
            ? this.interruptedMessageIds.add(e.id)
            : !_ && !y && this.interruptedMessageIds.delete(e.id),
            this.onFinish?.({
              message: b.state.message,
              messages: this.state.messages,
              isAbort: _,
              isDisconnect: v,
              isError: y,
              finishReason: b.state.finishReason,
            });
        }
      } finally {
        (_ || y || b?.state.finishReason === `interrupted`) && (this.isQueuePaused = !0),
          this.activeResponse === b && (this.activeResponse = void 0),
          l();
      }
    }
    if (!_ && !y && b?.state.finishReason !== `interrupted`) {
      const e = this.stopGeneration;
      (await this.runAutomaticRequest(() =>
        this.makeRequest({
          trigger: `submit-message`,
          messageId: this.lastMessage?.id,
          metadata: t,
          headers: n,
          body: r,
        }),
      )) || (await this.settleQueue({ stopGeneration: e }));
    }
  }
};
var cg = n((e, t) => {
  t.exports = function (e, t) {
    if (typeof e != `function`) {
      throw TypeError(`Expected the first argument to be a \`function\`, got \`${typeof e}\`.`);
    }
    let n;
    let r = 0;
    return function (...i) {
      clearTimeout(n);
      const a = Date.now();
      const o = t - (a - r);
      o <= 0
        ? ((r = a), e.apply(this, i))
        : (n = setTimeout(() => {
            (r = Date.now()), e.apply(this, i);
          }, o));
    };
  };
});
var Q = t(a(), 1);
var lg = t(cg(), 1);
r();
function ug(e, t) {
  return t == null ? e : (0, lg.default)(e, t);
}
function dg(e) {
  return Array.isArray(e)
    ? [...e]
    : typeof e == `object` &&
        e &&
        (Object.getPrototypeOf(e) === Object.prototype || Object.getPrototypeOf(e) === null)
      ? { ...e }
      : e;
}
var e_ = class {
  #e;
  #t;
  #n;
  #r;
  #i;
  #a;
  #o;
  #s;
  constructor(e = []) {
    (this.#t = `ready`),
      (this.#n = void 0),
      (this.#r = []),
      (this.#i = new Set()),
      (this.#a = new Set()),
      (this.#o = new Set()),
      (this.#s = new Set()),
      (this.pushMessage = e => {
        (this.#e = this.#e.concat(e)), this.#c();
      }),
      (this.popMessage = () => {
        (this.#e = this.#e.slice(0, -1)), this.#c();
      }),
      (this.replaceMessage = (e, t) => {
        (this.#e = [...this.#e.slice(0, e), this.snapshot(t), ...this.#e.slice(e + 1)]), this.#c();
      }),
      (this.snapshot = e => {
        if (typeof e != `object` || !e || !(`parts` in e) || !Array.isArray(e.parts)) {
          return e;
        }
        const t = e;
        const n = { ...t, parts: t.parts.map(e => ({ ...e })) };
        return (`metadata` in t && (n.metadata = dg(t.metadata)), n);
      }),
      (this[`~registerMessagesCallback`] = (e, t) => {
        const n = t ? ug(e, t) : e;
        return (
          this.#i.add(n),
          () => {
            this.#i.delete(n);
          }
        );
      }),
      (this[`~registerStatusCallback`] = e => (
        this.#o.add(e),
        () => {
          this.#o.delete(e);
        }
      )),
      (this[`~registerErrorCallback`] = e => (
        this.#s.add(e),
        () => {
          this.#s.delete(e);
        }
      )),
      (this[`~registerQueuedMessagesCallback`] = e => (
        this.#a.add(e),
        () => {
          this.#a.delete(e);
        }
      )),
      (this.#c = () => {
        this.#i.forEach(e => e());
      }),
      (this.#l = () => {
        this.#o.forEach(e => e());
      }),
      (this.#u = () => {
        this.#s.forEach(e => e());
      }),
      (this.#e = e);
  }
  get status() {
    return this.#t;
  }
  set status(e) {
    (this.#t = e), this.#l();
  }
  get error() {
    return this.#n;
  }
  set error(e) {
    (this.#n = e), this.#u();
  }
  get experimental_queuedMessages() {
    return this.#r;
  }
  set experimental_queuedMessages(e) {
    (this.#r = e), this.#a.forEach(e => e());
  }
  get messages() {
    return this.#e;
  }
  set messages(e) {
    (this.#e = [...e]), this.#c();
  }
  #c;
  #l;
  #u;
};
var t_ = class extends sg {
  #e;
  constructor({ messages: e, ...t }) {
    const n = new e_(e);
    super({ ...t, state: n }),
      (this[`~registerMessagesCallback`] = (e, t) => this.#e[`~registerMessagesCallback`](e, t)),
      (this[`~registerStatusCallback`] = e => this.#e[`~registerStatusCallback`](e)),
      (this[`~registerErrorCallback`] = e => this.#e[`~registerErrorCallback`](e)),
      (this[`~registerQueuedMessagesCallback`] = e =>
        this.#e[`~registerQueuedMessagesCallback`](e)),
      (this.#e = n);
  }
};
var n_ = new WeakMap();
function r_({ chat: e, state: t }) {
  if (document.visibilityState !== `visible` || t.pendingVisibilityResume != null) {
    return;
  }
  const n = () => n_.get(e) === t && t.registrations.size > 0;
  const r = () => {
    t.pendingVisibilityResume = void 0;
  };
  t.pendingVisibilityResume = e[`~resumeStreamIfDisconnected`]({
    shouldResume: () => n() && document.visibilityState === `visible`,
  }).then(r, r);
}
function i_({ chat: e, registration: t }) {
  let n = n_.get(e);
  if (n == null) {
    const t = { registrations: new Set() };
    if ((n_.set(e, t), (n = t), typeof document < `u`)) {
      const n = () => r_({ chat: e, state: t });
      document.addEventListener(`visibilitychange`, n),
        (t.cleanupVisibilityListener = () => {
          document.removeEventListener(`visibilitychange`, n);
        });
    }
  }
  const { registrations: r } = n;
  const i = r.size === 0;
  return (
    r.add(t),
    i && e.status !== `submitted` && e.status !== `streaming` && e.resumeStream(),
    () => {
      r.delete(t), r.size === 0 && (n.cleanupVisibilityListener?.(), n_.delete(e));
    }
  );
}
function a_(e) {
  return {
    chat: e,
    messages: e.messages,
    status: e.status,
    error: e.error,
    experimental_queuedMessages: e.experimental_queuedMessages,
  };
}
function o_(e, t) {
  return (
    e.chat === t.chat &&
    e.messages === t.messages &&
    e.status === t.status &&
    e.error === t.error &&
    e.experimental_queuedMessages === t.experimental_queuedMessages
  );
}
function s_({ throttle: e, experimental_throttle: t, resume: n = !1, ...r } = {}) {
  const i = e ?? t;
  const a = Q.useRef({});
  const o = Q.useRef({});
  `chat` in r ||
    (o.current = {
      onToolCall: r.onToolCall,
      onData: r.onData,
      onFinish: r.onFinish,
      onError: r.onError,
      sendAutomaticallyWhen: r.sendAutomaticallyWhen,
      transport: r.transport,
    });
  let s;
  const c = () => o.current.transport ?? (s ??= new rg());
  const l = {
    ...r,
    transport: {
      get resumeStreamIsReplay() {
        return c().resumeStreamIsReplay;
      },
      sendMessages: e => c().sendMessages(e),
      reconnectToStream: e => c().reconnectToStream(e),
    },
    onToolCall: e => o.current.onToolCall?.(e),
    onData: e => o.current.onData?.(e),
    onFinish: e => o.current.onFinish?.(e),
    onError: e => o.current.onError?.(e),
    sendAutomaticallyWhen: e => o.current.sendAutomaticallyWhen?.(e) ?? !1,
  };
  const u = `chat` in r ? r.chat : r.id;
  const { chat: d, isExternallyManaged: f } = Q.useMemo(
    () => ({ chat: `chat` in r ? r.chat : new t_(l), isExternallyManaged: `chat` in r }),
    [u],
  );
  Q.useEffect(() => {
    if (!f) {
      return () => {
        d.stop();
      };
    }
  }, [d, f]);
  const [p, m] = Q.useState(() => a_(d));
  p.chat !== d && m(a_(d)),
    Q.useEffect(() => {
      let e = !0;
      const t = () => {
        if (!e) {
          return;
        }
        const t = a_(d);
        m(e => (e.chat !== d || o_(e, t) ? e : t));
      };
      const n = [
        d[`~registerMessagesCallback`](t, i),
        d[`~registerStatusCallback`](t),
        d[`~registerErrorCallback`](t),
        d[`~registerQueuedMessagesCallback`](t),
      ];
      const r = a_(d);
      return (
        m(e => (o_(e, r) ? e : r)),
        () => {
          (e = !1), n.forEach(e => e());
        }
      );
    }, [d, i]);
  const { messages: h, status: g, error: _, experimental_queuedMessages: v } = p;
  const y = Q.useCallback(
    e => {
      typeof e == `function` && (e = e(d.messages)), (d.messages = e);
    },
    [d],
  );
  return (
    Q.useEffect(() => {
      if (n) {
        return i_({ chat: d, registration: a.current });
      }
    }, [n, d]),
    {
      get id() {
        return d.id;
      },
      messages: h,
      setMessages: y,
      sendMessage: d.sendMessage,
      regenerate: d.regenerate,
      clearError: d.clearError,
      stop: d.stop,
      error: _,
      resumeStream: d.resumeStream,
      status: g,
      addToolResult: d.addToolOutput,
      addToolOutput: d.addToolOutput,
      addToolApprovalResponse: d.addToolApprovalResponse,
      experimental_queuedMessages: v,
      experimental_removeQueuedMessage: d.experimental_removeQueuedMessage,
      experimental_sendQueuedMessageNow: d.experimental_sendQueuedMessageNow,
    }
  );
}
var c_ = e({ say: () => u1 });
var l_ = { error: `No connection. Check the network and try again.`, code: `offline` };
var u_ = { error: `That did not work. Try again in a moment.`, code: `server` };
async function d_(...e) {
  try {
    return await fetch(...e);
  } catch (e) {
    throw e.name === `AbortError` ? e : new i(l_, 0);
  }
}
var e1 = async (...e) => {
  const t = await d_(...e);
  if (t.ok) {
    return t;
  }
  const n = await t.json().catch(() => null);
  const r = new i(n ?? u_, t.status);
  throw (
    (r.code === `signed_out` || r.code === `other_person`) &&
      window.dispatchEvent(new Event(`dresser:signed-out`)),
    r
  );
};
var t1 = () => ({ 'x-dresser': `1`, ...(o() && { 'x-dresser-who': o() }) });
var n1 = () => {
  window.dispatchEvent(new Event(`dresser:fresh`));
};
var r1 = e =>
  e?.parts
    .flatMap(e => (e.type === `text` ? [e.text] : []))
    .join(`
`) ?? ``;
var i1 = () => location.hash.slice(1).split(`-`)[0] || `today`;
var a1 = () =>
  new rg({
    api: `/api/chat`,
    fetch: e1,
    credentials: `same-origin`,
    prepareSendMessagesRequest: ({ messages: e, trigger: t }) => {
      const n = e.findLast(({ role: e }) => e === `user`);
      return {
        headers: t1(),
        body: {
          text: r1(n),
          id: n?.id,
          about: n?.metadata?.about,
          page: i1(),
          ...(t === `regenerate-message` && { again: !0 }),
        },
      };
    },
    prepareReconnectToStreamRequest: () => ({ api: `/api/chat/stream`, headers: t1() }),
  });
var o1 = null;
function $() {
  return (o1 ??= new t_({
    id: `dresser`,
    transport: a1(),
    onData: e => {
      e.type === `data-step` ? l({ step: e.data.text }) : n1();
    },
    onFinish: () => l({ step: `` }),
    onError: () => l({ step: `` }),
  }));
}
var s1 = ({ status: e }) => e === `ready` || e === `error`;
function c1(e, t) {
  const { messages: n, status: r } = e;
  return t.length > n.length
    ? !0
    : t.length < n.length
      ? r !== `error`
      : JSON.stringify(t.at(-1)) !== JSON.stringify(n.at(-1));
}
async function l1() {
  const e = $();
  if (!s().isLoaded || s1(e)) {
    try {
      const { data: t } = await c(`GET`, `/api/chat`);
      const n = t.messages;
      s1(e) && c1(e, n) && (e.messages = n);
    } catch {
    } finally {
      l({ isLoaded: !0 });
    }
  }
}
async function u1(e, t) {
  const n = $();
  if (!s1(n)) {
    return !1;
  }
  s().isLoaded || (await l1());
  const r = t ?? s().about;
  return (
    l({ step: `Working`, about: void 0 }),
    n.sendMessage({ text: e, metadata: r ? { about: r } : {} }),
    !0
  );
}
function d1() {
  return ($().clearError(), l({ step: `Working` }), $().regenerate());
}
function e0() {
  return (c(`POST`, `/api/chat/stop`).catch(() => {}), $().stop());
}
async function t0() {
  await $().stop(),
    await c(`DELETE`, `/api/chat`),
    ($().messages = []),
    $().clearError(),
    l({ step: ``, about: void 0 });
}
async function n0(e, t) {
  const { data: n } = await c(`POST`, e, t);
  const r = $();
  (r.messages = r.messages.map(e => (e.id === n.id ? n : e))), n1();
}
var r0 = (e, t, n) => n0(`/api/chat/pick`, { ask: e, group: t, item: n });
var i0 = e => n0(`/api/chat/undo`, { done: e });
var a0 = e =>
  e
    .replace(/\*\*(.+?)\*\*/g, `$1`)
    .replace(/^#{1,6}\s+/gm, ``)
    .replace(/^\s*[-*]\s+/gm, `– `)
    .replace(/`([^`]+)`/g, `$1`);

export {
  $ as r,
  a0 as o,
  c_ as n,
  d1 as l,
  e0 as c,
  i0 as u,
  l1 as i,
  r0 as a,
  s_ as d,
  t0 as t,
  u1 as s,
};
