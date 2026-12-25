var e = Object.create;
var t = Object.defineProperty;
var n = Object.getOwnPropertyDescriptor;
var r = Object.getOwnPropertyNames;
var i = Object.getPrototypeOf;
var a = Object.prototype.hasOwnProperty;
var o = (e, t) => () => (
  t || (e((t = { exports: {} }).exports, t, t.exports), (e = null)), t.exports
);
var s = (e, n) => {
  const r = Object.setPrototypeOf({}, null);
  for (var i in e) {
    t(r, i, { get: e[i], enumerable: !0 });
  }
  return (
    n & 1 || t(r, Symbol.toStringTag, { value: `Module` }), n & 2 ? r : Object.preventExtensions(r)
  );
};
var c = (e, i, o, s) => {
  if ((i && typeof i == `object`) || typeof i == `function`) {
    for (const c of r(i)) {
      !a.call(e, c) &&
        c !== o &&
        ((s = n(i, c)),
        t(e, c, {
          get: s && s.get && !s.configurable ? s.get : () => i[c],
          enumerable: !s || s.enumerable,
        }));
    }
  }
  return e;
};
var l = (n, r, o) => (
  (o = n == null ? {} : e(i(n))),
  c(
    r || !n || !n.__esModule || !a.call(n, `default`)
      ? t(o, `default`, { value: n, enumerable: !0 })
      : o,
    n,
  )
);

export { l as r, o as t, s as n };
