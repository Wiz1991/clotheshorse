const __vite__mapDeps = (
  i,
  m = __vite__mapDeps,
  d = m.f ||
    (m.f = [
      'assets/conversation-9LZsbBlc.js',
      'assets/rolldown-runtime-BLXQ4ufn.js',
      'assets/AssistantSidebar-Cf4Bk6HE.js',
      'assets/GarmentPicture-DW-3Njxq.js',
      'assets/use-soft-arrival-CJhy6wF_.js',
      'assets/GarmentStrip-BlHNe66j.js',
      'assets/plan-words-DChp50la.js',
      'assets/TripDayWeather-B0zN8cUF.js',
      'assets/trip-words-rL4kg-ko.js',
      'assets/MachineSettings-DMnQwBH2.js',
      'assets/manual-link-BbkvvAeJ.js',
      'assets/dropdown-menu-B91mvWUb.js',
      'assets/control-classes-DDazjIby.js',
      'assets/TodayScreen-C5YWBkna.js',
      'assets/use-suggestion-CYgg3qJe.js',
      'assets/home-outfit-BKHCSElg.js',
      'assets/EmptyState-BZ37cTmB.js',
      'assets/looks-DwMGs0o4.js',
      'assets/use-save-rVYJcPF2.js',
      'assets/loads-BwQdjKnM.js',
      'assets/MovingList-Cq7RDGtd.js',
      'assets/GarmentThumbnails-CoSK827N.js',
      'assets/laundry-entries-Bt7i4YLY.js',
      'assets/run-text-DAbXdQX9.js',
      'assets/Page-DWNbRQQS.js',
      'assets/SaveOutfitButton-cGa6_xRt.js',
      'assets/LaundryButton-BZb6Hk8A.js',
      'assets/SegmentedControl-9NDyjg3V.js',
      'assets/WallScreen-C74q2El7.js',
      'assets/CareSign-DLV_9MGT.js',
      'assets/checkbox-294Kpm8B.js',
      'assets/WardrobeScreen-CucQ0178.js',
      'assets/SidePanel-DtH3FYyM.js',
      'assets/PickGarmentSheet-FskrJcQQ.js',
      'assets/StateIcon-C67k4Bhm.js',
      'assets/drop-full-stop-BkCNr7D3.js',
      'assets/price-r1WIEmN9.js',
      'assets/accordion-CwMtDQt4.js',
      'assets/fitcheck-CpO9aEoR.js',
      'assets/units-BN8qqY8A.js',
      'assets/LookPanel-DJfsPpug.js',
      'assets/figure-Bpbd1S1v.js',
      'assets/Field-CdEbRToS.js',
      'assets/PinPicture-DYI73WiH.js',
      'assets/NumberInput-BH412Y7j.js',
      'assets/SectionHeading-ObEs29aV.js',
      'assets/copy-text-Dy1yKMYT.js',
      'assets/Verdict-B5hWVYhw.js',
      'assets/TickMark-CVBKzP8w.js',
      'assets/Chip-DolyP4Zr.js',
      'assets/colour-D8ukEE10.js',
      'assets/GarmentScreen-DVNjGbCe.js',
      'assets/DeletePhotoButton-B_rNSXYY.js',
      'assets/ToggleRow-Ba1VOFg6.js',
      'assets/use-save-best-fit-C6Zb3Y9h.js',
      'assets/list-wOaUS7Sl.js',
      'assets/AddScreen-DbR43aDx.js',
      'assets/FileButton-D-Nm4ZwU.js',
      'assets/GoogleMarks-DbvUzesx.js',
      'assets/LaundryScreen-BgdLvRtO.js',
      'assets/PickSheet-CLVoRIf2.js',
      'assets/PickerParts-Bb3KceYA.js',
      'assets/use-live-state-sbJvjhOB.js',
      'assets/PlanScreen-Ck03H9Ov.js',
      'assets/use-arrival-BjjxERNK.js',
      'assets/PiecePicker-o9VKmuAR.js',
      'assets/suitcase-6csUvvXf.js',
      'assets/TripScreen-B7tIQRaX.js',
      'assets/TryOnScreen-CocgL8zP.js',
      'assets/BodyPhotos-Cd7IVVqf.js',
      'assets/TriedOn-NteJTv9l.js',
      'assets/YouScreen-Chvg6JeS.js',
      'assets/LookReading-BPwqPV-U.js',
      'assets/WelcomeScreen-cxvHGwnu.js',
    ]),
) => i.map(i => d[i]);

import { n as e, t as n, r as t } from './rolldown-runtime-BLXQ4ufn.js';
(function () {
  const e = document.createElement(`link`).relList;
  if (e && e.supports && e.supports(`modulepreload`)) {
    return;
  }
  for (const e of document.querySelectorAll(`link[rel="modulepreload"]`)) {
    t(e);
  }
  new MutationObserver(e => {
    for (const n of e) {
      if (n.type === `childList`) {
        for (const e of n.addedNodes) {
          e.tagName === `LINK` && e.rel === `modulepreload` && t(e);
        }
      }
    }
  }).observe(document, { childList: !0, subtree: !0 });
  function t(e) {
    var t;
    if (e.ep) {
      return;
    }
    e.ep = !0;
    const n =
      ((t = {}),
      e.integrity && (t.integrity = e.integrity),
      e.referrerPolicy && (t.referrerPolicy = e.referrerPolicy),
      (t.credentials =
        e.crossOrigin === `use-credentials`
          ? `include`
          : e.crossOrigin === `anonymous`
            ? `omit`
            : `same-origin`),
      t);
    fetch(e.href, n);
  }
})();
var r = n(e => {
  function t(e, t) {
    var n = e.length;
    for (e.push(t); 0 < n; ) {
      var r = (n - 1) >>> 1;
      var a = e[r];
      if (0 < i(a, t)) {
        (e[r] = t), (e[n] = a), (n = r);
      } else {
        break;
      }
    }
  }
  function n(e) {
    return e.length === 0 ? null : e[0];
  }
  function r(e) {
    if (e.length === 0) {
      return null;
    }
    var t = e[0];
    var n = e.pop();
    if (n !== t) {
      e[0] = n;
      for (var r = 0, a = e.length, o = a >>> 1; r < o; ) {
        var s = 2 * (r + 1) - 1;
        var c = e[s];
        var l = s + 1;
        var u = e[l];
        if (0 > i(c, n)) {
          l < a && 0 > i(u, c)
            ? ((e[r] = u), (e[l] = n), (r = l))
            : ((e[r] = c), (e[s] = n), (r = s));
        } else if (l < a && 0 > i(u, n)) {
          (e[r] = u), (e[l] = n), (r = l);
        } else {
          break;
        }
      }
    }
    return t;
  }
  function i(e, t) {
    var n = e.sortIndex - t.sortIndex;
    return n === 0 ? e.id - t.id : n;
  }
  if (
    ((e.unstable_now = void 0),
    typeof performance == `object` && typeof performance.now == `function`)
  ) {
    var a = performance;
    e.unstable_now = function () {
      return a.now();
    };
  } else {
    var o = Date;
    var s = o.now();
    e.unstable_now = function () {
      return o.now() - s;
    };
  }
  var c = [];
  var l = [];
  var u = 1;
  var d = null;
  var f = 3;
  var p = !1;
  var m = !1;
  var h = !1;
  var g = !1;
  var _ = typeof setTimeout == `function` ? setTimeout : null;
  var v = typeof clearTimeout == `function` ? clearTimeout : null;
  var y = typeof setImmediate < `u` ? setImmediate : null;
  function b(e) {
    for (var i = n(l); i !== null; ) {
      if (i.callback === null) {
        r(l);
      } else if (i.startTime <= e) {
        r(l), (i.sortIndex = i.expirationTime), t(c, i);
      } else {
        break;
      }
      i = n(l);
    }
  }
  function x(e) {
    if (((h = !1), b(e), !m)) {
      if (n(c) !== null) {
        (m = !0), S || ((S = !0), O());
      } else {
        var t = n(l);
        t !== null && ne(x, t.startTime - e);
      }
    }
  }
  var S = !1;
  var C = -1;
  var w = 5;
  var T = -1;
  function E() {
    return g ? !0 : !(e.unstable_now() - T < w);
  }
  function D() {
    if (((g = !1), S)) {
      var t = e.unstable_now();
      T = t;
      var i = !0;
      try {
        e: {
          (m = !1), h && ((h = !1), v(C), (C = -1)), (p = !0);
          var a = f;
          try {
            t: {
              for (b(t), d = n(c); d !== null && !(d.expirationTime > t && E()); ) {
                var o = d.callback;
                if (typeof o == `function`) {
                  (d.callback = null), (f = d.priorityLevel);
                  var s = o(d.expirationTime <= t);
                  if (((t = e.unstable_now()), typeof s == `function`)) {
                    (d.callback = s), b(t), (i = !0);
                    break t;
                  }
                  d === n(c) && r(c), b(t);
                } else {
                  r(c);
                }
                d = n(c);
              }
              if (d !== null) {
                i = !0;
              } else {
                var u = n(l);
                u !== null && ne(x, u.startTime - t), (i = !1);
              }
            }
            break e;
          } finally {
            (d = null), (f = a), (p = !1);
          }
          i = void 0;
        }
      } finally {
        i ? O() : (S = !1);
      }
    }
  }
  var O;
  if (typeof y == `function`) {
    O = function () {
      y(D);
    };
  } else if (typeof MessageChannel < `u`) {
    var ee = new MessageChannel();
    var te = ee.port2;
    (ee.port1.onmessage = D),
      (O = function () {
        te.postMessage(null);
      });
  } else {
    O = function () {
      _(D, 0);
    };
  }
  function ne(t, n) {
    C = _(function () {
      t(e.unstable_now());
    }, n);
  }
  (e.unstable_IdlePriority = 5),
    (e.unstable_ImmediatePriority = 1),
    (e.unstable_LowPriority = 4),
    (e.unstable_NormalPriority = 3),
    (e.unstable_Profiling = null),
    (e.unstable_UserBlockingPriority = 2),
    (e.unstable_cancelCallback = function (e) {
      e.callback = null;
    }),
    (e.unstable_forceFrameRate = function (e) {
      0 > e || 125 < e
        ? console.error(
            `forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported`,
          )
        : (w = 0 < e ? Math.floor(1e3 / e) : 5);
    }),
    (e.unstable_getCurrentPriorityLevel = function () {
      return f;
    }),
    (e.unstable_next = function (e) {
      switch (f) {
        case 1:
        case 2:
        case 3:
          var t = 3;
          break;
        default:
          t = f;
      }
      var n = f;
      f = t;
      try {
        return e();
      } finally {
        f = n;
      }
    }),
    (e.unstable_requestPaint = function () {
      g = !0;
    }),
    (e.unstable_runWithPriority = function (e, t) {
      switch (e) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          e = 3;
      }
      var n = f;
      f = e;
      try {
        return t();
      } finally {
        f = n;
      }
    }),
    (e.unstable_scheduleCallback = function (r, i, a) {
      var o = e.unstable_now();
      switch (
        (typeof a == `object` && a
          ? ((a = a.delay), (a = typeof a == `number` && 0 < a ? o + a : o))
          : (a = o),
        r)
      ) {
        case 1:
          var s = -1;
          break;
        case 2:
          s = 250;
          break;
        case 5:
          s = 0x3fffffff;
          break;
        case 4:
          s = 1e4;
          break;
        default:
          s = 5e3;
      }
      return (
        (s = a + s),
        (r = {
          id: u++,
          callback: i,
          priorityLevel: r,
          startTime: a,
          expirationTime: s,
          sortIndex: -1,
        }),
        a > o
          ? ((r.sortIndex = a),
            t(l, r),
            n(c) === null && r === n(l) && (h ? (v(C), (C = -1)) : (h = !0), ne(x, a - o)))
          : ((r.sortIndex = s), t(c, r), m || p || ((m = !0), S || ((S = !0), O()))),
        r
      );
    }),
    (e.unstable_shouldYield = E),
    (e.unstable_wrapCallback = function (e) {
      var t = f;
      return function () {
        var n = f;
        f = t;
        try {
          return e.apply(this, arguments);
        } finally {
          f = n;
        }
      };
    });
});
var i = n((e, t) => {
  t.exports = r();
});
var a = n(e => {
  var t = Symbol.for(`react.transitional.element`);
  var n = Symbol.for(`react.portal`);
  var r = Symbol.for(`react.fragment`);
  var i = Symbol.for(`react.strict_mode`);
  var a = Symbol.for(`react.profiler`);
  var o = Symbol.for(`react.consumer`);
  var s = Symbol.for(`react.context`);
  var c = Symbol.for(`react.forward_ref`);
  var l = Symbol.for(`react.suspense`);
  var u = Symbol.for(`react.memo`);
  var d = Symbol.for(`react.lazy`);
  var f = Symbol.for(`react.activity`);
  var p = Symbol.for(`react.view_transition`);
  var m = Symbol.iterator;
  var h = {
    isMounted: function () {
      return !1;
    },
    enqueueForceUpdate: function () {},
    enqueueReplaceState: function () {},
    enqueueSetState: function () {},
  };
  var g = Object.assign;
  var _ = {};
  function v(e, t, n) {
    (this.props = e), (this.context = t), (this.refs = _), (this.updater = n || h);
  }
  (v.prototype.isReactComponent = {}),
    (v.prototype.setState = function (e, t) {
      if (typeof e != `object` && typeof e != `function` && e != null) {
        throw Error(
          `takes an object of state variables to update or a function which returns an object of state variables.`,
        );
      }
      this.updater.enqueueSetState(this, e, t, `setState`);
    }),
    (v.prototype.forceUpdate = function (e) {
      this.updater.enqueueForceUpdate(this, e, `forceUpdate`);
    });
  function y() {}
  y.prototype = v.prototype;
  function b(e, t, n) {
    (this.props = e), (this.context = t), (this.refs = _), (this.updater = n || h);
  }
  var x = (b.prototype = new y());
  (x.constructor = b), g(x, v.prototype), (x.isPureReactComponent = !0);
  var S = Array.isArray;
  function C() {}
  var w = { H: null, A: null, T: null, S: null };
  var T = Object.prototype.hasOwnProperty;
  function E(e, n, r) {
    var i = r.ref;
    return { $$typeof: t, type: e, key: n, ref: i === void 0 ? null : i, props: r };
  }
  function D(e) {
    return typeof e == `object` && !!e && e.$$typeof === t;
  }
  var O = /\/+/g;
  function ee(e, t) {
    return typeof e == `object` && e && e.key != null
      ? (function (e) {
          var t = { '=': `=0`, ':': `=2` };
          return (
            `$` +
            e.replace(/[=:]/g, function (e) {
              return t[e];
            })
          );
        })(`` + e.key)
      : t.toString(36);
  }
  function te(e) {
    switch (e.status) {
      case `fulfilled`:
        return e.value;
      case `rejected`:
        throw e.reason;
      default:
        switch (
          (typeof e.status == `string`
            ? e.then(C, C)
            : ((e.status = `pending`),
              e.then(
                function (t) {
                  e.status === `pending` && ((e.status = `fulfilled`), (e.value = t));
                },
                function (t) {
                  e.status === `pending` && ((e.status = `rejected`), (e.reason = t));
                },
              )),
          e.status)
        ) {
          case `fulfilled`:
            return e.value;
          case `rejected`:
            throw e.reason;
        }
    }
    throw e;
  }
  function ne(e, r, i, a, o) {
    var s = typeof e;
    (s === `undefined` || s === `boolean`) && (e = null);
    var c = !1;
    if (e === null) {
      c = !0;
    } else {
      switch (s) {
        case `bigint`:
        case `string`:
        case `number`:
          c = !0;
          break;
        case `object`:
          switch (e.$$typeof) {
            case t:
            case n:
              c = !0;
              break;
            case d:
              return ((c = e._init), ne(c(e._payload), r, i, a, o));
          }
      }
    }
    if (c) {
      return (
        (o = o(e)),
        (c = a === `` ? `.` + ee(e, 0) : a),
        S(o)
          ? ((i = ``),
            c != null && (i = c.replace(O, `$&/`) + `/`),
            ne(o, r, i, ``, function (e) {
              return e;
            }))
          : o != null &&
            (D(o) &&
              (o = (function (e, t) {
                return E(e.type, t, e.props);
              })(
                o,
                i +
                  (o.key == null || (e && e.key === o.key)
                    ? ``
                    : (`` + o.key).replace(O, `$&/`) + `/`) +
                  c,
              )),
            r.push(o)),
        1
      );
    }
    c = 0;
    var l = a === `` ? `.` : a + `:`;
    if (S(e)) {
      for (var u = 0; u < e.length; u++) {
        (a = e[u]), (s = l + ee(a, u)), (c += ne(a, r, i, s, o));
      }
    } else if (
      typeof (u = (function (e) {
        return typeof e != `object` || !e
          ? null
          : typeof (e = (m && e[m]) || e[`@@iterator`]) == `function`
            ? e
            : null;
      })(e)) == `function`
    ) {
      for (e = u.call(e), u = 0; !(a = e.next()).done; ) {
        (a = a.value), (s = l + ee(a, u++)), (c += ne(a, r, i, s, o));
      }
    } else if (s === `object`) {
      if (typeof e.then == `function`) {
        return ne(te(e), r, i, a, o);
      }
      throw (
        (r = String(e)),
        Error(
          `Objects are not valid as a React child (found: ` +
            (r === `[object Object]` ? `object with keys {` + Object.keys(e).join(`, `) + `}` : r) +
            `). If you meant to render a collection of children, use an array instead.`,
        )
      );
    }
    return c;
  }
  function re(e, t, n) {
    if (e == null) {
      return e;
    }
    var r = [];
    var i = 0;
    return (
      ne(e, r, ``, ``, function (e) {
        return t.call(n, e, i++);
      }),
      r
    );
  }
  function ie(e) {
    if (e._status === -1) {
      var t = (0, e._result)();
      t.then(
        function (n) {
          (e._status === 0 || e._status === -1) &&
            ((e._status = 1),
            (e._result = n),
            t.status === void 0 && ((t.status = `fulfilled`), (t.value = n)));
        },
        function (n) {
          (e._status === 0 || e._status === -1) &&
            ((e._status = 2),
            (e._result = n),
            t.status === void 0 && ((t.status = `rejected`), (t.reason = n)));
        },
      ),
        e._status === -1 && ((e._status = 0), (e._result = t));
    }
    if (e._status === 1) {
      return e._result.default;
    }
    throw e._result;
  }
  var ae =
    typeof reportError == `function`
      ? reportError
      : function (e) {
          if (typeof window == `object` && typeof window.ErrorEvent == `function`) {
            var t = new window.ErrorEvent(`error`, {
              bubbles: !0,
              cancelable: !0,
              message:
                typeof e == `object` && e && typeof e.message == `string`
                  ? String(e.message)
                  : String(e),
              error: e,
            });
            if (!window.dispatchEvent(t)) {
              return;
            }
          } else if (typeof process == `object` && typeof process.emit == `function`) {
            process.emit(`uncaughtException`, e);
            return;
          }
          console.error(e);
        };
  function oe(e) {
    var t = w.T;
    var n = {};
    (n.types = t === null ? null : t.types), (w.T = n);
    try {
      var r = e();
      var i = w.S;
      i !== null && i(n, r),
        typeof r == `object` && r && typeof r.then == `function` && r.then(C, ae);
    } catch (e) {
      ae(e);
    } finally {
      t !== null && n.types !== null && (t.types = n.types), (w.T = t);
    }
  }
  function k(e) {
    var t = w.T;
    if (t !== null) {
      var n = t.types;
      n === null ? (t.types = [e]) : n.indexOf(e) === -1 && n.push(e);
    } else {
      oe(k.bind(null, e));
    }
  }
  var se = {
    map: re,
    forEach: function (e, t, n) {
      re(
        e,
        function () {
          t.apply(this, arguments);
        },
        n,
      );
    },
    count: function (e) {
      var t = 0;
      return (
        re(e, function () {
          t++;
        }),
        t
      );
    },
    toArray: function (e) {
      return (
        re(e, function (e) {
          return e;
        }) || []
      );
    },
    only: function (e) {
      if (!D(e)) {
        throw Error(`React.Children.only expected to receive a single React element child.`);
      }
      return e;
    },
  };
  (e.Activity = f),
    (e.Children = se),
    (e.Component = v),
    (e.Fragment = r),
    (e.Profiler = a),
    (e.PureComponent = b),
    (e.StrictMode = i),
    (e.Suspense = l),
    (e.ViewTransition = p),
    (e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = w),
    (e.__COMPILER_RUNTIME = {
      __proto__: null,
      c: function (e) {
        return w.H.useMemoCache(e);
      },
    }),
    (e.addTransitionType = k),
    (e.cache = function (e) {
      return function () {
        return e.apply(null, arguments);
      };
    }),
    (e.cacheSignal = function () {
      return null;
    }),
    (e.cloneElement = function (e, t, n) {
      if (e == null) {
        throw Error(`The argument must be a React element, but you passed ` + e + `.`);
      }
      var r = g({}, e.props);
      var i = e.key;
      if (t != null) {
        for (a in (t.key !== void 0 && (i = `` + t.key), t)) {
          !T.call(t, a) ||
            a === `key` ||
            a === `__self` ||
            a === `__source` ||
            (a === `ref` && t.ref === void 0) ||
            (r[a] = t[a]);
        }
      }
      var a = arguments.length - 2;
      if (a === 1) {
        r.children = n;
      } else if (1 < a) {
        for (var o = Array(a), s = 0; s < a; s++) {
          o[s] = arguments[s + 2];
        }
        r.children = o;
      }
      return E(e.type, i, r);
    }),
    (e.createContext = function (e) {
      return (
        (e = {
          $$typeof: s,
          _currentValue: e,
          _currentValue2: e,
          _threadCount: 0,
          Provider: null,
          Consumer: null,
        }),
        (e.Provider = e),
        (e.Consumer = { $$typeof: o, _context: e }),
        e
      );
    }),
    (e.createElement = function (e, t, n) {
      var r;
      var i = {};
      var a = null;
      if (t != null) {
        for (r in (t.key !== void 0 && (a = `` + t.key), t)) {
          T.call(t, r) && r !== `key` && r !== `__self` && r !== `__source` && (i[r] = t[r]);
        }
      }
      var o = arguments.length - 2;
      if (o === 1) {
        i.children = n;
      } else if (1 < o) {
        for (var s = Array(o), c = 0; c < o; c++) {
          s[c] = arguments[c + 2];
        }
        i.children = s;
      }
      if (e && e.defaultProps) {
        for (r in (o = e.defaultProps)) {
          i[r] === void 0 && (i[r] = o[r]);
        }
      }
      return E(e, a, i);
    }),
    (e.createRef = function () {
      return { current: null };
    }),
    (e.forwardRef = function (e) {
      return { $$typeof: c, render: e };
    }),
    (e.isValidElement = D),
    (e.lazy = function (e) {
      return { $$typeof: d, _payload: { _status: -1, _result: e }, _init: ie };
    }),
    (e.memo = function (e, t) {
      return { $$typeof: u, type: e, compare: t === void 0 ? null : t };
    }),
    (e.startTransition = oe),
    (e.unstable_useCacheRefresh = function () {
      return w.H.useCacheRefresh();
    }),
    (e.use = function (e) {
      return w.H.use(e);
    }),
    (e.useActionState = function (e, t, n) {
      return w.H.useActionState(e, t, n);
    }),
    (e.useCallback = function (e, t) {
      return w.H.useCallback(e, t);
    }),
    (e.useContext = function (e) {
      return w.H.useContext(e);
    }),
    (e.useDebugValue = function () {}),
    (e.useDeferredValue = function (e, t) {
      return w.H.useDeferredValue(e, t);
    }),
    (e.useEffect = function (e, t) {
      return w.H.useEffect(e, t);
    }),
    (e.useEffectEvent = function (e) {
      return w.H.useEffectEvent(e);
    }),
    (e.useId = function () {
      return w.H.useId();
    }),
    (e.useImperativeHandle = function (e, t, n) {
      return w.H.useImperativeHandle(e, t, n);
    }),
    (e.useInsertionEffect = function (e, t) {
      return w.H.useInsertionEffect(e, t);
    }),
    (e.useLayoutEffect = function (e, t) {
      return w.H.useLayoutEffect(e, t);
    }),
    (e.useMemo = function (e, t) {
      return w.H.useMemo(e, t);
    }),
    (e.useOptimistic = function (e, t) {
      return w.H.useOptimistic(e, t);
    }),
    (e.useReducer = function (e, t, n) {
      return w.H.useReducer(e, t, n);
    }),
    (e.useRef = function (e) {
      return w.H.useRef(e);
    }),
    (e.useState = function (e) {
      return w.H.useState(e);
    }),
    (e.useSyncExternalStore = function (e, t, n) {
      return w.H.useSyncExternalStore(e, t, n);
    }),
    (e.useTransition = function () {
      return w.H.useTransition();
    }),
    (e.version = `19.3.1`);
});
var o = n((e, t) => {
  t.exports = a();
});
var s = n(e => {
  var t = o();
  function n(e) {
    var t = `https://react.dev/errors/` + e;
    if (1 < arguments.length) {
      t += `?args[]=` + encodeURIComponent(arguments[1]);
      for (var n = 2; n < arguments.length; n++) {
        t += `&args[]=` + encodeURIComponent(arguments[n]);
      }
    }
    return (
      `Minified React error #` +
      e +
      `; visit ` +
      t +
      ` for the full message or use the non-minified dev environment for full errors and additional helpful warnings.`
    );
  }
  function r() {}
  var i = {
    d: {
      f: r,
      r: function () {
        throw Error(n(522));
      },
      D: r,
      C: r,
      L: r,
      m: r,
      X: r,
      S: r,
      M: r,
    },
    p: 0,
    findDOMNode: null,
  };
  var a = Symbol.for(`react.portal`);
  var s = Symbol.for(`react.recoverable`);
  var c = Symbol.for(`react.optimistic_key`);
  var l = t.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  function u(e, t) {
    if (e === `font`) {
      return ``;
    }
    if (typeof t == `string`) {
      return t === `use-credentials` ? t : ``;
    }
  }
  (e.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = i),
    (e.browser = function (e) {
      return { $$typeof: s, _reason: e };
    }),
    (e.createPortal = function (e, t) {
      var r = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
      if (!t || (t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11)) {
        throw Error(n(299));
      }
      return (function (e, t, n) {
        var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
        return {
          $$typeof: a,
          key: r == null ? null : r === c ? c : `` + r,
          children: e,
          containerInfo: t,
          implementation: n,
        };
      })(e, t, null, r);
    }),
    (e.flushSync = function (e) {
      var t = l.T;
      var n = i.p;
      try {
        if (((l.T = null), (i.p = 2), e)) {
          return e();
        }
      } finally {
        (l.T = t), (i.p = n), i.d.f();
      }
    }),
    (e.preconnect = function (e, t) {
      typeof e == `string` &&
        (t
          ? ((t = t.crossOrigin),
            (t = typeof t == `string` ? (t === `use-credentials` ? t : ``) : void 0))
          : (t = null),
        i.d.C(e, t));
    }),
    (e.prefetchDNS = function (e) {
      typeof e == `string` && i.d.D(e);
    }),
    (e.preinit = function (e, t) {
      if (typeof e == `string` && t && typeof t.as == `string`) {
        var n = t.as;
        var r = u(n, t.crossOrigin);
        var a = typeof t.integrity == `string` ? t.integrity : void 0;
        var o = typeof t.fetchPriority == `string` ? t.fetchPriority : void 0;
        n === `style`
          ? i.d.S(e, typeof t.precedence == `string` ? t.precedence : void 0, {
              crossOrigin: r,
              integrity: a,
              fetchPriority: o,
            })
          : n === `script` &&
            i.d.X(e, {
              crossOrigin: r,
              integrity: a,
              fetchPriority: o,
              nonce: typeof t.nonce == `string` ? t.nonce : void 0,
            });
      }
    }),
    (e.preinitModule = function (e, t) {
      if (typeof e == `string`) {
        if (typeof t == `object` && t) {
          if (t.as == null || t.as === `script`) {
            var n = u(t.as, t.crossOrigin);
            i.d.M(e, {
              crossOrigin: n,
              integrity: typeof t.integrity == `string` ? t.integrity : void 0,
              nonce: typeof t.nonce == `string` ? t.nonce : void 0,
              fetchPriority: typeof t.fetchPriority == `string` ? t.fetchPriority : void 0,
            });
          }
        } else {
          t ?? i.d.M(e);
        }
      }
    }),
    (e.preload = function (e, t) {
      if (typeof e == `string` && typeof t == `object` && t && typeof t.as == `string`) {
        var n = t.as;
        var r = u(n, t.crossOrigin);
        i.d.L(e, n, {
          crossOrigin: r,
          integrity: typeof t.integrity == `string` ? t.integrity : void 0,
          nonce: typeof t.nonce == `string` ? t.nonce : void 0,
          type: typeof t.type == `string` ? t.type : void 0,
          fetchPriority: typeof t.fetchPriority == `string` ? t.fetchPriority : void 0,
          referrerPolicy: typeof t.referrerPolicy == `string` ? t.referrerPolicy : void 0,
          imageSrcSet: typeof t.imageSrcSet == `string` ? t.imageSrcSet : void 0,
          imageSizes: typeof t.imageSizes == `string` ? t.imageSizes : void 0,
          media: typeof t.media == `string` ? t.media : void 0,
        });
      }
    }),
    (e.preloadModule = function (e, t) {
      if (typeof e == `string`) {
        if (t) {
          var n = u(t.as, t.crossOrigin);
          i.d.m(e, {
            as: typeof t.as == `string` && t.as !== `script` ? t.as : void 0,
            crossOrigin: n,
            integrity: typeof t.integrity == `string` ? t.integrity : void 0,
            nonce: typeof t.nonce == `string` ? t.nonce : void 0,
            fetchPriority: typeof t.fetchPriority == `string` ? t.fetchPriority : void 0,
          });
        } else {
          i.d.m(e);
        }
      }
    }),
    (e.requestFormReset = function (e) {
      i.d.r(e);
    }),
    (e.unstable_batchedUpdates = function (e, t) {
      return e(t);
    }),
    (e.useFormState = function (e, t, n) {
      return l.H.useFormState(e, t, n);
    }),
    (e.useFormStatus = function () {
      return l.H.useHostTransitionStatus();
    }),
    (e.version = `19.3.1`);
});
var c = n((e, t) => {
  function n() {
    if (
      typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < `u` &&
      typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == `function`
    ) {
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
      } catch (e) {
        console.error(e);
      }
    }
  }
  n(), (t.exports = s());
});
var l = n(e => {
  var t = i();
  var n = o();
  var r = c();
  function a(e) {
    var t = `https://react.dev/errors/` + e;
    if (1 < arguments.length) {
      t += `?args[]=` + encodeURIComponent(arguments[1]);
      for (var n = 2; n < arguments.length; n++) {
        t += `&args[]=` + encodeURIComponent(arguments[n]);
      }
    }
    return (
      `Minified React error #` +
      e +
      `; visit ` +
      t +
      ` for the full message or use the non-minified dev environment for full errors and additional helpful warnings.`
    );
  }
  function s(e) {
    for (var t = e, n = t; n && !n.alternate; ) {
      (t = n).flags & 4098 && (e = t.return), (n = t.return);
    }
    for (; t.return; ) {
      t = t.return;
    }
    return t.tag === 3 ? e : null;
  }
  function l(e) {
    if (e.tag === 13) {
      var t = e.memoizedState;
      if ((t === null && (e = e.alternate) !== null && (t = e.memoizedState), t !== null)) {
        return t.dehydrated;
      }
    }
    return null;
  }
  function u(e) {
    if (e.tag === 31) {
      var t = e.memoizedState;
      if ((t === null && (e = e.alternate) !== null && (t = e.memoizedState), t !== null)) {
        return t.dehydrated;
      }
    }
    return null;
  }
  function d(e) {
    if (s(e) !== e) {
      throw Error(a(188));
    }
  }
  function f(e) {
    var t = e.alternate;
    if (!t) {
      if ((t = s(e)) === null) {
        throw Error(a(188));
      }
      return t === e ? e : null;
    }
    for (var n = e, r = t; ; ) {
      var i = n.return;
      if (i === null) {
        break;
      }
      var o = i.alternate;
      if (o === null) {
        if ((r = i.return) !== null) {
          n = r;
          continue;
        }
        break;
      }
      if (i.child === o.child) {
        for (o = i.child; o; ) {
          if (o === n) {
            return (d(i), e);
          }
          if (o === r) {
            return (d(i), t);
          }
          o = o.sibling;
        }
        throw Error(a(188));
      }
      if (n.return !== r.return) {
        (n = i), (r = o);
      } else {
        for (var c = !1, l = i.child; l; ) {
          if (l === n) {
            (c = !0), (n = i), (r = o);
            break;
          }
          if (l === r) {
            (c = !0), (r = i), (n = o);
            break;
          }
          l = l.sibling;
        }
        if (!c) {
          for (l = o.child; l; ) {
            if (l === n) {
              (c = !0), (n = o), (r = i);
              break;
            }
            if (l === r) {
              (c = !0), (r = o), (n = i);
              break;
            }
            l = l.sibling;
          }
          if (!c) {
            throw Error(a(189));
          }
        }
      }
      if (n.alternate !== r) {
        throw Error(a(190));
      }
    }
    if (n.tag !== 3) {
      throw Error(a(188));
    }
    return n.stateNode.current === n ? e : t;
  }
  function p(e) {
    var t = e.tag;
    if (t === 5 || t === 26 || t === 27 || t === 6) {
      return e;
    }
    for (e = e.child; e !== null; ) {
      if ((t = p(e)) !== null) {
        return t;
      }
      e = e.sibling;
    }
    return null;
  }
  function m(e, t, n, r, i, a) {
    for (; e !== null; ) {
      if (
        ((e.tag === 5 || e.tag === 27 || e.tag === 6) && n(e, r, i, a)) ||
        ((e.tag !== 22 || e.memoizedState === null) &&
          (t || (e.tag !== 5 && e.tag !== 27)) &&
          m(e.child, t, n, r, i, a))
      ) {
        return !0;
      }
      e = e.sibling;
    }
    return !1;
  }
  function h(e) {
    for (e = e.return; e !== null; ) {
      if (e.tag === 3 || e.tag === 5 || e.tag === 27) {
        return e;
      }
      e = e.return;
    }
    return null;
  }
  function g(e) {
    var t = !1;
    for (
      e = e.return;
      e !== null && (e.tag === 4 && (t = !0), e.tag !== 3 && e.tag !== 5 && e.tag !== 27);
    ) {
      e = e.return;
    }
    return t;
  }
  function _(e) {
    var t = [null, null];
    var n = h(e);
    return (n === null || v(t, e, n.child, { foundSelf: !1 }), t);
  }
  function v(e, t, n, r) {
    for (; n !== null; ) {
      if (n === t) {
        r.foundSelf = !0;
      } else if (n.tag === 5 || n.tag === 27 || n.tag === 6) {
        if (r.foundSelf) {
          return ((e[1] = n), !0);
        }
        e[0] = n;
      } else if ((n.tag !== 22 || n.memoizedState === null) && v(e, t, n.child, r)) {
        return !0;
      }
      n = n.sibling;
    }
    return !1;
  }
  function y(e) {
    switch (e.tag) {
      case 5:
      case 27:
      case 6:
        return e.stateNode;
      case 3:
        return e.stateNode.containerInfo;
      default:
        throw Error(a(559));
    }
  }
  var b = null;
  var x = null;
  function S(e, t, n) {
    return e === n || (e === t && ((b = e), !0));
  }
  function C(e, t, n) {
    return e === n ? ((x = e), !1) : e === t && (x !== null && (b = e), !0);
  }
  function w(e) {
    if (e === null) {
      return null;
    }
    do {
      e = e === null ? null : e.return;
    } while (e && e.tag !== 5 && e.tag !== 27 && e.tag !== 3);
    return e || null;
  }
  function T(e, t, n) {
    for (var r = 0, i = e; i; i = n(i)) {
      r++;
    }
    i = 0;
    for (var a = t; a; a = n(a)) {
      i++;
    }
    for (; 0 < r - i; ) {
      (e = n(e)), r--;
    }
    for (; 0 < i - r; ) {
      (t = n(t)), i--;
    }
    for (; r--; ) {
      if (e === t || (t !== null && e === t.alternate)) {
        return e;
      }
      (e = n(e)), (t = n(t));
    }
    return null;
  }
  var E = Object.assign;
  var D = Symbol.for(`react.element`);
  var O = Symbol.for(`react.transitional.element`);
  var ee = Symbol.for(`react.portal`);
  var te = Symbol.for(`react.fragment`);
  var ne = Symbol.for(`react.strict_mode`);
  var re = Symbol.for(`react.profiler`);
  var ie = Symbol.for(`react.consumer`);
  var ae = Symbol.for(`react.context`);
  var oe = Symbol.for(`react.forward_ref`);
  var k = Symbol.for(`react.suspense`);
  var se = Symbol.for(`react.suspense_list`);
  var ce = Symbol.for(`react.memo`);
  var le = Symbol.for(`react.lazy`);
  var ue = Symbol.for(`react.activity`);
  var de = Symbol.for(`react.legacy_hidden`);
  var fe = Symbol.for(`react.memo_cache_sentinel`);
  var pe = Symbol.for(`react.view_transition`);
  var me = Symbol.for(`react.recoverable`);
  var he = Symbol.iterator;
  function ge(e) {
    return typeof e != `object` || !e
      ? null
      : typeof (e = (he && e[he]) || e[`@@iterator`]) == `function`
        ? e
        : null;
  }
  var _e = Symbol.for(`react.client.reference`);
  function ve(e) {
    if (e == null) {
      return null;
    }
    if (typeof e == `function`) {
      return e.$$typeof === _e ? null : e.displayName || e.name || null;
    }
    if (typeof e == `string`) {
      return e;
    }
    switch (e) {
      case te:
        return `Fragment`;
      case re:
        return `Profiler`;
      case ne:
        return `StrictMode`;
      case k:
        return `Suspense`;
      case se:
        return `SuspenseList`;
      case ue:
        return `Activity`;
      case pe:
        return `ViewTransition`;
    }
    if (typeof e == `object`) {
      switch (e.$$typeof) {
        case ee:
          return `Portal`;
        case ae:
          return e.displayName || `Context`;
        case ie:
          return (e._context.displayName || `Context`) + `.Consumer`;
        case oe:
          var t = e.render;
          return (
            (e = e.displayName),
            (e ||=
              (e = t.displayName || t.name || ``) === `` ? `ForwardRef` : `ForwardRef(` + e + `)`)
          );
        case ce:
          return (t = e.displayName || null) === null ? ve(e.type) || `Memo` : t;
        case le:
          (t = e._payload), (e = e._init);
          try {
            return ve(e(t));
          } catch {}
      }
    }
    return null;
  }
  var ye = Array.isArray;
  var A = n.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  var j = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  var be = { pending: !1, data: null, method: null, action: null };
  var xe = [];
  var Se = -1;
  function Ce(e) {
    return { current: e };
  }
  function we(e) {
    0 > Se || ((e.current = xe[Se]), (xe[Se] = null), Se--);
  }
  function Te(e, t) {
    Se++, (xe[Se] = e.current), (e.current = t);
  }
  var Ee = Ce(null);
  var et = Ce(null);
  var tt = Ce(null);
  var M = Ce(null);
  function nt(e, t) {
    switch ((Te(tt, t), Te(et, e), Te(Ee, null), t.nodeType)) {
      case 9:
      case 11:
        e = (e = t.documentElement) && (e = e.namespaceURI) ? lb(e) : 0;
        break;
      default:
        if (((e = t.tagName), (t = t.namespaceURI))) {
          (t = lb(t)), (e = ub(t, e));
        } else {
          switch (e) {
            case `svg`:
              e = 1;
              break;
            case `math`:
              e = 2;
              break;
            default:
              e = 0;
          }
        }
    }
    we(Ee), Te(Ee, e);
  }
  function rt() {
    we(Ee), we(et), we(tt);
  }
  function it(e) {
    var t = e.memoizedState;
    t !== null && ((x5._currentValue = t.memoizedState), Te(M, e)), (t = Ee.current);
    var n = ub(t, e.type);
    t !== n && (Te(et, e), Te(Ee, n));
  }
  function at(e) {
    et.current === e && (we(Ee), we(et)), M.current === e && (we(M), (x5._currentValue = be));
  }
  var ot;
  var st;
  function ct(e) {
    if (ot === void 0) {
      try {
        throw Error();
      } catch (e) {
        var t = e.stack.trim().match(/\n( *(at )?)/);
        (ot = (t && t[1]) || ``),
          (st =
            -1 <
            e.stack.indexOf(`
    at`)
              ? ` (<anonymous>)`
              : -1 < e.stack.indexOf(`@`)
                ? `@unknown:0:0`
                : ``);
      }
    }
    return (
      `
` +
      ot +
      e +
      st
    );
  }
  var lt = !1;
  function ut(e, t) {
    if (!e || lt) {
      return ``;
    }
    lt = !0;
    var n = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      var r = {
        DetermineComponentFrameRoot: function () {
          try {
            if (t) {
              var n = function () {
                throw Error();
              };
              if (
                (Object.defineProperty(n.prototype, 'props', {
                  set: function () {
                    throw Error();
                  },
                }),
                typeof Reflect == `object` && Reflect.construct)
              ) {
                try {
                  Reflect.construct(n, []);
                } catch (e) {
                  var r = e;
                }
                Reflect.construct(e, [], n);
              } else {
                try {
                  n.call();
                } catch (e) {
                  r = e;
                }
                n = !1;
                try {
                  var i = Object.getOwnPropertyDescriptor(e.prototype, `props`);
                  Object.defineProperty(e.prototype, 'props', {
                    configurable: !0,
                    set: function () {
                      throw Error();
                    },
                  }),
                    (n = !0),
                    new e();
                } finally {
                  n &&
                    (i === void 0
                      ? delete e.prototype.props
                      : Object.defineProperty(e.prototype, 'props', i));
                }
              }
            } else {
              try {
                throw Error();
              } catch (e) {
                r = e;
              }
              (n = e()) && typeof n.catch == `function` && n.catch(function () {});
            }
          } catch (e) {
            if (e && r && typeof e.stack == `string`) {
              return [e.stack, r.stack];
            }
          }
          return [null, null];
        },
      };
      r.DetermineComponentFrameRoot.displayName = `DetermineComponentFrameRoot`;
      var i = Object.getOwnPropertyDescriptor(r.DetermineComponentFrameRoot, `name`);
      i &&
        i.configurable &&
        Object.defineProperty(r.DetermineComponentFrameRoot, 'name', {
          value: `DetermineComponentFrameRoot`,
        });
      var a = r.DetermineComponentFrameRoot();
      var o = a[0];
      var s = a[1];
      if (o && s) {
        var c = o.split(`
`);
        var l = s.split(`
`);
        for (i = r = 0; r < c.length && !c[r].includes(`DetermineComponentFrameRoot`); ) {
          r++;
        }
        for (; i < l.length && !l[i].includes(`DetermineComponentFrameRoot`); ) {
          i++;
        }
        if (r === c.length || i === l.length) {
          for (r = c.length - 1, i = l.length - 1; 1 <= r && 0 <= i && c[r] !== l[i]; ) {
            i--;
          }
        }
        for (; 1 <= r && 0 <= i; r--, i--) {
          if (c[r] !== l[i]) {
            if (r !== 1 || i !== 1) {
              do {
                if ((r--, i--, 0 > i || c[r] !== l[i])) {
                  var u =
                    `
` + c[r].replace(` at new `, ` at `);
                  return (
                    e.displayName &&
                      u.includes(`<anonymous>`) &&
                      (u = u.replace(`<anonymous>`, e.displayName)),
                    u
                  );
                }
              } while (1 <= r && 0 <= i);
            }
            break;
          }
        }
      }
    } finally {
      (lt = !1), (Error.prepareStackTrace = n);
    }
    return (n = e ? e.displayName || e.name : ``) ? ct(n) : ``;
  }
  function dt(e, t) {
    switch (e.tag) {
      case 26:
      case 27:
      case 5:
        return ct(e.type);
      case 16:
        return ct(`Lazy`);
      case 13:
        return e.child !== t && t !== null ? ct(`Suspense Fallback`) : ct(`Suspense`);
      case 19:
        return ct(`SuspenseList`);
      case 0:
      case 15:
        return ut(e.type, !1);
      case 11:
        return ut(e.type.render, !1);
      case 1:
        return ut(e.type, !0);
      case 31:
        return ct(`Activity`);
      case 30:
        return ct(`ViewTransition`);
      default:
        return ``;
    }
  }
  function ft(e) {
    try {
      var t = ``;
      var n = null;
      do {
        (t += dt(e, n)), (n = e), (e = e.return);
      } while (e);
      return t;
    } catch (e) {
      return (
        `
Error generating stack: ` +
        e.message +
        `
` +
        e.stack
      );
    }
  }
  var pt = Object.prototype.hasOwnProperty;
  var N = t.unstable_scheduleCallback;
  var mt = t.unstable_cancelCallback;
  var ht = t.unstable_shouldYield;
  var gt = t.unstable_requestPaint;
  var _t = t.unstable_now;
  var vt = t.unstable_getCurrentPriorityLevel;
  var yt = t.unstable_ImmediatePriority;
  var bt = t.unstable_UserBlockingPriority;
  var xt = t.unstable_NormalPriority;
  var P = t.unstable_LowPriority;
  var St = t.unstable_IdlePriority;
  var Ct = t.log;
  var wt = t.unstable_setDisableYieldValue;
  var Tt = null;
  var Et = null;
  function en(e) {
    if ((typeof Ct == `function` && wt(e), Et && typeof Et.setStrictMode == `function`)) {
      try {
        Et.setStrictMode(Tt, e);
      } catch {}
    }
  }
  var tn = Math.clz32
    ? Math.clz32
    : function (e) {
        return (e >>>= 0) == 0 ? 32 : (31 - ((nn(e) / rn) | 0)) | 0;
      };
  var nn = Math.log;
  var rn = Math.LN2;
  var an = 256;
  var on = 262144;
  var sn = 4194304;
  function cn(e) {
    var t = e & 42;
    if (t !== 0) {
      return t;
    }
    switch (e & -e) {
      case 1:
        return 1;
      case 2:
        return 2;
      case 4:
        return 4;
      case 8:
        return 8;
      case 16:
        return 16;
      case 32:
        return 32;
      case 64:
        return 64;
      case 128:
        return 128;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
        return e & -e;
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return e & 3932160;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return e & 62914560;
      case 67108864:
        return 67108864;
      case 0x8000000:
        return 0x8000000;
      case 268435456:
        return 268435456;
      case 536870912:
        return 536870912;
      case 0x40000000:
        return 0;
      default:
        return e;
    }
  }
  function ln(e, t, n) {
    var r = e.pendingLanes;
    if (r === 0) {
      return 0;
    }
    var i = 0;
    var a = e.suspendedLanes;
    var o = e.pingedLanes;
    e = e.warmLanes;
    var s = r & 0x7ffffff;
    return (
      s === 0
        ? (s = r & ~a) === 0
          ? o === 0
            ? n || ((n = r & ~e) !== 0 && (i = cn(n)))
            : (i = cn(o))
          : (i = cn(s))
        : (r = s & ~a) === 0
          ? (o &= s) === 0
            ? n || ((n = s & ~e) !== 0 && (i = cn(n)))
            : (i = cn(o))
          : (i = cn(r)),
      i === 0
        ? 0
        : t !== 0 &&
            t !== i &&
            (t & a) === 0 &&
            ((a = i & -i), (n = t & -t), a >= n || (a === 32 && n & 4194048))
          ? t
          : i
    );
  }
  function un(e, t) {
    return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0;
  }
  function dn(e, t) {
    t & 8 && (t |= t & 32);
    var n = e.entangledLanes;
    if (n !== 0) {
      for (e = e.entanglements, n &= t; 0 < n; ) {
        var r = 31 - tn(n);
        var i = 1 << r;
        (t |= e[r]), (n &= ~i);
      }
    }
    return t;
  }
  function fn(e, t) {
    switch (e) {
      case 1:
      case 2:
      case 4:
      case 8:
      case 64:
        return t + 250;
      case 16:
      case 32:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return t + 5e3;
      default:
        return -1;
    }
  }
  function pn() {
    var e = sn;
    return (!((sn <<= 1) & 62914560) && (sn = 4194304), e);
  }
  function mn(e) {
    for (var t = [], n = 0; 31 > n; n++) {
      t.push(e);
    }
    return t;
  }
  function hn(e, t) {
    (e.pendingLanes |= t),
      t !== 268435456 && ((e.suspendedLanes = 0), (e.pingedLanes = 0), (e.warmLanes = 0));
  }
  function gn(e, t, n, r, i, a) {
    var o = e.pendingLanes;
    (e.pendingLanes = n),
      (e.suspendedLanes = 0),
      (e.pingedLanes = 0),
      (e.warmLanes = 0),
      (e.expiredLanes &= n),
      (e.entangledLanes &= n),
      (e.errorRecoveryDisabledLanes &= n),
      (e.shellSuspendCounter = 0);
    var s = e.entanglements;
    var c = e.expirationTimes;
    var l = e.hiddenUpdates;
    for (n = o & ~n; 0 < n; ) {
      var u = 31 - tn(n);
      var d = 1 << u;
      (s[u] = 0), (c[u] = -1);
      var f = l[u];
      if (f !== null) {
        for (l[u] = null, u = 0; u < f.length; u++) {
          var p = f[u];
          p !== null && (p.lane &= -536870913);
        }
      }
      n &= ~d;
    }
    r !== 0 && _n(e, r, 0),
      a !== 0 && i === 0 && e.tag !== 0 && (e.suspendedLanes |= a & ~(o & ~t));
  }
  function _n(e, t, n) {
    (e.pendingLanes |= t), (e.suspendedLanes &= ~t);
    var r = 31 - tn(t);
    (e.entangledLanes |= t), (e.entanglements[r] = e.entanglements[r] | 0x40000000 | (n & 261930));
  }
  function vn(e, t) {
    var n = (e.entangledLanes |= t);
    for (e = e.entanglements; n; ) {
      var r = 31 - tn(n);
      var i = 1 << r;
      (i & t) | (e[r] & t) && (e[r] |= t), (n &= ~i);
    }
  }
  function yn(e, t) {
    var n = t & -t;
    return ((n = n & 42 ? 1 : F(n)) & (e.suspendedLanes | t)) === 0 ? n : 0;
  }
  function F(e) {
    switch (e) {
      case 2:
        e = 1;
        break;
      case 8:
        e = 4;
        break;
      case 32:
        e = 16;
        break;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        e = 128;
        break;
      case 268435456:
        e = 0x8000000;
        break;
      default:
        e = 0;
    }
    return e;
  }
  function bn(e) {
    return ((e &= -e), 2 < e ? (8 < e ? (e & 0x7ffffff ? 32 : 268435456) : 8) : 2);
  }
  function xn() {
    var e = j.p;
    return e === 0 ? ((e = window.event) === void 0 ? 32 : l7(e.type)) : e;
  }
  function Sn(e, t) {
    var n = j.p;
    try {
      return ((j.p = e), t());
    } finally {
      j.p = n;
    }
  }
  var Cn = Math.random().toString(36).slice(2);
  var wn = `__reactFiber$` + Cn;
  var Tn = `__reactProps$` + Cn;
  var En = `__reactContainer$` + Cn;
  var er = `__reactEvents$` + Cn;
  var tr = `__reactListeners$` + Cn;
  var nr = `__reactHandles$` + Cn;
  var rr = `__reactResources$` + Cn;
  var ir = `__reactMarker$` + Cn;
  var ar = `__reactLoad$` + Cn;
  function or(e) {
    delete e[wn], delete e[Tn], delete e[tr], delete e[nr];
  }
  function sr(e) {
    var t;
    if ((t = e[wn])) {
      return t;
    }
    for (var n = e.parentNode; n; ) {
      if ((t = n[En] || n[wn])) {
        if (((n = t.alternate), t.child !== null || (n !== null && n.child !== null))) {
          for (e = ux(e); e !== null; ) {
            if ((n = e[wn])) {
              return n;
            }
            e = ux(e);
          }
        }
        return t;
      }
      (e = n), (n = e.parentNode);
    }
    return null;
  }
  function cr(e) {
    if ((e = e[wn] || e[En])) {
      var t = e.tag;
      if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3) {
        return e;
      }
    }
    return null;
  }
  function lr(e) {
    var t = e.tag;
    if (t === 5 || t === 26 || t === 27 || t === 6) {
      return e.stateNode;
    }
    throw Error(a(33));
  }
  function ur(e) {
    var t = e[rr];
    return (t ||= e[rr] = { hoistableStyles: new Map(), hoistableScripts: new Map() });
  }
  function dr(e) {
    e[ir] = !0;
  }
  function fr(e) {
    e[ar] = void 0;
  }
  var pr = new Set();
  var mr = {};
  function hr(e, t) {
    gr(e, t), gr(e + `Capture`, t);
  }
  function gr(e, t) {
    for (mr[e] = t, e = 0; e < t.length; e++) {
      pr.add(t[e]);
    }
  }
  var _r = RegExp(
    `^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$`,
  );
  var vr = {};
  var yr = {};
  function br(e) {
    return pt.call(yr, e)
      ? !0
      : pt.call(vr, e)
        ? !1
        : _r.test(e)
          ? (yr[e] = !0)
          : ((vr[e] = !0), !1);
  }
  var I = !1;
  function xr() {
    var e = I;
    return ((I = !1), e);
  }
  function Sr(e, t, n) {
    if (br(t)) {
      if (n === null) {
        e.removeAttribute(t);
      } else {
        switch (typeof n) {
          case `undefined`:
          case `function`:
          case `symbol`:
            e.removeAttribute(t);
            return;
          case `boolean`:
            var r = t.toLowerCase().slice(0, 5);
            if (r !== `data-` && r !== `aria-`) {
              e.removeAttribute(t);
              return;
            }
        }
        e.setAttribute(t, n);
      }
    }
  }
  function Cr(e, t, n) {
    if (n === null) {
      e.removeAttribute(t);
    } else {
      switch (typeof n) {
        case `undefined`:
        case `function`:
        case `symbol`:
        case `boolean`:
          e.removeAttribute(t);
          return;
      }
      e.setAttribute(t, n);
    }
  }
  function wr(e, t, n, r) {
    if (r === null) {
      e.removeAttribute(n);
    } else {
      switch (typeof r) {
        case `undefined`:
        case `function`:
        case `symbol`:
        case `boolean`:
          e.removeAttribute(n);
          return;
      }
      e.setAttributeNS(t, n, r);
    }
  }
  function Tr(e) {
    switch (typeof e) {
      case `bigint`:
      case `boolean`:
      case `number`:
      case `string`:
      case `undefined`:
      case `object`:
        return e;
      default:
        return ``;
    }
  }
  function Er(e) {
    var t = e.type;
    return (e = e.nodeName) && e.toLowerCase() === `input` && (t === `checkbox` || t === `radio`);
  }
  function ei(e, t, n) {
    var r = Object.getOwnPropertyDescriptor(e.constructor.prototype, t);
    if (
      !e.hasOwnProperty(t) &&
      r !== void 0 &&
      typeof r.get == `function` &&
      typeof r.set == `function`
    ) {
      var i = r.get;
      var a = r.set;
      return (
        Object.defineProperty(e, t, {
          configurable: !0,
          get: function () {
            return i.call(this);
          },
          set: function (e) {
            (n = `` + e), a.call(this, e);
          },
        }),
        Object.defineProperty(e, t, { enumerable: r.enumerable }),
        {
          getValue: function () {
            return n;
          },
          setValue: function (e) {
            n = `` + e;
          },
          stopTracking: function () {
            (e._valueTracker = null), delete e[t];
          },
        }
      );
    }
  }
  function ti(e) {
    if (!e._valueTracker) {
      var t = Er(e) ? `checked` : `value`;
      e._valueTracker = ei(e, t, `` + e[t]);
    }
  }
  function ni(e) {
    if (!e) {
      return !1;
    }
    var t = e._valueTracker;
    if (!t) {
      return !0;
    }
    var n = t.getValue();
    var r = ``;
    return (
      e && (r = Er(e) ? (e.checked ? `true` : `false`) : e.value),
      (e = r) !== n && (t.setValue(e), !0)
    );
  }
  var ri = /[\n"\\]/g;
  function ii(e) {
    return e.replace(ri, function (e) {
      return `\\` + e.charCodeAt(0).toString(16) + ` `;
    });
  }
  function ai(e, t, n, r, i, a, o, s) {
    (e.name = ``),
      o != null && typeof o != `function` && typeof o != `symbol` && typeof o != `boolean`
        ? (e.type = o)
        : e.removeAttribute(`type`),
      t == null
        ? (o !== `submit` && o !== `reset`) || e.removeAttribute(`value`)
        : o === `number`
          ? ((t === 0 && e.value === ``) || e.value != t) && (e.value = `` + Tr(t))
          : e.value !== `` + Tr(t) && (e.value = `` + Tr(t)),
      t == null
        ? n == null
          ? r != null && e.removeAttribute(`value`)
          : si(e, Tr(n))
        : o === `number` && e.value == t
          ? si(e, Tr(e.value))
          : si(e, Tr(t)),
      i == null && a != null && (e.defaultChecked = !!a),
      i != null && (e.checked = i && typeof i != `function` && typeof i != `symbol`),
      s != null && typeof s != `function` && typeof s != `symbol` && typeof s != `boolean`
        ? (e.name = `` + Tr(s))
        : e.removeAttribute(`name`);
  }
  function oi(e, t, n, r, i, a, o, s) {
    if (
      (a != null &&
        typeof a != `function` &&
        typeof a != `symbol` &&
        typeof a != `boolean` &&
        (e.type = a),
      t != null || n != null)
    ) {
      if (!((a !== `submit` && a !== `reset`) || t != null)) {
        ti(e);
        return;
      }
      (n = n == null ? `` : `` + Tr(n)),
        (t = t == null ? n : `` + Tr(t)),
        s || t === e.value || (e.value = t),
        (e.defaultValue = t);
    }
    (r ??= i),
      (r = typeof r != `function` && typeof r != `symbol` && !!r),
      (e.checked = s ? e.checked : !!r),
      (e.defaultChecked = !!r),
      o != null &&
        typeof o != `function` &&
        typeof o != `symbol` &&
        typeof o != `boolean` &&
        (e.name = o),
      ti(e);
  }
  function si(e, t) {
    e.defaultValue !== `` + t && (e.defaultValue = `` + t);
  }
  function ci(e, t, n, r) {
    if (((e = e.options), t)) {
      t = {};
      for (var i = 0; i < n.length; i++) {
        t[`$` + n[i]] = !0;
      }
      for (n = 0; n < e.length; n++) {
        (i = t.hasOwnProperty(`$` + e[n].value)),
          e[n].selected !== i && (e[n].selected = i),
          i && r && (e[n].defaultSelected = !0);
      }
    } else {
      for (n = `` + Tr(n), t = null, i = 0; i < e.length; i++) {
        if (e[i].value === n) {
          (e[i].selected = !0), r && (e[i].defaultSelected = !0);
          return;
        }
        t !== null || e[i].disabled || (t = e[i]);
      }
      t !== null && (t.selected = !0);
    }
  }
  function li(e, t, n) {
    t != null && ((t = `` + Tr(t)) !== e.value && (e.value = t), n == null)
      ? e.defaultValue !== t && (e.defaultValue = t)
      : (e.defaultValue = n == null ? `` : `` + Tr(n));
  }
  function ui(e, t, n, r) {
    if (t == null) {
      if (r != null) {
        if (n != null) {
          throw Error(a(92));
        }
        if (ye(r)) {
          if (1 < r.length) {
            throw Error(a(93));
          }
          r = r[0];
        }
        n = r;
      }
      t = n ??= ``;
    }
    (n = Tr(t)),
      (e.defaultValue = n),
      (r = e.textContent) === n && r !== `` && r !== null && (e.value = r),
      ti(e);
  }
  function di(e, t) {
    if (t) {
      var n = e.firstChild;
      if (n && n === e.lastChild && n.nodeType === 3) {
        n.nodeValue = t;
        return;
      }
    }
    e.textContent = t;
  }
  var fi = new Set(
    `animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp`.split(
      ` `,
    ),
  );
  function pi(e, t, n) {
    var r = t.indexOf(`--`) === 0;
    n == null || typeof n == `boolean` || n === ``
      ? r
        ? e.setProperty(t, ``)
        : t === `float`
          ? (e.cssFloat = ``)
          : (e[t] = ``)
      : r
        ? e.setProperty(t, n)
        : typeof n != `number` || n === 0 || fi.has(t)
          ? t === `float`
            ? (e.cssFloat = n)
            : (e[t] = (`` + n).trim())
          : (e[t] = n + `px`);
  }
  function mi(e, t, n) {
    if (t != null && typeof t != `object`) {
      throw Error(a(62));
    }
    if (((e = e.style), n != null)) {
      for (var r in n) {
        !n.hasOwnProperty(r) ||
          (t != null && t.hasOwnProperty(r)) ||
          (r.indexOf(`--`) === 0
            ? e.setProperty(r, ``)
            : r === `float`
              ? (e.cssFloat = ``)
              : (e[r] = ``),
          (I = !0));
      }
      for (var i in t) {
        (r = t[i]), t.hasOwnProperty(i) && n[i] !== r && (pi(e, i, r), (I = !0));
      }
    } else {
      for (var o in t) {
        t.hasOwnProperty(o) && pi(e, o, t[o]);
      }
    }
  }
  function hi(e) {
    if (e.indexOf(`-`) === -1) {
      return !1;
    }
    switch (e) {
      case `annotation-xml`:
      case `color-profile`:
      case `font-face`:
      case `font-face-src`:
      case `font-face-uri`:
      case `font-face-format`:
      case `font-face-name`:
      case `missing-glyph`:
        return !1;
      default:
        return !0;
    }
  }
  var gi = new Map([
    [`acceptCharset`, `accept-charset`],
    [`htmlFor`, `for`],
    [`httpEquiv`, `http-equiv`],
    [`crossOrigin`, `crossorigin`],
    [`accentHeight`, `accent-height`],
    [`alignmentBaseline`, `alignment-baseline`],
    [`arabicForm`, `arabic-form`],
    [`baselineShift`, `baseline-shift`],
    [`capHeight`, `cap-height`],
    [`clipPath`, `clip-path`],
    [`clipRule`, `clip-rule`],
    [`colorInterpolation`, `color-interpolation`],
    [`colorInterpolationFilters`, `color-interpolation-filters`],
    [`colorProfile`, `color-profile`],
    [`colorRendering`, `color-rendering`],
    [`dominantBaseline`, `dominant-baseline`],
    [`enableBackground`, `enable-background`],
    [`fillOpacity`, `fill-opacity`],
    [`fillRule`, `fill-rule`],
    [`floodColor`, `flood-color`],
    [`floodOpacity`, `flood-opacity`],
    [`fontFamily`, `font-family`],
    [`fontSize`, `font-size`],
    [`fontSizeAdjust`, `font-size-adjust`],
    [`fontStretch`, `font-stretch`],
    [`fontStyle`, `font-style`],
    [`fontVariant`, `font-variant`],
    [`fontWeight`, `font-weight`],
    [`glyphName`, `glyph-name`],
    [`glyphOrientationHorizontal`, `glyph-orientation-horizontal`],
    [`glyphOrientationVertical`, `glyph-orientation-vertical`],
    [`horizAdvX`, `horiz-adv-x`],
    [`horizOriginX`, `horiz-origin-x`],
    [`imageRendering`, `image-rendering`],
    [`letterSpacing`, `letter-spacing`],
    [`lightingColor`, `lighting-color`],
    [`markerEnd`, `marker-end`],
    [`markerMid`, `marker-mid`],
    [`markerStart`, `marker-start`],
    [`maskType`, `mask-type`],
    [`overlinePosition`, `overline-position`],
    [`overlineThickness`, `overline-thickness`],
    [`paintOrder`, `paint-order`],
    [`panose-1`, `panose-1`],
    [`pointerEvents`, `pointer-events`],
    [`renderingIntent`, `rendering-intent`],
    [`shapeRendering`, `shape-rendering`],
    [`stopColor`, `stop-color`],
    [`stopOpacity`, `stop-opacity`],
    [`strikethroughPosition`, `strikethrough-position`],
    [`strikethroughThickness`, `strikethrough-thickness`],
    [`strokeDasharray`, `stroke-dasharray`],
    [`strokeDashoffset`, `stroke-dashoffset`],
    [`strokeLinecap`, `stroke-linecap`],
    [`strokeLinejoin`, `stroke-linejoin`],
    [`strokeMiterlimit`, `stroke-miterlimit`],
    [`strokeOpacity`, `stroke-opacity`],
    [`strokeWidth`, `stroke-width`],
    [`textAnchor`, `text-anchor`],
    [`textDecoration`, `text-decoration`],
    [`textRendering`, `text-rendering`],
    [`transformOrigin`, `transform-origin`],
    [`underlinePosition`, `underline-position`],
    [`underlineThickness`, `underline-thickness`],
    [`unicodeBidi`, `unicode-bidi`],
    [`unicodeRange`, `unicode-range`],
    [`unitsPerEm`, `units-per-em`],
    [`vAlphabetic`, `v-alphabetic`],
    [`vHanging`, `v-hanging`],
    [`vIdeographic`, `v-ideographic`],
    [`vMathematical`, `v-mathematical`],
    [`vectorEffect`, `vector-effect`],
    [`vertAdvY`, `vert-adv-y`],
    [`vertOriginX`, `vert-origin-x`],
    [`vertOriginY`, `vert-origin-y`],
    [`wordSpacing`, `word-spacing`],
    [`writingMode`, `writing-mode`],
    [`xmlnsXlink`, `xmlns:xlink`],
    [`xHeight`, `x-height`],
  ]);
  var _i =
    /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
  function vi(e) {
    return _i.test(`` + e)
      ? `javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')`
      : e;
  }
  function yi() {}
  var bi = null;
  function xi(e) {
    return (
      (e = e.target || e.srcElement || window).correspondingUseElement &&
        (e = e.correspondingUseElement),
      e.nodeType === 3 ? e.parentNode : e
    );
  }
  var Si = null;
  var Ci = null;
  function wi(e) {
    var t = cr(e);
    if (t && (e = t.stateNode)) {
      var n = e[Tn] || null;
      switch (((e = t.stateNode), t.type)) {
        case `input`:
          if (
            (ai(
              e,
              n.value,
              n.defaultValue,
              n.defaultValue,
              n.checked,
              n.defaultChecked,
              n.type,
              n.name,
            ),
            (t = n.name),
            n.type === `radio` && t != null)
          ) {
            for (n = e; n.parentNode; ) {
              n = n.parentNode;
            }
            for (
              n = n.querySelectorAll(`input[name="` + ii(`` + t) + `"][type="radio"]`), t = 0;
              t < n.length;
              t++
            ) {
              var r = n[t];
              if (r !== e && r.form === e.form) {
                var i = r[Tn] || null;
                if (!i) {
                  throw Error(a(90));
                }
                ai(
                  r,
                  i.value,
                  i.defaultValue,
                  i.defaultValue,
                  i.checked,
                  i.defaultChecked,
                  i.type,
                  i.name,
                );
              }
            }
            for (t = 0; t < n.length; t++) {
              (r = n[t]).form === e.form && ni(r);
            }
          }
          break;
        case `textarea`:
          li(e, n.value, n.defaultValue);
          break;
        case `select`:
          (t = n.value) != null && ci(e, !!n.multiple, t, !1);
      }
    }
  }
  var Ti = !1;
  function Ei(e, t, n) {
    if (Ti) {
      return e(t, n);
    }
    Ti = !0;
    try {
      return e(t);
    } finally {
      if (
        ((Ti = !1),
        (Si !== null || Ci !== null) &&
          (f4(), Si && ((t = Si), (e = Ci), (Ci = Si = null), wi(t), e)))
      ) {
        for (t = 0; t < e.length; t++) {
          wi(e[t]);
        }
      }
    }
  }
  function ea(e, t) {
    var n = e.stateNode;
    if (n === null) {
      return null;
    }
    var r = n[Tn] || null;
    if (r === null) {
      return null;
    }
    switch (((n = r[t]), t)) {
      case `onClick`:
      case `onClickCapture`:
      case `onDoubleClick`:
      case `onDoubleClickCapture`:
      case `onMouseDown`:
      case `onMouseDownCapture`:
      case `onMouseMove`:
      case `onMouseMoveCapture`:
      case `onMouseUp`:
      case `onMouseUpCapture`:
      case `onMouseEnter`:
        (r = !r.disabled) ||
          ((e = e.type),
          (r = e !== `button` && e !== `input` && e !== `select` && e !== `textarea`)),
          (e = !r);
        break;
      default:
        e = !1;
    }
    if (e) {
      return null;
    }
    if (n && typeof n != `function`) {
      throw Error(a(231, t, typeof n));
    }
    return n;
  }
  var ta =
    typeof window < `u` && window.document !== void 0 && window.document.createElement !== void 0;
  var na = !1;
  if (ta) {
    try {
      var ra = {};
      Object.defineProperty(ra, 'passive', {
        get: function () {
          na = !0;
        },
      }),
        window.addEventListener(`test`, ra, ra),
        window.removeEventListener(`test`, ra, ra);
    } catch {
      na = !1;
    }
  }
  var ia = null;
  var aa = null;
  var oa = null;
  function sa() {
    if (oa) {
      return oa;
    }
    var e;
    var t = aa;
    var n = t.length;
    var r;
    var i = `value` in ia ? ia.value : ia.textContent;
    var a = i.length;
    for (e = 0; e < n && t[e] === i[e]; e++) {}
    var o = n - e;
    for (r = 1; r <= o && t[n - r] === i[a - r]; r++) {}
    return (oa = i.slice(e, 1 < r ? 1 - r : void 0));
  }
  function ca(e) {
    var t = e.keyCode;
    return (
      `charCode` in e ? (e = e.charCode) === 0 && t === 13 && (e = 13) : (e = t),
      e === 10 && (e = 13),
      32 <= e || e === 13 ? e : 0
    );
  }
  function la() {
    return !0;
  }
  function ua() {
    return !1;
  }
  function da(e) {
    function t(t, n, r, i, a) {
      for (var o in ((this._reactName = t),
      (this._targetInst = r),
      (this.type = n),
      (this.nativeEvent = i),
      (this.target = a),
      (this.currentTarget = null),
      e)) {
        e.hasOwnProperty(o) && ((t = e[o]), (this[o] = t ? t(i) : i[o]));
      }
      return (
        (this.isDefaultPrevented = (
          i.defaultPrevented == null
            ? !1 === i.returnValue
            : i.defaultPrevented
        )
          ? la
          : ua),
        (this.isPropagationStopped = ua),
        this
      );
    }
    return (
      E(t.prototype, {
        preventDefault: function () {
          this.defaultPrevented = !0;
          var e = this.nativeEvent;
          e &&
            (e.preventDefault
              ? e.preventDefault()
              : typeof e.returnValue != `unknown` && (e.returnValue = !1),
            (this.isDefaultPrevented = la));
        },
        stopPropagation: function () {
          var e = this.nativeEvent;
          e &&
            (e.stopPropagation
              ? e.stopPropagation()
              : typeof e.cancelBubble != `unknown` && (e.cancelBubble = !0),
            (this.isPropagationStopped = la));
        },
        persist: function () {},
        isPersistent: la,
      }),
      t
    );
  }
  var fa = {
    eventPhase: 0,
    bubbles: 0,
    cancelable: 0,
    timeStamp: function (e) {
      return e.timeStamp || Date.now();
    },
    defaultPrevented: 0,
    isTrusted: 0,
  };
  var pa = da(fa);
  var ma = E({}, fa, { view: 0, detail: 0 });
  var ha = da(ma);
  var ga;
  var _a;
  var va;
  var ya = E({}, ma, {
    screenX: 0,
    screenY: 0,
    clientX: 0,
    clientY: 0,
    pageX: 0,
    pageY: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    getModifierState: ro,
    button: 0,
    buttons: 0,
    relatedTarget: function (e) {
      return e.relatedTarget === void 0
        ? e.fromElement === e.srcElement
          ? e.toElement
          : e.fromElement
        : e.relatedTarget;
    },
    movementX: function (e) {
      return `movementX` in e
        ? e.movementX
        : (e !== va &&
            (va && e.type === `mousemove`
              ? ((ga = e.screenX - va.screenX), (_a = e.screenY - va.screenY))
              : (_a = ga = 0),
            (va = e)),
          ga);
    },
    movementY: function (e) {
      return `movementY` in e ? e.movementY : _a;
    },
  });
  var ba = da(ya);
  var xa = da(E({}, ya, { dataTransfer: 0 }));
  var Sa = da(E({}, ma, { relatedTarget: 0 }));
  var Ca = da(E({}, fa, { animationName: 0, elapsedTime: 0, pseudoElement: 0 }));
  var wa = da(
    E({}, fa, {
      clipboardData: function (e) {
        return `clipboardData` in e ? e.clipboardData : window.clipboardData;
      },
    }),
  );
  var Ta = da(E({}, fa, { data: 0 }));
  var Ea = {
    Esc: `Escape`,
    Spacebar: ` `,
    Left: `ArrowLeft`,
    Up: `ArrowUp`,
    Right: `ArrowRight`,
    Down: `ArrowDown`,
    Del: `Delete`,
    Win: `OS`,
    Menu: `ContextMenu`,
    Apps: `ContextMenu`,
    Scroll: `ScrollLock`,
    MozPrintableKey: `Unidentified`,
  };
  var eo = {
    8: `Backspace`,
    9: `Tab`,
    12: `Clear`,
    13: `Enter`,
    16: `Shift`,
    17: `Control`,
    18: `Alt`,
    19: `Pause`,
    20: `CapsLock`,
    27: `Escape`,
    32: ` `,
    33: `PageUp`,
    34: `PageDown`,
    35: `End`,
    36: `Home`,
    37: `ArrowLeft`,
    38: `ArrowUp`,
    39: `ArrowRight`,
    40: `ArrowDown`,
    45: `Insert`,
    46: `Delete`,
    112: `F1`,
    113: `F2`,
    114: `F3`,
    115: `F4`,
    116: `F5`,
    117: `F6`,
    118: `F7`,
    119: `F8`,
    120: `F9`,
    121: `F10`,
    122: `F11`,
    123: `F12`,
    144: `NumLock`,
    145: `ScrollLock`,
    224: `Meta`,
  };
  var to = { Alt: `altKey`, Control: `ctrlKey`, Meta: `metaKey`, Shift: `shiftKey` };
  function no(e) {
    var t = this.nativeEvent;
    return t.getModifierState ? t.getModifierState(e) : (e = to[e]) ? !!t[e] : !1;
  }
  function ro() {
    return no;
  }
  var io = da(
    E({}, ma, {
      key: function (e) {
        if (e.key) {
          var t = Ea[e.key] || e.key;
          if (t !== `Unidentified`) {
            return t;
          }
        }
        return e.type === `keypress`
          ? (e = ca(e)) === 13
            ? `Enter`
            : String.fromCharCode(e)
          : e.type === `keydown` || e.type === `keyup`
            ? eo[e.keyCode] || `Unidentified`
            : ``;
      },
      code: 0,
      location: 0,
      ctrlKey: 0,
      shiftKey: 0,
      altKey: 0,
      metaKey: 0,
      repeat: 0,
      locale: 0,
      getModifierState: ro,
      charCode: function (e) {
        return e.type === `keypress` ? ca(e) : 0;
      },
      keyCode: function (e) {
        return e.type === `keydown` || e.type === `keyup` ? e.keyCode : 0;
      },
      which: function (e) {
        return e.type === `keypress`
          ? ca(e)
          : e.type === `keydown` || e.type === `keyup`
            ? e.keyCode
            : 0;
      },
    }),
  );
  var ao = da(
    E({}, ya, {
      pointerId: 0,
      width: 0,
      height: 0,
      pressure: 0,
      tangentialPressure: 0,
      tiltX: 0,
      tiltY: 0,
      twist: 0,
      pointerType: 0,
      isPrimary: 0,
    }),
  );
  var oo = da(E({}, fa, { submitter: 0 }));
  var so = da(
    E({}, ma, {
      touches: 0,
      targetTouches: 0,
      changedTouches: 0,
      altKey: 0,
      metaKey: 0,
      ctrlKey: 0,
      shiftKey: 0,
      getModifierState: ro,
    }),
  );
  var co = da(E({}, fa, { propertyName: 0, elapsedTime: 0, pseudoElement: 0 }));
  var lo = da(
    E({}, ya, {
      deltaX: function (e) {
        return `deltaX` in e ? e.deltaX : `wheelDeltaX` in e ? -e.wheelDeltaX : 0;
      },
      deltaY: function (e) {
        return `deltaY` in e
          ? e.deltaY
          : `wheelDeltaY` in e
            ? -e.wheelDeltaY
            : `wheelDelta` in e
              ? -e.wheelDelta
              : 0;
      },
      deltaZ: 0,
      deltaMode: 0,
    }),
  );
  var uo = da(E({}, fa, { newState: 0, oldState: 0, source: 0 }));
  var fo = [9, 13, 27, 32];
  var po = ta && `CompositionEvent` in window;
  var mo = null;
  ta && `documentMode` in document && (mo = document.documentMode);
  var ho = ta && `TextEvent` in window && !mo;
  var go = ta && (!po || (mo && 8 < mo && 11 >= mo));
  var _o = ` `;
  var vo = !1;
  function yo(e, t) {
    switch (e) {
      case `keyup`:
        return fo.indexOf(t.keyCode) !== -1;
      case `keydown`:
        return t.keyCode !== 229;
      case `keypress`:
      case `mousedown`:
      case `focusout`:
        return !0;
      default:
        return !1;
    }
  }
  function bo(e) {
    return typeof (e = e.detail) == `object` && `data` in e ? e.data : null;
  }
  var xo = !1;
  function So(e, t) {
    switch (e) {
      case `compositionend`:
        return bo(t);
      case `keypress`:
        return t.which === 32 ? ((vo = !0), _o) : null;
      case `textInput`:
        return (e = t.data) === _o && vo ? null : e;
      default:
        return null;
    }
  }
  function Co(e, t) {
    if (xo) {
      return e === `compositionend` || (!po && yo(e, t))
        ? ((e = sa()), (oa = aa = ia = null), (xo = !1), e)
        : null;
    }
    switch (e) {
      case `paste`:
        return null;
      case `keypress`:
        if (!(t.ctrlKey || t.altKey || t.metaKey) || (t.ctrlKey && t.altKey)) {
          if (t.char && 1 < t.char.length) {
            return t.char;
          }
          if (t.which) {
            return String.fromCharCode(t.which);
          }
        }
        return null;
      case `compositionend`:
        return go && t.locale !== `ko` ? null : t.data;
      default:
        return null;
    }
  }
  var wo = {
    color: !0,
    date: !0,
    datetime: !0,
    'datetime-local': !0,
    email: !0,
    month: !0,
    number: !0,
    password: !0,
    range: !0,
    search: !0,
    tel: !0,
    text: !0,
    time: !0,
    url: !0,
    week: !0,
  };
  function To(e) {
    var t = e && e.nodeName && e.nodeName.toLowerCase();
    return t === `input` ? !!wo[e.type] : t === `textarea`;
  }
  function Eo(e, t, n, r) {
    Si ? (Ci ? Ci.push(r) : (Ci = [r])) : (Si = r),
      (t = y6(t, `onChange`)),
      0 < t.length &&
        ((n = new pa(`onChange`, `change`, null, n, r)), e.push({ event: n, listeners: t }));
  }
  var es = null;
  var ts = null;
  function ns(e) {
    f6(e, 0);
  }
  function rs(e) {
    if (ni(lr(e))) {
      return e;
    }
  }
  function is(e, t) {
    if (e === `change`) {
      return t;
    }
  }
  var as = !1;
  if (ta) {
    var os;
    if (ta) {
      var ss = `oninput` in document;
      if (!ss) {
        var cs = document.createElement(`div`);
        cs.setAttribute(`oninput`, `return;`), (ss = typeof cs.oninput == `function`);
      }
      os = ss;
    } else {
      os = !1;
    }
    as = os && (!document.documentMode || 9 < document.documentMode);
  }
  function ls() {
    es && (es.detachEvent(`onpropertychange`, us), (ts = es = null));
  }
  function us(e) {
    if (e.propertyName === `value` && rs(ts)) {
      var t = [];
      Eo(t, ts, e, xi(e)), Ei(ns, t);
    }
  }
  function ds(e, t, n) {
    e === `focusin`
      ? (ls(), (es = t), (ts = n), es.attachEvent(`onpropertychange`, us))
      : e === `focusout` && ls();
  }
  function fs(e) {
    if (e === `selectionchange` || e === `keyup` || e === `keydown`) {
      return rs(ts);
    }
  }
  function ps(e, t) {
    if (e === `click`) {
      return rs(t);
    }
  }
  function ms(e, t) {
    if (e === `input` || e === `change`) {
      return rs(t);
    }
  }
  var hs =
    typeof Object.is == `function`
      ? Object.is
      : function (e, t) {
          return (e === t && (e !== 0 || 1 / e == 1 / t)) || (e !== e && t !== t);
        };
  function L(e, t) {
    if (hs(e, t)) {
      return !0;
    }
    if (typeof e != `object` || !e || typeof t != `object` || !t) {
      return !1;
    }
    var n = Object.keys(e);
    var r = Object.keys(t);
    if (n.length !== r.length) {
      return !1;
    }
    for (r = 0; r < n.length; r++) {
      var i = n[r];
      if (!pt.call(t, i) || !hs(e[i], t[i])) {
        return !1;
      }
    }
    return !0;
  }
  function gs(e) {
    if ((e ||= typeof document < `u` ? document : void 0) === void 0) {
      return null;
    }
    try {
      return e.activeElement || e.body;
    } catch {
      return e.body;
    }
  }
  function _s(e) {
    for (; e && e.firstChild; ) {
      e = e.firstChild;
    }
    return e;
  }
  function vs(e, t) {
    var n = _s(e);
    e = 0;
    for (var r; n; ) {
      if (n.nodeType === 3) {
        if (((r = e + n.textContent.length), e <= t && r >= t)) {
          return { node: n, offset: t - e };
        }
        e = r;
      }
      e: {
        for (; n; ) {
          if (n.nextSibling) {
            n = n.nextSibling;
            break e;
          }
          n = n.parentNode;
        }
        n = void 0;
      }
      n = _s(n);
    }
  }
  function ys(e, t) {
    return e && t
      ? e === t
        ? !0
        : e && e.nodeType === 3
          ? !1
          : t && t.nodeType === 3
            ? ys(e, t.parentNode)
            : `contains` in e
              ? e.contains(t)
              : e.compareDocumentPosition
                ? !!(e.compareDocumentPosition(t) & 16)
                : !1
      : !1;
  }
  function bs(e) {
    e =
      e != null && e.ownerDocument != null && e.ownerDocument.defaultView != null
        ? e.ownerDocument.defaultView
        : window;
    for (var t = gs(e.document); t instanceof e.HTMLIFrameElement; ) {
      try {
        var n = typeof t.contentWindow.location.href == `string`;
      } catch {
        n = !1;
      }
      if (n) {
        e = t.contentWindow;
      } else {
        break;
      }
      t = gs(e.document);
    }
    return t;
  }
  function xs(e) {
    var t = e && e.nodeName && e.nodeName.toLowerCase();
    return (
      t &&
      ((t === `input` &&
        (e.type === `text` ||
          e.type === `search` ||
          e.type === `tel` ||
          e.type === `url` ||
          e.type === `password`)) ||
        t === `textarea` ||
        e.contentEditable === `true`)
    );
  }
  var Ss = ta && `documentMode` in document && 11 >= document.documentMode;
  var Cs = null;
  var ws = null;
  var Ts = null;
  var Es = !1;
  function ec(e, t, n) {
    var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
    Es ||
      Cs == null ||
      Cs !== gs(r) ||
      ((r = Cs),
      `selectionStart` in r && xs(r)
        ? (r = { start: r.selectionStart, end: r.selectionEnd })
        : ((r = ((r.ownerDocument && r.ownerDocument.defaultView) || window).getSelection()),
          (r = {
            anchorNode: r.anchorNode,
            anchorOffset: r.anchorOffset,
            focusNode: r.focusNode,
            focusOffset: r.focusOffset,
          })),
      (Ts && L(Ts, r)) ||
        ((Ts = r),
        (r = y6(ws, `onSelect`)),
        0 < r.length &&
          ((t = new pa(`onSelect`, `select`, null, t, n)),
          e.push({ event: t, listeners: r }),
          (t.target = Cs))));
  }
  function tc(e, t) {
    var n = {};
    return (
      (n[e.toLowerCase()] = t.toLowerCase()),
      (n[`Webkit` + e] = `webkit` + t),
      (n[`Moz` + e] = `moz` + t),
      n
    );
  }
  var nc = {
    animationend: tc(`Animation`, `AnimationEnd`),
    animationiteration: tc(`Animation`, `AnimationIteration`),
    animationstart: tc(`Animation`, `AnimationStart`),
    transitionrun: tc(`Transition`, `TransitionRun`),
    transitionstart: tc(`Transition`, `TransitionStart`),
    transitioncancel: tc(`Transition`, `TransitionCancel`),
    transitionend: tc(`Transition`, `TransitionEnd`),
  };
  var rc = {};
  var ic = {};
  ta &&
    ((ic = document.createElement(`div`).style),
    `AnimationEvent` in window ||
      (delete nc.animationend.animation,
      delete nc.animationiteration.animation,
      delete nc.animationstart.animation),
    `TransitionEvent` in window || delete nc.transitionend.transition);
  function ac(e) {
    if (rc[e]) {
      return rc[e];
    }
    if (!nc[e]) {
      return e;
    }
    var t = nc[e];
    var n;
    for (n in t) {
      if (t.hasOwnProperty(n) && n in ic) {
        return (rc[e] = t[n]);
      }
    }
    return e;
  }
  var oc = ac(`animationend`);
  var sc = ac(`animationiteration`);
  var cc = ac(`animationstart`);
  var lc = ac(`transitionrun`);
  var uc = ac(`transitionstart`);
  var dc = ac(`transitioncancel`);
  var fc = ac(`transitionend`);
  var pc = new Map();
  var mc =
    `abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel`.split(
      ` `,
    );
  mc.push(`scrollEnd`);
  function hc(e, t) {
    pc.set(e, t), hr(t, [e]);
  }
  var gc = 0;
  function _c(e, t) {
    if (e.name != null && e.name !== `auto`) {
      return e.name;
    }
    if (t.autoName !== null) {
      return t.autoName;
    }
    e = b2.identifierPrefix;
    var n = gc++;
    return ((e = `_` + e + `t_` + n.toString(32) + `_`), (t.autoName = e));
  }
  function vc(e) {
    if (e == null || typeof e == `string`) {
      return e;
    }
    var t = null;
    var n = t4;
    if (n !== null) {
      for (var r = 0; r < n.length; r++) {
        var i = e[n[r]];
        if (i != null) {
          if (i === `none`) {
            return `none`;
          }
          t = t == null ? i : t + (` ` + i);
        }
      }
    }
    return t ?? e.default;
  }
  function yc(e, t) {
    return ((e = vc(e)), (t = vc(t)) == null ? (e === `auto` ? null : e) : t === `auto` ? null : t);
  }
  var bc =
    typeof reportError == `function`
      ? reportError
      : function (e) {
          if (typeof window == `object` && typeof window.ErrorEvent == `function`) {
            var t = new window.ErrorEvent(`error`, {
              bubbles: !0,
              cancelable: !0,
              message:
                typeof e == `object` && e && typeof e.message == `string`
                  ? String(e.message)
                  : String(e),
              error: e,
            });
            if (!window.dispatchEvent(t)) {
              return;
            }
          } else if (typeof process == `object` && typeof process.emit == `function`) {
            process.emit(`uncaughtException`, e);
            return;
          }
          console.error(e);
        };
  var xc = [];
  var Sc = 0;
  var Cc = 0;
  function wc() {
    for (var e = Sc, t = (Cc = Sc = 0); t < e; ) {
      var n = xc[t];
      xc[t++] = null;
      var r = xc[t];
      xc[t++] = null;
      var i = xc[t];
      xc[t++] = null;
      var a = xc[t];
      if (((xc[t++] = null), r !== null && i !== null)) {
        var o = r.pending;
        o === null ? (i.next = i) : ((i.next = o.next), (o.next = i)), (r.pending = i);
      }
      a !== 0 && tl(n, i, a);
    }
  }
  function Tc(e, t, n, r) {
    (xc[Sc++] = e),
      (xc[Sc++] = t),
      (xc[Sc++] = n),
      (xc[Sc++] = r),
      (Cc |= r),
      (e.lanes |= r),
      (e = e.alternate) !== null && (e.lanes |= r);
  }
  function Ec(e, t, n, r) {
    return (Tc(e, t, n, r), nl(e));
  }
  function el(e, t) {
    return (Tc(e, null, null, t), nl(e));
  }
  function tl(e, t, n) {
    e.lanes |= n;
    var r = e.alternate;
    r !== null && (r.lanes |= n);
    for (var i = !1, a = e.return; a !== null; ) {
      (a.childLanes |= n),
        (r = a.alternate) !== null && (r.childLanes |= n),
        a.tag === 22 && ((e = a.stateNode) === null || e._visibility & 1 || (i = !0)),
        (e = a),
        (a = a.return);
    }
    return e.tag === 3
      ? ((a = e.stateNode),
        i &&
          t !== null &&
          ((i = 31 - tn(n)),
          (e = a.hiddenUpdates),
          (r = e[i]) === null ? (e[i] = [t]) : r.push(t),
          (t.lane = n | 536870912)),
        a)
      : null;
  }
  function nl(e) {
    if (50 < n4) {
      throw ((n4 = 0), (r4 = null), Error(a(185)));
    }
    for (var t = e.return; t !== null; ) {
      (e = t), (t = e.return);
    }
    return e.tag === 3 ? e.stateNode : null;
  }
  var rl = {};
  function il(e, t, n, r) {
    (this.tag = e),
      (this.key = n),
      (this.sibling =
        this.child =
        this.return =
        this.stateNode =
        this.type =
        this.elementType =
          null),
      (this.index = 0),
      (this.refCleanup = this.ref = null),
      (this.pendingProps = t),
      (this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null),
      (this.mode = r),
      (this.subtreeFlags = this.flags = 0),
      (this.deletions = null),
      (this.childLanes = this.lanes = 0),
      (this.alternate = null);
  }
  function al(e, t, n, r) {
    return new il(e, t, n, r);
  }
  function ol(e) {
    return !(!(e = e.prototype) || !e.isReactComponent);
  }
  function sl(e, t) {
    var n = e.alternate;
    return (
      n === null
        ? ((n = al(e.tag, t, e.key, e.mode)),
          (n.elementType = e.elementType),
          (n.type = e.type),
          (n.stateNode = e.stateNode),
          (n.alternate = e),
          (e.alternate = n))
        : ((n.pendingProps = t),
          (n.type = e.type),
          (n.flags = 0),
          (n.subtreeFlags = 0),
          (n.deletions = null)),
      (n.flags = e.flags & 0x47f00000),
      (n.childLanes = e.childLanes),
      (n.lanes = e.lanes),
      (n.child = e.child),
      (n.memoizedProps = e.memoizedProps),
      (n.memoizedState = e.memoizedState),
      (n.updateQueue = e.updateQueue),
      (t = e.dependencies),
      (n.dependencies = t === null ? null : { lanes: t.lanes, firstContext: t.firstContext }),
      (n.sibling = e.sibling),
      (n.index = e.index),
      (n.ref = e.ref),
      (n.refCleanup = e.refCleanup),
      n
    );
  }
  function cl(e, t) {
    e.flags &= 0x47f00002;
    var n = e.alternate;
    return (
      n === null
        ? ((e.childLanes = 0),
          (e.lanes = t),
          (e.child = null),
          (e.subtreeFlags = 0),
          (e.memoizedProps = null),
          (e.memoizedState = null),
          (e.updateQueue = null),
          (e.dependencies = null),
          (e.stateNode = null))
        : ((e.childLanes = n.childLanes),
          (e.lanes = n.lanes),
          (e.child = n.child),
          (e.subtreeFlags = 0),
          (e.deletions = null),
          (e.memoizedProps = n.memoizedProps),
          (e.memoizedState = n.memoizedState),
          (e.updateQueue = n.updateQueue),
          (e.type = n.type),
          (t = n.dependencies),
          (e.dependencies = t === null ? null : { lanes: t.lanes, firstContext: t.firstContext })),
      e
    );
  }
  function ll(e, t, n, r, i, o) {
    var s = 0;
    if (typeof (r = e) == `function`) {
      ol(r) && (s = 1);
    } else if (typeof r == `string`) {
      s = c5(e, n, Ee.current) ? 26 : e === `html` || e === `head` || e === `body` ? 27 : 5;
    } else {
      e: switch (r) {
        case ue:
          return ((e = al(31, n, t, i)), (e.elementType = ue), (e.lanes = o), e);
        case te:
          return ul(n.children, i, o, t);
        case ne:
          (s = 8), (i |= 24);
          break;
        case re:
          return ((e = al(12, n, t, i | 2)), (e.elementType = re), (e.lanes = o), e);
        case k:
          return ((e = al(13, n, t, i)), (e.elementType = k), (e.lanes = o), e);
        case se:
          return ((e = al(19, n, t, i)), (e.elementType = se), (e.lanes = o), e);
        case de:
        case pe:
          return (
            (e = i | 32),
            (e = al(30, n, t, e)),
            (e.elementType = pe),
            (e.lanes = o),
            (e.stateNode = { autoName: null, paired: null, clones: null, ref: null }),
            e
          );
        default:
          if (typeof r == `object` && r) {
            switch (r.$$typeof) {
              case ae:
                s = 10;
                break e;
              case ie:
                s = 9;
                break e;
              case oe:
                s = 11;
                break e;
              case ce:
                s = 14;
                break e;
              case le:
                (s = 16), (r = null);
                break e;
            }
          }
          (s = 29), (n = Error(a(130, e === null ? `null` : typeof e, ``))), (r = null);
      }
    }
    return ((t = al(s, n, t, i)), (t.elementType = e), (t.type = r), (t.lanes = o), t);
  }
  function ul(e, t, n, r) {
    return ((e = al(7, e, r, t)), (e.lanes = n), e);
  }
  function dl(e, t, n) {
    return ((e = al(6, e, null, t)), (e.lanes = n), e);
  }
  function fl(e) {
    var t = al(18, null, null, 0);
    return ((t.stateNode = e), t);
  }
  function pl(e, t, n) {
    return (
      (t = al(4, e.children === null ? [] : e.children, e.key, t)),
      (t.lanes = n),
      (t.stateNode = {
        containerInfo: e.containerInfo,
        pendingChildren: null,
        implementation: e.implementation,
      }),
      t
    );
  }
  var ml = new WeakMap();
  function hl(e, t) {
    if (typeof e == `object` && e) {
      var n = ml.get(e);
      return n === void 0 ? ((t = { value: e, source: t, stack: ft(t) }), ml.set(e, t), t) : n;
    }
    return { value: e, source: t, stack: ft(t) };
  }
  var gl = [];
  var _l = 0;
  var vl = null;
  var yl = 0;
  var bl = [];
  var xl = 0;
  var Sl = null;
  var Cl = 1;
  var wl = ``;
  function Tl(e, t) {
    (gl[_l++] = yl), (gl[_l++] = vl), (vl = e), (yl = t);
  }
  function El(e, t, n) {
    (bl[xl++] = Cl), (bl[xl++] = wl), (bl[xl++] = Sl), (Sl = e);
    var r = Cl;
    e = wl;
    var i = 32 - tn(r) - 1;
    (r &= ~(1 << i)), (n += 1);
    var a = 32 - tn(t) + i;
    if (30 < a) {
      var o = i - (i % 5);
      (a = (r & ((1 << o) - 1)).toString(32)),
        (r >>= o),
        (i -= o),
        (Cl = (1 << (32 - tn(t) + i)) | (n << i) | r),
        (wl = a + e);
    } else {
      (Cl = (1 << a) | (n << i) | r), (wl = e);
    }
  }
  function eu(e) {
    e.return !== null && (Tl(e, 1), El(e, 1, 0));
  }
  function tu(e) {
    for (; e === vl; ) {
      (vl = gl[--_l]), (gl[_l] = null), (yl = gl[--_l]), (gl[_l] = null);
    }
    for (; e === Sl; ) {
      (Sl = bl[--xl]),
        (bl[xl] = null),
        (wl = bl[--xl]),
        (bl[xl] = null),
        (Cl = bl[--xl]),
        (bl[xl] = null);
    }
  }
  function nu(e, t) {
    (bl[xl++] = Cl), (bl[xl++] = wl), (bl[xl++] = Sl), (Cl = t.id), (wl = t.overflow), (Sl = e);
  }
  var ru = null;
  var iu = null;
  var R = !1;
  var au = null;
  var ou = !1;
  var su = Error(a(519));
  function cu(e) {
    throw (
      mu(
        hl(
          Error(
            a(
              418,
              1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? `text` : `HTML`,
              ``,
            ),
          ),
          e,
        ),
      ),
      su
    );
  }
  function lu(e) {
    var t = e.stateNode;
    var n = e.type;
    var r = e.memoizedProps;
    switch (((t[wn] = e), (t[Tn] = r), n)) {
      case `dialog`:
        J(`cancel`, t), J(`close`, t);
        break;
      case `iframe`:
      case `object`:
      case `embed`:
        J(`load`, t);
        break;
      case `video`:
      case `audio`:
        for (n = 0; n < u6.length; n++) {
          J(u6[n], t);
        }
        break;
      case `source`:
        J(`error`, t);
        break;
      case `img`:
      case `image`:
      case `link`:
        J(`error`, t), J(`load`, t);
        break;
      case `details`:
        J(`toggle`, t);
        break;
      case `input`:
        J(`invalid`, t),
          oi(t, r.value, r.defaultValue, r.checked, r.defaultChecked, r.type, r.name, !0);
        break;
      case `select`:
        J(`invalid`, t);
        break;
      case `textarea`:
        J(`invalid`, t), ui(t, r.value, r.defaultValue, r.children);
    }
    (typeof (n = r.children) != `string` && typeof n != `number` && typeof n != `bigint`) ||
    t.textContent === `` + n ||
    !0 === r.suppressHydrationWarning ||
    T6(t.textContent, n)
      ? (r.popover != null && (J(`beforetoggle`, t), J(`toggle`, t)),
        r.onScroll != null && J(`scroll`, t),
        r.onScrollEnd != null && J(`scrollend`, t),
        r.onClick != null && (t.onclick = yi),
        (t = !0))
      : (t = !1),
      t || cu(e, !0);
  }
  function uu(e) {
    for (ru = e.return; ru; ) {
      switch (ru.tag) {
        case 5:
        case 31:
        case 13:
          ou = !1;
          return;
        case 27:
        case 3:
          ou = !0;
          return;
        default:
          ru = ru.return;
      }
    }
  }
  function du(e) {
    if (e !== ru) {
      return !1;
    }
    if (!R) {
      return (uu(e), (R = !0), !1);
    }
    var t = e.tag;
    var n;
    if (
      ((n = t !== 3 && t !== 27) &&
        ((n = t === 5) &&
          ((n = e.type), (n = n === `form` || n === `button` || fb(e.type, e.memoizedProps))),
        (n = !n)),
      n && iu && cu(e),
      uu(e),
      t === 13)
    ) {
      if (((e = e.memoizedState), !(e = e === null ? null : e.dehydrated))) {
        throw Error(a(317));
      }
      iu = lx(e);
    } else if (t === 31) {
      if (((e = e.memoizedState), !(e = e === null ? null : e.dehydrated))) {
        throw Error(a(317));
      }
      iu = lx(e);
    } else {
      t === 27
        ? ((t = iu), bb(e.type) ? ((e = cx), (cx = null), (iu = e)) : (iu = t))
        : (iu = ru ? sx(e.stateNode.nextSibling) : null);
    }
    return !0;
  }
  function fu() {
    (iu = ru = null), (R = !1);
  }
  function pu() {
    var e = au;
    return (e !== null && (f2 === null ? (f2 = e) : f2.push.apply(f2, e), (au = null)), e);
  }
  function mu(e) {
    au === null ? (au = [e]) : au.push(e);
  }
  var hu = Ce(null);
  var gu = null;
  var _u = null;
  function vu(e, t, n) {
    Te(hu, t._currentValue), (t._currentValue = n);
  }
  function yu(e) {
    (e._currentValue = hu.current), we(hu);
  }
  function bu(e, t, n) {
    for (; e !== null; ) {
      var r = e.alternate;
      if (
        ((e.childLanes & t) === t
          ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t)
          : ((e.childLanes |= t), r !== null && (r.childLanes |= t)),
        e === n)
      ) {
        break;
      }
      e = e.return;
    }
  }
  function xu(e, t, n, r) {
    var i = e.child;
    for (i !== null && (i.return = e); i !== null; ) {
      var o = i.dependencies;
      if (o !== null) {
        var s = i.child;
        o = o.firstContext;
        e: for (; o !== null; ) {
          var c = o;
          o = i;
          for (var l = 0; l < t.length; l++) {
            if (c.context === t[l]) {
              (o.lanes |= n),
                (c = o.alternate) !== null && (c.lanes |= n),
                bu(o.return, n, e),
                r || (s = null);
              break e;
            }
          }
          o = c.next;
        }
      } else if (i.tag === 18) {
        if ((s = i.return) === null) {
          throw Error(a(341));
        }
        (s.lanes |= n), (o = s.alternate) !== null && (o.lanes |= n), bu(s, n, e), (s = null);
      } else {
        i.tag === 13 && i.memoizedState !== null && i.memoizedState.dehydrated === null
          ? ((i.lanes |= n),
            (s = i.alternate) !== null && (s.lanes |= n),
            bu(i.return, n, e),
            (s = i.child),
            (s = s === null ? null : s.sibling))
          : (s = i.child);
      }
      if (s !== null) {
        s.return = i;
      } else {
        for (s = i; s !== null; ) {
          if (s === e) {
            s = null;
            break;
          }
          if ((i = s.sibling) !== null) {
            (i.return = s.return), (s = i);
            break;
          }
          s = s.return;
        }
      }
      i = s;
    }
  }
  function Su(e, t, n, r) {
    e = null;
    for (var i = t, o = !1; i !== null; ) {
      if (!o) {
        if (i.flags & 524288) {
          o = !0;
        } else if (i.flags & 262144) {
          break;
        }
      }
      if (i.tag === 10) {
        var s = i.alternate;
        if (s === null) {
          throw Error(a(387));
        }
        if ((s = s.memoizedProps) !== null) {
          var c = i.type;
          hs(i.pendingProps.value, s.value) || (e === null ? (e = [c]) : e.push(c));
        }
      } else if (i === M.current) {
        if ((s = i.alternate) === null) {
          throw Error(a(387));
        }
        s.memoizedState.memoizedState !== i.memoizedState.memoizedState &&
          (e === null ? (e = [x5]) : e.push(x5));
      }
      i = i.return;
    }
    return (e !== null && xu(t, e, n, r), (t.flags |= 262144), e !== null);
  }
  function Cu(e) {
    for (e = e.firstContext; e !== null; ) {
      if (!hs(e.context._currentValue, e.memoizedValue)) {
        return !0;
      }
      e = e.next;
    }
    return !1;
  }
  function wu(e) {
    (gu = e), (_u = null), (e = e.dependencies) !== null && (e.firstContext = null);
  }
  function Tu(e) {
    return ed(gu, e);
  }
  function Eu(e, t) {
    return (gu === null && wu(e), ed(e, t));
  }
  function ed(e, t) {
    var n = t._currentValue;
    if (((t = { context: t, memoizedValue: n, next: null }), _u === null)) {
      if (e === null) {
        throw Error(a(308));
      }
      (_u = t), (e.dependencies = { lanes: 0, firstContext: t }), (e.flags |= 524288);
    } else {
      _u = _u.next = t;
    }
    return n;
  }
  var td =
    typeof AbortController < `u`
      ? AbortController
      : function () {
          var e = [];
          var t = (this.signal = {
            aborted: !1,
            addEventListener: function (t, n) {
              e.push(n);
            },
          });
          this.abort = function () {
            (t.aborted = !0),
              e.forEach(function (e) {
                return e();
              });
          };
        };
  var nd = t.unstable_scheduleCallback;
  var z = t.unstable_NormalPriority;
  var rd = {
    $$typeof: ae,
    Consumer: null,
    Provider: null,
    _currentValue: null,
    _currentValue2: null,
    _threadCount: 0,
  };
  function id() {
    return { controller: new td(), data: new Map(), refCount: 0 };
  }
  function ad(e) {
    e.refCount--,
      e.refCount === 0 &&
        nd(z, function () {
          e.controller.abort();
        });
  }
  function od(e, t) {
    if (e.pendingLanes & 4194048) {
      var n = e.transitionTypes;
      for (n === null && (n = e.transitionTypes = []), e = 0; e < t.length; e++) {
        var r = t[e];
        n.indexOf(r) === -1 && n.push(r);
      }
    }
  }
  var sd = null;
  var cd = null;
  var ld = 0;
  var ud = 0;
  var dd = null;
  function fd(e, t) {
    if (cd === null) {
      var n = (cd = []);
      (ld = 0),
        (ud = a6()),
        (dd = {
          status: `pending`,
          value: void 0,
          then: function (e) {
            n.push(e);
          },
        });
    }
    return (ld++, t.then(pd, pd), t);
  }
  function pd() {
    if (--ld === 0 && ((sd = null), cd !== null)) {
      dd !== null && (dd.status = `fulfilled`);
      var e = cd;
      (cd = null), (ud = 0), (dd = null);
      for (var t = 0; t < e.length; t++) {
        (0, e[t])();
      }
    }
  }
  function md(e, t) {
    var n = [];
    var r = {
      status: `pending`,
      value: null,
      reason: null,
      then: function (e) {
        n.push(e);
      },
    };
    return (
      e.then(
        function () {
          (r.status = `fulfilled`), (r.value = t);
          for (var e = 0; e < n.length; e++) {
            (0, n[e])(t);
          }
        },
        function (e) {
          for (r.status = `rejected`, r.reason = e, e = 0; e < n.length; e++) {
            (0, n[e])(void 0);
          }
        },
      ),
      r
    );
  }
  var hd = A.S;
  A.S = function (e, t) {
    if (
      ((h2 = _t()),
      typeof t == `object` && t && typeof t.then == `function` && fd(e, t),
      sd !== null)
    ) {
      for (var n = y3; n !== null; ) {
        od(n, sd), (n = n.next);
      }
    }
    if ((n = e.types) !== null) {
      for (var r = y3; r !== null; ) {
        od(r, n), (r = r.next);
      }
      if (ud !== 0) {
        (r = sd) === null && (r = sd = []);
        for (var i = 0; i < n.length; i++) {
          var a = n[i];
          r.indexOf(a) === -1 && r.push(a);
        }
      }
    }
    hd !== null && hd(e, t);
  };
  var gd = Ce(null);
  function _d() {
    var e = gd.current;
    return e === null ? Ey.pooledCache : e;
  }
  function vd(e, t) {
    t === null ? Te(gd, gd.current) : Te(gd, t.pool);
  }
  function yd() {
    var e = _d();
    return e === null ? null : { parent: rd._currentValue, pool: e };
  }
  var bd = Error(a(460));
  var xd = Error(a(474));
  var Sd = Error(a(542));
  var Cd = { then: function () {} };
  function wd(e) {
    return (e = e.status) === `fulfilled` || e === `rejected`;
  }
  function Td(e, t, n) {
    switch (((n = e[n]) === void 0 ? e.push(t) : n !== t && (t.then(yi, yi), (t = n)), t.status)) {
      case `fulfilled`:
        return t.value;
      case `rejected`:
        throw ((e = t.reason), nf(e), e === void 0 && !(`reason` in t) ? Error(a(600)) : e);
      default:
        if (typeof t.status == `string`) {
          t.then(yi, yi);
        } else {
          if ((e = Ey) !== null && 100 < e.shellSuspendCounter) {
            throw Error(a(482));
          }
          (e = t),
            (e.status = `pending`),
            e.then(
              function (e) {
                if (t.status === `pending`) {
                  var n = t;
                  (n.status = `fulfilled`), (n.value = e);
                }
              },
              function (e) {
                if (t.status === `pending`) {
                  var n = t;
                  (n.status = `rejected`), (n.reason = e);
                }
              },
            );
        }
        switch (t.status) {
          case `fulfilled`:
            return t.value;
          case `rejected`:
            throw ((e = t.reason), nf(e), e);
        }
        throw ((ef = t), bd);
    }
  }
  function Ed(e) {
    try {
      return (0, e._init)(e._payload);
    } catch (e) {
      throw typeof e == `object` && e && typeof e.then == `function` ? ((ef = e), bd) : e;
    }
  }
  var ef = null;
  function tf() {
    if (ef === null) {
      throw Error(a(459));
    }
    var e = ef;
    return ((ef = null), e);
  }
  function nf(e) {
    if (e === bd || e === Sd) {
      throw Error(a(483));
    }
  }
  var rf = null;
  var af = 0;
  function of(e) {
    var t = af;
    return ((af += 1), rf === null && (rf = []), Td(rf, e, t));
  }
  function sf(e, t) {
    (t = t.props.ref), (e.ref = t === void 0 ? null : t);
  }
  function cf(e, t) {
    throw t.$$typeof === D
      ? Error(a(525))
      : ((e = Object.prototype.toString.call(t)),
        Error(
          a(
            31,
            e === `[object Object]` ? `object with keys {` + Object.keys(t).join(`, `) + `}` : e,
          ),
        ));
  }
  function lf(e) {
    function t(t, n) {
      if (e) {
        var r = t.deletions;
        r === null ? ((t.deletions = [n]), (t.flags |= 16)) : r.push(n);
      }
    }
    function n(n, r) {
      if (!e) {
        return null;
      }
      for (; r !== null; ) {
        t(n, r), (r = r.sibling);
      }
      return null;
    }
    function r(e) {
      for (var t = new Map(); e !== null; ) {
        e.key === null ? t.set(e.index, e) : t.set(e.key, e), (e = e.sibling);
      }
      return t;
    }
    function i(e, t) {
      return ((e = sl(e, t)), (e.index = 0), (e.sibling = null), e);
    }
    function o(t, n, r) {
      return (
        (t.index = r),
        e
          ? (r = t.alternate) === null
            ? ((t.flags |= 0x8000002), n)
            : (r = r.index) < n
              ? ((t.flags |= 2), n)
              : r
          : ((t.flags |= 1048576), n)
      );
    }
    function s(t) {
      return (e && t.alternate === null && (t.flags |= 0x8000002), t);
    }
    function c(e, t, n, r) {
      return t === null || t.tag !== 6
        ? ((t = dl(n, e.mode, r)), (t.return = e), t)
        : ((t = i(t, n)), (t.return = e), t);
    }
    function l(e, t, n, r) {
      var a = n.type;
      return a === te
        ? ((e = d(e, t, n.props.children, r, n.key)), sf(e, n), e)
        : t !== null &&
            (t.elementType === a ||
              (typeof a == `object` && a && a.$$typeof === le && Ed(a) === t.type))
          ? ((t = i(t, n.props)), sf(t, n), (t.return = e), t)
          : ((t = ll(n.type, n.key, n.props, null, e.mode, r)), sf(t, n), (t.return = e), t);
    }
    function u(e, t, n, r) {
      return t === null ||
        t.tag !== 4 ||
        t.stateNode.containerInfo !== n.containerInfo ||
        t.stateNode.implementation !== n.implementation
        ? ((t = pl(n, e.mode, r)), (t.return = e), t)
        : ((t = i(t, n.children || [])), (t.return = e), t);
    }
    function d(e, t, n, r, a) {
      return t === null || t.tag !== 7
        ? ((t = ul(n, e.mode, r, a)), (t.return = e), t)
        : ((t = i(t, n)), (t.return = e), t);
    }
    function f(e, t, n) {
      if ((typeof t == `string` && t !== ``) || typeof t == `number` || typeof t == `bigint`) {
        return ((t = dl(`` + t, e.mode, n)), (t.return = e), t);
      }
      if (typeof t == `object` && t) {
        switch (t.$$typeof) {
          case O:
            return ((n = ll(t.type, t.key, t.props, null, e.mode, n)), sf(n, t), (n.return = e), n);
          case ee:
            return ((t = pl(t, e.mode, n)), (t.return = e), t);
          case le:
            return ((t = Ed(t)), f(e, t, n));
        }
        if (ye(t) || ge(t)) {
          return ((t = ul(t, e.mode, n, null)), (t.return = e), t);
        }
        if (typeof t.then == `function`) {
          return f(e, of(t), n);
        }
        if (t.$$typeof === ae) {
          return f(e, Eu(e, t), n);
        }
        cf(e, t);
      }
      return null;
    }
    function p(e, t, n, r) {
      var i = t === null ? null : t.key;
      if ((typeof n == `string` && n !== ``) || typeof n == `number` || typeof n == `bigint`) {
        return i === null ? c(e, t, `` + n, r) : null;
      }
      if (typeof n == `object` && n) {
        switch (n.$$typeof) {
          case O:
            return n.key === i ? l(e, t, n, r) : null;
          case ee:
            return n.key === i ? u(e, t, n, r) : null;
          case le:
            return ((n = Ed(n)), p(e, t, n, r));
        }
        if (ye(n) || ge(n)) {
          return i === null ? d(e, t, n, r, null) : null;
        }
        if (typeof n.then == `function`) {
          return p(e, t, of(n), r);
        }
        if (n.$$typeof === ae) {
          return p(e, t, Eu(e, n), r);
        }
        cf(e, n);
      }
      return null;
    }
    function m(e, t, n, r, i) {
      if ((typeof r == `string` && r !== ``) || typeof r == `number` || typeof r == `bigint`) {
        return ((e = e.get(n) || null), c(t, e, `` + r, i));
      }
      if (typeof r == `object` && r) {
        switch (r.$$typeof) {
          case O:
            return ((e = e.get(r.key === null ? n : r.key) || null), l(t, e, r, i));
          case ee:
            return ((e = e.get(r.key === null ? n : r.key) || null), u(t, e, r, i));
          case le:
            return ((r = Ed(r)), m(e, t, n, r, i));
        }
        if (ye(r) || ge(r)) {
          return ((e = e.get(n) || null), d(t, e, r, i, null));
        }
        if (typeof r.then == `function`) {
          return m(e, t, n, of(r), i);
        }
        if (r.$$typeof === ae) {
          return m(e, t, n, Eu(t, r), i);
        }
        cf(t, r);
      }
      return null;
    }
    function h(i, a, s, c) {
      for (var l = null, u = null, d = a, h = (a = 0), g = null; d !== null && h < s.length; h++) {
        d.index > h ? ((g = d), (d = null)) : (g = d.sibling);
        var _ = p(i, d, s[h], c);
        if (_ === null) {
          d === null && (d = g);
          break;
        }
        e && d && _.alternate === null && t(i, d),
          (a = o(_, a, h)),
          u === null ? (l = _) : (u.sibling = _),
          (u = _),
          (d = g);
      }
      if (h === s.length) {
        return (n(i, d), R && Tl(i, h), l);
      }
      if (d === null) {
        for (; h < s.length; h++) {
          (d = f(i, s[h], c)) !== null &&
            ((a = o(d, a, h)), u === null ? (l = d) : (u.sibling = d), (u = d));
        }
        return (R && Tl(i, h), l);
      }
      for (d = r(d); h < s.length; h++) {
        (g = m(d, i, h, s[h], c)) !== null &&
          (e && (_ = g.alternate) !== null && d.delete(_.key === null ? h : _.key),
          (a = o(g, a, h)),
          u === null ? (l = g) : (u.sibling = g),
          (u = g));
      }
      return (
        e &&
          d.forEach(function (e) {
            return t(i, e);
          }),
        R && Tl(i, h),
        l
      );
    }
    function g(i, s, c, l) {
      if (c == null) {
        throw Error(a(151));
      }
      for (
        var u = null, d = null, h = s, g = (s = 0), _ = null, v = c.next();
        h !== null && !v.done;
        g++, v = c.next()
      ) {
        h.index > g ? ((_ = h), (h = null)) : (_ = h.sibling);
        var y = p(i, h, v.value, l);
        if (y === null) {
          h === null && (h = _);
          break;
        }
        e && h && y.alternate === null && t(i, h),
          (s = o(y, s, g)),
          d === null ? (u = y) : (d.sibling = y),
          (d = y),
          (h = _);
      }
      if (v.done) {
        return (n(i, h), R && Tl(i, g), u);
      }
      if (h === null) {
        for (; !v.done; g++, v = c.next()) {
          (v = f(i, v.value, l)) !== null &&
            ((s = o(v, s, g)), d === null ? (u = v) : (d.sibling = v), (d = v));
        }
        return (R && Tl(i, g), u);
      }
      for (h = r(h); !v.done; g++, v = c.next()) {
        (v = m(h, i, g, v.value, l)) !== null &&
          (e && (_ = v.alternate) !== null && h.delete(_.key === null ? g : _.key),
          (s = o(v, s, g)),
          d === null ? (u = v) : (d.sibling = v),
          (d = v));
      }
      return (
        e &&
          h.forEach(function (e) {
            return t(i, e);
          }),
        R && Tl(i, g),
        u
      );
    }
    function _(e, r, o, c) {
      if (
        (typeof o == `object` &&
          o &&
          o.type === te &&
          o.key === null &&
          o.props.ref === void 0 &&
          (o = o.props.children),
        typeof o == `object` && o)
      ) {
        switch (o.$$typeof) {
          case O:
            e: {
              for (var l = o.key; r !== null; ) {
                if (r.key === l) {
                  if ((l = o.type) === te) {
                    if (r.tag === 7) {
                      n(e, r.sibling),
                        (c = i(r, o.props.children)),
                        sf(c, o),
                        (c.return = e),
                        (e = c);
                      break e;
                    }
                  } else if (
                    r.elementType === l ||
                    (typeof l == `object` && l && l.$$typeof === le && Ed(l) === r.type)
                  ) {
                    n(e, r.sibling), (c = i(r, o.props)), sf(c, o), (c.return = e), (e = c);
                    break e;
                  }
                  n(e, r);
                  break;
                }
                t(e, r), (r = r.sibling);
              }
              o.type === te
                ? ((c = ul(o.props.children, e.mode, c, o.key)), sf(c, o), (c.return = e), (e = c))
                : ((c = ll(o.type, o.key, o.props, null, e.mode, c)),
                  sf(c, o),
                  (c.return = e),
                  (e = c));
            }
            return s(e);
          case ee:
            e: {
              for (l = o.key; r !== null; ) {
                if (r.key === l) {
                  if (
                    r.tag === 4 &&
                    r.stateNode.containerInfo === o.containerInfo &&
                    r.stateNode.implementation === o.implementation
                  ) {
                    n(e, r.sibling), (c = i(r, o.children || [])), (c.return = e), (e = c);
                    break e;
                  }
                  n(e, r);
                  break;
                }
                t(e, r), (r = r.sibling);
              }
              (c = pl(o, e.mode, c)), (c.return = e), (e = c);
            }
            return s(e);
          case le:
            return ((o = Ed(o)), _(e, r, o, c));
        }
        if (ye(o)) {
          return h(e, r, o, c);
        }
        if (ge(o)) {
          if (typeof (l = ge(o)) != `function`) {
            throw Error(a(150));
          }
          return ((o = l.call(o)), g(e, r, o, c));
        }
        if (typeof o.then == `function`) {
          return _(e, r, of(o), c);
        }
        if (o.$$typeof === ae) {
          return _(e, r, Eu(e, o), c);
        }
        cf(e, o);
      }
      return (typeof o == `string` && o !== ``) || typeof o == `number` || typeof o == `bigint`
        ? ((o = `` + o),
          r !== null && r.tag === 6
            ? (n(e, r.sibling), (c = i(r, o)), (c.return = e), (e = c))
            : (n(e, r), (c = dl(o, e.mode, c)), (c.return = e), (e = c)),
          s(e))
        : n(e, r);
    }
    return function (e, t, n, r) {
      try {
        af = 0;
        var i = _(e, t, n, r);
        return ((rf = null), i);
      } catch (t) {
        if (t === bd || t === Sd) {
          throw t;
        }
        var a = al(29, t, null, e.mode);
        return ((a.lanes = r), (a.return = e), a);
      }
    };
  }
  var uf = lf(!0);
  var df = lf(!1);
  var ff = !1;
  function pf(e) {
    e.updateQueue = {
      baseState: e.memoizedState,
      firstBaseUpdate: null,
      lastBaseUpdate: null,
      shared: { pending: null, lanes: 0, hiddenCallbacks: null },
      callbacks: null,
    };
  }
  function mf(e, t) {
    (e = e.updateQueue),
      t.updateQueue === e &&
        (t.updateQueue = {
          baseState: e.baseState,
          firstBaseUpdate: e.firstBaseUpdate,
          lastBaseUpdate: e.lastBaseUpdate,
          shared: e.shared,
          callbacks: null,
        });
  }
  function hf(e) {
    return { lane: e, tag: 0, payload: null, callback: null, next: null };
  }
  function gf(e, t, n) {
    var r = e.updateQueue;
    if (r === null) {
      return null;
    }
    if (((r = r.shared), W & 2)) {
      var i = r.pending;
      return (
        i === null ? (t.next = t) : ((t.next = i.next), (i.next = t)),
        (r.pending = t),
        (t = nl(e)),
        tl(e, null, n),
        t
      );
    }
    return (Tc(e, r, t, n), nl(e));
  }
  function _f(e, t, n) {
    if ((t = t.updateQueue) !== null && ((t = t.shared), n & 4194048)) {
      var r = t.lanes;
      (r &= e.pendingLanes), (n |= r), (t.lanes = n), vn(e, n);
    }
  }
  function vf(e, t) {
    var n = e.updateQueue;
    var r = e.alternate;
    if (r !== null && ((r = r.updateQueue), n === r)) {
      var i = null;
      var a = null;
      if ((n = n.firstBaseUpdate) !== null) {
        do {
          var o = { lane: n.lane, tag: n.tag, payload: n.payload, callback: null, next: null };
          a === null ? (i = a = o) : (a = a.next = o), (n = n.next);
        } while (n !== null);
        a === null ? (i = a = t) : (a = a.next = t);
      } else {
        i = a = t;
      }
      (n = {
        baseState: r.baseState,
        firstBaseUpdate: i,
        lastBaseUpdate: a,
        shared: r.shared,
        callbacks: r.callbacks,
      }),
        (e.updateQueue = n);
    } else {
      (e = n.lastBaseUpdate) === null ? (n.firstBaseUpdate = t) : (e.next = t),
        (n.lastBaseUpdate = t);
    }
  }
  var yf = !1;
  function bf() {
    if (yf) {
      var e = dd;
      if (e !== null) {
        throw e;
      }
    }
  }
  function xf(e, t, n, r) {
    yf = !1;
    var i = e.updateQueue;
    ff = !1;
    var a = i.firstBaseUpdate;
    var o = i.lastBaseUpdate;
    var s = i.shared.pending;
    if (s !== null) {
      i.shared.pending = null;
      var c = s;
      var l = c.next;
      (c.next = null), o === null ? (a = l) : (o.next = l), (o = c);
      var u = e.alternate;
      u !== null &&
        ((u = u.updateQueue),
        (s = u.lastBaseUpdate) !== o &&
          (s === null ? (u.firstBaseUpdate = l) : (s.next = l), (u.lastBaseUpdate = c)));
    }
    if (a !== null) {
      var d = i.baseState;
      (o = 0), (u = l = c = null), (s = a);
      do {
        var f = s.lane & -536870913;
        var p = f !== s.lane;
        if (p ? (K & f) === f : (r & f) === f) {
          f !== 0 && f === ud && (yf = !0),
            u !== null &&
              (u = u.next =
                { lane: 0, tag: s.tag, payload: s.payload, callback: null, next: null });
          e: {
            var m = e;
            var h = s;
            f = t;
            var g = n;
            switch (h.tag) {
              case 1:
                if (typeof (m = h.payload) == `function`) {
                  d = m.call(g, d, f);
                  break e;
                }
                d = m;
                break e;
              case 3:
                m.flags = (m.flags & -65537) | 128;
              case 0:
                if (((m = h.payload), (f = typeof m == `function` ? m.call(g, d, f) : m) == null)) {
                  break e;
                }
                d = E({}, d, f);
                break e;
              case 2:
                ff = !0;
            }
          }
          (f = s.callback) !== null &&
            ((e.flags |= 64),
            p && (e.flags |= 8192),
            (p = i.callbacks) === null ? (i.callbacks = [f]) : p.push(f));
        } else {
          (p = { lane: f, tag: s.tag, payload: s.payload, callback: s.callback, next: null }),
            u === null ? ((l = u = p), (c = d)) : (u = u.next = p),
            (o |= f);
        }
        if ((s = s.next) === null) {
          if ((s = i.shared.pending) === null) {
            break;
          }
          (p = s), (s = p.next), (p.next = null), (i.lastBaseUpdate = p), (i.shared.pending = null);
        }
      } while (1);
      u === null && (c = d),
        (i.baseState = c),
        (i.firstBaseUpdate = l),
        (i.lastBaseUpdate = u),
        a === null && (i.shared.lanes = 0),
        (o2 |= o),
        (e.lanes = o),
        (e.memoizedState = d);
    }
  }
  function Sf(e, t) {
    if (typeof e != `function`) {
      throw Error(a(191, e));
    }
    e.call(t);
  }
  function Cf(e, t) {
    var n = e.callbacks;
    if (n !== null) {
      for (e.callbacks = null, e = 0; e < n.length; e++) {
        Sf(n[e], t);
      }
    }
  }
  var wf = Ce(null);
  var Tf = Ce(0);
  function Ef(e, t) {
    (e = i2), Te(Tf, e), Te(wf, t), (i2 = e | t.baseLanes);
  }
  function ep() {
    Te(Tf, i2), Te(wf, wf.current);
  }
  function tp() {
    (i2 = Tf.current), we(wf), we(Tf);
  }
  var np = Ce(null);
  var rp = null;
  function ip(e) {
    var t = e.alternate;
    Te(lp, lp.current & 1),
      Te(np, e),
      rp === null && (t === null || wf.current !== null || t.memoizedState !== null) && (rp = e);
  }
  function ap(e) {
    Te(lp, lp.current), Te(np, e), rp === null && (rp = e);
  }
  function op(e) {
    e.tag === 22 ? (Te(lp, lp.current), Te(np, e), rp === null && (rp = e)) : sp();
  }
  function sp() {
    Te(lp, lp.current), Te(np, np.current);
  }
  function cp(e) {
    we(np), rp === e && (rp = null), we(lp);
  }
  var lp = Ce(0);
  function up(e, t) {
    Te(np, np.current), Te(lp, t);
  }
  function dp(e) {
    we(lp), we(np), rp === e && (rp = null);
  }
  function fp(e) {
    for (var t = e; t !== null; ) {
      if (t.tag === 13) {
        var n = t.memoizedState;
        if (n !== null && ((n = n.dehydrated) === null || ix(n) || ax(n))) {
          return t;
        }
      } else if (t.tag === 19 && t.memoizedProps.revealOrder !== `independent`) {
        if (t.flags & 128) {
          return t;
        }
      } else if (t.child !== null) {
        (t.child.return = t), (t = t.child);
        continue;
      }
      if (t === e) {
        break;
      }
      for (; t.sibling === null; ) {
        if (t.return === null || t.return === e) {
          return null;
        }
        t = t.return;
      }
      (t.sibling.return = t.return), (t = t.sibling);
    }
    return null;
  }
  var pp = 0;
  var B = null;
  var V = null;
  var mp = null;
  var hp = !1;
  var gp = !1;
  var _p = !1;
  var vp = 0;
  var yp = 0;
  var bp = null;
  var xp = 0;
  function Sp() {
    throw Error(a(321));
  }
  function Cp(e, t) {
    if (t === null) {
      return !1;
    }
    for (var n = 0; n < t.length && n < e.length; n++) {
      if (!hs(e[n], t[n])) {
        return !1;
      }
    }
    return !0;
  }
  function wp(e, t, n, r, i, a) {
    return (
      (pp = a),
      (B = t),
      (t.memoizedState = null),
      (t.updateQueue = null),
      (t.lanes = 0),
      (A.H = e === null || e.memoizedState === null ? mg : hg),
      (_p = !1),
      (a = n(r, i)),
      (_p = !1),
      gp && (a = Ep(t, n, r, i)),
      Tp(e),
      a
    );
  }
  function Tp(e) {
    A.H = pg;
    var t = V !== null && V.next !== null;
    if (((pp = 0), (mp = V = B = null), (hp = !1), (yp = 0), (bp = null), t)) {
      throw Error(a(300));
    }
    e === null || a_ || ((e = e.dependencies) !== null && Cu(e) && (a_ = !0));
  }
  function Ep(e, t, n, r) {
    B = e;
    var i = 0;
    do {
      if ((gp && (bp = null), (yp = 0), (gp = !1), 25 <= i)) {
        throw Error(a(301));
      }
      if (((i += 1), (mp = V = null), e.updateQueue != null)) {
        var o = e.updateQueue;
        (o.lastEffect = null),
          (o.events = null),
          (o.stores = null),
          o.memoCache != null && (o.memoCache.index = 0);
      }
      (A.H = gg), (o = t(n, r));
    } while (gp);
    return o;
  }
  function em() {
    var e = A.H;
    var t = e.useState()[0];
    return (
      (t = typeof t.then == `function` ? sm(t) : t),
      (e = e.useState()[0]),
      (V === null ? null : V.memoizedState) !== e && (B.flags |= 1024),
      t
    );
  }
  function tm() {
    var e = vp !== 0;
    return ((vp = 0), e);
  }
  function nm(e, t, n) {
    (t.updateQueue = e.updateQueue), (t.flags &= -2053), (e.lanes &= ~n);
  }
  function rm(e) {
    if (hp) {
      for (e = e.memoizedState; e !== null; ) {
        var t = e.queue;
        t !== null && (t.pending = null), (e = e.next);
      }
      hp = !1;
    }
    (pp = 0), (mp = V = B = null), (gp = !1), (yp = vp = 0), (bp = null);
  }
  function im() {
    var e = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
    return (mp === null ? (B.memoizedState = mp = e) : (mp = mp.next = e), mp);
  }
  function am() {
    if (V === null) {
      var e = B.alternate;
      e = e === null ? null : e.memoizedState;
    } else {
      e = V.next;
    }
    var t = mp === null ? B.memoizedState : mp.next;
    if (t !== null) {
      (mp = t), (V = e);
    } else {
      if (e === null) {
        throw B.alternate === null ? Error(a(467)) : Error(a(310));
      }
      (V = e),
        (e = {
          memoizedState: V.memoizedState,
          baseState: V.baseState,
          baseQueue: V.baseQueue,
          queue: V.queue,
          next: null,
        }),
        mp === null ? (B.memoizedState = mp = e) : (mp = mp.next = e);
    }
    return mp;
  }
  function om() {
    return { lastEffect: null, events: null, stores: null, memoCache: null };
  }
  function sm(e) {
    var t = yp;
    return (
      (yp += 1),
      bp === null && (bp = []),
      (e = Td(bp, e, t)),
      (t = B),
      (mp === null ? t.memoizedState : mp.next) === null &&
        ((t = t.alternate), (A.H = t === null || t.memoizedState === null ? mg : hg)),
      e
    );
  }
  function cm(e) {
    if (typeof e == `object` && e) {
      if (typeof e.then == `function`) {
        return sm(e);
      }
      if (e.$$typeof === me) {
        return;
      }
      if (e.$$typeof === ae) {
        return Tu(e);
      }
    }
    throw Error(a(438, String(e)));
  }
  function lm(e) {
    var t = null;
    var n = B.updateQueue;
    if ((n !== null && (t = n.memoCache), t == null)) {
      var r = B.alternate;
      r !== null &&
        (r = r.updateQueue) !== null &&
        (r = r.memoCache) != null &&
        (t = {
          data: r.data.map(function (e) {
            return e.slice();
          }),
          index: 0,
        });
    }
    if (
      ((t ??= { data: [], index: 0 }),
      n === null && ((n = om()), (B.updateQueue = n)),
      (n.memoCache = t),
      (n = t.data[t.index]) === void 0)
    ) {
      for (n = t.data[t.index] = Array(e), r = 0; r < e; r++) {
        n[r] = fe;
      }
    }
    return (t.index++, n);
  }
  function um(e, t) {
    return typeof t == `function` ? t(e) : t;
  }
  function dm(e) {
    return fm(am(), V, e);
  }
  function fm(e, t, n) {
    var r = e.queue;
    if (r === null) {
      throw Error(a(311));
    }
    r.lastRenderedReducer = n;
    var i = e.baseQueue;
    var o = r.pending;
    if (o !== null) {
      if (i !== null) {
        var s = i.next;
        (i.next = o.next), (o.next = s);
      }
      (t.baseQueue = i = o), (r.pending = null);
    }
    if (((o = e.baseState), i === null)) {
      e.memoizedState = o;
    } else {
      t = i.next;
      var c = (s = null);
      var l = null;
      var u = t;
      var d = !1;
      do {
        var f = u.lane & -536870913;
        if (f === u.lane ? (pp & f) === f : (K & f) === f) {
          var p = u.revertLane;
          if (p === 0) {
            l !== null &&
              (l = l.next =
                {
                  lane: 0,
                  revertLane: 0,
                  gesture: null,
                  action: u.action,
                  hasEagerState: u.hasEagerState,
                  eagerState: u.eagerState,
                  next: null,
                }),
              f === ud && (d = !0);
          } else if ((pp & p) === p) {
            (u = u.next), p === ud && (d = !0);
            continue;
          } else {
            (f = {
              lane: 0,
              revertLane: u.revertLane,
              gesture: null,
              action: u.action,
              hasEagerState: u.hasEagerState,
              eagerState: u.eagerState,
              next: null,
            }),
              l === null ? ((c = l = f), (s = o)) : (l = l.next = f),
              (B.lanes |= p),
              (o2 |= p);
          }
          (f = u.action), _p && n(o, f), (o = u.hasEagerState ? u.eagerState : n(o, f));
        } else {
          (p = {
            lane: f,
            revertLane: u.revertLane,
            gesture: u.gesture,
            action: u.action,
            hasEagerState: u.hasEagerState,
            eagerState: u.eagerState,
            next: null,
          }),
            l === null ? ((c = l = p), (s = o)) : (l = l.next = p),
            (B.lanes |= f),
            (o2 |= f);
        }
        u = u.next;
      } while (u !== null && u !== t);
      if (
        (l === null ? (s = o) : (l.next = c),
        !hs(o, e.memoizedState) && ((a_ = !0), d && (n = dd) !== null))
      ) {
        throw n;
      }
      (e.memoizedState = o), (e.baseState = s), (e.baseQueue = l), (r.lastRenderedState = o);
    }
    return (i === null && (r.lanes = 0), [e.memoizedState, r.dispatch]);
  }
  function pm(e) {
    var t = am();
    var n = t.queue;
    if (n === null) {
      throw Error(a(311));
    }
    n.lastRenderedReducer = e;
    var r = n.dispatch;
    var i = n.pending;
    var o = t.memoizedState;
    if (i !== null) {
      n.pending = null;
      var s = (i = i.next);
      do {
        (o = e(o, s.action)), (s = s.next);
      } while (s !== i);
      hs(o, t.memoizedState) || (a_ = !0),
        (t.memoizedState = o),
        t.baseQueue === null && (t.baseState = o),
        (n.lastRenderedState = o);
    }
    return [o, r];
  }
  function mm(e, t, n) {
    var r = B;
    var i = am();
    var o = R;
    if (o) {
      if (n === void 0) {
        throw Error(a(407));
      }
      n = n();
    } else {
      n = t();
    }
    var s = !hs((V || i).memoizedState, n);
    if (
      (s && ((i.memoizedState = n), (a_ = !0)),
      (i = i.queue),
      fh(_m.bind(null, r, i, e), [e]),
      (e = i.getSnapshot !== t || s || (mp !== null && !!(mp.memoizedState.tag & 1))),
      sh(e ? 9 : 8, { destroy: void 0 }, gm.bind(null, r, i, n, t), null),
      e)
    ) {
      if (((r.flags |= 2048), Ey === null)) {
        throw Error(a(349));
      }
      o || pp & 127 || hm(r, t, n);
    }
    return n;
  }
  function hm(e, t, n) {
    (e.flags |= 16384),
      (e = { getSnapshot: t, value: n }),
      (t = B.updateQueue) === null
        ? ((t = om()), (B.updateQueue = t), (t.stores = [e]))
        : (n = t.stores) === null
          ? (t.stores = [e])
          : n.push(e);
  }
  function gm(e, t, n, r) {
    (t.value = n), (t.getSnapshot = r), vm(t) && ym(e);
  }
  function _m(e, t, n) {
    return n(function () {
      vm(t) && ym(e);
    });
  }
  function vm(e) {
    var t = e.getSnapshot;
    e = e.value;
    try {
      var n = t();
      return !hs(e, n);
    } catch {
      return !0;
    }
  }
  function ym(e) {
    var t = el(e, 2);
    t !== null && s4(t, e, 2);
  }
  function bm(e) {
    var t = im();
    if (typeof e == `function`) {
      var n = e;
      if (((e = n()), _p)) {
        en(!0);
        try {
          n();
        } finally {
          en(!1);
        }
      }
    }
    return (
      (t.memoizedState = t.baseState = e),
      (t.queue = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: um,
        lastRenderedState: e,
      }),
      t
    );
  }
  function xm(e, t, n, r) {
    return ((e.baseState = n), fm(e, V, typeof r == `function` ? r : um));
  }
  function Sm(e, t, n, r, i) {
    if (ug(e)) {
      throw Error(a(485));
    }
    if ((e = t.action) !== null) {
      var o = {
        payload: i,
        action: e,
        next: null,
        isTransition: !0,
        status: `pending`,
        value: null,
        reason: null,
        listeners: [],
        then: function (e) {
          o.listeners.push(e);
        },
      };
      A.T === null ? (o.isTransition = !1) : n(!0),
        r(o),
        (n = t.pending) === null
          ? ((o.next = t.pending = o), Cm(t, o))
          : ((o.next = n.next), (t.pending = n.next = o));
    }
  }
  function Cm(e, t) {
    var n = t.action;
    var r = t.payload;
    var i = e.state;
    if (t.isTransition) {
      var a = A.T;
      var o = {};
      (o.types = a === null ? null : a.types), (A.T = o);
      try {
        var s = n(i, r);
        var c = A.S;
        c !== null && c(o, s), wm(e, t, s);
      } catch (n) {
        Em(e, t, n);
      } finally {
        a !== null && o.types !== null && (a.types = o.types), (A.T = a);
      }
    } else {
      try {
        (a = n(i, r)), wm(e, t, a);
      } catch (n) {
        Em(e, t, n);
      }
    }
  }
  function wm(e, t, n) {
    typeof n == `object` && n && typeof n.then == `function`
      ? n.then(
          function (n) {
            Tm(e, t, n);
          },
          function (n) {
            return Em(e, t, n);
          },
        )
      : Tm(e, t, n);
  }
  function Tm(e, t, n) {
    (t.status = `fulfilled`),
      (t.value = n),
      eh(t),
      (e.state = n),
      (t = e.pending) !== null &&
        ((n = t.next) === t ? (e.pending = null) : ((n = n.next), (t.next = n), Cm(e, n)));
  }
  function Em(e, t, n) {
    var r = e.pending;
    if (((e.pending = null), r !== null)) {
      r = r.next;
      do {
        (t.status = `rejected`), (t.reason = n), eh(t), (t = t.next);
      } while (t !== r);
    }
    e.action = null;
  }
  function eh(e) {
    e = e.listeners;
    for (var t = 0; t < e.length; t++) {
      (0, e[t])();
    }
  }
  function th(e, t) {
    return t;
  }
  function nh(e, t) {
    if (R) {
      var n = Ey.formState;
      if (n !== null) {
        e: {
          var r = B;
          if (R) {
            if (iu) {
              t: {
                for (var i = iu, a = ou; i.nodeType !== 8; ) {
                  if (!a || (i = sx(i.nextSibling)) === null) {
                    i = null;
                    break t;
                  }
                }
                (a = i.data), (i = a === `F!` || a === `F` ? i : null);
              }
              if (i) {
                (iu = sx(i.nextSibling)), (r = i.data === `F!`);
                break e;
              }
            }
            cu(r);
          }
          r = !1;
        }
        r && (t = n[0]);
      }
    }
    return (
      (n = im()),
      (n.memoizedState = n.baseState = t),
      (r = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: th,
        lastRenderedState: t,
      }),
      (n.queue = r),
      (n = sg.bind(null, B, r)),
      (r.dispatch = n),
      (r = bm(!1)),
      (a = lg.bind(null, B, !1, r.queue)),
      (r = im()),
      (i = { state: t, dispatch: null, action: e, pending: null }),
      (r.queue = i),
      (n = Sm.bind(null, B, i, a, n)),
      (i.dispatch = n),
      (r.memoizedState = e),
      [t, n, !1]
    );
  }
  function rh(e) {
    return ih(am(), V, e);
  }
  function ih(e, t, n) {
    if (
      ((t = fm(e, t, th)[0]),
      (e = dm(um)[0]),
      typeof t == `object` && t && typeof t.then == `function`)
    ) {
      try {
        var r = sm(t);
      } catch (e) {
        throw e === bd ? Sd : e;
      }
    } else {
      r = t;
    }
    t = am();
    var i = t.queue;
    var a = i.dispatch;
    return (
      n !== t.memoizedState &&
        ((B.flags |= 2048), sh(9, { destroy: void 0 }, ah.bind(null, i, n), null)),
      [r, a, e]
    );
  }
  function ah(e, t) {
    e.action = t;
  }
  function oh(e) {
    var t = am();
    var n = V;
    if (n !== null) {
      return ih(t, n, e);
    }
    am(), (t = t.memoizedState), (n = am());
    var r = n.queue.dispatch;
    return ((n.memoizedState = e), [t, r, !1]);
  }
  function sh(e, t, n, r) {
    return (
      (e = { tag: e, create: n, deps: r, inst: t, next: null }),
      (t = B.updateQueue) === null && ((t = om()), (B.updateQueue = t)),
      (n = t.lastEffect) === null
        ? (t.lastEffect = e.next = e)
        : ((r = n.next), (n.next = e), (e.next = r), (t.lastEffect = e)),
      e
    );
  }
  function ch() {
    return am().memoizedState;
  }
  function lh(e, t, n, r) {
    var i = im();
    (B.flags |= e), (i.memoizedState = sh(1 | t, { destroy: void 0 }, n, r === void 0 ? null : r));
  }
  function uh(e, t, n, r) {
    var i = am();
    r = r === void 0 ? null : r;
    var a = i.memoizedState.inst;
    V !== null && r !== null && Cp(r, V.memoizedState.deps)
      ? (i.memoizedState = sh(t, a, n, r))
      : ((B.flags |= e), (i.memoizedState = sh(1 | t, a, n, r)));
  }
  function dh(e, t) {
    lh(8390656, 8, e, t);
  }
  function fh(e, t) {
    uh(2048, 8, e, t);
  }
  function ph(e) {
    B.flags |= 4;
    var t = B.updateQueue;
    if (t === null) {
      (t = om()), (B.updateQueue = t), (t.events = [e]);
    } else {
      var n = t.events;
      n === null ? (t.events = [e]) : n.push(e);
    }
  }
  function mh(e) {
    var t = am().memoizedState;
    return (
      ph({ ref: t, nextImpl: e }),
      function () {
        if (W & 2) {
          throw Error(a(440));
        }
        return t.impl.apply(void 0, arguments);
      }
    );
  }
  function hh(e, t) {
    return uh(4, 2, e, t);
  }
  function gh(e, t) {
    return uh(4, 4, e, t);
  }
  function _h(e, t) {
    if (typeof t == `function`) {
      e = e();
      var n = t(e);
      return function () {
        typeof n == `function` ? n() : t(null);
      };
    }
    if (t != null) {
      return (
        (e = e()),
        (t.current = e),
        function () {
          t.current = null;
        }
      );
    }
  }
  function vh(e, t, n) {
    (n = n == null ? null : n.concat([e])), uh(4, 4, _h.bind(null, t, e), n);
  }
  function yh() {}
  function bh(e, t) {
    var n = am();
    t = t === void 0 ? null : t;
    var r = n.memoizedState;
    return t !== null && Cp(t, r[1]) ? r[0] : ((n.memoizedState = [e, t]), e);
  }
  function xh(e, t) {
    var n = am();
    t = t === void 0 ? null : t;
    var r = n.memoizedState;
    if (t !== null && Cp(t, r[1])) {
      return r[0];
    }
    if (((r = e()), _p)) {
      en(!0);
      try {
        e();
      } finally {
        en(!1);
      }
    }
    return ((n.memoizedState = [r, t]), r);
  }
  function Sh(e, t, n) {
    return n === void 0 || (pp & 0x40000000 && !(K & 261930))
      ? (e.memoizedState = t)
      : ((e.memoizedState = n), (e = a4()), (B.lanes |= e), (o2 |= e), n);
  }
  function Ch(e, t, n, r) {
    return hs(n, t)
      ? n
      : wf.current === null
        ? !(pp & 106) || (pp & 0x40000000 && !(K & 261930))
          ? ((a_ = !0), (e.memoizedState = n))
          : ((e = a4()), (B.lanes |= e), (o2 |= e), t)
        : ((e = Sh(e, n, r)), hs(e, t) || (a_ = !0), e);
  }
  function wh(e, t, n, r, i) {
    var a = j.p;
    j.p = a !== 0 && 8 > a ? a : 8;
    var o = A.T;
    var s = {};
    (s.types = o === null ? null : o.types), (A.T = s), lg(e, !1, t, n);
    try {
      var c = i();
      var l = A.S;
      l !== null && l(s, c),
        typeof c == `object` && c && typeof c.then == `function`
          ? cg(e, t, md(c, r), i4(e))
          : cg(e, t, r, i4(e));
    } catch (n) {
      cg(e, t, { then: function () {}, status: `rejected`, reason: n }, i4());
    } finally {
      (j.p = a), o !== null && s.types !== null && (o.types = s.types), (A.T = o);
    }
  }
  function Th() {}
  function Eh(e, t, n, r) {
    if (e.tag !== 5) {
      throw Error(a(476));
    }
    wh(
      e,
      eg(e).queue,
      t,
      be,
      n === null
        ? Th
        : function () {
            return (tg(e), n(r));
          },
    );
  }
  function eg(e) {
    var t = e.memoizedState;
    if (t !== null) {
      return t;
    }
    t = {
      memoizedState: be,
      baseState: be,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: um,
        lastRenderedState: be,
      },
      next: null,
    };
    var n = {};
    return (
      (t.next = {
        memoizedState: n,
        baseState: n,
        baseQueue: null,
        queue: {
          pending: null,
          lanes: 0,
          dispatch: null,
          lastRenderedReducer: um,
          lastRenderedState: n,
        },
        next: null,
      }),
      (e.memoizedState = t),
      (e = e.alternate) !== null && (e.memoizedState = t),
      t
    );
  }
  function tg(e) {
    var t = eg(e);
    t.next === null && (t = e.alternate.memoizedState), cg(e, t.next.queue, {}, i4());
  }
  function ng() {
    return Tu(x5);
  }
  function rg() {
    return am().memoizedState;
  }
  function ig() {
    return am().memoizedState;
  }
  function ag(e) {
    for (var t = e.return; t !== null; ) {
      switch (t.tag) {
        case 24:
        case 3:
          var n = i4();
          e = hf(n);
          var r = gf(t, e, n);
          r !== null && (s4(r, t, n), _f(r, t, n)), (t = { cache: id() }), (e.payload = t);
          return;
      }
      t = t.return;
    }
  }
  function og(e, t, n) {
    var r = i4();
    (n = {
      lane: r,
      revertLane: 0,
      gesture: null,
      action: n,
      hasEagerState: !1,
      eagerState: null,
      next: null,
    }),
      ug(e) ? dg(t, n) : (n = Ec(e, t, n, r)) !== null && (s4(n, e, r), fg(n, t, r));
  }
  function sg(e, t, n) {
    cg(e, t, n, i4());
  }
  function cg(e, t, n, r) {
    var i = {
      lane: r,
      revertLane: 0,
      gesture: null,
      action: n,
      hasEagerState: !1,
      eagerState: null,
      next: null,
    };
    if (ug(e)) {
      dg(t, i);
    } else {
      var a = e.alternate;
      if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer) !== null) {
        try {
          var o = t.lastRenderedState;
          var s = a(o, n);
          if (((i.hasEagerState = !0), (i.eagerState = s), hs(s, o))) {
            return (Tc(e, t, i, 0), Ey === null && wc(), !1);
          }
        } catch {}
      }
      if ((n = Ec(e, t, i, r)) !== null) {
        return (s4(n, e, r), fg(n, t, r), !0);
      }
    }
    return !1;
  }
  function lg(e, t, n, r) {
    if (
      ((r = {
        lane: 2,
        revertLane: a6(),
        gesture: null,
        action: r,
        hasEagerState: !1,
        eagerState: null,
        next: null,
      }),
      ug(e))
    ) {
      if (t) {
        throw Error(a(479));
      }
    } else {
      (t = Ec(e, n, r, 2)) !== null && s4(t, e, 2);
    }
  }
  function ug(e) {
    var t = e.alternate;
    return e === B || (t !== null && t === B);
  }
  function dg(e, t) {
    gp = hp = !0;
    var n = e.pending;
    n === null ? (t.next = t) : ((t.next = n.next), (n.next = t)), (e.pending = t);
  }
  function fg(e, t, n) {
    if (n & 4194048) {
      var r = t.lanes;
      (r &= e.pendingLanes), (n |= r), (t.lanes = n), vn(e, n);
    }
  }
  var pg = {
    readContext: Tu,
    use: cm,
    useCallback: Sp,
    useContext: Sp,
    useEffect: Sp,
    useImperativeHandle: Sp,
    useLayoutEffect: Sp,
    useInsertionEffect: Sp,
    useMemo: Sp,
    useReducer: Sp,
    useRef: Sp,
    useState: Sp,
    useDebugValue: Sp,
    useDeferredValue: Sp,
    useTransition: Sp,
    useSyncExternalStore: Sp,
    useId: Sp,
    useHostTransitionStatus: Sp,
    useFormState: Sp,
    useActionState: Sp,
    useOptimistic: Sp,
    useMemoCache: Sp,
    useCacheRefresh: Sp,
    useEffectEvent: Sp,
  };
  var mg = {
    readContext: Tu,
    use: cm,
    useCallback: function (e, t) {
      return ((im().memoizedState = [e, t === void 0 ? null : t]), e);
    },
    useContext: Tu,
    useEffect: dh,
    useImperativeHandle: function (e, t, n) {
      (n = n == null ? null : n.concat([e])), lh(4194308, 4, _h.bind(null, t, e), n);
    },
    useLayoutEffect: function (e, t) {
      return lh(4194308, 4, e, t);
    },
    useInsertionEffect: function (e, t) {
      lh(4, 2, e, t);
    },
    useMemo: function (e, t) {
      var n = im();
      t = t === void 0 ? null : t;
      var r = e();
      if (_p) {
        en(!0);
        try {
          e();
        } finally {
          en(!1);
        }
      }
      return ((n.memoizedState = [r, t]), r);
    },
    useReducer: function (e, t, n) {
      var r = im();
      if (n !== void 0) {
        var i = n(t);
        if (_p) {
          en(!0);
          try {
            n(t);
          } finally {
            en(!1);
          }
        }
      } else {
        i = t;
      }
      return (
        (r.memoizedState = r.baseState = i),
        (e = {
          pending: null,
          lanes: 0,
          dispatch: null,
          lastRenderedReducer: e,
          lastRenderedState: i,
        }),
        (r.queue = e),
        (e = e.dispatch = og.bind(null, B, e)),
        [r.memoizedState, e]
      );
    },
    useRef: function (e) {
      var t = im();
      return ((e = { current: e }), (t.memoizedState = e));
    },
    useState: function (e) {
      e = bm(e);
      var t = e.queue;
      var n = sg.bind(null, B, t);
      return ((t.dispatch = n), [e.memoizedState, n]);
    },
    useDebugValue: yh,
    useDeferredValue: function (e, t) {
      return Sh(im(), e, t);
    },
    useTransition: function () {
      var e = bm(!1);
      return ((e = wh.bind(null, B, e.queue, !0, !1)), (im().memoizedState = e), [!1, e]);
    },
    useSyncExternalStore: function (e, t, n) {
      var r = B;
      var i = im();
      if (R) {
        if (n === void 0) {
          throw Error(a(407));
        }
        n = n();
      } else {
        if (((n = t()), Ey === null)) {
          throw Error(a(349));
        }
        K & 127 || hm(r, t, n);
      }
      i.memoizedState = n;
      var o = { value: n, getSnapshot: t };
      return (
        (i.queue = o),
        dh(_m.bind(null, r, o, e), [e]),
        (r.flags |= 2048),
        sh(9, { destroy: void 0 }, gm.bind(null, r, o, n, t), null),
        n
      );
    },
    useId: function () {
      var e = im();
      var t = Ey.identifierPrefix;
      if (R) {
        var n = wl;
        var r = Cl;
        (n = (r & ~(1 << (32 - tn(r) - 1))).toString(32) + n),
          (t = `_` + t + `R_` + n),
          (n = vp++),
          0 < n && (t += `H` + n.toString(32)),
          (t += `_`);
      } else {
        (n = xp++), (t = `_` + t + `r_` + n.toString(32) + `_`);
      }
      return (e.memoizedState = t);
    },
    useHostTransitionStatus: ng,
    useFormState: nh,
    useActionState: nh,
    useOptimistic: function (e) {
      var t = im();
      t.memoizedState = t.baseState = e;
      var n = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: null,
        lastRenderedState: null,
      };
      return ((t.queue = n), (t = lg.bind(null, B, !0, n)), (n.dispatch = t), [e, t]);
    },
    useMemoCache: lm,
    useCacheRefresh: function () {
      return (im().memoizedState = ag.bind(null, B));
    },
    useEffectEvent: function (e) {
      var t = im();
      var n = { impl: e };
      return (
        (t.memoizedState = n),
        function () {
          if (W & 2) {
            throw Error(a(440));
          }
          return n.impl.apply(void 0, arguments);
        }
      );
    },
  };
  var hg = {
    readContext: Tu,
    use: cm,
    useCallback: bh,
    useContext: Tu,
    useEffect: fh,
    useImperativeHandle: vh,
    useInsertionEffect: hh,
    useLayoutEffect: gh,
    useMemo: xh,
    useReducer: dm,
    useRef: ch,
    useState: function () {
      return dm(um);
    },
    useDebugValue: yh,
    useDeferredValue: function (e, t) {
      return Ch(am(), V.memoizedState, e, t);
    },
    useTransition: function () {
      var e = dm(um)[0];
      var t = am().memoizedState;
      return [typeof e == `boolean` ? e : sm(e), t];
    },
    useSyncExternalStore: mm,
    useId: rg,
    useHostTransitionStatus: ng,
    useFormState: rh,
    useActionState: rh,
    useOptimistic: function (e, t) {
      return xm(am(), V, e, t);
    },
    useMemoCache: lm,
    useCacheRefresh: ig,
    useEffectEvent: mh,
  };
  var gg = {
    readContext: Tu,
    use: cm,
    useCallback: bh,
    useContext: Tu,
    useEffect: fh,
    useImperativeHandle: vh,
    useInsertionEffect: hh,
    useLayoutEffect: gh,
    useMemo: xh,
    useReducer: pm,
    useRef: ch,
    useState: function () {
      return pm(um);
    },
    useDebugValue: yh,
    useDeferredValue: function (e, t) {
      var n = am();
      return V === null ? Sh(n, e, t) : Ch(n, V.memoizedState, e, t);
    },
    useTransition: function () {
      var e = pm(um)[0];
      var t = am().memoizedState;
      return [typeof e == `boolean` ? e : sm(e), t];
    },
    useSyncExternalStore: mm,
    useId: rg,
    useHostTransitionStatus: ng,
    useFormState: oh,
    useActionState: oh,
    useOptimistic: function (e, t) {
      var n = am();
      return V === null ? ((n.baseState = e), [e, n.queue.dispatch]) : xm(n, V, e, t);
    },
    useMemoCache: lm,
    useCacheRefresh: ig,
    useEffectEvent: mh,
  };
  function _g(e, t, n, r) {
    (t = e.memoizedState),
      (n = n(r, t)),
      (n = n == null ? t : E({}, t, n)),
      (e.memoizedState = n),
      e.lanes === 0 && (e.updateQueue.baseState = n);
  }
  var vg = {
    enqueueSetState: function (e, t, n) {
      e = e._reactInternals;
      var r = i4();
      var i = hf(r);
      (i.payload = t),
        n != null && (i.callback = n),
        (t = gf(e, i, r)) !== null && (s4(t, e, r), _f(t, e, r));
    },
    enqueueReplaceState: function (e, t, n) {
      e = e._reactInternals;
      var r = i4();
      var i = hf(r);
      (i.tag = 1),
        (i.payload = t),
        n != null && (i.callback = n),
        (t = gf(e, i, r)) !== null && (s4(t, e, r), _f(t, e, r));
    },
    enqueueForceUpdate: function (e, t) {
      e = e._reactInternals;
      var n = i4();
      var r = hf(n);
      (r.tag = 2),
        t != null && (r.callback = t),
        (t = gf(e, r, n)) !== null && (s4(t, e, n), _f(t, e, n));
    },
  };
  function yg(e, t, n, r, i, a, o) {
    return typeof (e = e.stateNode).shouldComponentUpdate == `function`
      ? e.shouldComponentUpdate(r, a, o)
      : t.prototype && t.prototype.isPureReactComponent
        ? !L(n, r) || !L(i, a)
        : !0;
  }
  function bg(e, t, n, r) {
    (e = t.state),
      typeof t.componentWillReceiveProps == `function` && t.componentWillReceiveProps(n, r),
      typeof t.UNSAFE_componentWillReceiveProps == `function` &&
        t.UNSAFE_componentWillReceiveProps(n, r),
      t.state !== e && vg.enqueueReplaceState(t, t.state, null);
  }
  function xg(e, t) {
    var n = t;
    if (`ref` in t) {
      for (var r in ((n = {}), t)) {
        r !== `ref` && (n[r] = t[r]);
      }
    }
    if ((e = e.defaultProps)) {
      for (var i in (n === t && (n = E({}, n)), e)) {
        n[i] === void 0 && (n[i] = e[i]);
      }
    }
    return n;
  }
  function Sg(e) {
    bc(e);
  }
  function Cg(e) {
    console.error(e);
  }
  function wg(e) {
    bc(e);
  }
  function Tg(e, t) {
    try {
      (0, e.onUncaughtError)(t.value, { componentStack: t.stack });
    } catch (e) {
      setTimeout(function () {
        throw e;
      });
    }
  }
  function Eg(e, t, n) {
    try {
      (0, e.onCaughtError)(n.value, {
        componentStack: n.stack,
        errorBoundary: t.tag === 1 ? t.stateNode : null,
      });
    } catch (e) {
      setTimeout(function () {
        throw e;
      });
    }
  }
  function e_(e, t, n) {
    return (
      (n = hf(n)),
      (n.tag = 3),
      (n.payload = { element: null }),
      (n.callback = function () {
        Tg(e, t);
      }),
      n
    );
  }
  function t_(e) {
    return ((e = hf(e)), (e.tag = 3), e);
  }
  function n_(e, t, n, r) {
    var i = n.type.getDerivedStateFromError;
    if (typeof i == `function`) {
      var a = r.value;
      (e.payload = function () {
        return i(a);
      }),
        (e.callback = function () {
          Eg(t, n, r);
        });
    }
    var o = n.stateNode;
    o !== null &&
      typeof o.componentDidCatch == `function` &&
      (e.callback = function () {
        Eg(t, n, r),
          typeof i != `function` && (v2 === null ? (v2 = new Set([this])) : v2.add(this));
        var e = r.stack;
        this.componentDidCatch(r.value, { componentStack: e === null ? `` : e });
      });
  }
  function r_(e, t, n, r, i) {
    if (((n.flags |= 32768), typeof r == `object` && r && typeof r.then == `function`)) {
      if (((t = n.alternate) !== null && Su(t, n, i, !0), (n = np.current) !== null)) {
        switch (n.tag) {
          case 31:
          case 13:
          case 19:
            return (
              rp === null ? y4() : n.alternate === null && a2 === 0 && (a2 = 3),
              (n.flags &= -257),
              (n.flags |= 65536),
              (n.lanes = i),
              r === Cd
                ? (n.flags |= 16384)
                : ((t = n.updateQueue) === null ? (n.updateQueue = new Set([r])) : t.add(r),
                  m3(e, r, i)),
              !1
            );
          case 22:
            return (
              (n.flags |= 65536),
              r === Cd
                ? (n.flags |= 16384)
                : ((t = n.updateQueue) === null
                    ? ((t = { transitions: null, markerInstances: null, retryQueue: new Set([r]) }),
                      (n.updateQueue = t))
                    : (n = t.retryQueue) === null
                      ? (t.retryQueue = new Set([r]))
                      : n.add(r),
                  m3(e, r, i)),
              !1
            );
        }
        throw Error(a(435, n.tag));
      }
      return (m3(e, r, i), y4(), !1);
    }
    if (R) {
      return (
        (t = np.current) === null
          ? (r !== su && ((t = Error(a(423), { cause: r })), mu(hl(t, n))),
            (e = e.current.alternate),
            (e.flags |= 65536),
            (i &= -i),
            (e.lanes |= i),
            (r = hl(r, n)),
            (i = e_(e.stateNode, r, i)),
            vf(e, i),
            a2 !== 4 && (a2 = 2))
          : (!(t.flags & 65536) && (t.flags |= 256),
            (t.flags |= 65536),
            (t.lanes = i),
            r !== su && ((e = Error(a(422), { cause: r })), mu(hl(e, n)))),
        !1
      );
    }
    var o = Error(a(520), { cause: r });
    if (((o = hl(o, n)), d2 === null ? (d2 = [o]) : d2.push(o), a2 !== 4 && (a2 = 2), t === null)) {
      return !0;
    }
    (r = hl(r, n)), (n = t);
    do {
      switch (n.tag) {
        case 3:
          return (
            (n.flags |= 65536),
            (e = i & -i),
            (n.lanes |= e),
            (e = e_(n.stateNode, r, e)),
            vf(n, e),
            !1
          );
        case 1:
          if (
            ((t = n.type),
            (o = n.stateNode),
            !(n.flags & 128) &&
              (typeof t.getDerivedStateFromError == `function` ||
                (o !== null &&
                  typeof o.componentDidCatch == `function` &&
                  (v2 === null || !v2.has(o)))))
          ) {
            return (
              (n.flags |= 65536),
              (i &= -i),
              (n.lanes |= i),
              (i = t_(i)),
              n_(i, e, n, r),
              vf(n, i),
              !1
            );
          }
          break;
        case 22:
          if (n.memoizedState !== null) {
            return ((n.flags |= 65536), !1);
          }
      }
      n = n.return;
    } while (n !== null);
    return !1;
  }
  var i_ = Error(a(461));
  var a_ = !1;
  function o_(e, t, n, r) {
    t.child = e === null ? df(t, null, n, r) : uf(t, e.child, n, r);
  }
  function s_(e, t, n, r, i) {
    n = n.render;
    var a = t.ref;
    if (`ref` in r) {
      var o = {};
      for (var s in r) {
        s !== `ref` && (o[s] = r[s]);
      }
    } else {
      o = r;
    }
    return (
      wu(t),
      (r = wp(e, t, n, o, a, i)),
      (s = tm()),
      e !== null && !a_
        ? (nm(e, t, i), c1(e, t, i))
        : (R && s && eu(t), (t.flags |= 1), o_(e, t, r, i), t.child)
    );
  }
  function c_(e, t, n, r, i) {
    if (e === null) {
      var a = n.type;
      return typeof a == `function` && !ol(a) && a.defaultProps === void 0 && n.compare === null
        ? ((t.tag = 15), (t.type = a), l_(e, t, a, r, i))
        : ((e = ll(n.type, null, r, t, t.mode, i)), (e.ref = t.ref), (e.return = t), (t.child = e));
    }
    if (((a = e.child), !l1(e, i))) {
      var o = a.memoizedProps;
      if (((n = n.compare), (n = n === null ? L : n), n(o, r) && e.ref === t.ref)) {
        return c1(e, t, i);
      }
    }
    return ((t.flags |= 1), (e = sl(a, r)), (e.ref = t.ref), (e.return = t), (t.child = e));
  }
  function l_(e, t, n, r, i) {
    if (e !== null) {
      var a = e.memoizedProps;
      if (L(a, r) && e.ref === t.ref) {
        if (((a_ = !1), (t.pendingProps = r = a), l1(e, i))) {
          e.flags & 131072 && (a_ = !0);
        } else {
          return ((t.lanes = e.lanes), c1(e, t, i));
        }
      }
    }
    return __(e, t, n, r, i);
  }
  function u_(e, t, n, r) {
    var i = r.children;
    var a = e === null ? null : e.memoizedState;
    if (
      (e === null &&
        t.stateNode === null &&
        (t.stateNode = {
          _visibility: 1,
          _pendingMarkers: null,
          _retryCache: null,
          _transitions: null,
        }),
      r.mode === `hidden`)
    ) {
      if (t.flags & 128) {
        if (((a = a === null ? n : a.baseLanes | n), e !== null)) {
          for (r = t.child = e.child, i = 0; r !== null; ) {
            (i = i | r.lanes | r.childLanes), (r = r.sibling);
          }
          r = i & ~a;
        } else {
          (r = 0), (t.child = null);
        }
        return f_(e, t, a, n, r);
      }
      if (n & 536870912) {
        (t.memoizedState = { baseLanes: 0, cachePool: null }),
          e !== null && vd(t, a === null ? null : a.cachePool),
          a === null ? ep() : Ef(t, a),
          op(t);
      } else {
        return ((r = t.lanes = 536870912), f_(e, t, a === null ? n : a.baseLanes | n, n, r));
      }
    } else {
      a === null
        ? (e !== null && vd(t, null), ep(), sp())
        : (vd(t, a.cachePool), Ef(t, a), sp(), (t.memoizedState = null));
    }
    return (o_(e, t, i, n), t.child);
  }
  function d_(e, t) {
    return (
      (e !== null && e.tag === 22) ||
        t.stateNode !== null ||
        (t.stateNode = {
          _visibility: 1,
          _pendingMarkers: null,
          _retryCache: null,
          _transitions: null,
        }),
      t.sibling
    );
  }
  function f_(e, t, n, r, i) {
    var a = _d();
    return (
      (a = a === null ? null : { parent: rd._currentValue, pool: a }),
      (t.memoizedState = { baseLanes: n, cachePool: a }),
      e !== null && vd(t, null),
      ep(),
      op(t),
      e !== null && Su(e, t, r, !0),
      (t.childLanes = i),
      null
    );
  }
  function p_(e, t) {
    return (
      (t = E_({ mode: t.mode, children: t.children }, e.mode)),
      (t.ref = e.ref),
      (e.child = t),
      (t.return = e),
      t
    );
  }
  function m_(e, t, n) {
    return (
      uf(t, e.child, null, n),
      (e = p_(t, t.pendingProps)),
      (e.flags |= 2),
      cp(t),
      (t.memoizedState = null),
      e
    );
  }
  function h_(e, t, n) {
    var r = t.pendingProps;
    var i = !!(t.flags & 128);
    if (((t.flags &= -129), e === null)) {
      if (R) {
        if (r.mode === `hidden`) {
          return (
            (e = p_(t, r)),
            (t.lanes = 536870912),
            (e.memoizedState = { baseLanes: 0, cachePool: null }),
            d_(null, e)
          );
        }
        if (
          (ap(t),
          (e = iu)
            ? ((e = rx(e, ou)),
              (e = e !== null && e.data === `&` ? e : null) !== null &&
                ((t.memoizedState = {
                  dehydrated: e,
                  treeContext: Sl === null ? null : { id: Cl, overflow: wl },
                  retryLane: 536870912,
                  hydrationErrors: null,
                }),
                (n = fl(e)),
                (n.return = t),
                (t.child = n),
                (ru = t),
                (iu = null)))
            : (e = null),
          e === null)
        ) {
          throw cu(t);
        }
        return ((t.lanes = 536870912), null);
      }
      return p_(t, r);
    }
    var o = e.memoizedState;
    if (o !== null) {
      var s = o.dehydrated;
      if ((ap(t), i)) {
        if (t.flags & 256) {
          (t.flags &= -257), (t = m_(e, t, n));
        } else if (t.memoizedState !== null) {
          (t.child = e.child), (t.flags |= 128), (t = null);
        } else {
          throw Error(a(558));
        }
      } else if ((a_ || Su(e, t, n, !1), (i = (n & e.childLanes) !== 0), a_ || i)) {
        if (wf.current === null) {
          if ((r = Ey) !== null && (s = yn(r, n)) !== 0 && s !== o.retryLane) {
            throw ((o.retryLane = s), el(e, s), s4(r, e, s), i_);
          }
          y4();
        }
        t = m_(e, t, n);
      } else {
        (e = o.treeContext),
          (iu = sx(s.nextSibling)),
          (ru = t),
          (R = !0),
          (au = null),
          (ou = !1),
          e !== null && nu(t, e),
          (t = p_(t, r)),
          (t.flags |= 0x8001000);
      }
      return t;
    }
    return (
      (e = sl(e.child, { mode: r.mode, children: r.children })),
      (e.ref = t.ref),
      (t.child = e),
      (e.return = t),
      e
    );
  }
  function g_(e, t) {
    var n = t.ref;
    if (n === null) {
      e !== null && e.ref !== null && (t.flags |= 4194816);
    } else {
      if (typeof n != `function` && typeof n != `object`) {
        throw Error(a(284));
      }
      (e === null || e.ref !== n) && (t.flags |= 4194816);
    }
  }
  function __(e, t, n, r, i) {
    return (
      wu(t),
      (n = wp(e, t, n, r, void 0, i)),
      (r = tm()),
      e !== null && !a_
        ? (nm(e, t, i), c1(e, t, i))
        : (R && r && eu(t), (t.flags |= 1), o_(e, t, n, i), t.child)
    );
  }
  function v_(e, t, n, r, i, a) {
    return (
      wu(t),
      (t.updateQueue = null),
      (n = Ep(t, r, n, i)),
      Tp(e),
      (r = tm()),
      e !== null && !a_
        ? (nm(e, t, a), c1(e, t, a))
        : (R && r && eu(t), (t.flags |= 1), o_(e, t, n, a), t.child)
    );
  }
  function y_(e, t, n, r, i) {
    if ((wu(t), t.stateNode === null)) {
      var a = rl;
      var o = n.contextType;
      typeof o == `object` && o && (a = Tu(o)),
        (a = new n(r, a)),
        (t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null),
        (a.updater = vg),
        (t.stateNode = a),
        (a._reactInternals = t),
        (a = t.stateNode),
        (a.props = r),
        (a.state = t.memoizedState),
        (a.refs = {}),
        pf(t),
        (o = n.contextType),
        (a.context = typeof o == `object` && o ? Tu(o) : rl),
        (a.state = t.memoizedState),
        typeof (o = n.getDerivedStateFromProps) == `function` &&
          (_g(t, n, o, r), (a.state = t.memoizedState)),
        typeof n.getDerivedStateFromProps == `function` ||
          typeof a.getSnapshotBeforeUpdate == `function` ||
          (typeof a.UNSAFE_componentWillMount != `function` &&
            typeof a.componentWillMount != `function`) ||
          ((o = a.state),
          typeof a.componentWillMount == `function` && a.componentWillMount(),
          typeof a.UNSAFE_componentWillMount == `function` && a.UNSAFE_componentWillMount(),
          o !== a.state && vg.enqueueReplaceState(a, a.state, null),
          xf(t, r, a, i),
          bf(),
          (a.state = t.memoizedState)),
        typeof a.componentDidMount == `function` && (t.flags |= 4194308),
        (r = !0);
    } else if (e === null) {
      a = t.stateNode;
      var s = t.memoizedProps;
      var c = xg(n, s);
      a.props = c;
      var l = a.context;
      var u = n.contextType;
      (o = rl), typeof u == `object` && u && (o = Tu(u));
      var d = n.getDerivedStateFromProps;
      (u = typeof d == `function` || typeof a.getSnapshotBeforeUpdate == `function`),
        (s = t.pendingProps !== s),
        u ||
          (typeof a.UNSAFE_componentWillReceiveProps != `function` &&
            typeof a.componentWillReceiveProps != `function`) ||
          ((s || l !== o) && bg(t, a, r, o)),
        (ff = !1);
      var f = t.memoizedState;
      (a.state = f),
        xf(t, r, a, i),
        bf(),
        (l = t.memoizedState),
        s || f !== l || ff
          ? (typeof d == `function` && (_g(t, n, d, r), (l = t.memoizedState)),
            (c = ff || yg(t, n, c, r, f, l, o))
              ? (u ||
                  (typeof a.UNSAFE_componentWillMount != `function` &&
                    typeof a.componentWillMount != `function`) ||
                  (typeof a.componentWillMount == `function` && a.componentWillMount(),
                  typeof a.UNSAFE_componentWillMount == `function` &&
                    a.UNSAFE_componentWillMount()),
                typeof a.componentDidMount == `function` && (t.flags |= 4194308))
              : (typeof a.componentDidMount == `function` && (t.flags |= 4194308),
                (t.memoizedProps = r),
                (t.memoizedState = l)),
            (a.props = r),
            (a.state = l),
            (a.context = o),
            (r = c))
          : (typeof a.componentDidMount == `function` && (t.flags |= 4194308), (r = !1));
    } else {
      (a = t.stateNode),
        mf(e, t),
        (o = t.memoizedProps),
        (u = xg(n, o)),
        (a.props = u),
        (d = t.pendingProps),
        (f = a.context),
        (l = n.contextType),
        (c = rl),
        typeof l == `object` && l && (c = Tu(l)),
        (s = n.getDerivedStateFromProps),
        (l = typeof s == `function` || typeof a.getSnapshotBeforeUpdate == `function`) ||
          (typeof a.UNSAFE_componentWillReceiveProps != `function` &&
            typeof a.componentWillReceiveProps != `function`) ||
          ((o !== d || f !== c) && bg(t, a, r, c)),
        (ff = !1),
        (f = t.memoizedState),
        (a.state = f),
        xf(t, r, a, i),
        bf();
      var p = t.memoizedState;
      o !== d || f !== p || ff || (e !== null && e.dependencies !== null && Cu(e.dependencies))
        ? (typeof s == `function` && (_g(t, n, s, r), (p = t.memoizedState)),
          (u =
            ff ||
            yg(t, n, u, r, f, p, c) ||
            (e !== null && e.dependencies !== null && Cu(e.dependencies)))
            ? (l ||
                (typeof a.UNSAFE_componentWillUpdate != `function` &&
                  typeof a.componentWillUpdate != `function`) ||
                (typeof a.componentWillUpdate == `function` && a.componentWillUpdate(r, p, c),
                typeof a.UNSAFE_componentWillUpdate == `function` &&
                  a.UNSAFE_componentWillUpdate(r, p, c)),
              typeof a.componentDidUpdate == `function` && (t.flags |= 4),
              typeof a.getSnapshotBeforeUpdate == `function` && (t.flags |= 1024))
            : (typeof a.componentDidUpdate != `function` ||
                (o === e.memoizedProps && f === e.memoizedState) ||
                (t.flags |= 4),
              typeof a.getSnapshotBeforeUpdate != `function` ||
                (o === e.memoizedProps && f === e.memoizedState) ||
                (t.flags |= 1024),
              (t.memoizedProps = r),
              (t.memoizedState = p)),
          (a.props = r),
          (a.state = p),
          (a.context = c),
          (r = u))
        : (typeof a.componentDidUpdate != `function` ||
            (o === e.memoizedProps && f === e.memoizedState) ||
            (t.flags |= 4),
          typeof a.getSnapshotBeforeUpdate != `function` ||
            (o === e.memoizedProps && f === e.memoizedState) ||
            (t.flags |= 1024),
          (r = !1));
    }
    return (
      (a = r),
      g_(e, t),
      (r = !!(t.flags & 128)),
      a || r
        ? ((a = t.stateNode),
          (n = r && typeof n.getDerivedStateFromError != `function` ? null : a.render()),
          (t.flags |= 1),
          e !== null && r
            ? ((t.child = uf(t, e.child, null, i)), (t.child = uf(t, null, n, i)))
            : o_(e, t, n, i),
          (t.memoizedState = a.state),
          (e = t.child))
        : (e = c1(e, t, i)),
      e
    );
  }
  function b_(e, t, n, r) {
    return (fu(), (t.flags |= 256), o_(e, t, n, r), t.child);
  }
  var x_ = { dehydrated: null, treeContext: null, retryLane: 0, hydrationErrors: null };
  function S_(e) {
    return { baseLanes: e, cachePool: yd() };
  }
  function C_(e, t, n) {
    return ((e = e === null ? 0 : e.childLanes & ~n), t && (e |= l2), e);
  }
  function w_(e, t, n) {
    var r = t.pendingProps;
    var i = !1;
    var a = !!(t.flags & 128);
    var o;
    if (
      ((o = a) || (o = e !== null && e.memoizedState === null ? !1 : !!(lp.current & 2)),
      o && ((i = !0), (t.flags &= -129)),
      (o = !!(t.flags & 32)),
      (t.flags &= -33),
      e === null)
    ) {
      if (R) {
        if (
          (i ? ip(t) : sp(),
          (e = iu)
            ? ((e = rx(e, ou)),
              (e = e !== null && e.data !== `&` ? e : null) !== null &&
                ((t.memoizedState = {
                  dehydrated: e,
                  treeContext: Sl === null ? null : { id: Cl, overflow: wl },
                  retryLane: 536870912,
                  hydrationErrors: null,
                }),
                (n = fl(e)),
                (n.return = t),
                (t.child = n),
                (ru = t),
                (iu = null)))
            : (e = null),
          e === null)
        ) {
          throw cu(t);
        }
        return ((t.lanes = ax(e) ? 32 : 536870912), null);
      }
      return (
        (a = r.children),
        (r = r.fallback),
        i
          ? (sp(),
            (i = t.mode),
            (a = E_({ mode: `hidden`, children: a }, i)),
            (r = ul(r, i, n, null)),
            (a.return = t),
            (r.return = t),
            (a.sibling = r),
            (t.child = a),
            (r = t.child),
            (r.memoizedState = S_(n)),
            (r.childLanes = C_(e, o, n)),
            (t.memoizedState = x_),
            d_(null, r))
          : (ip(t), T_(t, a))
      );
    }
    var s = e.memoizedState;
    if (s !== null) {
      var c = s.dehydrated;
      if (c !== null) {
        return t1(e, t, a, o, r, c, s, n);
      }
    }
    return i
      ? (sp(),
        (i = r.fallback),
        (a = t.mode),
        (s = e.child),
        (c = s.sibling),
        (r = sl(s, { mode: `hidden`, children: r.children })),
        (r.subtreeFlags = s.subtreeFlags & 0x47f00000),
        c === null ? ((i = ul(i, a, n, null)), (i.flags |= 2)) : (i = sl(c, i)),
        (i.return = t),
        (r.return = t),
        (r.sibling = i),
        (t.child = r),
        d_(null, r),
        (r = t.child),
        (i = e.child.memoizedState) === null
          ? (i = S_(n))
          : ((a = i.cachePool) === null
              ? (a = yd())
              : ((s = rd._currentValue), (a = a.parent === s ? a : { parent: s, pool: s })),
            (i = { baseLanes: i.baseLanes | n, cachePool: a })),
        (r.memoizedState = i),
        (r.childLanes = C_(e, o, n)),
        (t.memoizedState = x_),
        d_(e.child, r))
      : (ip(t),
        (n = e.child),
        (e = n.sibling),
        (n = sl(n, { mode: `visible`, children: r.children })),
        (n.return = t),
        (n.sibling = null),
        e !== null &&
          ((o = t.deletions) === null ? ((t.deletions = [e]), (t.flags |= 16)) : o.push(e)),
        (t.child = n),
        (t.memoizedState = null),
        n);
  }
  function T_(e, t) {
    return ((t = E_({ mode: `visible`, children: t }, e.mode)), (t.return = e), (e.child = t));
  }
  function E_(e, t) {
    return ((e = al(22, e, null, t)), (e.lanes = 0), e);
  }
  function e1(e, t, n) {
    return (
      uf(t, e.child, null, n),
      (e = T_(t, t.pendingProps.children)),
      (e.flags |= 2),
      (t.memoizedState = null),
      e
    );
  }
  function t1(e, t, n, r, i, o, s, c) {
    if (n) {
      return t.flags & 256
        ? (ip(t), (t.flags &= -257), e1(e, t, c))
        : t.memoizedState === null
          ? (sp(),
            (o = i.fallback),
            (s = t.mode),
            (i = E_({ mode: `visible`, children: i.children }, s)),
            (o = ul(o, s, c, null)),
            (o.flags |= 2),
            (i.return = t),
            (o.return = t),
            (i.sibling = o),
            (t.child = i),
            uf(t, e.child, null, c),
            (i = t.child),
            (i.memoizedState = S_(c)),
            (i.childLanes = C_(e, r, c)),
            (t.memoizedState = x_),
            d_(null, i))
          : (sp(), (t.child = e.child), (t.flags |= 128), null);
    }
    if ((ip(t), ax(o))) {
      if ((r = o.nextSibling && o.nextSibling.dataset)) {
        var l = r.dgst;
      }
      return (
        (r = l) !== `` &&
          ((i = Error(a(419))),
          (i.stack = ``),
          (i.digest = r),
          mu({ value: i, source: null, stack: null })),
        e1(e, t, c)
      );
    }
    if ((a_ || Su(e, t, c, !1), (r = (c & e.childLanes) !== 0), a_ || r)) {
      if (wf.current !== null) {
        return e1(e, t, c);
      }
      if ((r = Ey) !== null && (i = yn(r, c)) !== 0 && i !== s.retryLane) {
        throw ((s.retryLane = i), el(e, i), s4(r, e, i), i_);
      }
      return (ix(o) || y4(), e1(e, t, c));
    }
    return ix(o)
      ? ((t.flags |= 192), (t.child = e.child), null)
      : ((e = s.treeContext),
        (iu = sx(o.nextSibling)),
        (ru = t),
        (R = !0),
        (au = null),
        (ou = !1),
        e !== null && nu(t, e),
        (t = T_(t, i.children)),
        (t.flags |= 0x8001000),
        t);
  }
  function n1(e, t, n) {
    e.lanes |= t;
    var r = e.alternate;
    r !== null && (r.lanes |= t), bu(e.return, t, n);
  }
  function r1(e) {
    for (var t = null; e !== null; ) {
      var n = e.alternate;
      n !== null && fp(n) === null && (t = e), (e = e.sibling);
    }
    return t;
  }
  function i1(e, t, n, r, i, a) {
    var o = e.memoizedState;
    o === null
      ? (e.memoizedState = {
          isBackwards: t,
          rendering: null,
          renderingStartTime: 0,
          last: r,
          tail: n,
          tailMode: i,
          treeForkCount: a,
        })
      : ((o.isBackwards = t),
        (o.rendering = null),
        (o.renderingStartTime = 0),
        (o.last = r),
        (o.tail = n),
        (o.tailMode = i),
        (o.treeForkCount = a));
  }
  function a1(e) {
    var t = e.child;
    for (e.child = null; t !== null; ) {
      var n = t.sibling;
      (t.sibling = e.child), (e.child = t), (t = n);
    }
  }
  function o1(e, t, n) {
    var r = t.pendingProps;
    var i = r.revealOrder;
    var a = r.tail;
    r = r.children;
    var o = lp.current;
    if (t.flags & 128) {
      return (up(t, o), null);
    }
    var s = !!(o & 2);
    if (
      (s ? ((o = (o & 1) | 2), (t.flags |= 128)) : (o &= 1),
      up(t, o),
      i === `backwards` && e !== null ? (a1(e), o_(e, t, r, n), a1(e)) : o_(e, t, r, n),
      (r = R ? yl : 0),
      !s && e !== null && e.flags & 128)
    ) {
      e: for (e = t.child; e !== null; ) {
        if (e.tag === 13) {
          e.memoizedState !== null && n1(e, n, t);
        } else if (e.tag === 19) {
          n1(e, n, t);
        } else if (e.child !== null) {
          (e.child.return = e), (e = e.child);
          continue;
        }
        if (e === t) {
          break;
        }
        for (; e.sibling === null; ) {
          if (e.return === null || e.return === t) {
            break e;
          }
          e = e.return;
        }
        (e.sibling.return = e.return), (e = e.sibling);
      }
    }
    switch (i) {
      case `backwards`:
        (n = r1(t.child)) === null
          ? ((i = t.child), (t.child = null))
          : ((i = n.sibling), (n.sibling = null), a1(t)),
          i1(t, !0, i, null, a, r);
        break;
      case `unstable_legacy-backwards`:
        for (n = null, i = t.child, t.child = null; i !== null; ) {
          if ((e = i.alternate) !== null && fp(e) === null) {
            t.child = i;
            break;
          }
          (e = i.sibling), (i.sibling = n), (n = i), (i = e);
        }
        i1(t, !0, n, null, a, r);
        break;
      case `together`:
        i1(t, !1, null, null, void 0, r);
        break;
      case `independent`:
        t.memoizedState = null;
        break;
      default:
        (n = r1(t.child)) === null
          ? ((i = t.child), (t.child = null))
          : ((i = n.sibling), (n.sibling = null)),
          i1(t, !1, i, n, a, r);
    }
    return t.child;
  }
  function s1(e, t, n) {
    var r = t.pendingProps;
    return (vu(t, t.type, r.value), o_(e, t, r.children, n), t.child);
  }
  function c1(e, t, n) {
    if (
      (e !== null && (t.dependencies = e.dependencies), (o2 |= t.lanes), (n & t.childLanes) === 0)
    ) {
      if (e !== null) {
        if ((Su(e, t, n, !1), (n & t.childLanes) === 0)) {
          return null;
        }
      } else {
        return null;
      }
    }
    if (e !== null && t.child !== e.child) {
      throw Error(a(153));
    }
    if (t.child !== null) {
      for (
        e = t.child, n = sl(e, e.pendingProps), t.child = n, n.return = t;
        e.sibling !== null;
      ) {
        (e = e.sibling), (n = n.sibling = sl(e, e.pendingProps)), (n.return = t);
      }
      n.sibling = null;
    }
    return t.child;
  }
  function l1(e, t) {
    return (e.lanes & t) !== 0 || !!((e = e.dependencies) !== null && Cu(e));
  }
  function u1(e, t, n) {
    switch (t.tag) {
      case 3:
        nt(t, t.stateNode.containerInfo), vu(t, rd, e.memoizedState.cache), fu();
        break;
      case 27:
      case 5:
        it(t);
        break;
      case 4:
        nt(t, t.stateNode.containerInfo);
        break;
      case 10:
        vu(t, t.type, t.memoizedProps.value);
        break;
      case 31:
        if (t.memoizedState !== null) {
          return ((t.flags |= 128), ap(t), null);
        }
        break;
      case 13:
        var r = t.memoizedState;
        if (r !== null) {
          if (r.dehydrated !== null) {
            return (ip(t), (t.flags |= 128), null);
          }
          r = Su(e, t, n, !1);
          var i = t.child.childLanes;
          return r || (n & i) !== 0
            ? w_(e, t, n)
            : (ip(t), (e = c1(e, t, n)) === null ? null : e.sibling);
        }
        ip(t);
        break;
      case 19:
        if (t.flags & 128) {
          return o1(e, t, n);
        }
        if (
          ((i = !!(e.flags & 128)),
          (r = (n & t.childLanes) !== 0),
          (r ||= (Su(e, t, n, !1), (n & t.childLanes) !== 0)),
          i)
        ) {
          if (r) {
            return o1(e, t, n);
          }
          t.flags |= 128;
        }
        if (
          ((i = t.memoizedState) !== null &&
            ((i.rendering = null), (i.tail = null), (i.lastEffect = null)),
          up(t, lp.current),
          r)
        ) {
          break;
        }
        return null;
      case 22:
        return ((t.lanes = 0), u_(e, t, n, t.pendingProps));
      case 24:
        vu(t, rd, e.memoizedState.cache);
    }
    return c1(e, t, n);
  }
  function d1(e, t, n) {
    if (e !== null) {
      if (e.memoizedProps !== t.pendingProps) {
        a_ = !0;
      } else {
        if (!l1(e, n) && !(t.flags & 128)) {
          return ((a_ = !1), u1(e, t, n));
        }
        a_ = !!(e.flags & 131072);
      }
    } else {
      (a_ = !1), R && t.flags & 1048576 && El(t, yl, t.index);
    }
    switch (((t.lanes = 0), t.tag)) {
      case 16:
        e: {
          var r = t.pendingProps;
          if (((e = Ed(t.elementType)), (t.type = e), typeof e == `function`)) {
            ol(e)
              ? ((r = xg(e, r)), (t.tag = 1), (t = y_(null, t, e, r, n)))
              : ((t.tag = 0), (t = __(null, t, e, r, n)));
          } else {
            if (e != null) {
              var i = e.$$typeof;
              if (i === oe) {
                (t.tag = 11), (t = s_(null, t, e, r, n));
                break e;
              }
              if (i === ce) {
                (t.tag = 14), (t = c_(null, t, e, r, n));
                break e;
              }
              if (i === ae) {
                (t.tag = 10), (t.type = e), (t = s1(null, t, n));
                break e;
              }
            }
            throw ((t = ve(e) || e), Error(a(306, t, ``)));
          }
        }
        return t;
      case 0:
        return __(e, t, t.type, t.pendingProps, n);
      case 1:
        return ((r = t.type), (i = xg(r, t.pendingProps)), y_(e, t, r, i, n));
      case 3:
        e: {
          if ((nt(t, t.stateNode.containerInfo), e === null)) {
            throw Error(a(387));
          }
          r = t.pendingProps;
          var o = t.memoizedState;
          (i = o.element), mf(e, t), xf(t, r, null, n);
          var s = t.memoizedState;
          if (
            ((r = s.cache),
            vu(t, rd, r),
            r !== o.cache && xu(t, [rd], n, !0),
            bf(),
            (r = s.element),
            o.isDehydrated)
          ) {
            if (
              ((o = { element: r, isDehydrated: !1, cache: s.cache }),
              (t.updateQueue.baseState = o),
              (t.memoizedState = o),
              t.flags & 256)
            ) {
              t = b_(e, t, r, n);
              break e;
            }
            if (r !== i) {
              (i = hl(Error(a(424)), t)), mu(i), (t = b_(e, t, r, n));
              break e;
            }
            for (
              e =
                (e = t.stateNode.containerInfo).nodeType === 9
                  ? e.body
                  : e.nodeName === `HTML`
                    ? e.ownerDocument.body
                    : e,
                iu = sx(e.firstChild),
                ru = t,
                R = !0,
                au = null,
                ou = !0,
                n = df(t, null, r, n),
                t.child = n;
              n;
            ) {
              (n.flags = (n.flags & -3) | 0x8001000), (n = n.sibling);
            }
          } else {
            if ((fu(), r === i)) {
              t = c1(e, t, n);
              break e;
            }
            o_(e, t, r, n);
          }
          t = t.child;
        }
        return t;
      case 26:
        return (
          g_(e, t),
          e === null
            ? (n = xx(t.type, null, t.pendingProps, null))
              ? (t.memoizedState = n)
              : R || (t.stateNode = db(t.type, t.pendingProps, tt.current, t))
            : (t.memoizedState = xx(t.type, e.memoizedProps, t.pendingProps, e.memoizedState)),
          null
        );
      case 27:
        return (
          it(t),
          e === null &&
            R &&
            ((r = t.stateNode = fx(t.type, t.pendingProps, tt.current)),
            (ru = t),
            (ou = !0),
            (i = iu),
            bb(t.type) ? ((cx = i), (iu = sx(r.firstChild))) : (iu = i)),
          o_(e, t, t.pendingProps.children, n),
          g_(e, t),
          e === null && (t.flags |= 4194304),
          t.child
        );
      case 5:
        return (
          e === null &&
            R &&
            ((i = r = iu) &&
              ((r = tx(r, t.type, t.pendingProps, ou)) === null
                ? (i = !1)
                : ((t.stateNode = r), (ru = t), (iu = sx(r.firstChild)), (ou = !1), (i = !0))),
            i || cu(t)),
          it(t),
          (i = t.type),
          (o = t.pendingProps),
          (s = e === null ? null : e.memoizedProps),
          (r = o.children),
          fb(i, o) ? (r = null) : s !== null && fb(i, s) && (t.flags |= 32),
          t.memoizedState !== null && ((i = wp(e, t, em, null, null, n)), (x5._currentValue = i)),
          g_(e, t),
          o_(e, t, r, n),
          t.child
        );
      case 6:
        return (
          e === null &&
            R &&
            ((e = n = iu) &&
              ((n = nx(n, t.pendingProps, ou)) === null
                ? (e = !1)
                : ((t.stateNode = n), (ru = t), (iu = null), (e = !0))),
            e || cu(t)),
          null
        );
      case 13:
        return w_(e, t, n);
      case 4:
        return (
          nt(t, t.stateNode.containerInfo),
          (r = t.pendingProps),
          e === null ? (t.child = uf(t, null, r, n)) : o_(e, t, r, n),
          t.child
        );
      case 11:
        return s_(e, t, t.type, t.pendingProps, n);
      case 7:
        return ((r = t.pendingProps), g_(e, t), o_(e, t, r, n), t.child);
      case 8:
      case 12:
        return (o_(e, t, t.pendingProps.children, n), t.child);
      case 10:
        return s1(e, t, n);
      case 9:
        return (
          (i = t.type._context),
          (r = t.pendingProps.children),
          wu(t),
          (i = Tu(i)),
          (r = r(i)),
          (t.flags |= 1),
          o_(e, t, r, n),
          t.child
        );
      case 14:
        return c_(e, t, t.type, t.pendingProps, n);
      case 15:
        return l_(e, t, t.type, t.pendingProps, n);
      case 19:
        return o1(e, t, n);
      case 31:
        return h_(e, t, n);
      case 22:
        return u_(e, t, n, t.pendingProps);
      case 24:
        return (
          wu(t),
          (r = Tu(rd)),
          e === null
            ? ((i = _d()) === null &&
                ((i = Ey),
                (o = id()),
                (i.pooledCache = o),
                o.refCount++,
                o !== null && (i.pooledCacheLanes |= n),
                (i = o)),
              (t.memoizedState = { parent: r, cache: i }),
              pf(t),
              vu(t, rd, i))
            : ((e.lanes & n) !== 0 && (mf(e, t), xf(t, null, null, n), bf()),
              (i = e.memoizedState),
              (o = t.memoizedState),
              i.parent === r
                ? ((r = o.cache), vu(t, rd, r), r !== i.cache && xu(t, [rd], n, !0))
                : ((i = { parent: r, cache: r }),
                  (t.memoizedState = i),
                  t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = i),
                  vu(t, rd, r))),
          o_(e, t, t.pendingProps.children, n),
          t.child
        );
      case 30:
        return (
          t.stateNode === null &&
            (t.stateNode = { autoName: null, paired: null, clones: null, ref: null }),
          (r = t.pendingProps).name != null && r.name !== `auto`
            ? (t.flags |= e === null ? 18882560 : 18874368)
            : R && eu(t),
          e !== null && e.memoizedProps.name !== r.name ? (t.flags |= 4194816) : g_(e, t),
          o_(e, t, r.children, n),
          t.child
        );
      case 29:
        throw t.pendingProps;
    }
    throw Error(a(156, t.tag));
  }
  function f1(e) {
    e.flags |= 4;
  }
  function p1(e, t, n, r, i) {
    var a;
    if (
      ((a = !!(e.mode & 32)) &&
        (a = n === null ? l5(t, r) : l5(t, r) && (r.src !== n.src || r.srcSet !== n.srcSet)),
      a)
    ) {
      if (((e.flags |= 16777216), (i & 335544128) === i)) {
        if (e.stateNode.complete) {
          e.flags |= 8192;
        } else if (g4()) {
          e.flags |= 8192;
        } else {
          throw ((ef = Cd), xd);
        }
      }
    } else {
      e.flags &= -16777217;
    }
  }
  function m1(e, t) {
    if (t.type !== `stylesheet` || t.state.loading & 4) {
      e.flags &= -16777217;
    } else if (((e.flags |= 16777216), !u5(t))) {
      if (g4()) {
        e.flags |= 8192;
      } else {
        throw ((ef = Cd), xd);
      }
    }
  }
  function H(e, t) {
    t !== null && (e.flags |= 4),
      e.flags & 16384 && ((t = e.tag === 22 ? 536870912 : pn()), (e.lanes |= t), (u2 |= t));
  }
  function h1(e, t) {
    if (!R) {
      switch (e.tailMode) {
        case `visible`:
          break;
        case `collapsed`:
          for (var n = e.tail, r = null; n !== null; ) {
            n.alternate !== null && (r = n), (n = n.sibling);
          }
          r === null
            ? t || e.tail === null
              ? (e.tail = null)
              : (e.tail.sibling = null)
            : (r.sibling = null);
          break;
        default:
          for (t = e.tail, n = null; t !== null; ) {
            t.alternate !== null && (n = t), (t = t.sibling);
          }
          n === null ? (e.tail = null) : (n.sibling = null);
      }
    }
  }
  function g1(e) {
    var t = e.alternate !== null && e.alternate.child === e.child;
    var n = 0;
    var r = 0;
    if (t) {
      for (var i = e.child; i !== null; ) {
        (n |= i.lanes | i.childLanes),
          (r |= i.subtreeFlags & 0x47f00000),
          (r |= i.flags & 0x47f00000),
          (i.return = e),
          (i = i.sibling);
      }
    } else {
      for (i = e.child; i !== null; ) {
        (n |= i.lanes | i.childLanes),
          (r |= i.subtreeFlags),
          (r |= i.flags),
          (i.return = e),
          (i = i.sibling);
      }
    }
    return ((e.subtreeFlags |= r), (e.childLanes = n), t);
  }
  function _1(e, t, n) {
    var r = t.pendingProps;
    switch ((tu(t), t.tag)) {
      case 16:
      case 15:
      case 0:
      case 11:
      case 7:
      case 8:
      case 12:
      case 9:
      case 14:
      case 1:
        return (g1(t), null);
      case 3:
        return (
          (n = t.stateNode),
          (r = null),
          e !== null && (r = e.memoizedState.cache),
          t.memoizedState.cache !== r && (t.flags |= 2048),
          yu(rd),
          rt(),
          n.pendingContext && ((n.context = n.pendingContext), (n.pendingContext = null)),
          (e === null || e.child === null) &&
            (du(t)
              ? f1(t)
              : e === null ||
                (e.memoizedState.isDehydrated && !(t.flags & 256)) ||
                ((t.flags |= 1024), pu())),
          g1(t),
          null
        );
      case 26:
        var i = t.type;
        var o = t.memoizedState;
        return (
          e === null
            ? (f1(t), o === null ? (g1(t), p1(t, i, null, r, n)) : (g1(t), m1(t, o)))
            : o
              ? o === e.memoizedState
                ? (g1(t), (t.flags &= -16777217))
                : (f1(t), g1(t), m1(t, o))
              : ((e = e.memoizedProps) !== r && f1(t), g1(t), p1(t, i, e, r, n)),
          null
        );
      case 27:
        if ((at(t), (n = tt.current), (i = t.type), e !== null && t.stateNode != null)) {
          e.memoizedProps !== r && f1(t);
        } else {
          if (!r) {
            if (t.stateNode === null) {
              throw Error(a(166));
            }
            return (g1(t), (t.subtreeFlags &= -33554433), null);
          }
          (e = Ee.current), du(t) ? lu(t, e) : ((e = fx(i, r, n)), (t.stateNode = e), f1(t));
        }
        return (g1(t), (t.subtreeFlags &= -33554433), null);
      case 5:
        if ((at(t), (i = t.type), e !== null && t.stateNode != null)) {
          e.memoizedProps !== r && f1(t);
        } else {
          if (!r) {
            if (t.stateNode === null) {
              throw Error(a(166));
            }
            return (g1(t), (t.subtreeFlags &= -33554433), null);
          }
          if (((o = Ee.current), du(t))) {
            lu(t, o);
          } else {
            var s = cb(tt.current);
            switch (o) {
              case 1:
                o = s.createElementNS(`http://www.w3.org/2000/svg`, i);
                break;
              case 2:
                o = s.createElementNS(`http://www.w3.org/1998/Math/MathML`, i);
                break;
              default:
                switch (i) {
                  case `svg`:
                    o = s.createElementNS(`http://www.w3.org/2000/svg`, i);
                    break;
                  case `math`:
                    o = s.createElementNS(`http://www.w3.org/1998/Math/MathML`, i);
                    break;
                  case `script`:
                    (o = s.createElement(`div`)),
                      (o.innerHTML = `<script><\/script>`),
                      (o = o.removeChild(o.firstChild));
                    break;
                  case `select`:
                    (o =
                      typeof r.is == `string`
                        ? s.createElement(`select`, { is: r.is })
                        : s.createElement(`select`)),
                      r.multiple ? (o.multiple = !0) : r.size && (o.size = r.size);
                    break;
                  default:
                    o =
                      typeof r.is == `string`
                        ? s.createElement(i, { is: r.is })
                        : s.createElement(i);
                }
            }
            (o[wn] = t), (o[Tn] = r);
            e: for (s = t.child; s !== null; ) {
              if (s.tag === 5 || s.tag === 6) {
                o.appendChild(s.stateNode);
              } else if (s.tag !== 4 && s.tag !== 27 && s.child !== null) {
                (s.child.return = s), (s = s.child);
                continue;
              }
              if (s === t) {
                break;
              }
              for (; s.sibling === null; ) {
                if (s.return === null || s.return === t) {
                  break e;
                }
                s = s.return;
              }
              (s.sibling.return = s.return), (s = s.sibling);
            }
            switch (((t.stateNode = o), tb(o, i, r), i)) {
              case `button`:
              case `input`:
              case `select`:
              case `textarea`:
                r = !!r.autoFocus;
                break;
              case `img`:
                r = !0;
                break;
              default:
                r = !1;
            }
            r && f1(t);
          }
        }
        return (
          g1(t),
          (t.subtreeFlags &= -33554433),
          p1(t, t.type, e === null ? null : e.memoizedProps, t.pendingProps, n),
          null
        );
      case 6:
        if (e && t.stateNode != null) {
          e.memoizedProps !== r && f1(t);
        } else {
          if (typeof r != `string` && t.stateNode === null) {
            throw Error(a(166));
          }
          if (((e = tt.current), du(t))) {
            if (((e = t.stateNode), (n = t.memoizedProps), (r = null), (i = ru) !== null)) {
              switch (i.tag) {
                case 27:
                case 5:
                  r = i.memoizedProps;
              }
            }
            (e[wn] = t),
              (e = !!(
                e.nodeValue === n ||
                (r !== null && !0 === r.suppressHydrationWarning) ||
                T6(e.nodeValue, n)
              )) || cu(t, !0);
          } else {
            (e = cb(e).createTextNode(r)), (e[wn] = t), (t.stateNode = e);
          }
        }
        return (g1(t), null);
      case 31:
        if (((n = t.memoizedState), e === null || e.memoizedState !== null)) {
          if (((r = du(t)), n !== null)) {
            if (e === null) {
              if (!r) {
                throw Error(a(318));
              }
              if (((e = t.memoizedState), !(e = e === null ? null : e.dehydrated))) {
                throw Error(a(557));
              }
              e[wn] = t;
            } else {
              fu(), !(t.flags & 128) && (t.memoizedState = null), (t.flags |= 4);
            }
            g1(t), (e = !1);
          } else {
            (n = pu()),
              e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = n),
              (e = !0);
          }
          if (!e) {
            return t.flags & 256 ? (cp(t), t) : (cp(t), null);
          }
          if (t.flags & 128) {
            throw Error(a(558));
          }
        }
        return (g1(t), null);
      case 13:
        if (
          ((r = t.memoizedState),
          e === null || (e.memoizedState !== null && e.memoizedState.dehydrated !== null))
        ) {
          if (((i = du(t)), r !== null && r.dehydrated !== null)) {
            if (e === null) {
              if (!i) {
                throw Error(a(318));
              }
              if (((i = t.memoizedState), !(i = i === null ? null : i.dehydrated))) {
                throw Error(a(317));
              }
              i[wn] = t;
            } else {
              fu(), !(t.flags & 128) && (t.memoizedState = null), (t.flags |= 4);
            }
            g1(t), (i = !1);
          } else {
            (i = pu()),
              e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = i),
              (i = !0);
          }
          if (!i) {
            return t.flags & 256 ? (cp(t), t) : (cp(t), null);
          }
        }
        return (
          cp(t),
          t.flags & 128
            ? ((t.lanes = n), t)
            : ((n = r !== null),
              (e = e !== null && e.memoizedState !== null),
              n &&
                ((r = t.child),
                (i = null),
                r.alternate !== null &&
                  r.alternate.memoizedState !== null &&
                  r.alternate.memoizedState.cachePool !== null &&
                  (i = r.alternate.memoizedState.cachePool.pool),
                (o = null),
                r.memoizedState !== null &&
                  r.memoizedState.cachePool !== null &&
                  (o = r.memoizedState.cachePool.pool),
                o !== i && (r.flags |= 2048)),
              n !== e && n && (t.child.flags |= 8192),
              H(t, t.updateQueue),
              g1(t),
              null)
        );
      case 4:
        return (
          rt(), e === null && h6(t.stateNode.containerInfo), (t.flags |= 67108864), g1(t), null
        );
      case 10:
        return (yu(t.type), g1(t), null);
      case 19:
        if ((dp(t), (r = t.memoizedState) === null)) {
          return (g1(t), null);
        }
        if (((i = !!(t.flags & 128)), (o = r.rendering) === null)) {
          if (i) {
            h1(r, !1);
          } else {
            if (a2 !== 0 || (e !== null && e.flags & 128)) {
              for (e = t.child; e !== null; ) {
                if ((o = fp(e)) !== null) {
                  for (
                    t.flags |= 128,
                      h1(r, !1),
                      e = o.updateQueue,
                      t.updateQueue = e,
                      H(t, e),
                      t.subtreeFlags = 0,
                      e = n,
                      n = t.child;
                    n !== null;
                  ) {
                    cl(n, e), (n = n.sibling);
                  }
                  return (up(t, (lp.current & 1) | 2), R && Tl(t, r.treeForkCount), t.child);
                }
                e = e.sibling;
              }
            }
            r.tail !== null &&
              _t() > g2 &&
              ((t.flags |= 128), (i = !0), h1(r, !1), (t.lanes = 4194304));
          }
        } else {
          if (!i) {
            if ((e = fp(o)) !== null) {
              if (
                ((t.flags |= 128),
                (i = !0),
                (e = e.updateQueue),
                (t.updateQueue = e),
                H(t, e),
                h1(r, !0),
                r.tail === null &&
                  r.tailMode !== `collapsed` &&
                  r.tailMode !== `visible` &&
                  !o.alternate &&
                  !R)
              ) {
                return (g1(t), null);
              }
            } else {
              2 * _t() - r.renderingStartTime > g2 &&
                n !== 536870912 &&
                ((t.flags |= 128), (i = !0), h1(r, !1), (t.lanes = 4194304));
            }
          }
          r.isBackwards
            ? ((o.sibling = t.child), (t.child = o))
            : ((e = r.last) === null ? (t.child = o) : (e.sibling = o), (r.last = o));
        }
        if (r.tail !== null) {
          e = r.tail;
          e: {
            for (n = e; n !== null; ) {
              if (n.alternate !== null) {
                n = !1;
                break e;
              }
              n = n.sibling;
            }
            n = !0;
          }
          return (
            (r.rendering = e),
            (r.tail = e.sibling),
            (r.renderingStartTime = _t()),
            (e.sibling = null),
            (o = lp.current),
            (o = i ? (o & 1) | 2 : o & 1),
            r.tailMode === `visible` || r.tailMode === `collapsed` || !n || R
              ? up(t, o)
              : ((n = o), Te(np, t), Te(lp, n), rp === null && (rp = t)),
            R && Tl(t, r.treeForkCount),
            e
          );
        }
        return (g1(t), null);
      case 22:
      case 23:
        return (
          cp(t),
          tp(),
          (r = t.memoizedState !== null),
          e === null
            ? r && (t.flags |= 8192)
            : (e.memoizedState !== null) !== r && (t.flags |= 8192),
          r
            ? n & 536870912 && !(t.flags & 128) && (g1(t), t.subtreeFlags & 6 && (t.flags |= 8192))
            : g1(t),
          (n = t.updateQueue) !== null && H(t, n.retryQueue),
          (n = null),
          e !== null &&
            e.memoizedState !== null &&
            e.memoizedState.cachePool !== null &&
            (n = e.memoizedState.cachePool.pool),
          (r = null),
          t.memoizedState !== null &&
            t.memoizedState.cachePool !== null &&
            (r = t.memoizedState.cachePool.pool),
          r !== n && (t.flags |= 2048),
          e !== null && we(gd),
          null
        );
      case 24:
        return (
          (n = null),
          e !== null && (n = e.memoizedState.cache),
          t.memoizedState.cache !== n && (t.flags |= 2048),
          yu(rd),
          g1(t),
          null
        );
      case 25:
        return null;
      case 30:
        return ((t.flags |= 33554432), g1(t), null);
    }
    throw Error(a(156, t.tag));
  }
  function v1(e, t) {
    switch ((tu(t), t.tag)) {
      case 1:
        return (e = t.flags) & 65536 ? ((t.flags = (e & -65537) | 128), t) : null;
      case 3:
        return (
          yu(rd),
          rt(),
          (e = t.flags) & 65536 && !(e & 128) ? ((t.flags = (e & -65537) | 128), t) : null
        );
      case 26:
      case 27:
      case 5:
        return (at(t), null);
      case 31:
        if (t.memoizedState !== null) {
          if ((cp(t), t.alternate === null)) {
            throw Error(a(340));
          }
          fu();
        }
        return (e = t.flags) & 65536 ? ((t.flags = (e & -65537) | 128), t) : null;
      case 13:
        if ((cp(t), (e = t.memoizedState) !== null && e.dehydrated !== null)) {
          if (t.alternate === null) {
            throw Error(a(340));
          }
          fu();
        }
        return (e = t.flags) & 65536 ? ((t.flags = (e & -65537) | 128), t) : null;
      case 19:
        return (
          dp(t),
          (e = t.flags) & 65536
            ? ((t.flags = (e & -65537) | 128),
              (e = t.memoizedState) !== null && ((e.rendering = null), (e.tail = null)),
              (t.flags |= 4),
              t)
            : null
        );
      case 4:
        return (rt(), null);
      case 10:
        return (yu(t.type), null);
      case 22:
      case 23:
        return (
          cp(t),
          tp(),
          e !== null && we(gd),
          (e = t.flags) & 65536 ? ((t.flags = (e & -65537) | 128), t) : null
        );
      case 24:
        return (yu(rd), null);
      default:
        return null;
    }
  }
  function y1(e, t) {
    switch ((tu(t), t.tag)) {
      case 3:
        yu(rd), rt();
        break;
      case 26:
      case 27:
      case 5:
        at(t);
        break;
      case 4:
        rt();
        break;
      case 31:
        t.memoizedState !== null && cp(t);
        break;
      case 13:
        cp(t);
        break;
      case 19:
        dp(t);
        break;
      case 10:
        yu(t.type);
        break;
      case 22:
      case 23:
        cp(t), tp(), e !== null && we(gd);
        break;
      case 24:
        yu(rd);
    }
  }
  function b1(e, t) {
    try {
      var n = t.updateQueue;
      var r = n === null ? null : n.lastEffect;
      if (r !== null) {
        var i = r.next;
        n = i;
        do {
          if ((n.tag & e) === e) {
            r = void 0;
            var a = n.create;
            var o = n.inst;
            (r = a()), (o.destroy = r);
          }
          n = n.next;
        } while (n !== i);
      }
    } catch (e) {
      p3(t, t.return, e);
    }
  }
  function x1(e, t, n) {
    try {
      var r = t.updateQueue;
      var i = r === null ? null : r.lastEffect;
      if (i !== null) {
        var a = i.next;
        r = a;
        do {
          if ((r.tag & e) === e) {
            var o = r.inst;
            var s = o.destroy;
            if (s !== void 0) {
              (o.destroy = void 0), (i = t);
              var c = n;
              var l = s;
              try {
                l();
              } catch (e) {
                p3(i, c, e);
              }
            }
          }
          r = r.next;
        } while (r !== a);
      }
    } catch (e) {
      p3(t, t.return, e);
    }
  }
  function S1(e) {
    var t = e.updateQueue;
    if (t !== null) {
      var n = e.stateNode;
      try {
        Cf(t, n);
      } catch (t) {
        p3(e, e.return, t);
      }
    }
  }
  function C1(e, t, n) {
    (n.props = xg(e.type, e.memoizedProps)), (n.state = e.memoizedState);
    try {
      n.componentWillUnmount();
    } catch (n) {
      p3(e, t, n);
    }
  }
  function w1(e, t) {
    try {
      var n = e.ref;
      if (n !== null) {
        switch (e.tag) {
          case 26:
          case 27:
          case 5:
            var r = e.stateNode;
            break;
          case 30:
            var i = e.stateNode;
            var a = _c(e.memoizedProps, i);
            (i.ref === null || i.ref.name !== a) && (i.ref = a8(a)), (r = i.ref);
            break;
          case 7:
            if (e.stateNode === null) {
              var o = new o8(e);
              m(e.child, !1, C8, o, void 0, void 0), (e.stateNode = o);
            }
            r = e.stateNode;
            break;
          default:
            r = e.stateNode;
        }
        typeof n == `function` ? (e.refCleanup = n(r)) : (n.current = r);
      }
    } catch (n) {
      p3(e, t, n);
    }
  }
  function T1(e, t) {
    var n = e.ref;
    var r = e.refCleanup;
    if (n !== null) {
      if (typeof r == `function`) {
        try {
          r();
        } catch (n) {
          p3(e, t, n);
        } finally {
          (e.refCleanup = null), (e = e.alternate) != null && (e.refCleanup = null);
        }
      } else if (typeof n == `function`) {
        try {
          n(null);
        } catch (n) {
          p3(e, t, n);
        }
      } else {
        n.current = null;
      }
    }
  }
  function E1(e, t) {
    if ((e.tag === 5 || e.tag === 27 || e.tag === 6) && e.alternate === null && t !== null) {
      for (var n = 0; n < t.length; n++) {
        T8(e.stateNode, t[n]);
      }
    }
  }
  function e0(e) {
    for (var t = e.return; t !== null && (r0(t) && T8(e.stateNode, t.stateNode), !n0(t)); ) {
      t = t.return;
    }
  }
  function t0(e) {
    for (var t = e.return; t !== null && (r0(t) && E8(e.stateNode, t.stateNode), !n0(t)); ) {
      t = t.return;
    }
  }
  function n0(e) {
    return e.tag === 5 || e.tag === 3 || e.tag === 27;
  }
  function r0(e) {
    return e && e.tag === 7 && e.stateNode !== null;
  }
  function i0(e) {
    var t = e.type;
    var n = e.memoizedProps;
    var r = e.stateNode;
    try {
      switch (t) {
        case `button`:
        case `input`:
        case `select`:
        case `textarea`:
          n.autoFocus && r.focus();
          break;
        case `img`:
          n.src ? (r.src = n.src) : n.srcSet && (r.srcset = n.srcSet);
      }
    } catch (t) {
      p3(e, e.return, t);
    }
  }
  function a0(e, t, n) {
    try {
      var r = e.stateNode;
      rb(r, e.type, n, t), (r[Tn] = t);
    } catch (t) {
      p3(e, e.return, t);
    }
  }
  function o0(e) {
    return (
      e.tag === 5 || e.tag === 3 || e.tag === 26 || (e.tag === 27 && bb(e.type)) || e.tag === 4
    );
  }
  function s0(e) {
    e: for (;;) {
      for (; e.sibling === null; ) {
        if (e.return === null || o0(e.return)) {
          return null;
        }
        e = e.return;
      }
      for (
        e.sibling.return = e.return, e = e.sibling;
        e.tag !== 5 && e.tag !== 6 && e.tag !== 18;
      ) {
        if ((e.tag === 27 && bb(e.type)) || e.flags & 2 || e.child === null || e.tag === 4) {
          continue e;
        }
        (e.child.return = e), (e = e.child);
      }
      if (!(e.flags & 2)) {
        return e.stateNode;
      }
    }
  }
  function c0(e, t, n, r) {
    var i = e.tag;
    if (i === 5 || i === 6) {
      (i = e.stateNode),
        t
          ? (n.nodeType === 9
              ? n.body
              : n.nodeName === `HTML`
                ? n.ownerDocument.body
                : n
            ).insertBefore(i, t)
          : ((t =
              n.nodeType === 9
                ? n.body
                : n.nodeName === `HTML`
                  ? n.ownerDocument.body
                  : n).appendChild(i),
            (n = n._reactRootContainer) != null || t.onclick !== null || (t.onclick = yi)),
        E1(e, r),
        (I = !0);
    } else if (
      i !== 4 &&
      (i === 27 && (E1(e, r), (r = null), bb(e.type) && ((n = e.stateNode), (t = null))),
      (e = e.child) !== null)
    ) {
      for (c0(e, t, n, r), e = e.sibling; e !== null; ) {
        c0(e, t, n, r), (e = e.sibling);
      }
    }
  }
  function l0(e, t, n, r) {
    var i = e.tag;
    if (i === 5 || i === 6) {
      (i = e.stateNode), t ? n.insertBefore(i, t) : n.appendChild(i), E1(e, r), (I = !0);
    } else if (
      i !== 4 &&
      (i === 27 && (E1(e, r), (r = null), bb(e.type) && (n = e.stateNode)), (e = e.child) !== null)
    ) {
      for (l0(e, t, n, r), e = e.sibling; e !== null; ) {
        l0(e, t, n, r), (e = e.sibling);
      }
    }
  }
  function u0(e) {
    var t = e.stateNode;
    var n = e.memoizedProps;
    try {
      for (var r = e.type, i = t.attributes; i.length; ) {
        t.removeAttributeNode(i[0]);
      }
      tb(t, r, n), (t[wn] = e), (t[Tn] = n);
    } catch (t) {
      p3(e, e.return, t);
    }
  }
  var d0 = !1;
  var f0 = null;
  function p0(e) {
    (e.tag === 30 || e.subtreeFlags & 33554432) && (d0 = !0);
  }
  var m0 = null;
  function h0() {
    var e = m0;
    return ((m0 = null), e);
  }
  var g0 = 0;
  function _0(e, t, n, r, i) {
    return ((g0 = 0), v0(e.child, t, n, r, i));
  }
  function v0(e, t, n, r, i) {
    for (var a = !1; e !== null; ) {
      if (e.tag === 5) {
        var o = e.stateNode;
        if (r !== null) {
          var s = Eb(o);
          r.push(s), s.view && (a = !0);
        } else {
          a || (Eb(o).view && (a = !0));
        }
        (d0 = !0), Cb(o, g0 === 0 ? t : t + `_` + g0, n), g0++;
      } else {
        (e.tag === 22 && e.memoizedState !== null) ||
          (e.tag === 30 && i) ||
          (v0(e.child, t, n, r, i) && (a = !0));
      }
      e = e.sibling;
    }
    return a;
  }
  function y0(e, t) {
    for (; e !== null; ) {
      e.tag === 5
        ? wb(e.stateNode, e.memoizedProps)
        : (e.tag === 22 && e.memoizedState !== null) || (e.tag === 30 && t) || y0(e.child, t),
        (e = e.sibling);
    }
  }
  function b0(e) {
    if (e.subtreeFlags & 18874368) {
      for (e = e.child; e !== null; ) {
        if (
          (e.tag !== 22 || e.memoizedState === null) &&
          (b0(e), e.tag === 30 && e.flags & 18874368 && e.stateNode.paired)
        ) {
          var t = e.memoizedProps;
          if (t.name == null || t.name === `auto`) {
            throw Error(a(544));
          }
          var n = t.name;
          (t = yc(t.default, t.share)) !== `none` && (_0(e, n, t, null, !1) || y0(e.child, !1));
        }
        e = e.sibling;
      }
    }
  }
  function x0(e, t) {
    if (e.tag === 30) {
      var n = e.stateNode;
      var r = e.memoizedProps;
      var i = _c(r, n);
      var a = yc(r.default, n.paired ? r.share : r.enter);
      a === `none`
        ? b0(e)
        : _0(e, i, a, null, !1)
          ? (b0(e), n.paired || t || o4(e, r.onEnter))
          : y0(e.child, !1);
    } else if (e.subtreeFlags & 33554432) {
      for (e = e.child; e !== null; ) {
        x0(e, t), (e = e.sibling);
      }
    } else {
      b0(e);
    }
  }
  function S0(e) {
    if (f0 !== null && f0.size !== 0) {
      var t = f0;
      if (e.subtreeFlags & 18874368) {
        for (e = e.child; e !== null; ) {
          if (e.tag !== 22 || e.memoizedState === null) {
            if (e.tag === 30 && e.flags & 18874368) {
              var n = e.memoizedProps;
              var r = n.name;
              if (r != null && r !== `auto`) {
                var i = t.get(r);
                if (i !== void 0) {
                  var a = yc(n.default, n.share);
                  if (
                    (a !== `none` &&
                      (_0(e, r, a, null, !1)
                        ? ((a = e.stateNode), (i.paired = a), (a.paired = i), o4(e, n.onShare))
                        : y0(e.child, !1)),
                    t.delete(r),
                    t.size === 0)
                  ) {
                    break;
                  }
                }
              }
            }
            S0(e);
          }
          e = e.sibling;
        }
      }
    }
  }
  function C0(e) {
    if (e.tag === 30) {
      var t = e.memoizedProps;
      var n = _c(t, e.stateNode);
      var r = f0 === null ? void 0 : f0.get(n);
      var i = yc(t.default, r === void 0 ? t.exit : t.share);
      i !== `none` &&
        (_0(e, n, i, null, !1)
          ? r === void 0
            ? o4(e, t.onExit)
            : ((i = e.stateNode), (r.paired = i), (i.paired = r), f0.delete(n), o4(e, t.onShare))
          : y0(e.child, !1)),
        f0 !== null && S0(e);
    } else if (e.subtreeFlags & 33554432) {
      for (e = e.child; e !== null; ) {
        C0(e), (e = e.sibling);
      }
    } else {
      f0 !== null && S0(e);
    }
  }
  function w0(e) {
    for (e = e.child; e !== null; ) {
      if (e.tag === 30) {
        var t = e.memoizedProps;
        var n = _c(t, e.stateNode);
        (t = yc(t.default, t.update)),
          (e.flags &= -5),
          t !== `none` && _0(e, n, t, (e.memoizedState = []), !1);
      } else {
        e.subtreeFlags & 33554432 && w0(e);
      }
      e = e.sibling;
    }
  }
  function T0(e) {
    if (e.subtreeFlags & 18874368) {
      for (e = e.child; e !== null; ) {
        if (e.tag !== 22 || e.memoizedState === null) {
          if (e.tag === 30 && e.flags & 18874368) {
            var t = e.stateNode;
            t.paired !== null && ((t.paired = null), y0(e.child, !1));
          }
          T0(e);
        }
        e = e.sibling;
      }
    }
  }
  function E0(e) {
    if (e.tag === 30) {
      (e.stateNode.paired = null), y0(e.child, !1), T0(e);
    } else if (e.subtreeFlags & 33554432) {
      for (e = e.child; e !== null; ) {
        E0(e), (e = e.sibling);
      }
    } else {
      T0(e);
    }
  }
  function ev(e) {
    for (e = e.child; e !== null; ) {
      e.tag === 30 ? y0(e.child, !1) : e.subtreeFlags & 33554432 && ev(e), (e = e.sibling);
    }
  }
  function tv(e, t, n, r, i, a, o) {
    for (var s = !1; t !== null; ) {
      if (t.tag === 5) {
        var c = t.stateNode;
        if (a !== null && g0 < a.length) {
          var l = a[g0];
          var u = Eb(c);
          (l.view || u.view) && (s = !0);
          var d;
          if ((d = !(e.flags & 4))) {
            if (u.clip) {
              d = !0;
            } else {
              d = l.rect;
              var f = u.rect;
              d = d.y !== f.y || d.x !== f.x || d.height !== f.height || d.width !== f.width;
            }
          }
          d && (e.flags |= 4),
            u.abs
              ? (u = !l.abs)
              : ((l = l.rect), (u = u.rect), (u = l.height !== u.height || l.width !== u.width)),
            u && (e.flags |= 32);
        } else {
          e.flags |= 32;
        }
        e.flags & 4 && Cb(c, g0 === 0 ? n : n + `_` + g0, i),
          (s && e.flags & 4) ||
            (m0 === null && (m0 = []), m0.push(c, g0 === 0 ? r : r + `_` + g0, t.memoizedProps)),
          g0++;
      } else {
        (t.tag !== 22 || t.memoizedState === null) &&
          (t.tag === 30 && o
            ? (e.flags |= t.flags & 32)
            : tv(e, t.child, n, r, i, a, o) && (s = !0));
      }
      t = t.sibling;
    }
    return s;
  }
  function nv(e, t) {
    for (e = e.child; e !== null; ) {
      if (e.tag === 30) {
        var n = e.memoizedProps;
        var r = e.stateNode;
        var i = _c(n, r);
        var a = yc(n.default, n.update);
        if (t) {
          r = r.clones;
          var o = r === null ? null : r.map(e8);
        } else {
          (o = e.memoizedState), (e.memoizedState = null);
        }
        r = e;
        var s = e.child;
        (g0 = 0), (i = tv(r, s, i, i, a, o, !1)), e.flags & 4 && i && (t || o4(e, n.onUpdate));
      } else {
        e.subtreeFlags & 33554432 && nv(e, t);
      }
      e = e.sibling;
    }
  }
  var rv = !1;
  var U = !1;
  var iv = !1;
  var av = !1;
  var ov = typeof WeakSet == `function` ? WeakSet : Set;
  var sv = null;
  var cv = !1;
  var lv = !1;
  var uv = !1;
  var dv = !1;
  function fv(e, t, n) {
    if (((e = e.containerInfo), (ob = n7), (e = bs(e)), xs(e))) {
      if (`selectionStart` in e) {
        var r = { start: e.selectionStart, end: e.selectionEnd };
      } else {
        e: {
          r = ((r = e.ownerDocument) && r.defaultView) || window;
          var i = r.getSelection && r.getSelection();
          if (i && i.rangeCount !== 0) {
            r = i.anchorNode;
            var a = i.anchorOffset;
            var o = i.focusNode;
            i = i.focusOffset;
            try {
              r.nodeType, o.nodeType;
            } catch {
              r = null;
              break e;
            }
            var s = 0;
            var c = -1;
            var l = -1;
            var u = 0;
            var d = 0;
            var f = e;
            var p = null;
            t: for (;;) {
              for (
                var m;
                f !== r || (a !== 0 && f.nodeType !== 3) || (c = s + a),
                  f !== o || (i !== 0 && f.nodeType !== 3) || (l = s + i),
                  f.nodeType === 3 && (s += f.nodeValue.length),
                  (m = f.firstChild) !== null;
              ) {
                (p = f), (f = m);
              }
              for (;;) {
                if (f === e) {
                  break t;
                }
                if (
                  (p === r && ++u === a && (c = s),
                  p === o && ++d === i && (l = s),
                  (m = f.nextSibling) !== null)
                ) {
                  break;
                }
                (f = p), (p = f.parentNode);
              }
              f = m;
            }
            r = c === -1 || l === -1 ? null : { start: c, end: l };
          } else {
            r = null;
          }
        }
      }
      r ||= { start: 0, end: 0 };
    } else {
      r = null;
    }
    for (
      sb = { focusedElem: e, selectionRange: r },
        n7 = !1,
        n = (n & 335544064) === n,
        sv = t,
        t = n ? 9270 : 1024;
      sv !== null;
    ) {
      if (((e = sv), n && (r = e.deletions) !== null)) {
        for (a = 0; a < r.length; a++) {
          n && C0(r[a]);
        }
      }
      if (e.alternate === null && e.flags & 2) {
        n && p0(e), pv(n);
      } else {
        if (e.tag === 22) {
          if (((r = e.alternate), e.memoizedState !== null)) {
            r !== null && r.memoizedState === null && n && C0(r), pv(n);
            continue;
          }
          if (r !== null && r.memoizedState !== null) {
            n && p0(e), pv(n);
            continue;
          }
        }
        (r = e.child),
          (e.subtreeFlags & t) !== 0 && r !== null
            ? ((r.return = e), (sv = r))
            : (n && w0(e), pv(n));
      }
    }
    f0 = null;
  }
  function pv(e) {
    for (; sv !== null; ) {
      var t = sv;
      var n = e;
      var r = t.alternate;
      var i = t.flags;
      switch (t.tag) {
        case 0:
        case 11:
        case 15:
          break;
        case 1:
          if (i & 1024 && r !== null) {
            (n = void 0), (i = r.memoizedProps), (r = r.memoizedState);
            var o = t.stateNode;
            try {
              var s = xg(t.type, i);
              (n = o.getSnapshotBeforeUpdate(s, r)), (o.__reactInternalSnapshotBeforeUpdate = n);
            } catch (e) {
              p3(t, t.return, e);
            }
          }
          break;
        case 3:
          if (i & 1024) {
            if (((r = t.stateNode.containerInfo), (n = r.nodeType) === 9)) {
              ex(r);
            } else if (n === 1) {
              switch (r.nodeName) {
                case `HEAD`:
                case `HTML`:
                case `BODY`:
                  ex(r);
                  break;
                default:
                  r.textContent = ``;
              }
            }
          }
          break;
        case 5:
        case 26:
        case 27:
        case 6:
        case 4:
        case 17:
          break;
        case 30:
          n &&
            r !== null &&
            ((n = _c(r.memoizedProps, r.stateNode)),
            (i = t.memoizedProps),
            (i = yc(i.default, i.update)) !== `none` && _0(r, n, i, (r.memoizedState = []), !0));
          break;
        default:
          if (i & 1024) {
            throw Error(a(163));
          }
      }
      if ((r = t.sibling) !== null) {
        (r.return = t.return), (sv = r);
        break;
      }
      sv = t.return;
    }
  }
  function mv(e, t, n) {
    var r = n.flags;
    switch (n.tag) {
      case 0:
      case 11:
      case 15:
        sy(e, n), r & 4 && b1(5, n);
        break;
      case 1:
        if ((sy(e, n), r & 4)) {
          if (((e = n.stateNode), t === null)) {
            try {
              e.componentDidMount();
            } catch (e) {
              p3(n, n.return, e);
            }
          } else {
            var i = xg(n.type, t.memoizedProps);
            t = t.memoizedState;
            try {
              e.componentDidUpdate(i, t, e.__reactInternalSnapshotBeforeUpdate);
            } catch (e) {
              p3(n, n.return, e);
            }
          }
        }
        r & 64 && S1(n), r & 512 && w1(n, n.return);
        break;
      case 3:
        if ((sy(e, n), r & 64 && (e = n.updateQueue) !== null)) {
          if (((t = null), n.child !== null)) {
            switch (n.child.tag) {
              case 27:
              case 5:
              case 1:
                t = n.child.stateNode;
            }
          }
          try {
            Cf(e, t);
          } catch (e) {
            p3(n, n.return, e);
          }
        }
        break;
      case 27:
        t === null && r & 4 && u0(n);
      case 26:
      case 5:
        sy(e, n), t === null && r & 4 && i0(n), r & 512 && w1(n, n.return);
        break;
      case 12:
        sy(e, n);
        break;
      case 31:
        sy(e, n), r & 4 && Cv(e, n);
        break;
      case 13:
        sy(e, n),
          r & 4 && wv(e, n),
          r & 64 &&
            (e = n.memoizedState) !== null &&
            (e = e.dehydrated) !== null &&
            ((n = _3.bind(null, n)), ox(e, n));
        break;
      case 22:
        if (!(r = n.memoizedState !== null || rv)) {
          var a = (t !== null && t.memoizedState !== null) || U;
          (t = rv),
            (i = U),
            (rv = r),
            (U = a) && !i ? ((r = 2), n.subtreeFlags & 8772 && (r |= 1), ly(e, n, r)) : sy(e, n),
            (rv = t),
            (U = i);
        }
        break;
      case 30:
        sy(e, n), r & 512 && w1(n, n.return);
        break;
      case 7:
        r & 512 && w1(n, n.return);
      default:
        sy(e, n);
    }
  }
  function hv(e, t) {
    for (e = e.child; e !== null; ) {
      gv(e, t), (e = e.sibling);
    }
  }
  function gv(e, t) {
    switch (e.tag) {
      case 5:
      case 26:
        try {
          var n = e.stateNode;
          if (t) {
            var r = n.style;
            typeof r.setProperty == `function`
              ? r.setProperty(`display`, `none`, `important`)
              : (r.display = `none`);
          } else {
            var i = e.stateNode;
            var a = e.memoizedProps.style;
            var o = a != null && a.hasOwnProperty(`display`) ? a.display : null;
            i.style.display = o == null || typeof o == `boolean` ? `` : (`` + o).trim();
          }
        } catch (t) {
          p3(e, e.return, t);
        }
        _v(e, t);
        break;
      case 6:
        try {
          (e.stateNode.nodeValue = t ? `` : e.memoizedProps), (I = !0);
        } catch (t) {
          p3(e, e.return, t);
        }
        break;
      case 18:
        try {
          var s = e.stateNode;
          t ? Sb(s, !0) : Sb(e.stateNode, !1);
        } catch (t) {
          p3(e, e.return, t);
        }
        break;
      case 22:
      case 23:
        e.memoizedState === null && hv(e, t);
        break;
      default:
        hv(e, t);
    }
  }
  function _v(e, t) {
    if (e.subtreeFlags & 67108864) {
      for (e = e.child; e !== null; ) {
        e: {
          var n = e;
          var r = t;
          switch (n.tag) {
            case 4:
              gv(n, r);
              break e;
            case 22:
              n.memoizedState === null && _v(n, r);
              break e;
            default:
              _v(n, r);
          }
        }
        e = e.sibling;
      }
    }
  }
  function vv(e) {
    var t = e.alternate;
    t !== null && ((e.alternate = null), vv(t)),
      (e.child = null),
      (e.deletions = null),
      (e.sibling = null),
      e.tag === 5 && (t = e.stateNode) !== null && or(t),
      (e.stateNode = null),
      (e.return = null),
      (e.dependencies = null),
      (e.memoizedProps = null),
      (e.memoizedState = null),
      (e.pendingProps = null),
      (e.stateNode = null),
      (e.updateQueue = null);
  }
  var yv = null;
  var bv = !1;
  function xv(e, t, n) {
    for (n = n.child; n !== null; ) {
      Sv(e, t, n), (n = n.sibling);
    }
  }
  function Sv(e, t, n) {
    if (Et && typeof Et.onCommitFiberUnmount == `function`) {
      try {
        Et.onCommitFiberUnmount(Tt, n);
      } catch {}
    }
    switch (n.tag) {
      case 26:
        U || T1(n, t),
          xv(e, t, n),
          n.memoizedState
            ? n.memoizedState.count--
            : n.stateNode && !U && (n = n.stateNode).parentNode.removeChild(n);
        break;
      case 27:
        U || T1(n, t), t0(n);
        var r = yv;
        var i = bv;
        bb(n.type) && ((yv = n.stateNode), (bv = !1)),
          xv(e, t, n),
          px(n.stateNode, n.type, n.memoizedProps),
          (yv = r),
          (bv = i);
        break;
      case 5:
        U || T1(n, t), t0(n);
      case 6:
        if (
          (n.tag === 6 && t0(n),
          (r = yv),
          (i = bv),
          (yv = null),
          xv(e, t, n),
          (yv = r),
          (bv = i),
          yv !== null)
        ) {
          if (bv) {
            try {
              (yv.nodeType === 9
                ? yv.body
                : yv.nodeName === `HTML`
                  ? yv.ownerDocument.body
                  : yv
              ).removeChild(n.stateNode),
                (I = !0);
            } catch (e) {
              p3(n, t, e);
            }
          } else {
            try {
              yv.removeChild(n.stateNode), (I = !0);
            } catch (e) {
              p3(n, t, e);
            }
          }
        }
        break;
      case 18:
        yv !== null &&
          (bv
            ? ((e = yv),
              xb(
                e.nodeType === 9 ? e.body : e.nodeName === `HTML` ? e.ownerDocument.body : e,
                n.stateNode,
              ),
              t9(e))
            : xb(yv, n.stateNode));
        break;
      case 4:
        (r = yv),
          (i = bv),
          (yv = n.stateNode.containerInfo),
          (bv = !0),
          xv(e, t, n),
          (yv = r),
          (bv = i);
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        x1(2, n, t), U || x1(4, n, t), xv(e, t, n);
        break;
      case 1:
        U || (T1(n, t), typeof (r = n.stateNode).componentWillUnmount == `function` && C1(n, t, r)),
          xv(e, t, n);
        break;
      case 21:
        xv(e, t, n);
        break;
      case 22:
        (U = (r = U) || n.memoizedState !== null), xv(e, t, n), (U = r);
        break;
      case 30:
        T1(n, t), xv(e, t, n);
        break;
      case 7:
        U || T1(n, t), xv(e, t, n);
        break;
      default:
        xv(e, t, n);
    }
  }
  function Cv(e, t) {
    if (t.memoizedState === null && (e = t.alternate) !== null && (e = e.memoizedState) !== null) {
      e = e.dehydrated;
      try {
        t9(e);
      } catch (e) {
        p3(t, t.return, e);
      }
    }
  }
  function wv(e, t) {
    if (
      t.memoizedState === null &&
      (e = t.alternate) !== null &&
      (e = e.memoizedState) !== null &&
      (e = e.dehydrated) !== null
    ) {
      try {
        t9(e);
      } catch (e) {
        p3(t, t.return, e);
      }
    }
  }
  function Tv(e) {
    switch (e.tag) {
      case 31:
      case 13:
      case 19:
        var t = e.stateNode;
        return (t === null && (t = e.stateNode = new ov()), t);
      case 22:
        return (
          (e = e.stateNode), (t = e._retryCache) === null && (t = e._retryCache = new ov()), t
        );
      default:
        throw Error(a(435, e.tag));
    }
  }
  function Ev(e, t) {
    var n = Tv(e);
    t.forEach(function (t) {
      if (!n.has(t)) {
        n.add(t);
        var r = v3.bind(null, e, t);
        t.then(r, r);
      }
    });
  }
  function ey(e, t, n) {
    var r = t.deletions;
    if (r !== null) {
      for (var i = 0; i < r.length; i++) {
        var o = r[i];
        var s = e;
        var c = t;
        var l = c;
        e: for (; l !== null; ) {
          switch (l.tag) {
            case 27:
              if (bb(l.type)) {
                (yv = l.stateNode), (bv = !1);
                break e;
              }
              break;
            case 5:
              (yv = l.stateNode), (bv = !1);
              break e;
            case 3:
            case 4:
              (yv = l.stateNode.containerInfo), (bv = !0);
              break e;
          }
          l = l.return;
        }
        if (yv === null) {
          throw Error(a(160));
        }
        Sv(s, c, o),
          (yv = null),
          (bv = !1),
          (s = o.alternate) !== null && (s.return = null),
          (o.return = null);
      }
    }
    if (t.subtreeFlags & 13886) {
      for (t = t.child; t !== null; ) {
        ny(t, e, n), (t = t.sibling);
      }
    }
  }
  var ty = null;
  function ny(e, t, n) {
    var r = e.alternate;
    var i = e.flags;
    switch (e.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        if (i & 4 && ((r = e.updateQueue), (r = r === null ? null : r.events) !== null)) {
          for (var o = 0; o < r.length; o++) {
            var s = r[o];
            s.ref.impl = s.nextImpl;
          }
        }
        ey(t, e, n), ry(e), i & 4 && (x1(3, e, e.return), b1(3, e), x1(5, e, e.return));
        break;
      case 1:
        ey(t, e, n),
          ry(e),
          i & 512 && (U || r === null || T1(r, r.return)),
          i & 64 &&
            rv &&
            (e = e.updateQueue) !== null &&
            (t = e.callbacks) !== null &&
            ((n = e.shared.hiddenCallbacks),
            (e.shared.hiddenCallbacks = n === null ? t : n.concat(t)));
        break;
      case 26:
        if (
          ((o = ty), ey(t, e, n), ry(e), i & 512 && (U || r === null || T1(r, r.return)), i & 4)
        ) {
          if (((i = r === null ? null : r.memoizedState), (n = e.memoizedState), r === null)) {
            if (n === null) {
              if (e.stateNode === null) {
                if (rv) {
                  e.stateNode = db(e.type, e.memoizedProps, t.containerInfo, e);
                } else {
                  e: {
                    (t = e.type), (n = e.memoizedProps), (i = o.ownerDocument || o);
                    t: switch (t) {
                      case `title`:
                        (!(r = i.getElementsByTagName(`title`)[0]) ||
                          r[ir] ||
                          r[wn] ||
                          r.namespaceURI === `http://www.w3.org/2000/svg` ||
                          r.hasAttribute(`itemprop`)) &&
                          ((r = i.createElement(t)),
                          i.head.insertBefore(r, i.querySelector(`head > title`))),
                          tb(r, t, n),
                          (r[wn] = e),
                          dr(r),
                          (t = r);
                        break e;
                      case `link`:
                        if ((o = o5(`link`, `href`, i).get(t + (n.href || ``)))) {
                          for (s = 0; s < o.length; s++) {
                            if (
                              (r = o[s]).getAttribute(`href`) ===
                                (n.href == null || n.href === `` ? null : n.href) &&
                              r.getAttribute(`rel`) === (n.rel == null ? null : n.rel) &&
                              r.getAttribute(`title`) === (n.title == null ? null : n.title) &&
                              r.getAttribute(`crossorigin`) ===
                                (n.crossOrigin == null ? null : n.crossOrigin)
                            ) {
                              o.splice(s, 1);
                              break t;
                            }
                          }
                        }
                        (r = i.createElement(t)), tb(r, t, n), i.head.appendChild(r);
                        break;
                      case `meta`:
                        if ((o = o5(`meta`, `content`, i).get(t + (n.content || ``)))) {
                          for (s = 0; s < o.length; s++) {
                            if (
                              (r = o[s]).getAttribute(`content`) ===
                                (n.content == null ? null : `` + n.content) &&
                              r.getAttribute(`name`) === (n.name == null ? null : n.name) &&
                              r.getAttribute(`property`) ===
                                (n.property == null ? null : n.property) &&
                              r.getAttribute(`http-equiv`) ===
                                (n.httpEquiv == null ? null : n.httpEquiv) &&
                              r.getAttribute(`charset`) === (n.charSet == null ? null : n.charSet)
                            ) {
                              o.splice(s, 1);
                              break t;
                            }
                          }
                        }
                        (r = i.createElement(t)), tb(r, t, n), i.head.appendChild(r);
                        break;
                      default:
                        throw Error(a(468, t));
                    }
                    (r[wn] = e), dr(r), (t = r);
                  }
                  e.stateNode = t;
                }
              } else {
                rv || s5(o, e.type, e.stateNode);
              }
            } else {
              e.stateNode = t5(o, n, e.memoizedProps);
            }
          } else {
            i === n
              ? n === null && e.stateNode !== null && a0(e, e.memoizedProps, r.memoizedProps)
              : (i === null
                  ? (t = r.stateNode) === null || U || t.parentNode.removeChild(t)
                  : i.count--,
                n === null ? rv || s5(o, e.type, e.stateNode) : t5(o, n, e.memoizedProps));
          }
        }
        break;
      case 27:
        ey(t, e, n),
          ry(e),
          i & 512 && (U || r === null || T1(r, r.return)),
          r !== null && i & 4 && a0(e, e.memoizedProps, r.memoizedProps);
        break;
      case 5:
        if (
          ((o = iv),
          (iv = !1),
          ey(t, e, n),
          (iv = o),
          ry(e),
          i & 512 && (U || r === null || T1(r, r.return)),
          e.flags & 32)
        ) {
          t = e.stateNode;
          try {
            di(t, ``), (I = !0);
          } catch (t) {
            p3(e, e.return, t);
          }
        }
        i & 4 &&
          e.stateNode != null &&
          ((t = e.memoizedProps), a0(e, t, r === null ? t : r.memoizedProps)),
          i & 1024 && (av = !0);
        break;
      case 6:
        if ((ey(t, e, n), ry(e), i & 4)) {
          if (e.stateNode === null) {
            throw Error(a(162));
          }
          (t = e.memoizedProps), (n = e.stateNode);
          try {
            (n.nodeValue = t), (I = !0);
          } catch (t) {
            p3(e, e.return, t);
          }
        }
        break;
      case 3:
        if (
          ((I = !1),
          (a5 = null),
          (o = ty),
          (ty = _x(t.containerInfo)),
          ey(t, e, n),
          (ty = o),
          ry(e),
          i & 4 && r !== null && r.memoizedState.isDehydrated)
        ) {
          try {
            t9(t.containerInfo);
          } catch (t) {
            p3(e, e.return, t);
          }
        }
        av && ((av = !1), iy(e)), (I = !1);
        break;
      case 4:
        (i = iv),
          (iv = rv),
          (r = xr()),
          (o = ty),
          (ty = _x(e.stateNode.containerInfo)),
          ey(t, e, n),
          ry(e),
          (ty = o),
          I && lv && (uv = !0),
          (I = r),
          (iv = i);
        break;
      case 12:
        ey(t, e, n), ry(e);
        break;
      case 31:
        ey(t, e, n),
          ry(e),
          i & 4 && (t = e.updateQueue) !== null && ((e.updateQueue = null), Ev(e, t));
        break;
      case 13:
        ey(t, e, n),
          ry(e),
          e.child.flags & 8192 &&
            (e.memoizedState !== null) != (r !== null && r.memoizedState !== null) &&
            (m2 = _t()),
          i & 4 && (t = e.updateQueue) !== null && ((e.updateQueue = null), Ev(e, t));
        break;
      case 22:
        (o = e.memoizedState !== null), (s = r !== null && r.memoizedState !== null);
        var c = rv;
        var l = U;
        var u = iv;
        (rv = c || o),
          (iv = u || o),
          (U = l || s),
          ey(t, e, n),
          (U = l),
          (iv = u),
          (rv = c),
          ry(e),
          i & 8192 &&
            ((t = e.stateNode),
            (t._visibility = o ? t._visibility & -2 : t._visibility | 1),
            !o ||
              r === null ||
              s ||
              rv ||
              U ||
              ((t = s || U),
              (n = rv),
              (r = U),
              (rv = o || rv),
              (U = t),
              cy(e, 2),
              (rv = n),
              (U = r)),
            (!o && iv) || hv(e, o)),
          i & 4 &&
            (t = e.updateQueue) !== null &&
            (n = t.retryQueue) !== null &&
            ((t.retryQueue = null), Ev(e, n));
        break;
      case 19:
        ey(t, e, n),
          ry(e),
          i & 4 && (t = e.updateQueue) !== null && ((e.updateQueue = null), Ev(e, t));
        break;
      case 30:
        i & 512 && (U || r === null || T1(r, r.return)),
          (i = xr()),
          (o = lv),
          (s = (n & 335544064) === n),
          (c = e.memoizedProps),
          (lv = s && yc(c.default, c.update) !== `none`),
          ey(t, e, n),
          ry(e),
          s && r !== null && I && (e.flags |= 4),
          (lv = o),
          (I = i);
        break;
      case 21:
        break;
      case 7:
        i & 512 && (U || r === null || T1(r, r.return)),
          r && r.stateNode !== null && (r.stateNode._fragmentFiber = e);
      default:
        ey(t, e, n), ry(e);
    }
  }
  function ry(e) {
    var t = e.flags;
    if (t & 2) {
      try {
        for (var n, r = e.return; r !== null; ) {
          if (o0(r)) {
            n = r;
            break;
          }
          r = r.return;
        }
        r = null;
        for (var i = e.return; i !== null; ) {
          if (r0(i)) {
            var o = i.stateNode;
            r === null ? (r = [o]) : r.push(o);
          }
          if (n0(i)) {
            break;
          }
          i = i.return;
        }
        var s = r;
        if (n == null) {
          throw Error(a(160));
        }
        switch (n.tag) {
          case 27:
            var c = n.stateNode;
            l0(e, s0(e), c, s);
            break;
          case 5:
            var l = n.stateNode;
            n.flags & 32 && (di(l, ``), (n.flags &= -33)), l0(e, s0(e), l, s);
            break;
          case 3:
          case 4:
            var u = n.stateNode.containerInfo;
            c0(e, s0(e), u, s);
            break;
          default:
            throw Error(a(161));
        }
      } catch (t) {
        p3(e, e.return, t);
      }
      e.flags &= -3;
    }
    t & 4096 && (e.flags &= -4097);
  }
  function iy(e) {
    if (e.subtreeFlags & 1024) {
      for (e = e.child; e !== null; ) {
        var t = e;
        iy(t),
          t.tag === 5 && t.flags & 1024 && ((t = t.stateNode), (n7 = !0), t.reset(), (n7 = !1)),
          (e = e.sibling);
      }
    }
  }
  function ay(e, t) {
    if (t.subtreeFlags & 9270) {
      for (t = t.child; t !== null; ) {
        oy(t, e), (t = t.sibling);
      }
    } else {
      nv(t, !1);
    }
  }
  function oy(e, t) {
    var n = e.alternate;
    if (n === null) {
      x0(e, !1);
    } else {
      switch (e.tag) {
        case 3:
          if (((dv = cv = !1), h0(), ay(t, e), !cv && !uv)) {
            if ((e = m0) !== null) {
              for (var r = 0; r < e.length; r += 3) {
                n = e[r];
                var i = e[r + 1];
                wb(n, e[r + 2]),
                  (n = n.ownerDocument.documentElement) !== null &&
                    n.animate(
                      { opacity: [0, 0], pointerEvents: [`none`, `none`] },
                      {
                        duration: 0,
                        fill: `forwards`,
                        pseudoElement: `::view-transition-group(` + i + `)`,
                      },
                    );
              }
            }
            (e = t.containerInfo),
              (e = e.nodeType === 9 ? e.documentElement : e.ownerDocument.documentElement) !==
                null &&
                e.style.viewTransitionName === `` &&
                ((e.style.viewTransitionName = `none`),
                e.animate(
                  { opacity: [0, 0], pointerEvents: [`none`, `none`] },
                  { duration: 0, fill: `forwards`, pseudoElement: `::view-transition-group(root)` },
                ),
                e.animate(
                  { width: [0, 0], height: [0, 0] },
                  { duration: 0, fill: `forwards`, pseudoElement: `::view-transition` },
                )),
              (dv = !0);
          }
          m0 = null;
          break;
        case 5:
          ay(t, e);
          break;
        case 4:
          (r = cv), (cv = !1), ay(t, e), cv && (uv = !0), (cv = r);
          break;
        case 22:
          e.memoizedState === null && (n.memoizedState === null ? ay(t, e) : x0(e, !1));
          break;
        case 30:
          (r = cv), (i = h0()), (cv = !1), ay(t, e), cv && (e.flags |= 4);
          var a = e.memoizedProps;
          var o = e.stateNode;
          (t = _c(a, o)), (o = _c(n.memoizedProps, o));
          var s = yc(a.default, a.update);
          s === `none`
            ? (t = !1)
            : ((a = n.memoizedState),
              (n.memoizedState = null),
              (n = e.child),
              (g0 = 0),
              (t = tv(e, n, t, o, s, a, !0)),
              g0 !== (a === null ? 0 : a.length) && (e.flags |= 32)),
            e.flags & 4 && t
              ? (o4(e, e.memoizedProps.onUpdate), (m0 = i))
              : i !== null && (i.push.apply(i, m0), (m0 = i)),
            (cv = e.flags & 32 ? !0 : r);
          break;
        default:
          ay(t, e);
      }
    }
  }
  function sy(e, t) {
    if (t.subtreeFlags & 8772) {
      for (t = t.child; t !== null; ) {
        mv(e, t.alternate, t), (t = t.sibling);
      }
    }
  }
  function cy(e, t) {
    for (e = e.child; e !== null; ) {
      var n = e;
      var r = t;
      switch (n.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          x1(4, n, n.return), cy(n, r);
          break;
        case 1:
          T1(n, n.return);
          var i = n.stateNode;
          typeof i.componentWillUnmount == `function` && C1(n, n.return, i), cy(n, r);
          break;
        case 27:
          r & 2 && px(n.stateNode, n.type, n.memoizedProps);
        case 5:
          T1(n, n.return), (n.tag !== 5 && n.tag !== 27) || t0(n), cy(n, r);
          break;
        case 6:
          t0(n);
          break;
        case 26:
          T1(n, n.return),
            (i = n.stateNode),
            n.memoizedState !== null || i === null || U || i.parentNode.removeChild(i),
            cy(n, r);
          break;
        case 22:
          n.memoizedState === null && cy(n, r);
          break;
        case 30:
          T1(n, n.return), cy(n, r);
          break;
        case 7:
          T1(n, n.return);
        default:
          cy(n, r);
      }
      e = e.sibling;
    }
  }
  function ly(e, t, n) {
    for (n = t.subtreeFlags & 8772 ? n : n & -2, t = t.child; t !== null; ) {
      var r = t.alternate;
      var i = e;
      var a = t;
      var o = a.flags;
      var s = !!(n & 1);
      switch (a.tag) {
        case 0:
        case 11:
        case 15:
          ly(i, a, n), b1(4, a);
          break;
        case 1:
          if ((ly(i, a, n), (r = a), typeof (i = r.stateNode).componentDidMount == `function`)) {
            try {
              i.componentDidMount();
            } catch (e) {
              p3(r, r.return, e);
            }
          }
          if (((r = a), (i = r.updateQueue) !== null)) {
            var c = r.stateNode;
            try {
              var l = i.shared.hiddenCallbacks;
              if (l !== null) {
                for (i.shared.hiddenCallbacks = null, i = 0; i < l.length; i++) {
                  Sf(l[i], c);
                }
              }
            } catch (e) {
              p3(r, r.return, e);
            }
          }
          s && o & 64 && S1(a), w1(a, a.return);
          break;
        case 27:
          n & 2 && u0(a);
        case 5:
          (a.tag !== 5 && a.tag !== 27) || e0(a),
            ly(i, a, n),
            s && r === null && o & 4 && i0(a),
            w1(a, a.return);
          break;
        case 6:
          e0(a);
          break;
        case 26:
          (c = a.stateNode),
            a.memoizedState !== null || c === null || rv || s5(_x(c.ownerDocument), a.type, c),
            ly(i, a, n),
            s && r === null && o & 4 && i0(a),
            w1(a, a.return);
          break;
        case 12:
          ly(i, a, n);
          break;
        case 31:
          ly(i, a, n), s && o & 4 && Cv(i, a);
          break;
        case 13:
          ly(i, a, n), s && o & 4 && wv(i, a);
          break;
        case 22:
          a.memoizedState === null && ly(i, a, n), w1(a, a.return);
          break;
        case 30:
          ly(i, a, n), w1(a, a.return);
          break;
        case 7:
          w1(a, a.return);
        default:
          ly(i, a, n);
      }
      t = t.sibling;
    }
  }
  function uy(e, t) {
    var n = null;
    e !== null &&
      e.memoizedState !== null &&
      e.memoizedState.cachePool !== null &&
      (n = e.memoizedState.cachePool.pool),
      (e = null),
      t.memoizedState !== null &&
        t.memoizedState.cachePool !== null &&
        (e = t.memoizedState.cachePool.pool),
      e !== n && (e != null && e.refCount++, n != null && ad(n));
  }
  function dy(e, t) {
    (e = null),
      t.alternate !== null && (e = t.alternate.memoizedState.cache),
      (t = t.memoizedState.cache) !== e && (t.refCount++, e != null && ad(e));
  }
  function fy(e, t, n, r) {
    var i = (n & 335544064) === n;
    if (t.subtreeFlags & (i ? 10262 : 10256)) {
      for (t = t.child; t !== null; ) {
        py(e, t, n, r), (t = t.sibling);
      }
    } else {
      i && ev(t);
    }
  }
  function py(e, t, n, r) {
    var i = (n & 335544064) === n;
    i && t.alternate === null && t.return !== null && t.return.alternate !== null && E0(t);
    var a = t.flags;
    switch (t.tag) {
      case 0:
      case 11:
      case 15:
        fy(e, t, n, r), a & 2048 && b1(9, t);
        break;
      case 1:
        fy(e, t, n, r);
        break;
      case 3:
        fy(e, t, n, r),
          i &&
            dv &&
            ((e = e.containerInfo),
            (e = e.nodeType === 9 ? e.body : e.nodeName === `HTML` ? e.ownerDocument.body : e).style
              .viewTransitionName === `root` && (e.style.viewTransitionName = ``),
            (e = e.ownerDocument.documentElement) !== null &&
              e.style.viewTransitionName === `none` &&
              (e.style.viewTransitionName = ``)),
          a & 2048 &&
            ((a = null),
            t.alternate !== null && (a = t.alternate.memoizedState.cache),
            (t = t.memoizedState.cache) !== a && (t.refCount++, a != null && ad(a)));
        break;
      case 12:
        if (a & 2048) {
          fy(e, t, n, r), (a = t.stateNode);
          try {
            var o = t.memoizedProps;
            var s = o.id;
            var c = o.onPostCommit;
            typeof c == `function` &&
              c(s, t.alternate === null ? `mount` : `update`, a.passiveEffectDuration, -0);
          } catch (e) {
            p3(t, t.return, e);
          }
        } else {
          fy(e, t, n, r);
        }
        break;
      case 31:
      case 13:
        fy(e, t, n, r);
        break;
      case 23:
        break;
      case 22:
        (o = t.stateNode),
          (s = t.alternate),
          t.memoizedState === null
            ? (i && s !== null && s.memoizedState !== null && E0(t),
              o._visibility & 2
                ? fy(e, t, n, r)
                : ((o._visibility |= 2), my(e, t, n, r, !!(t.subtreeFlags & 10256) || !1)))
            : (i && s !== null && s.memoizedState === null && E0(s),
              o._visibility & 2 ? fy(e, t, n, r) : hy(e, t)),
          a & 2048 && uy(s, t);
        break;
      case 24:
        fy(e, t, n, r), a & 2048 && dy(t.alternate, t);
        break;
      case 30:
        i && (a = t.alternate) !== null && (y0(a.child, !0), y0(t.child, !0)), fy(e, t, n, r);
        break;
      default:
        fy(e, t, n, r);
    }
  }
  function my(e, t, n, r, i) {
    for (i &&= !!(t.subtreeFlags & 10256) || !1, t = t.child; t !== null; ) {
      var a = e;
      var o = t;
      var s = n;
      var c = r;
      var l = o.flags;
      switch (o.tag) {
        case 0:
        case 11:
        case 15:
          my(a, o, s, c, i), b1(8, o);
          break;
        case 23:
          break;
        case 22:
          var u = o.stateNode;
          o.memoizedState === null
            ? ((u._visibility |= 2), my(a, o, s, c, i))
            : u._visibility & 2
              ? my(a, o, s, c, i)
              : hy(a, o),
            i && l & 2048 && uy(o.alternate, o);
          break;
        case 24:
          my(a, o, s, c, i), i && l & 2048 && dy(o.alternate, o);
          break;
        default:
          my(a, o, s, c, i);
      }
      t = t.sibling;
    }
  }
  function hy(e, t) {
    if (t.subtreeFlags & 10256) {
      for (t = t.child; t !== null; ) {
        var n = e;
        var r = t;
        var i = r.flags;
        switch (r.tag) {
          case 22:
            hy(n, r), i & 2048 && uy(r.alternate, r);
            break;
          case 24:
            hy(n, r), i & 2048 && dy(r.alternate, r);
            break;
          default:
            hy(n, r);
        }
        t = t.sibling;
      }
    }
  }
  var gy = 8192;
  function _y(e, t, n) {
    if (e.subtreeFlags & gy) {
      for (e = e.child; e !== null; ) {
        vy(e, t, n), (e = e.sibling);
      }
    }
  }
  function vy(e, t, n) {
    switch (e.tag) {
      case 26:
        _y(e, t, n),
          e.flags & gy &&
            (e.memoizedState === null
              ? ((e = e.stateNode), (t & 335544128) === t && f5(n, e))
              : Y(n, ty, e.memoizedState, e.memoizedProps));
        break;
      case 5:
        _y(e, t, n), e.flags & gy && ((e = e.stateNode), (t & 335544128) === t && f5(n, e));
        break;
      case 3:
      case 4:
        var r = ty;
        (ty = _x(e.stateNode.containerInfo)), _y(e, t, n), (ty = r);
        break;
      case 22:
        e.memoizedState === null &&
          ((r = e.alternate) !== null && r.memoizedState !== null
            ? ((r = gy), (gy = 16777216), _y(e, t, n), (gy = r))
            : _y(e, t, n));
        break;
      case 30:
        if ((e.flags & gy) !== 0 && (r = e.memoizedProps.name) != null && r !== `auto`) {
          var i = e.stateNode;
          (i.paired = null), f0 === null && (f0 = new Map()), f0.set(r, i);
        }
        _y(e, t, n);
        break;
      default:
        _y(e, t, n);
    }
  }
  function yy(e) {
    var t = e.alternate;
    if (t !== null && (e = t.child) !== null) {
      t.child = null;
      do {
        (t = e.sibling), (e.sibling = null), (e = t);
      } while (e !== null);
    }
  }
  function by(e) {
    var t = e.deletions;
    if (e.flags & 16) {
      if (t !== null) {
        for (var n = 0; n < t.length; n++) {
          var r = t[n];
          (sv = r), Cy(r, e);
        }
      }
      yy(e);
    }
    if (e.subtreeFlags & 10256) {
      for (e = e.child; e !== null; ) {
        xy(e), (e = e.sibling);
      }
    }
  }
  function xy(e) {
    switch (e.tag) {
      case 0:
      case 11:
      case 15:
        by(e), e.flags & 2048 && x1(9, e, e.return);
        break;
      case 3:
      case 12:
        by(e);
        break;
      case 22:
        var t = e.stateNode;
        e.memoizedState !== null && t._visibility & 2 && (e.return === null || e.return.tag !== 13)
          ? ((t._visibility &= -3), Sy(e))
          : by(e);
        break;
      default:
        by(e);
    }
  }
  function Sy(e) {
    var t = e.deletions;
    if (e.flags & 16) {
      if (t !== null) {
        for (var n = 0; n < t.length; n++) {
          var r = t[n];
          (sv = r), Cy(r, e);
        }
      }
      yy(e);
    }
    for (e = e.child; e !== null; ) {
      switch ((t = e).tag) {
        case 0:
        case 11:
        case 15:
          x1(8, t, t.return), Sy(t);
          break;
        case 22:
          (n = t.stateNode)._visibility & 2 && ((n._visibility &= -3), Sy(t));
          break;
        default:
          Sy(t);
      }
      e = e.sibling;
    }
  }
  function Cy(e, t) {
    for (; sv !== null; ) {
      var n = sv;
      switch (n.tag) {
        case 0:
        case 11:
        case 15:
          x1(8, n, t);
          break;
        case 23:
        case 22:
          if (n.memoizedState !== null && n.memoizedState.cachePool !== null) {
            var r = n.memoizedState.cachePool.pool;
            r != null && r.refCount++;
          }
          break;
        case 24:
          ad(n.memoizedState.cache);
      }
      if ((r = n.child) !== null) {
        (r.return = n), (sv = r);
      } else {
        for (n = e; sv !== null; ) {
          r = sv;
          var i = r.sibling;
          var a = r.return;
          if ((vv(r), r === n)) {
            sv = null;
            break;
          }
          if (i !== null) {
            (i.return = a), (sv = i);
            break;
          }
          sv = a;
        }
      }
    }
  }
  var wy = {
    getCacheForType: function (e) {
      var t = Tu(rd);
      var n = t.data.get(e);
      return (n === void 0 && ((n = e()), t.data.set(e, n)), n);
    },
    cacheSignal: function () {
      return Tu(rd).controller.signal;
    },
  };
  var Ty = typeof WeakMap == `function` ? WeakMap : Map;
  var W = 0;
  var Ey = null;
  var G = null;
  var K = 0;
  var q = 0;
  var e2 = null;
  var t2 = !1;
  var n2 = !1;
  var r2 = !1;
  var i2 = 0;
  var a2 = 0;
  var o2 = 0;
  var s2 = 0;
  var c2 = 0;
  var l2 = 0;
  var u2 = 0;
  var d2 = null;
  var f2 = null;
  var p2 = !1;
  var m2 = 0;
  var h2 = 0;
  var g2 = 1 / 0;
  var _2 = null;
  var v2 = null;
  var y2 = 0;
  var b2 = null;
  var x2 = null;
  var S2 = 0;
  var C2 = 0;
  var w2 = null;
  var T2 = null;
  var E2 = null;
  var e4 = null;
  var t4 = null;
  var n4 = 0;
  var r4 = null;
  function i4() {
    return W & 2 && K !== 0 ? K & -K : A.T === null ? xn() : a6();
  }
  function a4() {
    if (l2 === 0) {
      if (!(K & 536870912) || R) {
        var e = on;
        !((on <<= 1) & 3932160) && (on = 262144), (l2 = e);
      } else {
        l2 = 536870912;
      }
    }
    return ((e = np.current) !== null && (e.flags |= 32), l2);
  }
  function o4(e, t) {
    if (t != null) {
      var n = e.stateNode;
      var r = n.ref;
      r === null && (r = n.ref = a8(_c(e.memoizedProps, n))),
        e4 === null && (e4 = []),
        e4.push(t.bind(null, r));
    }
  }
  function s4(e, t, n) {
    ((e === Ey && (q === 2 || q === 9)) || e.cancelPendingCommit !== null) &&
      (m4(e, 0), d4(e, K, l2, !1)),
      hn(e, n),
      (W & 2 && e === Ey) ||
        (e === Ey && (!(W & 2) && (s2 |= n), a2 === 4 && d4(e, K, l2, !1)), T3(e));
  }
  function c4(e, t, n) {
    if (W & 6) {
      throw Error(a(327));
    }
    var r = (!n && !(t & 127) && (t & e.expiredLanes) === 0) || un(e, t);
    var i = r ? S4(e, t) : b4(e, t, !0);
    var o = r;
    do {
      if (i === 0) {
        n2 && !r && d4(e, t, 0, !1);
        break;
      }
      if (((n = e.current.alternate), o && !u4(n))) {
        (i = b4(e, t, !1)), (o = !1);
      } else {
        if (i === 2) {
          if (((o = t), e.errorRecoveryDisabledLanes & o)) {
            var s = 0;
          } else {
            (s = e.pendingLanes & -536870913), (s = s === 0 ? (s & 536870912 ? 536870912 : 0) : s);
          }
          if (s !== 0) {
            t = s;
            e: {
              var c = e;
              i = d2;
              var l = c.current.memoizedState.isDehydrated;
              if ((l && (m4(c, s).flags |= 256), (s = b4(c, s, !1)) !== 2 && s !== 6)) {
                if (r2 && !l) {
                  (c.errorRecoveryDisabledLanes |= o), (s2 |= o), (i = 4);
                  break e;
                }
                (o = f2), (f2 = i), o !== null && (f2 === null ? (f2 = o) : f2.push.apply(f2, o));
              }
              i = s;
            }
            if (((o = !1), i !== 2)) {
              continue;
            }
          }
        }
        if (i === 1) {
          m4(e, 0), d4(e, t, 0, !0);
          break;
        }
        e: {
          switch (((r = e), (o = i))) {
            case 0:
            case 1:
              throw Error(a(345));
            case 4:
              if ((t & 4194048) !== t && (t & 62914560) !== t) {
                break;
              }
            case 6:
              d4(r, t, l2, !t2);
              break e;
            case 2:
              f2 = null;
              break;
            case 3:
            case 5:
              break;
            default:
              throw Error(a(329));
          }
          if ((t & 62914560) === t && ((i = m2 + 300 - _t()), 10 < i)) {
            if ((d4(r, t, l2, !t2), ln(r, 0, !0) !== 0)) {
              break e;
            }
            (S2 = t),
              (r.timeoutHandle = mb(
                l4.bind(null, r, n, f2, _2, p2, t, l2, s2, u2, t2, o, `Throttled`, -0, 0),
                i,
              ));
            break e;
          }
          l4(r, n, f2, _2, p2, t, l2, s2, u2, t2, o, null, -0, 0);
        }
        break;
      }
    } while (1);
    T3(e);
  }
  function l4(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
    e.timeoutHandle = -1;
    var m = t.subtreeFlags;
    var h = (a & 335544064) === a;
    (d = null),
      (h || m & 8192 || (m & 16785408) == 16785408) &&
      ((d = {
        stylesheets: null,
        count: 0,
        imgCount: 0,
        imgBytes: 0,
        suspenseyImages: [],
        waitingForImages: !0,
        waitingForViewTransition: !1,
        unsuspend: yi,
      }),
      (f0 = null),
      vy(t, a, d),
      h &&
        ((m = d),
        (h = e.containerInfo),
        (h = (h.nodeType === 9 ? h : h.ownerDocument).__reactViewTransition) != null &&
          (m.count++, (m.waitingForViewTransition = !0), (m = g5.bind(m)), h.finished.then(m, m))),
      (m = (a & 62914560) === a ? m2 - _t() : (a & 4194048) === a ? h2 - _t() : 0),
      (m = m5(d, m)) !== null)
        ? ((S2 = a),
          (e.cancelPendingCommit = m(
            n3.bind(null, e, t, a, n, r, i, o, s, c, l, u, d, null, f, p),
          )),
          d4(e, a, o, !l))
        : n3(e, t, a, n, r, i, o, s, c, l, u, d);
  }
  function u4(e) {
    for (var t = e; ; ) {
      var n = t.tag;
      if (
        (n === 0 || n === 11 || n === 15) &&
        t.flags & 16384 &&
        (n = t.updateQueue) !== null &&
        (n = n.stores) !== null
      ) {
        for (var r = 0; r < n.length; r++) {
          var i = n[r];
          var a = i.getSnapshot;
          i = i.value;
          try {
            if (!hs(a(), i)) {
              return !1;
            }
          } catch {
            return !1;
          }
        }
      }
      if (((n = t.child), t.subtreeFlags & 16384 && n !== null)) {
        (n.return = t), (t = n);
      } else {
        if (t === e) {
          break;
        }
        for (; t.sibling === null; ) {
          if (t.return === null || t.return === e) {
            return !0;
          }
          t = t.return;
        }
        (t.sibling.return = t.return), (t = t.sibling);
      }
    }
    return !0;
  }
  function d4(e, t, n, r) {
    (t = dn(e, t)),
      (t &= ~c2),
      (t &= ~s2),
      (e.suspendedLanes |= t),
      (e.pingedLanes &= ~t),
      r && (e.warmLanes |= t),
      (r = e.expirationTimes);
    for (var i = t; 0 < i; ) {
      var a = 31 - tn(i);
      var o = 1 << a;
      (r[a] = -1), (i &= ~o);
    }
    n !== 0 && _n(e, n, t);
  }
  function f4() {
    return W & 6 ? !0 : (E3(0, !1), !1);
  }
  function p4() {
    if (G !== null) {
      if (q === 0) {
        var e = G.return;
      } else {
        (e = G), (_u = gu = null), rm(e), (rf = null), (af = 0), (e = G);
      }
      for (; e !== null; ) {
        y1(e.alternate, e), (e = e.return);
      }
      G = null;
    }
  }
  function m4(e, t) {
    var n = e.timeoutHandle;
    return (
      n !== -1 && ((e.timeoutHandle = -1), hb(n)),
      (n = e.cancelPendingCommit) !== null && ((e.cancelPendingCommit = null), n()),
      (S2 = 0),
      p4(),
      (Ey = e),
      (G = n = sl(e.current, null)),
      (K = t),
      (q = 0),
      (e2 = null),
      (t2 = !1),
      (n2 = un(e, t)),
      (r2 = !1),
      (u2 = l2 = c2 = s2 = o2 = a2 = 0),
      (f2 = d2 = null),
      (p2 = !1),
      (i2 = dn(e, t)),
      wc(),
      n
    );
  }
  function h4(e, t) {
    (B = null),
      (A.H = pg),
      t === bd || t === Sd
        ? ((t = tf()), (q = 3))
        : t === xd
          ? ((t = tf()), (q = 4))
          : (q = t === i_ ? 8 : typeof t == `object` && t && typeof t.then == `function` ? 6 : 1),
      (e2 = t),
      G === null && ((a2 = 1), Tg(e, hl(t, e.current)));
  }
  function g4() {
    var e = np.current;
    return e === null
      ? !0
      : (K & 4194048) === K
        ? rp === null
        : (K & 62914560) === K || K & 536870912
          ? e === rp
          : !1;
  }
  function _4() {
    var e = A.H;
    return ((A.H = pg), e === null ? pg : e);
  }
  function v4() {
    var e = A.A;
    return ((A.A = wy), e);
  }
  function y4() {
    (a2 = 4),
      t2 || ((K & 4194048) !== K && np.current !== null) || (n2 = !0),
      (!(o2 & 0x7ffffff) && !(s2 & 0x7ffffff)) || Ey === null || d4(Ey, K, l2, !1);
  }
  function b4(e, t, n) {
    var r = W;
    W |= 2;
    var i = _4();
    var a = v4();
    (Ey !== e || K !== t) && ((_2 = null), m4(e, t)), (t = !1);
    var o = a2;
    e: do {
      try {
        if (q !== 0 && G !== null) {
          var s = G;
          var c = e2;
          switch (q) {
            case 8:
              p4(), (o = 6);
              break e;
            case 3:
            case 2:
            case 9:
            case 6:
              np.current === null && (t = !0);
              var l = q;
              if (((q = 0), (e2 = null), E4(e, s, c, l), n && n2)) {
                o = 0;
                break e;
              }
              break;
            default:
              (l = q), (q = 0), (e2 = null), E4(e, s, c, l);
          }
        }
        x4(), (o = a2);
        break;
      } catch (t) {
        h4(e, t);
      }
    } while (1);
    return (
      t && e.shellSuspendCounter++,
      (_u = gu = null),
      (W = r),
      (A.H = i),
      (A.A = a),
      G === null && ((Ey = null), (K = 0), wc()),
      o
    );
  }
  function x4() {
    for (; G !== null; ) {
      w4(G);
    }
  }
  function S4(e, t) {
    var n = W;
    W |= 2;
    var r = _4();
    var i = v4();
    Ey !== e || K !== t ? ((_2 = null), (g2 = _t() + 500), m4(e, t)) : (n2 = un(e, t));
    e: do {
      try {
        if (q !== 0 && G !== null) {
          t = G;
          var o = e2;
          t: switch (q) {
            case 1:
              (q = 0), (e2 = null), E4(e, t, o, 1);
              break;
            case 2:
            case 9:
              if (wd(o)) {
                (q = 0), (e2 = null), T4(t);
                break;
              }
              (t = function () {
                (q !== 2 && q !== 9) || Ey !== e || (q = 7), T3(e);
              }),
                o.then(t, t);
              break e;
            case 3:
              q = 7;
              break e;
            case 4:
              q = 5;
              break e;
            case 7:
              wd(o) ? ((q = 0), (e2 = null), T4(t)) : ((q = 0), (e2 = null), E4(e, t, o, 7));
              break;
            case 5:
              var s = null;
              switch (G.tag) {
                case 26:
                  s = G.memoizedState;
                case 5:
                case 27:
                  var c = G;
                  if (s ? u5(s) : c.stateNode.complete) {
                    (q = 0), (e2 = null);
                    var l = c.sibling;
                    if (l !== null) {
                      G = l;
                    } else {
                      var u = c.return;
                      u === null ? (G = null) : ((G = u), e3(u));
                    }
                    break t;
                  }
              }
              (q = 0), (e2 = null), E4(e, t, o, 5);
              break;
            case 6:
              (q = 0), (e2 = null), E4(e, t, o, 6);
              break;
            case 8:
              p4(), (a2 = 6);
              break e;
            default:
              throw Error(a(462));
          }
        }
        C4();
        break;
      } catch (t) {
        h4(e, t);
      }
    } while (1);
    return (
      (_u = gu = null),
      (A.H = r),
      (A.A = i),
      (W = n),
      G === null ? ((Ey = null), (K = 0), wc(), a2) : 0
    );
  }
  function C4() {
    for (; G !== null && !ht(); ) {
      w4(G);
    }
  }
  function w4(e) {
    var t = d1(e.alternate, e, i2);
    (e.memoizedProps = e.pendingProps), t === null ? e3(e) : (G = t);
  }
  function T4(e) {
    var t = e;
    var n = t.alternate;
    switch (t.tag) {
      case 15:
      case 0:
        t = v_(n, t, t.pendingProps, t.type, void 0, K);
        break;
      case 11:
        t = v_(n, t, t.pendingProps, t.type.render, t.ref, K);
        break;
      case 5:
        rm(t);
        var r = t;
        r === ru &&
          (R
            ? (uu(r), r.tag === 5 && r.stateNode != null && (iu = r.stateNode))
            : (uu(r), (R = !0)));
      default:
        y1(n, t), (t = G = cl(t, i2)), (t = d1(n, t, i2));
    }
    (e.memoizedProps = e.pendingProps), t === null ? e3(e) : (G = t);
  }
  function E4(e, t, n, r) {
    (_u = gu = null), rm(t), (rf = null), (af = 0);
    var i = t.return;
    try {
      if (r_(e, i, t, n, K)) {
        (a2 = 1), Tg(e, hl(n, e.current)), (G = null);
        return;
      }
    } catch (t) {
      if (i !== null) {
        throw ((G = i), t);
      }
      (a2 = 1), Tg(e, hl(n, e.current)), (G = null);
      return;
    }
    t.flags & 32768
      ? (R || r === 1
          ? (e = !0)
          : n2 || K & 536870912
            ? (e = !1)
            : ((t2 = e = !0),
              (r === 2 || r === 9 || r === 3 || r === 6) &&
                (r = np.current) !== null &&
                r.tag === 13 &&
                (r.flags |= 16384)),
        t3(t, e))
      : e3(t);
  }
  function e3(e) {
    var t = e;
    do {
      if (t.flags & 32768) {
        t3(t, t2);
        return;
      }
      e = t.return;
      var n = _1(t.alternate, t, i2);
      if (n !== null) {
        G = n;
        return;
      }
      if ((t = t.sibling) !== null) {
        G = t;
        return;
      }
      G = t = e;
    } while (t !== null);
    a2 === 0 && (a2 = 5);
  }
  function t3(e, t) {
    do {
      var n = v1(e.alternate, e);
      if (n !== null) {
        (n.flags &= 32767), (G = n);
        return;
      }
      if (
        ((n = e.return) !== null &&
          ((n.flags |= 32768), (n.subtreeFlags = 0), (n.deletions = null)),
        !t && (e = e.sibling) !== null)
      ) {
        G = e;
        return;
      }
      G = e = n;
    } while (e !== null);
    (a2 = 6), (G = null);
  }
  function n3(e, t, n, r, i, o, s, c, l, u, d, f) {
    e.cancelPendingCommit = null;
    do {
      u3();
    } while (y2 !== 0);
    if (W & 6) {
      throw Error(a(327));
    }
    if (t !== null) {
      if (t === e.current) {
        throw Error(a(177));
      }
      e === Ey && ((G = Ey = null), (K = 0)),
        (x2 = t),
        (b2 = e),
        (S2 = n),
        (w2 = i),
        (T2 = r),
        r3(e, t, n, s, c, l, f);
    }
  }
  function r3(e, t, n, r, i, a, o) {
    var s = t.lanes | t.childLanes;
    if (
      ((C2 = s),
      (s |= Cc),
      gn(e, n, s, r, i, a),
      (e4 = null),
      (n & 335544064) === n
        ? ((t4 = (function (e) {
            var t = e.transitionTypes;
            return ((e.transitionTypes = null), t);
          })(e)),
          (r = 10262))
        : ((t4 = null), (r = 10256)),
      (t.subtreeFlags & r) !== 0 || (t.flags & r) !== 0
        ? ((e.callbackNode = null),
          (e.callbackPriority = 0),
          (function (e, t) {
            return N(e, t);
          })(xt, function () {
            return (d3(), null);
          }))
        : ((e.callbackNode = null), (e.callbackPriority = 0)),
      (d0 = !1),
      (r = !!(t.flags & 13878)),
      t.subtreeFlags & 13878 || r)
    ) {
      (r = A.T), (A.T = null), (i = j.p), (j.p = 2), (a = W), (W |= 4);
      try {
        fv(e, t, n);
      } finally {
        (W = a), (j.p = i), (A.T = r);
      }
    }
    (y2 = 1),
      d0
        ? (E2 = r8(o, e.containerInfo, t4, o3, s3, a3, c3, d3, i3, null, null))
        : (o3(), s3(), c3());
  }
  function i3(e) {
    y2 !== 0 && (0, b2.onRecoverableError)(e, { componentStack: null });
  }
  function a3() {
    y2 === 3 && ((y2 = 0), oy(x2, b2), (y2 = 4));
  }
  function o3() {
    if (y2 === 1) {
      y2 = 0;
      var e = b2;
      var t = x2;
      var n = S2;
      var r = !!(t.flags & 13878);
      if (t.subtreeFlags & 13878 || r) {
        (r = A.T), (A.T = null);
        var i = j.p;
        j.p = 2;
        var a = W;
        W |= 4;
        try {
          (lv = uv = !1), ny(t, e, n), (n = sb);
          var o = bs(e.containerInfo);
          var s = n.focusedElem;
          var c = n.selectionRange;
          if (o !== s && s && s.ownerDocument && ys(s.ownerDocument.documentElement, s)) {
            if (c !== null && xs(s)) {
              var l = c.start;
              var u = c.end;
              if ((u === void 0 && (u = l), `selectionStart` in s)) {
                (s.selectionStart = l), (s.selectionEnd = Math.min(u, s.value.length));
              } else {
                var d = s.ownerDocument || document;
                var f = (d && d.defaultView) || window;
                if (f.getSelection) {
                  var p = f.getSelection();
                  var m = s.textContent.length;
                  var h = Math.min(c.start, m);
                  var g = c.end === void 0 ? h : Math.min(c.end, m);
                  !p.extend && h > g && ((o = g), (g = h), (h = o));
                  var _ = vs(s, h);
                  var v = vs(s, g);
                  if (
                    _ &&
                    v &&
                    (p.rangeCount !== 1 ||
                      p.anchorNode !== _.node ||
                      p.anchorOffset !== _.offset ||
                      p.focusNode !== v.node ||
                      p.focusOffset !== v.offset)
                  ) {
                    var y = d.createRange();
                    y.setStart(_.node, _.offset),
                      p.removeAllRanges(),
                      h > g
                        ? (p.addRange(y), p.extend(v.node, v.offset))
                        : (y.setEnd(v.node, v.offset), p.addRange(y));
                  }
                }
              }
            }
            for (d = [], p = s; (p = p.parentNode); ) {
              p.nodeType === 1 && d.push({ element: p, left: p.scrollLeft, top: p.scrollTop });
            }
            for (typeof s.focus == `function` && s.focus(), s = 0; s < d.length; s++) {
              var b = d[s];
              (b.element.scrollLeft = b.left), (b.element.scrollTop = b.top);
            }
          }
          (n7 = !!ob), (sb = ob = null);
        } finally {
          (W = a), (j.p = i), (A.T = r);
        }
      }
      (e.current = t), (y2 = 2);
    }
  }
  function s3() {
    if (y2 === 2) {
      y2 = 0;
      var e = b2;
      var t = x2;
      var n = !!(t.flags & 8772);
      if (t.subtreeFlags & 8772 || n) {
        (n = A.T), (A.T = null);
        var r = j.p;
        j.p = 2;
        var i = W;
        W |= 4;
        try {
          mv(e, t.alternate, t);
        } finally {
          (W = i), (j.p = r), (A.T = n);
        }
      }
      y2 = 3;
    }
  }
  function c3() {
    if (y2 === 4 || y2 === 3) {
      y2 = 0;
      var e = E2;
      (E2 = null), gt();
      var t = b2;
      var n = x2;
      var r = S2;
      var i = T2;
      var a = (r & 335544064) === r ? 10262 : 10256;
      if (
        ((n.subtreeFlags & a) !== 0 || (n.flags & a) !== 0
          ? (y2 = 5)
          : ((y2 = 0), (x2 = b2 = null), l3(t, t.pendingLanes)),
        (a = t.pendingLanes) === 0 && (v2 = null),
        bn(r),
        (n = n.stateNode),
        Et && typeof Et.onCommitFiberRoot == `function`)
      ) {
        try {
          Et.onCommitFiberRoot(Tt, n, void 0, (n.current.flags & 128) == 128);
        } catch {}
      }
      if (i !== null) {
        (n = A.T), (a = j.p), (j.p = 2), (A.T = null);
        try {
          for (var o = t.onRecoverableError, s = 0; s < i.length; s++) {
            var c = i[s];
            o(c.value, { componentStack: c.stack });
          }
        } finally {
          (A.T = n), (j.p = a);
        }
      }
      if (
        ((i = e4),
        (o = t4),
        (t4 = null),
        i !== null && ((e4 = null), o === null && (o = []), e !== null))
      ) {
        for (c = 0; c < i.length; c++) {
          (n = (0, i[c])(o)) !== void 0 && e.finished.finally(n);
        }
      }
      S2 & 3 && u3(),
        T3(t),
        (a = t.pendingLanes),
        r & 261930 && a & 42 ? (t === r4 ? n4++ : ((n4 = 0), (r4 = t))) : ((n4 = 0), (r4 = null)),
        E3(0, !1);
    }
  }
  function l3(e, t) {
    (e.pooledCacheLanes &= t) === 0 &&
      (t = e.pooledCache) != null &&
      ((e.pooledCache = null), ad(t));
  }
  function u3() {
    return (E2 !== null && (E2.skipTransition(), (E2 = null)), o3(), s3(), c3(), d3());
  }
  function d3() {
    if (y2 !== 5) {
      return !1;
    }
    var e = b2;
    var t = C2;
    C2 = 0;
    var n = bn(S2);
    var r = A.T;
    var i = j.p;
    try {
      (j.p = 32 > n ? 32 : n), (A.T = null), (n = w2), (w2 = null);
      var o = b2;
      var s = S2;
      if (((y2 = 0), (x2 = b2 = null), (S2 = 0), W & 6)) {
        throw Error(a(331));
      }
      var c = W;
      if (
        ((W |= 4),
        xy(o.current),
        py(o, o.current, s, n),
        (W = c),
        E3(0, !1),
        Et && typeof Et.onPostCommitFiberRoot == `function`)
      ) {
        try {
          Et.onPostCommitFiberRoot(Tt, o);
        } catch {}
      }
      return !0;
    } finally {
      (j.p = i), (A.T = r), l3(e, t);
    }
  }
  function f3(e, t, n) {
    (t = hl(n, t)), (t = e_(e.stateNode, t, 2)), (e = gf(e, t, 2)) !== null && (hn(e, 2), T3(e));
  }
  function p3(e, t, n) {
    if (e.tag === 3) {
      f3(e, e, n);
    } else {
      for (; t !== null; ) {
        if (t.tag === 3) {
          f3(t, e, n);
          break;
        }
        if (t.tag === 1) {
          var r = t.stateNode;
          if (
            typeof t.type.getDerivedStateFromError == `function` ||
            (typeof r.componentDidCatch == `function` && (v2 === null || !v2.has(r)))
          ) {
            (e = hl(n, e)),
              (n = t_(2)),
              (r = gf(t, n, 2)) !== null && (n_(n, r, t, e), hn(r, 2), T3(r));
            break;
          }
        }
        t = t.return;
      }
    }
  }
  function m3(e, t, n) {
    var r = e.pingCache;
    if (r === null) {
      r = e.pingCache = new Ty();
      var i = new Set();
      r.set(t, i);
    } else {
      (i = r.get(t)) === void 0 && ((i = new Set()), r.set(t, i));
    }
    i.has(n) || ((r2 = !0), i.add(n), (e = h3.bind(null, e, t, n)), t.then(e, e));
  }
  function h3(e, t, n) {
    var r = e.pingCache;
    r !== null && r.delete(t),
      (e.pingedLanes |= e.suspendedLanes & n),
      (e.warmLanes &= ~n),
      Ey === e &&
        (K & n) === n &&
        (a2 === 4 || (a2 === 3 && (K & 62914560) === K && 300 > _t() - m2)
          ? W & 2
            ? (c2 |= n)
            : m4(e, 0)
          : (c2 |= n),
        u2 === K && (u2 = 0)),
      T3(e);
  }
  function g3(e, t) {
    t === 0 && (t = pn()), (e = el(e, t)) !== null && (hn(e, t), T3(e));
  }
  function _3(e) {
    var t = e.memoizedState;
    var n = 0;
    t !== null && (n = t.retryLane), g3(e, n);
  }
  function v3(e, t) {
    var n = 0;
    switch (e.tag) {
      case 31:
      case 13:
        var r = e.stateNode;
        var i = e.memoizedState;
        i !== null && (n = i.retryLane);
        break;
      case 19:
        r = e.stateNode;
        break;
      case 22:
        r = e.stateNode._retryCache;
        break;
      default:
        throw Error(a(314));
    }
    r !== null && r.delete(t), g3(e, n);
  }
  var y3 = null;
  var b3 = null;
  var x3 = !1;
  var S3 = !1;
  var C3 = !1;
  var w3 = 0;
  function T3(e) {
    e !== b3 && e.next === null && (b3 === null ? (y3 = b3 = e) : (b3 = b3.next = e)),
      (S3 = !0),
      x3 ||
        ((x3 = !0),
        vb(function () {
          W & 6 ? N(yt, e6) : t6();
        }));
  }
  function E3(e, t) {
    if (!C3 && S3) {
      C3 = !0;
      do {
        for (var n = !1, r = y3; r !== null; ) {
          if (!t) {
            if (e !== 0) {
              var i = r.pendingLanes;
              if (i === 0) {
                var a = 0;
              } else {
                var o = r.suspendedLanes;
                var s = r.pingedLanes;
                (a = (1 << (31 - tn(42 | e) + 1)) - 1),
                  (a &= i & ~(o & ~s)),
                  (a = a & 0xc000095 ? (a & 0xc000095) | 1 : a ? a | 2 : 0);
              }
              a !== 0 && ((n = !0), i6(r, a));
            } else {
              (a = K),
                !(
                  (a = ln(
                    r,
                    r === Ey ? a : 0,
                    r.cancelPendingCommit !== null || r.timeoutHandle !== -1,
                  )) & 3
                ) ||
                  un(r, a) ||
                  ((n = !0), i6(r, a));
            }
          }
          r = r.next;
        }
      } while (n);
      C3 = !1;
    }
  }
  function e6() {
    t6();
  }
  function t6() {
    S3 = x3 = !1;
    var e = 0;
    w3 !== 0 &&
      (function () {
        var e = window.event;
        return e && e.type === `popstate` ? e !== pb && ((pb = e), !0) : ((pb = null), !1);
      })() &&
      (e = w3);
    for (var t = _t(), n = null, r = y3; r !== null; ) {
      var i = r.next;
      var a = n6(r, t);
      a === 0
        ? ((r.next = null), n === null ? (y3 = i) : (n.next = i), i === null && (b3 = n))
        : ((n = r), (e !== 0 || a & 3) && (S3 = !0)),
        (r = i);
    }
    (y2 !== 0 && y2 !== 5) || E3(e, !1), w3 !== 0 && (w3 = 0);
  }
  function n6(e, t) {
    for (
      var n = e.suspendedLanes,
        r = e.pingedLanes,
        i = e.expirationTimes,
        a = e.pendingLanes & -62914561;
      0 < a;
    ) {
      var o = 31 - tn(a);
      var s = 1 << o;
      var c = i[o];
      c === -1
        ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = fn(s, t))
        : c <= t && (e.expiredLanes |= s),
        (a &= ~s);
    }
    if (
      ((t = Ey),
      (n = K),
      (n = ln(e, e === t ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1)),
      (r = e.callbackNode),
      n === 0 || (e === t && (q === 2 || q === 9)) || e.cancelPendingCommit !== null)
    ) {
      return (r !== null && r !== null && mt(r), (e.callbackNode = null), (e.callbackPriority = 0));
    }
    if (!(n & 3) || un(e, n)) {
      if ((t = n & -n) === e.callbackPriority) {
        return t;
      }
      switch ((r !== null && mt(r), bn(n))) {
        case 2:
        case 8:
          n = bt;
          break;
        case 32:
          n = xt;
          break;
        case 268435456:
          n = St;
          break;
        default:
          n = xt;
      }
      return (
        (r = r6.bind(null, e)), (n = N(n, r)), (e.callbackPriority = t), (e.callbackNode = n), t
      );
    }
    return (
      r !== null && r !== null && mt(r), (e.callbackPriority = 2), (e.callbackNode = null), 2
    );
  }
  function r6(e, t) {
    if (y2 !== 0 && y2 !== 5) {
      return ((e.callbackNode = null), (e.callbackPriority = 0), null);
    }
    var n = e.callbackNode;
    if (u3() && e.callbackNode !== n) {
      return null;
    }
    var r = K;
    return (r = ln(
      e,
      e === Ey ? r : 0,
      e.cancelPendingCommit !== null || e.timeoutHandle !== -1,
    )) === 0
      ? null
      : (c4(e, r, t),
        n6(e, _t()),
        e.callbackNode != null && e.callbackNode === n ? r6.bind(null, e) : null);
  }
  function i6(e, t) {
    if (u3()) {
      return null;
    }
    c4(e, t, !0);
  }
  function a6() {
    if (w3 === 0) {
      var e = ud;
      e === 0 && ((e = an), !((an <<= 1) & 261888) && (an = 256)), (w3 = e);
    }
    return w3;
  }
  function o6(e) {
    return e == null || typeof e == `symbol` || typeof e == `boolean`
      ? null
      : typeof e == `function`
        ? e
        : vi(e);
  }
  function s6(e, t, n, r, i) {
    if (t === `submit` && n && n.stateNode === i) {
      var a = o6((i[Tn] || null).action);
      var o = r.submitter;
      o &&
        (t = (t = o[Tn] || null) ? o6(t.formAction) : o.getAttribute(`formAction`)) !== null &&
        ((a = t), (o = null));
      var s = new pa(`action`, `action`, null, r, i);
      e.push({
        event: s,
        listeners: [
          {
            instance: null,
            listener: function () {
              if (r.defaultPrevented) {
                if (w3 !== 0) {
                  var e = new FormData(i, o);
                  Eh(n, { pending: !0, data: e, method: i.method, action: a }, null, e);
                }
              } else {
                typeof a == `function` &&
                  (s.preventDefault(),
                  (e = new FormData(i, o)),
                  Eh(n, { pending: !0, data: e, method: i.method, action: a }, a, e));
              }
            },
            currentTarget: i,
          },
        ],
      });
    }
  }
  for (var c6 = 0; c6 < mc.length; c6++) {
    var l6 = mc[c6];
    hc(l6.toLowerCase(), `on` + (l6[0].toUpperCase() + l6.slice(1)));
  }
  hc(oc, `onAnimationEnd`),
    hc(sc, `onAnimationIteration`),
    hc(cc, `onAnimationStart`),
    hc(`dblclick`, `onDoubleClick`),
    hc(`focusin`, `onFocus`),
    hc(`focusout`, `onBlur`),
    hc(lc, `onTransitionRun`),
    hc(uc, `onTransitionStart`),
    hc(dc, `onTransitionCancel`),
    hc(fc, `onTransitionEnd`),
    gr(`onMouseEnter`, [`mouseout`, `mouseover`]),
    gr(`onMouseLeave`, [`mouseout`, `mouseover`]),
    gr(`onPointerEnter`, [`pointerout`, `pointerover`]),
    gr(`onPointerLeave`, [`pointerout`, `pointerover`]),
    hr(`onChange`, `change click focusin focusout input keydown keyup selectionchange`.split(` `)),
    hr(
      `onSelect`,
      `focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange`.split(
        ` `,
      ),
    ),
    hr(`onBeforeInput`, [`compositionend`, `keypress`, `textInput`, `paste`]),
    hr(`onCompositionEnd`, `compositionend focusout keydown keypress keyup mousedown`.split(` `)),
    hr(
      `onCompositionStart`,
      `compositionstart focusout keydown keypress keyup mousedown`.split(` `),
    ),
    hr(
      `onCompositionUpdate`,
      `compositionupdate focusout keydown keypress keyup mousedown`.split(` `),
    );
  var u6 =
    `abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting`.split(
      ` `,
    );
  var d6 = new Set(
    `beforetoggle cancel close invalid load scroll scrollend toggle`.split(` `).concat(u6),
  );
  function f6(e, t) {
    t = !!(t & 4);
    for (var n = 0; n < e.length; n++) {
      var r = e[n];
      var i = r.event;
      r = r.listeners;
      e: {
        var a = void 0;
        if (t) {
          for (var o = r.length - 1; 0 <= o; o--) {
            var s = r[o];
            var c = s.instance;
            var l = s.currentTarget;
            if (((s = s.listener), c !== a && i.isPropagationStopped())) {
              break e;
            }
            (a = s), (i.currentTarget = l);
            try {
              a(i);
            } catch (e) {
              bc(e);
            }
            (i.currentTarget = null), (a = c);
          }
        } else {
          for (o = 0; o < r.length; o++) {
            if (
              ((s = r[o]),
              (c = s.instance),
              (l = s.currentTarget),
              (s = s.listener),
              c !== a && i.isPropagationStopped())
            ) {
              break e;
            }
            (a = s), (i.currentTarget = l);
            try {
              a(i);
            } catch (e) {
              bc(e);
            }
            (i.currentTarget = null), (a = c);
          }
        }
      }
    }
  }
  function J(e, t) {
    var n = t[er];
    n === void 0 && (n = t[er] = new Set());
    var r = e + `__bubble`;
    n.has(r) || (g6(t, e, 2, !1), n.add(r));
  }
  function p6(e, t, n) {
    var r = 0;
    t && (r |= 4), g6(n, e, r, t);
  }
  var m6 = `_reactListening` + Math.random().toString(36).slice(2);
  function h6(e) {
    if (!e[m6]) {
      (e[m6] = !0),
        pr.forEach(function (t) {
          t !== `selectionchange` && (d6.has(t) || p6(t, !1, e), p6(t, !0, e));
        });
      var t = e.nodeType === 9 ? e : e.ownerDocument;
      t === null || t[m6] || ((t[m6] = !0), p6(`selectionchange`, !1, t));
    }
  }
  function g6(e, t, n, r) {
    switch (l7(t)) {
      case 2:
        var i = r7;
        break;
      case 8:
        i = i7;
        break;
      default:
        i = a7;
    }
    (n = i.bind(null, t, n, e)),
      (i = void 0),
      !na || (t !== `touchstart` && t !== `touchmove` && t !== `wheel`) || (i = !0),
      r
        ? i === void 0
          ? e.addEventListener(t, n, !0)
          : e.addEventListener(t, n, { capture: !0, passive: i })
        : i === void 0
          ? e.addEventListener(t, n, !1)
          : e.addEventListener(t, n, { passive: i });
  }
  function _6(e, t, n, r, i) {
    var a = r;
    if (!(t & 1) && !(t & 2) && r !== null) {
      e: for (;;) {
        if (r === null) {
          return;
        }
        var o = r.tag;
        if (o === 3 || o === 4) {
          var c = r.stateNode.containerInfo;
          if (c === i) {
            break;
          }
          if (o === 4) {
            for (o = r.return; o !== null; ) {
              var l = o.tag;
              if ((l === 3 || l === 4) && o.stateNode.containerInfo === i) {
                return;
              }
              o = o.return;
            }
          }
          for (; c !== null; ) {
            if ((o = sr(c)) === null) {
              return;
            }
            if ((l = o.tag) === 5 || l === 6 || l === 26 || l === 27) {
              r = a = o;
              continue e;
            }
            c = c.parentNode;
          }
        }
        r = r.return;
      }
    }
    Ei(function () {
      var r = a;
      var i = xi(n);
      var o = [];
      e: {
        var c = pc.get(e);
        if (c !== void 0) {
          var l = pa;
          var u = e;
          switch (e) {
            case `keypress`:
              if (ca(n) === 0) {
                break e;
              }
            case `keydown`:
            case `keyup`:
              l = io;
              break;
            case `focusin`:
              (u = `focus`), (l = Sa);
              break;
            case `focusout`:
              (u = `blur`), (l = Sa);
              break;
            case `beforeblur`:
            case `afterblur`:
              l = Sa;
              break;
            case `click`:
              if (n.button === 2) {
                break e;
              }
            case `auxclick`:
            case `dblclick`:
            case `mousedown`:
            case `mousemove`:
            case `mouseup`:
            case `mouseout`:
            case `mouseover`:
            case `contextmenu`:
              l = ba;
              break;
            case `drag`:
            case `dragend`:
            case `dragenter`:
            case `dragexit`:
            case `dragleave`:
            case `dragover`:
            case `dragstart`:
            case `drop`:
              l = xa;
              break;
            case `touchcancel`:
            case `touchend`:
            case `touchmove`:
            case `touchstart`:
              l = so;
              break;
            case oc:
            case sc:
            case cc:
              l = Ca;
              break;
            case fc:
              l = co;
              break;
            case `scroll`:
            case `scrollend`:
              l = ha;
              break;
            case `wheel`:
              l = lo;
              break;
            case `copy`:
            case `cut`:
            case `paste`:
              l = wa;
              break;
            case `gotpointercapture`:
            case `lostpointercapture`:
            case `pointercancel`:
            case `pointerdown`:
            case `pointermove`:
            case `pointerout`:
            case `pointerover`:
            case `pointerup`:
              l = ao;
              break;
            case `submit`:
              l = oo;
              break;
            case `toggle`:
            case `beforetoggle`:
              l = uo;
          }
          var d = !!(t & 4);
          var f = !d && (e === `scroll` || e === `scrollend`);
          var p = d ? (c === null ? null : c + `Capture`) : c;
          d = [];
          for (var m = r, h; m !== null; ) {
            var g = m;
            if (
              ((h = g.stateNode),
              ((g = g.tag) !== 5 && g !== 26 && g !== 27) ||
                h === null ||
                p === null ||
                ((g = ea(m, p)) != null && d.push(v6(m, g, h))),
              f)
            ) {
              break;
            }
            m = m.return;
          }
          0 < d.length && ((c = new l(c, u, null, n, i)), o.push({ event: c, listeners: d }));
        }
      }
      if (!(t & 7)) {
        e: {
          if (
            ((l = e === `mouseover` || e === `pointerover`),
            (c = e === `mouseout` || e === `pointerout`),
            l && n !== bi && (u = n.relatedTarget || n.fromElement) && (sr(u) || u[En]))
          ) {
            break e;
          }
          (c || l) &&
            ((u =
              i.window === i
                ? i
                : (l = i.ownerDocument)
                  ? l.defaultView || l.parentWindow
                  : window),
            c
              ? ((l = n.relatedTarget || n.toElement),
                (c = r),
                (l = l ? sr(l) : null) !== null &&
                  ((f = s(l)), (d = l.tag), l !== f || (d !== 5 && d !== 27 && d !== 6)) &&
                  (l = null))
              : ((c = null), (l = r)),
            c !== l &&
              ((d = ba),
              (g = `onMouseLeave`),
              (p = `onMouseEnter`),
              (m = `mouse`),
              (e === `pointerout` || e === `pointerover`) &&
                ((d = ao), (g = `onPointerLeave`), (p = `onPointerEnter`), (m = `pointer`)),
              (f = c == null ? u : lr(c)),
              (h = l == null ? u : lr(l)),
              (u = new d(g, m + `leave`, c, n, i)),
              (u.target = f),
              (u.relatedTarget = h),
              (g = null),
              sr(i) === r &&
                ((d = new d(p, m + `enter`, l, n, i)),
                (d.target = h),
                (d.relatedTarget = f),
                (g = d)),
              (f = g),
              (d = c && l ? T(c, l, b6) : null),
              c !== null && x6(o, u, c, d, !1),
              l !== null && f !== null && x6(o, f, l, d, !0)));
        }
        e: {
          if (
            ((c = r ? lr(r) : window),
            (l = c.nodeName && c.nodeName.toLowerCase()) === `select` ||
              (l === `input` && c.type === `file`))
          ) {
            var _ = is;
          } else if (To(c)) {
            if (as) {
              _ = ms;
            } else {
              _ = fs;
              var v = ds;
            }
          } else {
            !(l = c.nodeName) ||
            l.toLowerCase() !== `input` ||
            (c.type !== `checkbox` && c.type !== `radio`)
              ? r && hi(r.elementType) && (_ = is)
              : (_ = ps);
          }
          if ((_ &&= _(e, r))) {
            Eo(o, _, n, i);
            break e;
          }
          v && v(e, c, r);
        }
        switch (((v = r ? lr(r) : window), e)) {
          case `focusin`:
            (To(v) || v.contentEditable === `true`) && ((Cs = v), (ws = r), (Ts = null));
            break;
          case `focusout`:
            Ts = ws = Cs = null;
            break;
          case `mousedown`:
            Es = !0;
            break;
          case `contextmenu`:
          case `mouseup`:
          case `dragend`:
            (Es = !1), ec(o, n, i);
            break;
          case `selectionchange`:
            if (Ss) {
              break;
            }
          case `keydown`:
          case `keyup`:
            ec(o, n, i);
        }
        var y;
        if (po) {
          e: {
            switch (e) {
              case `compositionstart`:
                var b = `onCompositionStart`;
                break e;
              case `compositionend`:
                b = `onCompositionEnd`;
                break e;
              case `compositionupdate`:
                b = `onCompositionUpdate`;
                break e;
            }
            b = void 0;
          }
        } else {
          xo
            ? yo(e, n) && (b = `onCompositionEnd`)
            : e === `keydown` && n.keyCode === 229 && (b = `onCompositionStart`);
        }
        b &&
          (go &&
            n.locale !== `ko` &&
            (xo || b !== `onCompositionStart`
              ? b === `onCompositionEnd` && xo && (y = sa())
              : ((ia = i), (aa = `value` in ia ? ia.value : ia.textContent), (xo = !0))),
          (v = y6(r, b)),
          0 < v.length &&
            ((b = new Ta(b, e, null, n, i)),
            o.push({ event: b, listeners: v }),
            (y || (y = bo(n)) !== null) && (b.data = y))),
          (y = ho ? So(e, n) : Co(e, n)) &&
            ((b = y6(r, `onBeforeInput`)),
            0 < b.length &&
              ((v = new Ta(`onBeforeInput`, `beforeinput`, null, n, i)),
              o.push({ event: v, listeners: b }),
              (v.data = y))),
          s6(o, e, r, n, i);
      }
      f6(o, t);
    });
  }
  function v6(e, t, n) {
    return { instance: e, listener: t, currentTarget: n };
  }
  function y6(e, t) {
    for (var n = t + `Capture`, r = []; e !== null; ) {
      var i = e;
      var a = i.stateNode;
      if (
        (((i = i.tag) !== 5 && i !== 26 && i !== 27) ||
          a === null ||
          ((i = ea(e, n)) != null && r.unshift(v6(e, i, a)),
          (i = ea(e, t)) != null && r.push(v6(e, i, a))),
        e.tag === 3)
      ) {
        return r;
      }
      e = e.return;
    }
    return [];
  }
  function b6(e) {
    if (e === null) {
      return null;
    }
    do {
      e = e.return;
    } while (e && e.tag !== 5 && e.tag !== 27);
    return e || null;
  }
  function x6(e, t, n, r, i) {
    for (var a = t._reactName, o = []; n !== null && n !== r; ) {
      var s = n;
      var c = s.alternate;
      var l = s.stateNode;
      if (((s = s.tag), c !== null && c === r)) {
        break;
      }
      (s !== 5 && s !== 26 && s !== 27) ||
        l === null ||
        ((c = l),
        i
          ? (l = ea(n, a)) != null && o.unshift(v6(n, l, c))
          : i || ((l = ea(n, a)) != null && o.push(v6(n, l, c)))),
        (n = n.return);
    }
    o.length !== 0 && e.push({ event: t, listeners: o });
  }
  var S6 = /\r\n?/g;
  var C6 = /\u0000|\uFFFD/g;
  function w6(e) {
    return (typeof e == `string` ? e : `` + e)
      .replace(
        S6,
        `
`,
      )
      .replace(C6, ``);
  }
  function T6(e, t) {
    return ((t = w6(t)), w6(e) === t);
  }
  function E6(e, t, n, r, i, o) {
    switch (n) {
      case `children`:
        if (typeof r == `string`) {
          t === `body` || (t === `textarea` && r === ``) || di(e, r);
        } else if (typeof r == `number` || typeof r == `bigint`) {
          t !== `body` && di(e, `` + r);
        } else {
          return;
        }
        break;
      case `className`:
        Cr(e, `class`, r);
        break;
      case `tabIndex`:
        Cr(e, `tabindex`, r);
        break;
      case `dir`:
      case `role`:
      case `viewBox`:
      case `width`:
      case `height`:
        Cr(e, n, r);
        break;
      case `style`:
        mi(e, r, o);
        return;
      case `data`:
        if (t !== `object`) {
          Cr(e, `data`, r);
          break;
        }
      case `src`:
      case `href`:
        if (
          (r === `` && (t !== `a` || n !== `href`)) ||
          r == null ||
          typeof r == `function` ||
          typeof r == `symbol` ||
          typeof r == `boolean`
        ) {
          e.removeAttribute(n);
          break;
        }
        (r = vi(r)), e.setAttribute(n, r);
        break;
      case `action`:
      case `formAction`:
        if (typeof r == `function`) {
          e.setAttribute(
            n,
            `javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')`,
          );
          break;
        }
        if (
          (typeof o == `function` &&
            (n === `formAction`
              ? (t !== `input` && E6(e, t, `name`, i.name, i, null),
                E6(e, t, `formEncType`, i.formEncType, i, null),
                E6(e, t, `formMethod`, i.formMethod, i, null),
                E6(e, t, `formTarget`, i.formTarget, i, null))
              : (E6(e, t, `encType`, i.encType, i, null),
                E6(e, t, `method`, i.method, i, null),
                E6(e, t, `target`, i.target, i, null))),
          r == null || typeof r == `symbol` || typeof r == `boolean`)
        ) {
          e.removeAttribute(n);
          break;
        }
        (r = vi(r)), e.setAttribute(n, r);
        break;
      case `onClick`:
        r != null && (e.onclick = yi);
        return;
      case `onScroll`:
        r != null && J(`scroll`, e);
        return;
      case `onScrollEnd`:
        r != null && J(`scrollend`, e);
        return;
      case `dangerouslySetInnerHTML`:
        if (r != null) {
          if (typeof r != `object` || !(`__html` in r)) {
            throw Error(a(61));
          }
          if ((n = r.__html) != null) {
            if (i.children != null) {
              throw Error(a(60));
            }
            o?.__html !== n && (e.innerHTML = n);
          }
        }
        break;
      case `multiple`:
        e.multiple = r && typeof r != `function` && typeof r != `symbol`;
        break;
      case `muted`:
        e.muted = r && typeof r != `function` && typeof r != `symbol`;
        break;
      case `suppressContentEditableWarning`:
      case `suppressHydrationWarning`:
      case `defaultValue`:
      case `defaultChecked`:
      case `innerHTML`:
      case `ref`:
      case `autoFocus`:
        break;
      case `xlinkHref`:
        if (r == null || typeof r == `function` || typeof r == `boolean` || typeof r == `symbol`) {
          e.removeAttribute(`xlink:href`);
          break;
        }
        (n = vi(r)), e.setAttributeNS(`http://www.w3.org/1999/xlink`, `xlink:href`, n);
        break;
      case `contentEditable`:
      case `spellCheck`:
      case `draggable`:
      case `value`:
      case `autoReverse`:
      case `externalResourcesRequired`:
      case `focusable`:
      case `preserveAlpha`:
        r != null && typeof r != `function` && typeof r != `symbol`
          ? e.setAttribute(n, r)
          : e.removeAttribute(n);
        break;
      case `inert`:
      case `allowFullScreen`:
      case `async`:
      case `autoPlay`:
      case `controls`:
      case `credentialless`:
      case `default`:
      case `defer`:
      case `disabled`:
      case `disablePictureInPicture`:
      case `disableRemotePlayback`:
      case `formNoValidate`:
      case `hidden`:
      case `loop`:
      case `noModule`:
      case `noValidate`:
      case `open`:
      case `playsInline`:
      case `readOnly`:
      case `required`:
      case `reversed`:
      case `scoped`:
      case `seamless`:
      case `itemScope`:
        r && typeof r != `function` && typeof r != `symbol`
          ? e.setAttribute(n, ``)
          : e.removeAttribute(n);
        break;
      case `capture`:
      case `download`:
        !0 === r
          ? e.setAttribute(n, ``)
          : !1 !== r && r != null && typeof r != `function` && typeof r != `symbol`
            ? e.setAttribute(n, r)
            : e.removeAttribute(n);
        break;
      case `cols`:
      case `rows`:
      case `size`:
      case `span`:
        r != null && typeof r != `function` && typeof r != `symbol` && !isNaN(r) && 1 <= r
          ? e.setAttribute(n, r)
          : e.removeAttribute(n);
        break;
      case `rowSpan`:
      case `start`:
        r == null || typeof r == `function` || typeof r == `symbol` || isNaN(r)
          ? e.removeAttribute(n)
          : e.setAttribute(n, r);
        break;
      case `popover`:
        J(`beforetoggle`, e), J(`toggle`, e), Sr(e, `popover`, r);
        break;
      case `xlinkActuate`:
        wr(e, `http://www.w3.org/1999/xlink`, `xlink:actuate`, r);
        break;
      case `xlinkArcrole`:
        wr(e, `http://www.w3.org/1999/xlink`, `xlink:arcrole`, r);
        break;
      case `xlinkRole`:
        wr(e, `http://www.w3.org/1999/xlink`, `xlink:role`, r);
        break;
      case `xlinkShow`:
        wr(e, `http://www.w3.org/1999/xlink`, `xlink:show`, r);
        break;
      case `xlinkTitle`:
        wr(e, `http://www.w3.org/1999/xlink`, `xlink:title`, r);
        break;
      case `xlinkType`:
        wr(e, `http://www.w3.org/1999/xlink`, `xlink:type`, r);
        break;
      case `xmlBase`:
        wr(e, `http://www.w3.org/XML/1998/namespace`, `xml:base`, r);
        break;
      case `xmlLang`:
        wr(e, `http://www.w3.org/XML/1998/namespace`, `xml:lang`, r);
        break;
      case `xmlSpace`:
        wr(e, `http://www.w3.org/XML/1998/namespace`, `xml:space`, r);
        break;
      case `is`:
        Sr(e, `is`, r);
        break;
      case `innerText`:
      case `textContent`:
        return;
      default:
        if (!(2 < n.length) || (n[0] !== `o` && n[0] !== `O`) || (n[1] !== `n` && n[1] !== `N`)) {
          (n = gi.get(n) || n), Sr(e, n, r);
        } else {
          return;
        }
    }
    I = !0;
  }
  function eb(e, t, n, r, i, o) {
    switch (n) {
      case `style`:
        mi(e, r, o);
        return;
      case `dangerouslySetInnerHTML`:
        if (r != null) {
          if (typeof r != `object` || !(`__html` in r)) {
            throw Error(a(61));
          }
          if ((n = r.__html) != null) {
            if (i.children != null) {
              throw Error(a(60));
            }
            o?.__html !== n && (e.innerHTML = n);
          }
        }
        break;
      case `children`:
        if (typeof r == `string`) {
          di(e, r);
        } else if (typeof r == `number` || typeof r == `bigint`) {
          di(e, `` + r);
        } else {
          return;
        }
        break;
      case `onScroll`:
        r != null && J(`scroll`, e);
        return;
      case `onScrollEnd`:
        r != null && J(`scrollend`, e);
        return;
      case `onClick`:
        r != null && (e.onclick = yi);
        return;
      case `suppressContentEditableWarning`:
      case `suppressHydrationWarning`:
      case `innerHTML`:
      case `ref`:
      case `innerText`:
      case `textContent`:
        return;
      default:
        if (!mr.hasOwnProperty(n)) {
          e: {
            if (
              n[0] === `o` &&
              n[1] === `n` &&
              ((i = n.endsWith(`Capture`)),
              (o = n.slice(2, i ? n.length - 7 : void 0)),
              (t = e[Tn] || null),
              typeof (t = t == null ? null : t[n]) == `function` && e.removeEventListener(o, t, i),
              typeof r == `function`)
            ) {
              typeof t != `function` &&
                t !== null &&
                (n in e ? (e[n] = null) : e.hasAttribute(n) && e.removeAttribute(n)),
                e.addEventListener(o, r, i);
              break e;
            }
            (I = !0), n in e ? (e[n] = r) : !0 === r ? e.setAttribute(n, ``) : Sr(e, n, r);
          }
        }
        return;
    }
    I = !0;
  }
  function tb(e, t, n) {
    switch (t) {
      case `div`:
      case `span`:
      case `svg`:
      case `path`:
      case `a`:
      case `g`:
      case `p`:
      case `li`:
        break;
      case `img`:
        J(`error`, e), J(`load`, e);
        var r = !1;
        var i = !1;
        var o;
        for (o in n) {
          if (n.hasOwnProperty(o)) {
            var s = n[o];
            if (s != null) {
              switch (o) {
                case `src`:
                  r = !0;
                  break;
                case `srcSet`:
                  i = !0;
                  break;
                case `children`:
                case `dangerouslySetInnerHTML`:
                  throw Error(a(137, t));
                default:
                  E6(e, t, o, s, n, null);
              }
            }
          }
        }
        i && E6(e, t, `srcSet`, n.srcSet, n, null), r && E6(e, t, `src`, n.src, n, null);
        return;
      case `input`:
        J(`invalid`, e);
        var c = (o = s = i = null);
        var l = null;
        var u = null;
        for (r in n) {
          if (n.hasOwnProperty(r)) {
            var d = n[r];
            if (d != null) {
              switch (r) {
                case `name`:
                  i = d;
                  break;
                case `type`:
                  s = d;
                  break;
                case `checked`:
                  l = d;
                  break;
                case `defaultChecked`:
                  u = d;
                  break;
                case `value`:
                  o = d;
                  break;
                case `defaultValue`:
                  c = d;
                  break;
                case `children`:
                case `dangerouslySetInnerHTML`:
                  if (d != null) {
                    throw Error(a(137, t));
                  }
                  break;
                default:
                  E6(e, t, r, d, n, null);
              }
            }
          }
        }
        oi(e, o, c, l, u, s, i, !1);
        return;
      case `select`:
        for (i in (J(`invalid`, e), (r = s = o = null), n)) {
          if (n.hasOwnProperty(i) && (c = n[i]) != null) {
            switch (i) {
              case `value`:
                o = c;
                break;
              case `defaultValue`:
                s = c;
                break;
              case `multiple`:
                r = c;
              default:
                E6(e, t, i, c, n, null);
            }
          }
        }
        (t = o),
          (n = s),
          (e.multiple = !!r),
          t == null ? n != null && ci(e, !!r, n, !0) : ci(e, !!r, t, !1);
        return;
      case `textarea`:
        for (s in (J(`invalid`, e), (o = i = r = null), n)) {
          if (n.hasOwnProperty(s) && (c = n[s]) != null) {
            switch (s) {
              case `value`:
                r = c;
                break;
              case `defaultValue`:
                i = c;
                break;
              case `children`:
                o = c;
                break;
              case `dangerouslySetInnerHTML`:
                if (c != null) {
                  throw Error(a(91));
                }
                break;
              default:
                E6(e, t, s, c, n, null);
            }
          }
        }
        ui(e, r, i, o);
        return;
      case `option`:
        for (l in n) {
          n.hasOwnProperty(l) &&
            (r = n[l]) != null &&
            (l === `selected`
              ? (e.selected = r && typeof r != `function` && typeof r != `symbol`)
              : E6(e, t, l, r, n, null));
        }
        return;
      case `dialog`:
        J(`beforetoggle`, e), J(`toggle`, e), J(`cancel`, e), J(`close`, e);
        break;
      case `iframe`:
      case `object`:
        J(`load`, e);
        break;
      case `video`:
      case `audio`:
        for (r = 0; r < u6.length; r++) {
          J(u6[r], e);
        }
        break;
      case `image`:
        J(`error`, e), J(`load`, e);
        break;
      case `details`:
        J(`toggle`, e);
        break;
      case `embed`:
      case `source`:
      case `link`:
        J(`error`, e), J(`load`, e);
      case `area`:
      case `base`:
      case `br`:
      case `col`:
      case `hr`:
      case `keygen`:
      case `meta`:
      case `param`:
      case `track`:
      case `wbr`:
      case `menuitem`:
        for (u in n) {
          if (n.hasOwnProperty(u) && (r = n[u]) != null) {
            switch (u) {
              case `children`:
              case `dangerouslySetInnerHTML`:
                throw Error(a(137, t));
              default:
                E6(e, t, u, r, n, null);
            }
          }
        }
        return;
      default:
        if (hi(t)) {
          for (d in n) {
            n.hasOwnProperty(d) && (r = n[d]) !== void 0 && eb(e, t, d, r, n, void 0);
          }
          return;
        }
    }
    for (c in n) {
      n.hasOwnProperty(c) && (r = n[c]) != null && E6(e, t, c, r, n, null);
    }
  }
  var nb = {};
  function rb(e, t, n, r) {
    switch (t) {
      case `div`:
      case `span`:
      case `svg`:
      case `path`:
      case `a`:
      case `g`:
      case `p`:
      case `li`:
        break;
      case `input`:
        var i = null;
        var o = null;
        var s = null;
        var c = null;
        var l = null;
        var u = null;
        var d = null;
        for (m in n) {
          var f = n[m];
          if (n.hasOwnProperty(m) && f != null) {
            switch (m) {
              case `checked`:
              case `value`:
                break;
              case `defaultValue`:
                l = f;
              default:
                r.hasOwnProperty(m) || E6(e, t, m, null, r, f);
            }
          }
        }
        for (var p in r) {
          var m = r[p];
          if (((f = n[p]), r.hasOwnProperty(p) && (m != null || f != null))) {
            switch (p) {
              case `type`:
                m !== f && (I = !0), (o = m);
                break;
              case `name`:
                m !== f && (I = !0), (i = m);
                break;
              case `checked`:
                m !== f && (I = !0), (u = m);
                break;
              case `defaultChecked`:
                m !== f && (I = !0), (d = m);
                break;
              case `value`:
                m !== f && (I = !0), (s = m);
                break;
              case `defaultValue`:
                m !== f && (I = !0), (c = m);
                break;
              case `children`:
              case `dangerouslySetInnerHTML`:
                if (m != null) {
                  throw Error(a(137, t));
                }
                break;
              default:
                m !== f && E6(e, t, p, m, r, f);
            }
          }
        }
        ai(e, s, c, l, u, d, o, i);
        return;
      case `select`:
        for (o in ((m = s = c = p = null), n)) {
          if (((l = n[o]), n.hasOwnProperty(o) && l != null)) {
            switch (o) {
              case `value`:
                break;
              case `multiple`:
                m = l;
              default:
                r.hasOwnProperty(o) || E6(e, t, o, null, r, l);
            }
          }
        }
        for (i in r) {
          if (((o = r[i]), (l = n[i]), r.hasOwnProperty(i) && (o != null || l != null))) {
            switch (i) {
              case `value`:
                o !== l && (I = !0), (p = o);
                break;
              case `defaultValue`:
                o !== l && (I = !0), (c = o);
                break;
              case `multiple`:
                o !== l && (I = !0), (s = o);
              default:
                o !== l && E6(e, t, i, o, r, l);
            }
          }
        }
        (t = c),
          (n = s),
          (r = m),
          p == null
            ? !!r != !!n && (t == null ? ci(e, !!n, n ? [] : ``, !1) : ci(e, !!n, t, !0))
            : ci(e, !!n, p, !1);
        return;
      case `textarea`:
        for (c in ((m = p = null), n)) {
          if (((i = n[c]), n.hasOwnProperty(c) && i != null && !r.hasOwnProperty(c))) {
            switch (c) {
              case `value`:
              case `children`:
                break;
              default:
                E6(e, t, c, null, r, i);
            }
          }
        }
        for (s in r) {
          if (((i = r[s]), (o = n[s]), r.hasOwnProperty(s) && (i != null || o != null))) {
            switch (s) {
              case `value`:
                i !== o && (I = !0), (p = i);
                break;
              case `defaultValue`:
                i !== o && (I = !0), (m = i);
                break;
              case `children`:
                break;
              case `dangerouslySetInnerHTML`:
                if (i != null) {
                  throw Error(a(91));
                }
                break;
              default:
                i !== o && E6(e, t, s, i, r, o);
            }
          }
        }
        li(e, p, m);
        return;
      case `option`:
        for (var h in n) {
          (p = n[h]),
            n.hasOwnProperty(h) &&
              p != null &&
              !r.hasOwnProperty(h) &&
              (h === `selected` ? (e.selected = !1) : E6(e, t, h, null, r, p));
        }
        for (l in r) {
          (p = r[l]),
            (m = n[l]),
            r.hasOwnProperty(l) &&
              p !== m &&
              (p != null || m != null) &&
              (l === `selected`
                ? (p !== m && (I = !0),
                  (e.selected = p && typeof p != `function` && typeof p != `symbol`))
                : E6(e, t, l, p, r, m));
        }
        return;
      case `img`:
      case `link`:
      case `area`:
      case `base`:
      case `br`:
      case `col`:
      case `embed`:
      case `hr`:
      case `keygen`:
      case `meta`:
      case `param`:
      case `source`:
      case `track`:
      case `wbr`:
      case `menuitem`:
        for (var g in n) {
          (p = n[g]),
            n.hasOwnProperty(g) && p != null && !r.hasOwnProperty(g) && E6(e, t, g, null, r, p);
        }
        for (u in r) {
          if (
            ((p = r[u]), (m = n[u]), r.hasOwnProperty(u) && p !== m && (p != null || m != null))
          ) {
            switch (u) {
              case `children`:
              case `dangerouslySetInnerHTML`:
                if (p != null) {
                  throw Error(a(137, t));
                }
                break;
              default:
                E6(e, t, u, p, r, m);
            }
          }
        }
        return;
      default:
        if (hi(t)) {
          for (var _ in n) {
            (p = n[_]),
              n.hasOwnProperty(_) &&
                p !== void 0 &&
                !r.hasOwnProperty(_) &&
                eb(e, t, _, void 0, r, p);
          }
          for (d in r) {
            (p = r[d]),
              (m = n[d]),
              !r.hasOwnProperty(d) ||
                p === m ||
                (p === void 0 && m === void 0) ||
                eb(e, t, d, p, r, m);
          }
          return;
        }
    }
    for (var v in n) {
      (p = n[v]),
        n.hasOwnProperty(v) && p != null && !r.hasOwnProperty(v) && E6(e, t, v, null, r, p);
    }
    for (f in r) {
      (p = r[f]),
        (m = n[f]),
        !r.hasOwnProperty(f) || p === m || (p == null && m == null) || E6(e, t, f, p, r, m);
    }
  }
  function ib(e) {
    switch (e) {
      case `css`:
      case `script`:
      case `font`:
      case `img`:
      case `image`:
      case `input`:
      case `link`:
        return !0;
      default:
        return !1;
    }
  }
  function ab() {
    if (typeof performance.getEntriesByType == `function`) {
      for (
        var e = 0, t = 0, n = performance.getEntriesByType(`resource`), r = 0;
        r < n.length;
        r++
      ) {
        var i = n[r];
        var a = i.transferSize;
        var o = i.initiatorType;
        var s = i.duration;
        if (a && s && ib(o)) {
          for (o = 0, s = i.responseEnd, r += 1; r < n.length; r++) {
            var c = n[r];
            var l = c.startTime;
            if (l > s) {
              break;
            }
            var u = c.transferSize;
            var d = c.initiatorType;
            u && ib(d) && ((c = c.responseEnd), (o += u * (c < s ? 1 : (s - l) / (c - l))));
          }
          if ((--r, (t += (8 * (a + o)) / (i.duration / 1e3)), e++, 10 < e)) {
            break;
          }
        }
      }
      if (0 < e) {
        return t / e / 1e6;
      }
    }
    return navigator.connection && typeof (e = navigator.connection.downlink) == `number` ? e : 5;
  }
  var ob = null;
  var sb = null;
  function cb(e) {
    return e.nodeType === 9 ? e : e.ownerDocument;
  }
  function lb(e) {
    switch (e) {
      case `http://www.w3.org/2000/svg`:
        return 1;
      case `http://www.w3.org/1998/Math/MathML`:
        return 2;
      default:
        return 0;
    }
  }
  function ub(e, t) {
    if (e === 0) {
      switch (t) {
        case `svg`:
          return 1;
        case `math`:
          return 2;
        default:
          return 0;
      }
    }
    return e === 1 && t === `foreignObject` ? 0 : e;
  }
  function db(e, t, n, r) {
    return ((n = cb(n).createElement(e)), (n[wn] = r), (n[Tn] = t), tb(n, e, t), dr(n), n);
  }
  function fb(e, t) {
    return (
      e === `textarea` ||
      e === `noscript` ||
      typeof t.children == `string` ||
      typeof t.children == `number` ||
      typeof t.children == `bigint` ||
      (typeof t.dangerouslySetInnerHTML == `object` &&
        t.dangerouslySetInnerHTML !== null &&
        t.dangerouslySetInnerHTML.__html != null)
    );
  }
  var pb = null;
  var mb = typeof setTimeout == `function` ? setTimeout : void 0;
  var hb = typeof clearTimeout == `function` ? clearTimeout : void 0;
  var gb = typeof Promise == `function` ? Promise : void 0;
  var _b = typeof requestAnimationFrame == `function` ? requestAnimationFrame : mb;
  var vb =
    typeof queueMicrotask == `function`
      ? queueMicrotask
      : gb === void 0
        ? mb
        : function (e) {
            return gb.resolve(null).then(e).catch(yb);
          };
  function yb(e) {
    setTimeout(function () {
      throw e;
    });
  }
  function bb(e) {
    return e === `head`;
  }
  function xb(e, t) {
    var n = t;
    var r = 0;
    do {
      var i = n.nextSibling;
      if ((e.removeChild(n), i && i.nodeType === 8)) {
        if ((n = i.data) === `/$` || n === `/&`) {
          if (r === 0) {
            e.removeChild(i), t9(t);
            return;
          }
          r--;
        } else if (n === `$` || n === `$?` || n === `$~` || n === `$!` || n === `&`) {
          r++;
        } else if (n === `html`) {
          mx(e.ownerDocument.documentElement);
        } else if (n === `head`) {
          (n = e.ownerDocument.head), mx(n);
          for (var a = n.firstChild; a; ) {
            var o = a.nextSibling;
            var s = a.nodeName;
            a[ir] ||
              s === `SCRIPT` ||
              s === `STYLE` ||
              (s === `LINK` && a.rel.toLowerCase() === `stylesheet`) ||
              n.removeChild(a),
              (a = o);
          }
        } else {
          n === `body` && mx(e.ownerDocument.body);
        }
      }
      n = i;
    } while (n);
    t9(t);
  }
  function Sb(e, t) {
    var n = e;
    e = 0;
    do {
      var r = n.nextSibling;
      if (
        (n.nodeType === 1
          ? t
            ? ((n._stashedDisplay = n.style.display), (n.style.display = `none`))
            : ((n.style.display = n._stashedDisplay || ``),
              n.getAttribute(`style`) === `` && n.removeAttribute(`style`))
          : n.nodeType === 3 &&
            (t
              ? ((n._stashedText = n.nodeValue), (n.nodeValue = ``))
              : (n.nodeValue = n._stashedText || ``)),
        r && r.nodeType === 8)
      ) {
        if ((n = r.data) === `/$`) {
          if (e === 0) {
            break;
          }
          e--;
        } else {
          (n !== `$` && n !== `$?` && n !== `$~` && n !== `$!`) || e++;
        }
      }
      n = r;
    } while (n);
  }
  function Cb(e, t, n) {
    if (
      ((t = CSS.escape(t) === t ? t : `r-` + btoa(t).replace(/=/g, ``)),
      (e.style.viewTransitionName = t),
      n != null && (e.style.viewTransitionClass = n),
      (n = getComputedStyle(e)).display === `inline`)
    ) {
      if ((t = e.getClientRects()).length === 1) {
        var r = 1;
      } else {
        for (var i = (r = 0); i < t.length; i++) {
          var a = t[i];
          0 < a.width && 0 < a.height && r++;
        }
      }
      r === 1 &&
        ((e = e.style),
        (e.display = t.length === 1 ? `inline-block` : `block`),
        (e.marginTop = `-` + n.paddingTop),
        (e.marginBottom = `-` + n.paddingBottom));
    }
  }
  function wb(e, t) {
    (e = e.style), (t = t.style);
    var n =
      t == null
        ? null
        : t.hasOwnProperty(`viewTransitionName`)
          ? t.viewTransitionName
          : t.hasOwnProperty(`view-transition-name`)
            ? t[`view-transition-name`]
            : null;
    (e.viewTransitionName = n == null || typeof n == `boolean` ? `` : (`` + n).trim()),
      (n =
        t == null
          ? null
          : t.hasOwnProperty(`viewTransitionClass`)
            ? t.viewTransitionClass
            : t.hasOwnProperty(`view-transition-class`)
              ? t[`view-transition-class`]
              : null),
      (e.viewTransitionClass = n == null || typeof n == `boolean` ? `` : (`` + n).trim()),
      e.display === `inline-block` &&
        (t == null
          ? (e.display = e.margin = ``)
          : ((n = t.display),
            (e.display = n == null || typeof n == `boolean` ? `` : n),
            (n = t.margin) == null
              ? ((n = t.hasOwnProperty(`marginTop`) ? t.marginTop : t[`margin-top`]),
                (e.marginTop = n == null || typeof n == `boolean` ? `` : n),
                (t = t.hasOwnProperty(`marginBottom`) ? t.marginBottom : t[`margin-bottom`]),
                (e.marginBottom = t == null || typeof t == `boolean` ? `` : t))
              : (e.margin = n)));
  }
  function Tb(e, t, n) {
    return (
      (n = n.ownerDocument.defaultView),
      {
        rect: e,
        abs: t.position === `absolute` || t.position === `fixed`,
        clip:
          t.clipPath !== `none` ||
          t.overflow !== `visible` ||
          t.filter !== `none` ||
          t.mask !== `none` ||
          t.mask !== `none` ||
          t.borderRadius !== `0px`,
        view: 0 <= e.bottom && 0 <= e.right && e.top <= n.innerHeight && e.left <= n.innerWidth,
      }
    );
  }
  function Eb(e) {
    return Tb(e.getBoundingClientRect(), getComputedStyle(e), e);
  }
  function e8(e) {
    var t = e.getBoundingClientRect();
    t = new DOMRect(t.x + 2e4, t.y + 2e4, t.width, t.height);
    var n = getComputedStyle(e);
    return Tb(t, n, e);
  }
  function t8(e) {
    return e.documentElement.clientHeight;
  }
  function n8(e) {
    this.addEventListener(`load`, e), this.addEventListener(`error`, e);
  }
  function r8(e, t, n, r, i, a, o, s, c) {
    var l = t.nodeType === 9 ? t : t.ownerDocument;
    try {
      var u = l.startViewTransition({
        update: function () {
          var t = l.defaultView;
          var n = t.navigation && t.navigation.transition;
          var o = l.fonts.status;
          r();
          var s = [];
          if (
            (o === `loaded` && (t8(l), l.fonts.status === `loading` && s.push(l.fonts.ready)),
            (o = s.length),
            e !== null)
          ) {
            for (var c = e.suspenseyImages, u = 0, d = 0; d < c.length; d++) {
              var f = c[d];
              if (!f.complete) {
                var p = f.getBoundingClientRect();
                if (0 < p.bottom && 0 < p.right && p.top < t.innerHeight && p.left < t.innerWidth) {
                  if ((u += d5(f)) > p5) {
                    s.length = o;
                    break;
                  }
                  (f = new Promise(n8.bind(f))), s.push(f);
                }
              }
            }
          }
          if (0 < s.length) {
            return (
              (t = Promise.race([
                Promise.all(s),
                new Promise(function (e) {
                  return setTimeout(e, 500);
                }),
              ]).then(i, i)),
              (n ? Promise.allSettled([n.finished, t]) : t).then(a, a)
            );
          }
          if ((i(), n)) {
            return n.finished.then(a, a);
          }
          a();
        },
        types: n,
      });
      l.__reactViewTransition = u;
      var d = [];
      return (
        u.ready.then(
          function () {
            for (
              var e = l.documentElement.getAnimations({ subtree: !0 }), t = 0;
              t < e.length;
              t++
            ) {
              var n = e[t];
              var r = n.effect;
              var i = r.pseudoElement;
              if (i != null && i.startsWith(`::view-transition`)) {
                d.push(n), (n = r.getKeyframes());
                for (var a = (i = void 0), s = !0, c = 0; c < n.length; c++) {
                  var u = n[c];
                  var f = u.width;
                  if (i === void 0) {
                    i = f;
                  } else if (i !== f) {
                    s = !1;
                    break;
                  }
                  if (((f = u.height), a === void 0)) {
                    a = f;
                  } else if (a !== f) {
                    s = !1;
                    break;
                  }
                  delete u.width, delete u.height, u.transform === `none` && delete u.transform;
                }
                s &&
                  i !== void 0 &&
                  a !== void 0 &&
                  (r.setKeyframes(n),
                  (s = getComputedStyle(r.target, r.pseudoElement)).width !== i ||
                    s.height !== a) &&
                  ((s = n[0]),
                  (s.width = i),
                  (s.height = a),
                  (s = n[n.length - 1]),
                  (s.width = i),
                  (s.height = a),
                  r.setKeyframes(n));
              }
            }
            o();
          },
          function (e) {
            l.__reactViewTransition === u && (l.__reactViewTransition = null);
            try {
              if (typeof e == `object` && e) {
                switch (e.name) {
                  case `InvalidStateError`:
                    (e.message ===
                      `View transition was skipped because document visibility state is hidden.` ||
                      e.message ===
                        `Skipping view transition because document visibility state has become hidden.` ||
                      e.message === `Skipping view transition because viewport size changed.` ||
                      e.message === `Transition was aborted because of invalid state`) &&
                      (e = null);
                }
              }
              e !== null && c(e);
            } finally {
              r(), i(), o();
            }
          },
        ),
        u.finished.finally(function () {
          for (var e = 0; e < d.length; e++) {
            d[e].cancel();
          }
          l.__reactViewTransition === u && (l.__reactViewTransition = null), s();
        }),
        u
      );
    } catch {
      return (r(), i(), o(), null);
    }
  }
  function i8(e, t) {
    (this._scope = document.documentElement),
      (this._selector = `::view-transition-` + e + `(` + t + `)`);
  }
  (i8.prototype.animate = function (e, t) {
    return (
      (t = typeof t == `number` ? { duration: t } : E({}, t)),
      (t.pseudoElement = this._selector),
      this._scope.animate(e, t)
    );
  }),
    (i8.prototype.getAnimations = function () {
      for (
        var e = this._scope,
          t = this._selector,
          n = e.getAnimations({ subtree: !0 }),
          r = [],
          i = 0;
        i < n.length;
        i++
      ) {
        var a = n[i].effect;
        a !== null && a.target === e && a.pseudoElement === t && r.push(n[i]);
      }
      return r;
    }),
    (i8.prototype.getComputedStyle = function () {
      return getComputedStyle(this._scope, this._selector);
    });
  function a8(e) {
    return {
      name: e,
      group: new i8(`group`, e),
      imagePair: new i8(`image-pair`, e),
      old: new i8(`old`, e),
      new: new i8(`new`, e),
    };
  }
  function o8(e) {
    (this._fragmentFiber = e), (this._observers = this._eventListeners = null);
  }
  o8.prototype.addEventListener = function (e, t, n) {
    var r = null;
    var i = null;
    if (!(n != null && typeof n != `boolean` && (r = n.signal || null) !== null && r.aborted)) {
      this._eventListeners === null && (this._eventListeners = []);
      var a = this._eventListeners;
      if (d8(a, e, t, n) === -1) {
        var o = this;
        var s = t;
        n != null &&
          typeof n != `boolean` &&
          !0 === n.once &&
          (s = function (r) {
            o.removeEventListener(e, t, n),
              typeof t == `function` ? t.call(this, r) : t.handleEvent(r);
          }),
          r !== null &&
            ((i = o.removeEventListener.bind(o, e, t, n)),
            r.addEventListener(`abort`, i, { once: !0 }),
            (i = r.removeEventListener.bind(r, `abort`, i))),
          (r = l8(n)),
          a.push({ type: e, listener: t, optionsOrUseCapture: n, attachedListener: s, cleanup: i }),
          m(this._fragmentFiber.child, !1, s8, e, s, r);
      }
      this._eventListeners = a;
    }
  };
  function s8(e, t, n, r) {
    return (y(e).addEventListener(t, n, r), !1);
  }
  o8.prototype.removeEventListener = function (e, t, n) {
    var r = this._eventListeners;
    if (r !== null && (t = d8(r, e, t, n)) !== -1) {
      var i = r[t];
      n = i.attachedListener;
      var a = i.cleanup;
      (i = l8(i.optionsOrUseCapture)),
        m(this._fragmentFiber.child, !1, c8, e, n, i),
        r.splice(t, 1),
        a !== null && a();
    }
  };
  function c8(e, t, n, r) {
    return (y(e).removeEventListener(t, n, r), !1);
  }
  function l8(e) {
    return e != null && typeof e != `boolean` && (!0 === e.once || e.signal instanceof AbortSignal)
      ? { capture: e.capture, passive: e.passive }
      : e;
  }
  function u8(e) {
    return e == null
      ? `c=0`
      : typeof e == `boolean`
        ? `c=` + (e ? `1` : `0`)
        : `c=` + (e.capture ? `1` : `0`);
  }
  function d8(e, t, n, r) {
    if (e.length === 0) {
      return -1;
    }
    r = u8(r);
    for (var i = 0; i < e.length; i++) {
      var a = e[i];
      if (a.type === t && a.listener === n && u8(a.optionsOrUseCapture) === r) {
        return i;
      }
    }
    return -1;
  }
  (o8.prototype.dispatchEvent = function (e) {
    var t = h(this._fragmentFiber);
    if (t === null) {
      return !0;
    }
    t = y(t);
    var n = this._eventListeners;
    if ((n !== null && 0 < n.length) || !e.bubbles) {
      var r = t.nodeType === 9 ? t.createComment(``) : document.createTextNode(``);
      if (n) {
        for (var i = 0; i < n.length; i++) {
          var a = n[i];
          r.addEventListener(a.type, a.attachedListener, l8(a.optionsOrUseCapture));
        }
      }
      if ((t.appendChild(r), (e = r.dispatchEvent(e)), n)) {
        for (i = 0; i < n.length; i++) {
          (a = n[i]), r.removeEventListener(a.type, a.attachedListener, l8(a.optionsOrUseCapture));
        }
      }
      return (t.removeChild(r), e);
    }
    return t.dispatchEvent(e);
  }),
    (o8.prototype.focus = function (e) {
      m(this._fragmentFiber.child, !0, f8, e, void 0, void 0);
    });
  function f8(e, t) {
    return e.tag !== 6 && ((e = y(e)), dx(e, t));
  }
  o8.prototype.focusLast = function (e) {
    var t = [];
    m(this._fragmentFiber.child, !0, p8, t, void 0, void 0);
    for (var n = t.length - 1; 0 <= n && !f8(t[n], e); n--) {}
  };
  function p8(e, t) {
    return (t.push(e), !1);
  }
  o8.prototype.blur = function () {
    var e = h(this._fragmentFiber);
    e !== null &&
      ((e = y(e)),
      (e = cb(e).activeElement) !== null &&
        m(this._fragmentFiber.child, !1, m8, e, void 0, void 0));
  };
  function m8(e, t) {
    return e.tag === 6 ? !1 : (e = y(e)) === t || e.contains(t) ? (t.blur(), !0) : !1;
  }
  o8.prototype.observeUsing = function (e) {
    this._observers === null && (this._observers = new Set()),
      this._observers.add(e),
      m(this._fragmentFiber.child, !1, h8, e, void 0, void 0);
  };
  function h8(e, t) {
    return (e.tag === 6 || ((e = y(e)), t.observe(e)), !1);
  }
  o8.prototype.unobserveUsing = function (e) {
    var t = this._observers;
    if (t !== null && t.has(e)) {
      t.delete(e), m(this._fragmentFiber.child, !1, g8, e, void 0, void 0);
      for (var n = (t = 0); n < _8.length; n++) {
        var r = _8[n];
        r.fragmentInstance === this && r.observer === e ? e.unobserve(r.instance) : (_8[t++] = r);
      }
      _8.length = t;
    }
  };
  function g8(e, t) {
    return (e.tag === 6 || ((e = y(e)), t.unobserve(e)), !1);
  }
  var _8 = [];
  var v8 = !1;
  function y8(e, t, n) {
    _8.push({ fragmentInstance: e, observer: t, instance: n }),
      v8 ||
        ((v8 = !0),
        (function (e) {
          _b(function () {
            _b(function (t) {
              return e(t);
            });
          });
        })(function () {
          v8 = !1;
          var e = _8;
          _8 = [];
          for (var t = 0; t < e.length; t++) {
            var n = e[t];
            n.observer.unobserve(n.instance);
          }
        }));
  }
  o8.prototype.getClientRects = function () {
    var e = [];
    return (m(this._fragmentFiber.child, !1, b8, e, void 0, void 0), e);
  };
  function b8(e, t) {
    if (e.tag === 6) {
      e = e.stateNode;
      var n = e.ownerDocument.createRange();
      n.selectNodeContents(e), t.push.apply(t, n.getClientRects());
    } else {
      (e = y(e)), t.push.apply(t, e.getClientRects());
    }
    return !1;
  }
  (o8.prototype.getRootNode = function (e) {
    var t = h(this._fragmentFiber);
    return t === null ? this : y(t).getRootNode(e);
  }),
    (o8.prototype.compareDocumentPosition = function (e) {
      var t = h(this._fragmentFiber);
      if (t === null) {
        return Node.DOCUMENT_POSITION_DISCONNECTED;
      }
      var n = [];
      m(this._fragmentFiber.child, !1, p8, n, void 0, void 0);
      var r = y(t);
      if (n.length === 0) {
        if (((n = r), g(this._fragmentFiber))) {
          e: {
            for (t = this._fragmentFiber.return; t !== null; ) {
              if (t.tag === 4) {
                t = t.stateNode.containerInfo;
                break e;
              }
              if (t.tag === 3 || t.tag === 5 || t.tag === 27) {
                break;
              }
              t = t.return;
            }
            t = null;
          }
          t != null && (n = t);
        }
        t = this._fragmentFiber;
        var i = (r = n.compareDocumentPosition(e));
        return (
          n === e
            ? (i = Node.DOCUMENT_POSITION_CONTAINS)
            : r & Node.DOCUMENT_POSITION_CONTAINED_BY &&
              ((n = _(t)[1]) === null
                ? (i = Node.DOCUMENT_POSITION_PRECEDING)
                : ((e = y(n).compareDocumentPosition(e)),
                  (i =
                    e === 0 || e & Node.DOCUMENT_POSITION_FOLLOWING
                      ? Node.DOCUMENT_POSITION_FOLLOWING
                      : Node.DOCUMENT_POSITION_PRECEDING))),
          (i |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC)
        );
      }
      (t = y(n[0])), (i = y(n[n.length - 1]));
      var a = g(this._fragmentFiber) ? t.parentElement : r;
      if (a == null) {
        return Node.DOCUMENT_POSITION_DISCONNECTED;
      }
      (r = a.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_CONTAINED_BY),
        (a = a.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_CONTAINED_BY);
      var o = t.compareDocumentPosition(e);
      var s = i.compareDocumentPosition(e);
      var c = o & Node.DOCUMENT_POSITION_CONTAINED_BY || s & Node.DOCUMENT_POSITION_CONTAINED_BY;
      return (
        (s =
          r && a && o & Node.DOCUMENT_POSITION_FOLLOWING && s & Node.DOCUMENT_POSITION_PRECEDING),
        (t =
          (r && t === e) || (a && i === e) || c || s
            ? Node.DOCUMENT_POSITION_CONTAINED_BY
            : (!r && t === e) || (!a && i === e)
              ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC
              : o) & Node.DOCUMENT_POSITION_DISCONNECTED ||
        t & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC ||
        x8(t, this._fragmentFiber, n[0], n[n.length - 1], e)
          ? t
          : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC
      );
    });
  function x8(e, t, n, r, i) {
    var a = sr(i);
    if (e & Node.DOCUMENT_POSITION_CONTAINED_BY) {
      if ((n = !!a)) {
        e: {
          for (; a !== null; ) {
            if (a.tag === 7 && (a === t || a.alternate === t)) {
              n = !0;
              break e;
            }
            a = a.return;
          }
          n = !1;
        }
      }
      return n;
    }
    if (e & Node.DOCUMENT_POSITION_CONTAINS) {
      if (a === null) {
        return ((a = i.ownerDocument), i === a || i === a.documentElement || i === a.body);
      }
      e: {
        for (a = t, t = h(t); a !== null; ) {
          if (!((a.tag !== 5 && a.tag !== 3 && a.tag !== 27) || (a !== t && a.alternate !== t))) {
            a = !0;
            break e;
          }
          a = a.return;
        }
        a = !1;
      }
      return a;
    }
    return e & Node.DOCUMENT_POSITION_PRECEDING
      ? ((t = !!a) &&
          !(t = a === n) &&
          ((t = T(n, a, w)) === null
            ? (t = !1)
            : (m(t, !0, S, a, n), (a = b), (b = null), (t = a !== null))),
        t)
      : e & Node.DOCUMENT_POSITION_FOLLOWING
        ? ((t = !!a) &&
            !(t = a === r) &&
            ((t = T(r, a, w)) === null
              ? (t = !1)
              : (m(t, !0, C, a, r), (a = b), (x = b = null), (t = a !== null))),
          t)
        : !1;
  }
  function S8(e, t) {
    var n = e.ownerDocument.createRange();
    n.selectNodeContents(e),
      (e = n.getBoundingClientRect()),
      window.scrollTo(
        window.scrollX + e.left,
        t ? window.scrollY + e.top : window.scrollY + e.bottom - window.innerHeight,
      );
  }
  o8.prototype.scrollIntoView = function (e) {
    if (typeof e == `object`) {
      throw Error(a(566));
    }
    var t = [];
    m(this._fragmentFiber.child, !1, p8, t, void 0, void 0);
    var n = !1 !== e;
    if (t.length === 0) {
      var r = _(this._fragmentFiber);
      if ((r = n ? r[1] || r[0] || h(this._fragmentFiber) : r[0] || r[1]) === null) {
        return;
      }
      if (r.tag === 6) {
        (e = y(r)), S8(e, n);
        return;
      }
      if ((r = y(r)).nodeType !== 9) {
        if (r.nodeType === 11) {
          (n = `host` in r ? r.host : null) !== null && n.scrollIntoView(e);
          return;
        }
        r.scrollIntoView(e);
      }
    }
    for (r = n ? t.length - 1 : 0; r !== (n ? -1 : t.length); ) {
      var i = t[r];
      i.tag === 6 ? ((i = y(i)), S8(i, n)) : y(i).scrollIntoView(e), (r += n ? -1 : 1);
    }
  };
  function C8(e, t) {
    return ((e = y(e)), w8(e, t), !1);
  }
  function w8(e, t) {
    (e.reactFragments ??= new Set()), e.reactFragments.add(t);
  }
  function T8(e, t) {
    var n = t._eventListeners;
    if (n !== null) {
      for (var r = 0; r < n.length; r++) {
        var i = n[r];
        e.addEventListener(i.type, i.attachedListener, l8(i.optionsOrUseCapture));
      }
    }
    e.nodeType !== 3 &&
      ((n = t._observers) !== null &&
        n.forEach(function (n) {
          for (var r = 0, i = 0; i < _8.length; i++) {
            var a = _8[i];
            (a.fragmentInstance !== t || a.observer !== n || a.instance !== e) && (_8[r++] = a);
          }
          (_8.length = r), n.observe(e);
        }),
      w8(e, t));
  }
  function E8(e, t) {
    var n = t._eventListeners;
    if (n !== null) {
      for (var r = 0; r < n.length; r++) {
        var i = n[r];
        e.removeEventListener(i.type, i.attachedListener, l8(i.optionsOrUseCapture));
      }
    }
    e.nodeType !== 3 &&
      ((n = t._observers) !== null &&
        n.forEach(function (n) {
          typeof n.rootMargin == `string` ? y8(t, n, e) : n.unobserve(e);
        }),
      e.reactFragments != null && e.reactFragments.delete(t));
  }
  function ex(e) {
    var t = e.firstChild;
    for (t && t.nodeType === 10 && (t = t.nextSibling); t; ) {
      var n = t;
      switch (((t = t.nextSibling), n.nodeName)) {
        case `HTML`:
        case `HEAD`:
        case `BODY`:
          ex(n), or(n);
          continue;
        case `SCRIPT`:
        case `STYLE`:
          continue;
        case `LINK`:
          if (n.rel.toLowerCase() === `stylesheet`) {
            continue;
          }
      }
      e.removeChild(n);
    }
  }
  function tx(e, t, n, r) {
    for (; e.nodeType === 1; ) {
      var i = n;
      if (e.nodeName.toLowerCase() !== t.toLowerCase()) {
        if (!r && (e.nodeName !== `INPUT` || e.type !== `hidden`)) {
          break;
        }
      } else if (!r) {
        if (t === `input` && e.type === `hidden`) {
          var a = i.name == null ? null : `` + i.name;
          if (i.type === `hidden` && e.getAttribute(`name`) === a) {
            return e;
          }
        } else {
          return e;
        }
      } else if (!e[ir]) {
        switch (t) {
          case `meta`:
            if (!e.hasAttribute(`itemprop`)) {
              break;
            }
            return e;
          case `link`:
            if (
              ((a = e.getAttribute(`rel`)) === `stylesheet` && e.hasAttribute(`data-precedence`)) ||
              a !== i.rel ||
              e.getAttribute(`href`) !== (i.href == null || i.href === `` ? null : i.href) ||
              e.getAttribute(`crossorigin`) !== (i.crossOrigin == null ? null : i.crossOrigin) ||
              e.getAttribute(`title`) !== (i.title == null ? null : i.title)
            ) {
              break;
            }
            return e;
          case `style`:
            if (e.hasAttribute(`data-precedence`)) {
              break;
            }
            return e;
          case `script`:
            if (
              ((a = e.getAttribute(`src`)) !== (i.src == null ? null : i.src) ||
                e.getAttribute(`type`) !== (i.type == null ? null : i.type) ||
                e.getAttribute(`crossorigin`) !== (i.crossOrigin == null ? null : i.crossOrigin)) &&
              a &&
              e.hasAttribute(`async`) &&
              !e.hasAttribute(`itemprop`)
            ) {
              break;
            }
            return e;
          default:
            return e;
        }
      }
      if ((e = sx(e.nextSibling)) === null) {
        break;
      }
    }
    return null;
  }
  function nx(e, t, n) {
    if (t === ``) {
      return null;
    }
    for (; e.nodeType !== 3; ) {
      if (
        ((e.nodeType !== 1 || e.nodeName !== `INPUT` || e.type !== `hidden`) && !n) ||
        (e = sx(e.nextSibling)) === null
      ) {
        return null;
      }
    }
    return e;
  }
  function rx(e, t) {
    for (; e.nodeType !== 8; ) {
      if (
        ((e.nodeType !== 1 || e.nodeName !== `INPUT` || e.type !== `hidden`) && !t) ||
        (e = sx(e.nextSibling)) === null
      ) {
        return null;
      }
    }
    return e;
  }
  function ix(e) {
    return e.data === `$?` || e.data === `$~`;
  }
  function ax(e) {
    return e.data === `$!` || (e.data === `$?` && e.ownerDocument.readyState !== `loading`);
  }
  function ox(e, t) {
    var n = e.ownerDocument;
    if (e.data === `$~`) {
      e._reactRetry = t;
    } else if (e.data !== `$?` || n.readyState !== `loading`) {
      t();
    } else {
      var r = function () {
        t(), n.removeEventListener(`DOMContentLoaded`, r);
      };
      n.addEventListener(`DOMContentLoaded`, r), (e._reactRetry = r);
    }
  }
  function sx(e) {
    for (; e != null; e = e.nextSibling) {
      var t = e.nodeType;
      if (t === 1 || t === 3) {
        break;
      }
      if (t === 8) {
        if (
          (t = e.data) === `$` ||
          t === `$!` ||
          t === `$?` ||
          t === `$~` ||
          t === `&` ||
          t === `F!` ||
          t === `F`
        ) {
          break;
        }
        if (t === `/$` || t === `/&`) {
          return null;
        }
      }
    }
    return e;
  }
  var cx = null;
  function lx(e) {
    e = e.nextSibling;
    for (var t = 0; e; ) {
      if (e.nodeType === 8) {
        var n = e.data;
        if (n === `/$` || n === `/&`) {
          if (t === 0) {
            return sx(e.nextSibling);
          }
          t--;
        } else {
          (n !== `$` && n !== `$!` && n !== `$?` && n !== `$~` && n !== `&`) || t++;
        }
      }
      e = e.nextSibling;
    }
    return null;
  }
  function ux(e) {
    e = e.previousSibling;
    for (var t = 0; e; ) {
      if (e.nodeType === 8) {
        var n = e.data;
        if (n === `$` || n === `$!` || n === `$?` || n === `$~` || n === `&`) {
          if (t === 0) {
            return e;
          }
          t--;
        } else {
          (n !== `/$` && n !== `/&`) || t++;
        }
      }
      e = e.previousSibling;
    }
    return null;
  }
  function dx(e, t) {
    function n() {
      r = !0;
    }
    if (e.ownerDocument.activeElement === e) {
      return !0;
    }
    var r = !1;
    try {
      e.ownerDocument.addEventListener(`focus`, n, !0),
        (e.focus || HTMLElement.prototype.focus).call(e, t);
    } finally {
      e.ownerDocument.removeEventListener(`focus`, n, !0);
    }
    return r;
  }
  function fx(e, t, n) {
    switch (((t = cb(n)), e)) {
      case `html`:
        if (!(e = t.documentElement)) {
          throw Error(a(452));
        }
        return e;
      case `head`:
        if (!(e = t.head)) {
          throw Error(a(453));
        }
        return e;
      case `body`:
        if (!(e = t.body)) {
          throw Error(a(454));
        }
        return e;
      default:
        throw Error(a(451));
    }
  }
  function px(e, t, n) {
    for (var r in n) {
      var i = n[r];
      n.hasOwnProperty(r) && i != null && E6(e, t, r, null, nb, i);
    }
    n.dangerouslySetInnerHTML != null && (e.textContent = ``),
      e.onclick === yi && (e.onclick = null),
      or(e);
  }
  function mx(e) {
    for (var t = e.attributes; t.length; ) {
      e.removeAttributeNode(t[0]);
    }
    or(e);
  }
  var hx = new Map();
  var gx = new Set();
  function _x(e) {
    if (typeof e.getRootNode == `function`) {
      var t = e.getRootNode();
      if (t.nodeType === 9 || t.nodeType === 11) {
        return t;
      }
    }
    return e.nodeType === 9 ? e : e.ownerDocument;
  }
  var vx = j.d;
  j.d = {
    f: function () {
      var e = vx.f();
      var t = f4();
      return e || t;
    },
    r: function (e) {
      var t = cr(e);
      t !== null && t.tag === 5 && t.type === `form` ? tg(t) : vx.r(e);
    },
    D: function (e) {
      vx.D(e), bx(`dns-prefetch`, e, null);
    },
    C: function (e, t) {
      vx.C(e, t), bx(`preconnect`, e, t);
    },
    L: function (e, t, n) {
      vx.L(e, t, n);
      var r = yx;
      if (r && e && t) {
        var i = `link[rel="preload"][as="` + ii(t) + `"]`;
        t === `image` && n && n.imageSrcSet
          ? ((i += `[imagesrcset="` + ii(n.imageSrcSet) + `"]`),
            typeof n.imageSizes == `string` && (i += `[imagesizes="` + ii(n.imageSizes) + `"]`))
          : (i += `[href="` + ii(e) + `"]`);
        var a = i;
        switch (t) {
          case `style`:
            a = Sx(e);
            break;
          case `script`:
            a = Ex(e);
        }
        if (
          !(
            hx.has(a) ||
            ((e = E(
              { rel: `preload`, href: t === `image` && n && n.imageSrcSet ? void 0 : e, as: t },
              n,
            )),
            hx.set(a, e),
            r.querySelector(i) !== null ||
              (t === `style` && r.querySelector(Cx(a))) ||
              (t === `script` && r.querySelector(e5(a))))
          )
        ) {
          var o = r.createElement(`link`);
          tb(o, `link`, e),
            t === `style` &&
              ((o[ar] = !0),
              (o.onload = o.onerror =
                function () {
                  fr(o);
                })),
            dr(o),
            r.head.appendChild(o);
        }
      }
    },
    m: function (e, t) {
      vx.m(e, t);
      var n = yx;
      if (n && e) {
        var r = t && typeof t.as == `string` ? t.as : `script`;
        var i = `link[rel="modulepreload"][as="` + ii(r) + `"][href="` + ii(e) + `"]`;
        var a = i;
        switch (r) {
          case `audioworklet`:
          case `paintworklet`:
          case `serviceworker`:
          case `sharedworker`:
          case `worker`:
          case `script`:
            a = Ex(e);
        }
        if (
          !hx.has(a) &&
          ((e = E({ rel: `modulepreload`, href: e }, t)), hx.set(a, e), n.querySelector(i) === null)
        ) {
          switch (r) {
            case `audioworklet`:
            case `paintworklet`:
            case `serviceworker`:
            case `sharedworker`:
            case `worker`:
            case `script`:
              if (n.querySelector(e5(a))) {
                return;
              }
          }
          (r = n.createElement(`link`)), tb(r, `link`, e), dr(r), n.head.appendChild(r);
        }
      }
    },
    X: function (e, t) {
      vx.X(e, t);
      var n = yx;
      if (n && e) {
        var r = ur(n).hoistableScripts;
        var i = Ex(e);
        var a = r.get(i);
        a ||
          ((a = n.querySelector(e5(i))) ||
            ((e = E({ src: e, async: !0 }, t)),
            (t = hx.get(i)) && i5(e, t),
            (a = n.createElement(`script`)),
            dr(a),
            tb(a, `link`, e),
            n.head.appendChild(a)),
          (a = { type: `script`, instance: a, count: 1, state: null }),
          r.set(i, a));
      }
    },
    S: function (e, t, n) {
      vx.S(e, t, n);
      var r = yx;
      if (r && e) {
        var i = ur(r).hoistableStyles;
        var a = Sx(e);
        t ||= `default`;
        var o = i.get(a);
        if (!o) {
          var s = { loading: 0, preload: null };
          if ((o = r.querySelector(Cx(a)))) {
            s.loading = 5;
          } else {
            (e = E({ rel: `stylesheet`, href: e, 'data-precedence': t }, n)),
              (n = hx.get(a)) && r5(e, n);
            var c = (o = r.createElement(`link`));
            dr(c),
              tb(c, `link`, e),
              (c._p = new Promise(function (e, t) {
                (c.onload = e), (c.onerror = t);
              })),
              c.addEventListener(`load`, function () {
                s.loading |= 1;
              }),
              c.addEventListener(`error`, function () {
                s.loading |= 2;
              }),
              (s.loading |= 4),
              n5(o, t, r);
          }
          (o = { type: `stylesheet`, instance: o, count: 1, state: s }), i.set(a, o);
        }
      }
    },
    M: function (e, t) {
      vx.M(e, t);
      var n = yx;
      if (n && e) {
        var r = ur(n).hoistableScripts;
        var i = Ex(e);
        var a = r.get(i);
        a ||
          ((a = n.querySelector(e5(i))) ||
            ((e = E({ src: e, async: !0, type: `module` }, t)),
            (t = hx.get(i)) && i5(e, t),
            (a = n.createElement(`script`)),
            dr(a),
            tb(a, `link`, e),
            n.head.appendChild(a)),
          (a = { type: `script`, instance: a, count: 1, state: null }),
          r.set(i, a));
      }
    },
  };
  var yx = typeof document > `u` ? null : document;
  function bx(e, t, n) {
    var r = yx;
    if (r && typeof t == `string` && t) {
      var i = ii(t);
      (i = `link[rel="` + e + `"][href="` + i + `"]`),
        typeof n == `string` && (i += `[crossorigin="` + n + `"]`),
        gx.has(i) ||
          (gx.add(i),
          (e = { rel: e, crossOrigin: n, href: t }),
          r.querySelector(i) === null &&
            ((t = r.createElement(`link`)), tb(t, `link`, e), dr(t), r.head.appendChild(t)));
    }
  }
  function xx(e, t, n, r) {
    var i = (i = tt.current) ? _x(i) : null;
    if (!i) {
      throw Error(a(446));
    }
    switch (e) {
      case `meta`:
      case `title`:
        return null;
      case `style`:
        return typeof n.precedence == `string` && typeof n.href == `string`
          ? ((n = Sx(n.href)),
            (t = ur(i).hoistableStyles),
            (r = t.get(n)) ||
              ((r = { type: `style`, instance: null, count: 0, state: null }), t.set(n, r)),
            r)
          : { type: `void`, instance: null, count: 0, state: null };
      case `link`:
        if (
          n.rel === `stylesheet` &&
          typeof n.href == `string` &&
          typeof n.precedence == `string`
        ) {
          e = Sx(n.href);
          var o = ur(i).hoistableStyles;
          var s = o.get(e);
          if (
            (s ||
              ((i = i.ownerDocument || i),
              (s = {
                type: `stylesheet`,
                instance: null,
                count: 0,
                state: { loading: 0, preload: null },
              }),
              o.set(e, s),
              (o = i.querySelector(Cx(e)))
                ? o._p || ((s.instance = o), (s.state.loading = 5))
                : ((o = hx.get(e)) ||
                    ((o = {
                      rel: `preload`,
                      as: `style`,
                      href: n.href,
                      crossOrigin: n.crossOrigin,
                      integrity: n.integrity,
                      media: n.media,
                      hrefLang: n.hrefLang,
                      referrerPolicy: n.referrerPolicy,
                    }),
                    hx.set(e, o)),
                  Tx(i, e, o, s.state))),
            t && r === null)
          ) {
            throw Error(a(528, ``));
          }
          return s;
        }
        if (t && r !== null) {
          throw Error(a(529, ``));
        }
        return null;
      case `script`:
        return (
          (t = n.async),
          typeof (n = n.src) == `string` && t && typeof t != `function` && typeof t != `symbol`
            ? ((n = Ex(n)),
              (t = ur(i).hoistableScripts),
              (r = t.get(n)) ||
                ((r = { type: `script`, instance: null, count: 0, state: null }), t.set(n, r)),
              r)
            : { type: `void`, instance: null, count: 0, state: null }
        );
      default:
        throw Error(a(444, e));
    }
  }
  function Sx(e) {
    return `href="` + ii(e) + `"`;
  }
  function Cx(e) {
    return `link[rel="stylesheet"][` + e + `]`;
  }
  function wx(e) {
    return E({}, e, { 'data-precedence': e.precedence, precedence: null });
  }
  function Tx(e, t, n, r) {
    if ((t = e.querySelector(`link[rel="preload"][as="style"][` + t + `]`))) {
      if (!0 !== t[ar]) {
        r.loading = 1;
        return;
      }
    } else {
      (t = e.createElement(`link`)),
        (t[ar] = !0),
        (t.onload = t.onerror = fr.bind(null, t)),
        tb(t, `link`, n),
        dr(t),
        e.head.appendChild(t);
    }
    (r.preload = t),
      t.addEventListener(`load`, function () {
        return (r.loading |= 1);
      }),
      t.addEventListener(`error`, function () {
        return (r.loading |= 2);
      });
  }
  function Ex(e) {
    return `[src="` + ii(e) + `"]`;
  }
  function e5(e) {
    return `script[async]` + e;
  }
  function t5(e, t, n) {
    if ((t.count++, t.instance === null)) {
      switch (t.type) {
        case `style`:
          var r = e.querySelector(`style[data-href~="` + ii(n.href) + `"]`);
          if (r) {
            return ((t.instance = r), dr(r), r);
          }
          var i = E({}, n, {
            'data-href': n.href,
            'data-precedence': n.precedence,
            href: null,
            precedence: null,
          });
          return (
            (r = (e.ownerDocument || e).createElement(`style`)),
            dr(r),
            tb(r, `style`, i),
            n5(r, n.precedence, e),
            (t.instance = r)
          );
        case `stylesheet`:
          i = Sx(n.href);
          var o = e.querySelector(Cx(i));
          if (o) {
            return ((t.state.loading |= 4), (t.instance = o), dr(o), o);
          }
          (r = wx(n)),
            (i = hx.get(i)) && r5(r, i),
            (o = (e.ownerDocument || e).createElement(`link`)),
            dr(o);
          var s = o;
          return (
            (s._p = new Promise(function (e, t) {
              (s.onload = e), (s.onerror = t);
            })),
            tb(o, `link`, r),
            (t.state.loading |= 4),
            n5(o, n.precedence, e),
            (t.instance = o)
          );
        case `script`:
          return (
            (o = Ex(n.src)),
            (i = e.querySelector(e5(o)))
              ? ((t.instance = i), dr(i), i)
              : ((r = n),
                (i = hx.get(o)) && ((r = E({}, n)), i5(r, i)),
                (e = e.ownerDocument || e),
                (i = e.createElement(`script`)),
                dr(i),
                tb(i, `link`, r),
                e.head.appendChild(i),
                (t.instance = i))
          );
        case `void`:
          return null;
        default:
          throw Error(a(443, t.type));
      }
    } else {
      t.type === `stylesheet` &&
        !(t.state.loading & 4) &&
        ((r = t.instance), (t.state.loading |= 4), n5(r, n.precedence, e));
    }
    return t.instance;
  }
  function n5(e, t, n) {
    for (
      var r = n.querySelectorAll(`link[rel="stylesheet"][data-precedence],style[data-precedence]`),
        i = r.length ? r[r.length - 1] : null,
        a = i,
        o = 0;
      o < r.length;
      o++
    ) {
      var s = r[o];
      if (s.dataset.precedence === t) {
        a = s;
      } else if (a !== i) {
        break;
      }
    }
    a
      ? a.parentNode.insertBefore(e, a.nextSibling)
      : (t = n.nodeType === 9 ? n.head : n).insertBefore(e, t.firstChild);
  }
  function r5(e, t) {
    (e.crossOrigin ??= t.crossOrigin),
      (e.referrerPolicy ??= t.referrerPolicy),
      (e.title ??= t.title);
  }
  function i5(e, t) {
    (e.crossOrigin ??= t.crossOrigin),
      (e.referrerPolicy ??= t.referrerPolicy),
      (e.integrity ??= t.integrity);
  }
  var a5 = null;
  function o5(e, t, n) {
    if (a5 === null) {
      var r = new Map();
      var i = (a5 = new Map());
      i.set(n, r);
    } else {
      (i = a5), (r = i.get(n)) || ((r = new Map()), i.set(n, r));
    }
    if (r.has(e)) {
      return r;
    }
    for (r.set(e, null), n = n.getElementsByTagName(e), i = 0; i < n.length; i++) {
      var a = n[i];
      if (
        !(a[ir] || a[wn] || (e === `link` && a.getAttribute(`rel`) === `stylesheet`)) &&
        a.namespaceURI !== `http://www.w3.org/2000/svg`
      ) {
        var o = a.getAttribute(t) || ``;
        o = e + o;
        var s = r.get(o);
        s ? s.push(a) : r.set(o, [a]);
      }
    }
    return r;
  }
  function s5(e, t, n) {
    (e = e.ownerDocument || e).head.insertBefore(
      n,
      t === `title` ? e.querySelector(`head > title`) : null,
    );
  }
  function c5(e, t, n) {
    if (n === 1 || t.itemProp != null) {
      return !1;
    }
    switch (e) {
      case `meta`:
      case `title`:
        return !0;
      case `style`:
        if (typeof t.precedence != `string` || typeof t.href != `string` || t.href === ``) {
          break;
        }
        return !0;
      case `link`:
        if (
          typeof t.rel != `string` ||
          typeof t.href != `string` ||
          t.href === `` ||
          t.onLoad ||
          t.onError
        ) {
          break;
        }
        return (
          t.rel !== `stylesheet` || ((e = t.disabled), typeof t.precedence == `string` && e == null)
        );
      case `script`:
        if (
          t.async &&
          typeof t.async != `function` &&
          typeof t.async != `symbol` &&
          !t.onLoad &&
          !t.onError &&
          t.src &&
          typeof t.src == `string`
        ) {
          return !0;
        }
    }
    return !1;
  }
  function l5(e, t) {
    return e === `img` && t.src != null && t.src !== `` && t.onLoad == null && t.loading !== `lazy`;
  }
  function u5(e) {
    return !(e.type === `stylesheet` && !(e.state.loading & 3));
  }
  function d5(e) {
    return (
      (e.width || 100) *
      (e.height || 100) *
      (typeof devicePixelRatio == `number` ? devicePixelRatio : 1) *
      0.25
    );
  }
  function f5(e, t) {
    typeof t.decode == `function` &&
      (e.imgCount++,
      t.complete || ((e.imgBytes += d5(t)), e.suspenseyImages.push(t)),
      (e = _5.bind(e)),
      t.decode().then(e, e));
  }
  function Y(e, t, n, r) {
    if (
      n.type === `stylesheet` &&
      (typeof r.media != `string` || !1 !== matchMedia(r.media).matches) &&
      !(n.state.loading & 4)
    ) {
      if (n.instance === null) {
        var i = Sx(r.href);
        var a = t.querySelector(Cx(i));
        if (a) {
          typeof (t = a._p) == `object` &&
            t &&
            typeof t.then == `function` &&
            (e.count++, (e = g5.bind(e)), t.then(e, e)),
            (n.state.loading |= 4),
            (n.instance = a),
            dr(a);
          return;
        }
        (a = t.ownerDocument || t),
          (r = wx(r)),
          (i = hx.get(i)) && r5(r, i),
          (a = a.createElement(`link`)),
          dr(a);
        var o = a;
        (o._p = new Promise(function (e, t) {
          (o.onload = e), (o.onerror = t);
        })),
          tb(a, `link`, r),
          (n.instance = a);
      }
      e.stylesheets === null && (e.stylesheets = new Map()),
        e.stylesheets.set(n, t),
        (t = n.state.preload) &&
          !(n.state.loading & 3) &&
          (e.count++,
          (n = g5.bind(e)),
          t.addEventListener(`load`, n),
          t.addEventListener(`error`, n));
    }
  }
  var p5 = 0;
  function m5(e, t) {
    return (
      e.stylesheets && e.count === 0 && y5(e, e.stylesheets),
      0 < e.count || 0 < e.imgCount
        ? function (n) {
            var r = setTimeout(function () {
              if ((e.stylesheets && y5(e, e.stylesheets), e.unsuspend)) {
                var t = e.unsuspend;
                (e.unsuspend = null), t();
              }
            }, 6e4 + t);
            0 < e.imgBytes && p5 === 0 && (p5 = 62500 * ab());
            var i = setTimeout(
              function () {
                if (
                  ((e.waitingForImages = !1),
                  e.count === 0 && (e.stylesheets && y5(e, e.stylesheets), e.unsuspend))
                ) {
                  var t = e.unsuspend;
                  (e.unsuspend = null), t();
                }
              },
              (e.imgBytes > p5 ? 50 : 800) + t,
            );
            return (
              (e.unsuspend = n),
              function () {
                (e.unsuspend = null), clearTimeout(r), clearTimeout(i);
              }
            );
          }
        : null
    );
  }
  function h5(e) {
    if (e.count === 0 && (e.imgCount === 0 || !e.waitingForImages)) {
      if (e.stylesheets) {
        y5(e, e.stylesheets);
      } else if (e.unsuspend) {
        var t = e.unsuspend;
        (e.unsuspend = null), t();
      }
    }
  }
  function g5() {
    this.count--, h5(this);
  }
  function _5() {
    this.imgCount--, h5(this);
  }
  var v5 = null;
  function y5(e, t) {
    (e.stylesheets = null),
      e.unsuspend !== null &&
        (e.count++, (v5 = new Map()), t.forEach(b5, e), (v5 = null), g5.call(e));
  }
  function b5(e, t) {
    if (!(t.state.loading & 4)) {
      var n = v5.get(e);
      if (n) {
        var r = n.get(null);
      } else {
        (n = new Map()), v5.set(e, n);
        for (
          var i = e.querySelectorAll(`link[data-precedence],style[data-precedence]`), a = 0;
          a < i.length;
          a++
        ) {
          var o = i[a];
          (o.nodeName === `LINK` || o.getAttribute(`media`) !== `not all`) &&
            (n.set(o.dataset.precedence, o), (r = o));
        }
        r && n.set(null, r);
      }
      (i = t.instance),
        (o = i.getAttribute(`data-precedence`)),
        (a = n.get(o) || r) === r && n.set(null, i),
        n.set(o, i),
        this.count++,
        (r = g5.bind(this)),
        i.addEventListener(`load`, r),
        i.addEventListener(`error`, r),
        a
          ? a.parentNode.insertBefore(i, a.nextSibling)
          : (e = e.nodeType === 9 ? e.head : e).insertBefore(i, e.firstChild),
        (t.state.loading |= 4);
    }
  }
  var x5 = {
    $$typeof: ae,
    Provider: null,
    Consumer: null,
    _currentValue: be,
    _currentValue2: be,
    _threadCount: 0,
  };
  function S5(e, t, n, r, i, a, o, s, c) {
    (this.tag = 1),
      (this.containerInfo = e),
      (this.pingCache = this.current = this.pendingChildren = null),
      (this.timeoutHandle = -1),
      (this.callbackNode =
        this.next =
        this.pendingContext =
        this.context =
        this.cancelPendingCommit =
          null),
      (this.callbackPriority = 0),
      (this.expirationTimes = mn(-1)),
      (this.entangledLanes =
        this.shellSuspendCounter =
        this.errorRecoveryDisabledLanes =
        this.expiredLanes =
        this.warmLanes =
        this.pingedLanes =
        this.suspendedLanes =
        this.pendingLanes =
          0),
      (this.entanglements = mn(0)),
      (this.hiddenUpdates = mn(null)),
      (this.identifierPrefix = r),
      (this.onUncaughtError = i),
      (this.onCaughtError = a),
      (this.onRecoverableError = o),
      (this.pooledCache = null),
      (this.pooledCacheLanes = 0),
      (this.formState = c),
      (this.transitionTypes = null),
      (this.incompleteTransitions = new Map());
  }
  function C5(e, t, n, r, i, a, o, s, c, l, u, d) {
    return (
      (e = new S5(e, t, n, o, c, l, u, d, s)),
      (t = 1),
      !0 === a && (t |= 24),
      (a = al(3, null, null, t)),
      (e.current = a),
      (a.stateNode = e),
      (t = id()),
      t.refCount++,
      (e.pooledCache = t),
      t.refCount++,
      (a.memoizedState = { element: r, isDehydrated: n, cache: t }),
      pf(a),
      e
    );
  }
  function w5(e, t, n, r, i, a) {
    (i = (function (e) {
      return e ? (e = rl) : rl;
    })(i)),
      r.context === null ? (r.context = i) : (r.pendingContext = i),
      (r = hf(t)),
      (r.payload = { element: n }),
      (a = a === void 0 ? null : a) !== null && (r.callback = a),
      (n = gf(e, r, t)) !== null && (s4(n, e, t), _f(n, e, t));
  }
  function T5(e, t) {
    if ((e = e.memoizedState) !== null && e.dehydrated !== null) {
      var n = e.retryLane;
      e.retryLane = n !== 0 && n < t ? n : t;
    }
  }
  function E5(e, t) {
    T5(e, t), (e = e.alternate) && T5(e, t);
  }
  function e7(e) {
    if (e.tag === 13 || e.tag === 31) {
      var t = el(e, 67108864);
      t !== null && s4(t, e, 67108864), E5(e, 67108864);
    }
  }
  function t7(e) {
    if (e.tag === 13 || e.tag === 31) {
      var t = i4();
      t = F(t);
      var n = el(e, t);
      n !== null && s4(n, e, t), E5(e, t);
    }
  }
  var n7 = !0;
  function r7(e, t, n, r) {
    var i = A.T;
    A.T = null;
    var a = j.p;
    try {
      (j.p = 2), a7(e, t, n, r);
    } finally {
      (j.p = a), (A.T = i);
    }
  }
  function i7(e, t, n, r) {
    var i = A.T;
    A.T = null;
    var a = j.p;
    try {
      (j.p = 8), a7(e, t, n, r);
    } finally {
      (j.p = a), (A.T = i);
    }
  }
  function a7(e, t, n, r) {
    if (n7) {
      var i = o7(r);
      if (i === null) {
        _6(e, t, r, s7, n), v7(e, r);
      } else if (b7(i, e, t, n, r)) {
        r.stopPropagation();
      } else if ((v7(e, r), t & 4 && -1 < _7.indexOf(e))) {
        for (; i !== null; ) {
          var a = cr(i);
          if (a !== null) {
            switch (a.tag) {
              case 3:
                if ((a = a.stateNode).current.memoizedState.isDehydrated) {
                  var o = cn(a.pendingLanes);
                  if (o !== 0) {
                    var s = a;
                    for (s.pendingLanes |= 2, s.entangledLanes |= 2; o; ) {
                      var c = 1 << (31 - tn(o));
                      (s.entanglements[1] |= c), (o &= ~c);
                    }
                    T3(a), !(W & 6) && ((g2 = _t() + 500), E3(0, !1));
                  }
                }
                break;
              case 31:
              case 13:
                (s = el(a, 2)) !== null && s4(s, a, 2), f4(), E5(a, 2);
            }
          }
          if (((a = o7(r)) === null && _6(e, t, r, s7, n), a === i)) {
            break;
          }
          i = a;
        }
        i !== null && r.stopPropagation();
      } else {
        _6(e, t, r, null, n);
      }
    }
  }
  function o7(e) {
    return ((e = xi(e)), c7(e));
  }
  var s7 = null;
  function c7(e) {
    if (((s7 = null), (e = sr(e)) !== null)) {
      var t = s(e);
      if (t === null) {
        e = null;
      } else {
        var n = t.tag;
        if (n === 13) {
          if ((e = l(t)) !== null) {
            return e;
          }
          e = null;
        } else if (n === 31) {
          if ((e = u(t)) !== null) {
            return e;
          }
          e = null;
        } else if (n === 3) {
          if (t.stateNode.current.memoizedState.isDehydrated) {
            return t.tag === 3 ? t.stateNode.containerInfo : null;
          }
          e = null;
        } else {
          t !== e && (e = null);
        }
      }
    }
    return ((s7 = e), null);
  }
  function l7(e) {
    switch (e) {
      case `beforetoggle`:
      case `cancel`:
      case `click`:
      case `close`:
      case `contextmenu`:
      case `copy`:
      case `cut`:
      case `auxclick`:
      case `dblclick`:
      case `dragend`:
      case `dragstart`:
      case `drop`:
      case `focusin`:
      case `focusout`:
      case `input`:
      case `invalid`:
      case `keydown`:
      case `keypress`:
      case `keyup`:
      case `mousedown`:
      case `mouseup`:
      case `paste`:
      case `pause`:
      case `play`:
      case `pointercancel`:
      case `pointerdown`:
      case `pointerup`:
      case `ratechange`:
      case `reset`:
      case `seeked`:
      case `submit`:
      case `toggle`:
      case `touchcancel`:
      case `touchend`:
      case `touchstart`:
      case `volumechange`:
      case `change`:
      case `selectionchange`:
      case `textInput`:
      case `compositionstart`:
      case `compositionend`:
      case `compositionupdate`:
      case `beforeblur`:
      case `afterblur`:
      case `beforeinput`:
      case `blur`:
      case `fullscreenchange`:
      case `fullscreenerror`:
      case `focus`:
      case `hashchange`:
      case `popstate`:
      case `select`:
      case `selectstart`:
        return 2;
      case `drag`:
      case `dragenter`:
      case `dragexit`:
      case `dragleave`:
      case `dragover`:
      case `mousemove`:
      case `mouseout`:
      case `mouseover`:
      case `pointermove`:
      case `pointerout`:
      case `pointerover`:
      case `resize`:
      case `scroll`:
      case `touchmove`:
      case `wheel`:
      case `mouseenter`:
      case `mouseleave`:
      case `pointerenter`:
      case `pointerleave`:
        return 8;
      case `message`:
        switch (vt()) {
          case yt:
            return 2;
          case bt:
            return 8;
          case xt:
          case P:
            return 32;
          case St:
            return 268435456;
          default:
            return 32;
        }
      default:
        return 32;
    }
  }
  var u7 = !1;
  var d7 = null;
  var f7 = null;
  var p7 = null;
  var m7 = new Map();
  var h7 = new Map();
  var g7 = [];
  var _7 =
    `mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset`.split(
      ` `,
    );
  function v7(e, t) {
    switch (e) {
      case `focusin`:
      case `focusout`:
        d7 = null;
        break;
      case `dragenter`:
      case `dragleave`:
        f7 = null;
        break;
      case `mouseover`:
      case `mouseout`:
        p7 = null;
        break;
      case `pointerover`:
      case `pointerout`:
        m7.delete(t.pointerId);
        break;
      case `gotpointercapture`:
      case `lostpointercapture`:
        h7.delete(t.pointerId);
    }
  }
  function y7(e, t, n, r, i, a) {
    return e === null || e.nativeEvent !== a
      ? ((e = {
          blockedOn: t,
          domEventName: n,
          eventSystemFlags: r,
          nativeEvent: a,
          targetContainers: [i],
        }),
        t !== null && (t = cr(t)) !== null && e7(t),
        e)
      : ((e.eventSystemFlags |= r),
        (t = e.targetContainers),
        i !== null && t.indexOf(i) === -1 && t.push(i),
        e);
  }
  function b7(e, t, n, r, i) {
    switch (t) {
      case `focusin`:
        return ((d7 = y7(d7, e, t, n, r, i)), !0);
      case `dragenter`:
        return ((f7 = y7(f7, e, t, n, r, i)), !0);
      case `mouseover`:
        return ((p7 = y7(p7, e, t, n, r, i)), !0);
      case `pointerover`:
        var a = i.pointerId;
        return (m7.set(a, y7(m7.get(a) || null, e, t, n, r, i)), !0);
      case `gotpointercapture`:
        return ((a = i.pointerId), h7.set(a, y7(h7.get(a) || null, e, t, n, r, i)), !0);
    }
    return !1;
  }
  function x7(e) {
    var t = sr(e.target);
    if (t !== null) {
      var n = s(t);
      if (n !== null) {
        if ((t = n.tag) === 13) {
          if ((t = l(n)) !== null) {
            (e.blockedOn = t),
              Sn(e.priority, function () {
                t7(n);
              });
            return;
          }
        } else if (t === 31) {
          if ((t = u(n)) !== null) {
            (e.blockedOn = t),
              Sn(e.priority, function () {
                t7(n);
              });
            return;
          }
        } else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
          e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
          return;
        }
      }
    }
    e.blockedOn = null;
  }
  function S7(e) {
    if (e.blockedOn !== null) {
      return !1;
    }
    for (var t = e.targetContainers; 0 < t.length; ) {
      var n = o7(e.nativeEvent);
      if (n === null) {
        n = e.nativeEvent;
        var r = new n.constructor(n.type, n);
        (bi = r), n.target.dispatchEvent(r), (bi = null);
      } else {
        return ((t = cr(n)) !== null && e7(t), (e.blockedOn = n), !1);
      }
      t.shift();
    }
    return !0;
  }
  function C7(e, t, n) {
    S7(e) && n.delete(t);
  }
  function w7() {
    (u7 = !1),
      d7 !== null && S7(d7) && (d7 = null),
      f7 !== null && S7(f7) && (f7 = null),
      p7 !== null && S7(p7) && (p7 = null),
      m7.forEach(C7),
      h7.forEach(C7);
  }
  function T7(e, n) {
    e.blockedOn === n &&
      ((e.blockedOn = null),
      u7 || ((u7 = !0), t.unstable_scheduleCallback(t.unstable_NormalPriority, w7)));
  }
  var E7 = null;
  function e9(e) {
    E7 !== e &&
      ((E7 = e),
      t.unstable_scheduleCallback(t.unstable_NormalPriority, function () {
        E7 === e && (E7 = null);
        for (var t = 0; t < e.length; t += 3) {
          var n = e[t];
          var r = e[t + 1];
          var i = e[t + 2];
          if (typeof r != `function`) {
            if (c7(r || n) === null) {
              continue;
            }
            break;
          }
          var a = cr(n);
          a !== null &&
            (e.splice(t, 3),
            (t -= 3),
            Eh(a, { pending: !0, data: i, method: n.method, action: r }, r, i));
        }
      }));
  }
  function t9(e) {
    function t(t) {
      return T7(t, e);
    }
    d7 !== null && T7(d7, e),
      f7 !== null && T7(f7, e),
      p7 !== null && T7(p7, e),
      m7.forEach(t),
      h7.forEach(t);
    for (var n = 0; n < g7.length; n++) {
      var r = g7[n];
      r.blockedOn === e && (r.blockedOn = null);
    }
    for (; 0 < g7.length && (n = g7[0]).blockedOn === null; ) {
      x7(n), n.blockedOn === null && g7.shift();
    }
    if ((n = (e.ownerDocument || e).$$reactFormReplay) != null) {
      for (r = 0; r < n.length; r += 3) {
        var i = n[r];
        var a = n[r + 1];
        var o = i[Tn] || null;
        if (typeof a == `function`) {
          o || e9(n);
        } else if (o) {
          var s = null;
          if (a && a.hasAttribute(`formAction`)) {
            if (((i = a), (o = a[Tn] || null))) {
              s = o.formAction;
            } else if (c7(i) !== null) {
              continue;
            }
          } else {
            s = o.action;
          }
          typeof s == `function` ? (n[r + 1] = s) : (n.splice(r, 3), (r -= 3)), e9(n);
        }
      }
    }
  }
  function n9() {
    function e(e) {
      e.canIntercept &&
        e.info === `react-transition` &&
        e.intercept({
          handler: function () {
            return new Promise(function (e) {
              return (i = e);
            });
          },
          focusReset: `manual`,
          scroll: `manual`,
        });
    }
    function t() {
      i !== null && (i(), (i = null)), r || setTimeout(n, 20);
    }
    function n() {
      if (!r && !navigation.transition) {
        var e = navigation.currentEntry;
        e &&
          e.url != null &&
          navigation.navigate(e.url, {
            state: e.getState(),
            info: `react-transition`,
            history: `replace`,
          });
      }
    }
    if (typeof navigation == `object`) {
      var r = !1;
      var i = null;
      return (
        navigation.addEventListener(`navigate`, e),
        navigation.addEventListener(`navigatesuccess`, t),
        navigation.addEventListener(`navigateerror`, t),
        setTimeout(n, 100),
        function () {
          (r = !0),
            navigation.removeEventListener(`navigate`, e),
            navigation.removeEventListener(`navigatesuccess`, t),
            navigation.removeEventListener(`navigateerror`, t),
            i !== null && (i(), (i = null));
        }
      );
    }
  }
  function r9(e) {
    this._internalRoot = e;
  }
  (i9.prototype.render = r9.prototype.render =
    function (e) {
      var t = this._internalRoot;
      if (t === null) {
        throw Error(a(409));
      }
      w5(t.current, i4(), e, t, null, null);
    }),
    (i9.prototype.unmount = r9.prototype.unmount =
      function () {
        var e = this._internalRoot;
        if (e !== null) {
          this._internalRoot = null;
          var t = e.containerInfo;
          w5(e.current, 2, null, e, null, null), f4(), (t[En] = null);
        }
      });
  function i9(e) {
    this._internalRoot = e;
  }
  i9.prototype.unstable_scheduleHydration = function (e) {
    if (e) {
      var t = xn();
      e = { blockedOn: null, target: e, priority: t };
      for (var n = 0; n < g7.length && t !== 0 && t < g7[n].priority; n++) {}
      g7.splice(n, 0, e), n === 0 && x7(e);
    }
  };
  var a9 = n.version;
  if (a9 !== `19.3.1`) {
    throw Error(a(527, a9, `19.3.1`));
  }
  j.findDOMNode = function (e) {
    var t = e._reactInternals;
    if (t === void 0) {
      throw typeof e.render == `function`
        ? Error(a(188))
        : ((e = Object.keys(e).join(`,`)), Error(a(268, e)));
    }
    return ((e = f(t)), (e = e === null ? null : p(e)), (e = e === null ? null : e.stateNode));
  };
  var o9 = {
    bundleType: 0,
    version: `19.3.1`,
    rendererPackageName: `react-dom`,
    currentDispatcherRef: A,
    reconcilerVersion: `19.3.1`,
  };
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < `u`) {
    var s9 = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!s9.isDisabled && s9.supportsFiber) {
      try {
        (Tt = s9.inject(o9)), (Et = s9);
      } catch {}
    }
  }
  e.createRoot = function (e, t) {
    if (!e || (e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11)) {
      throw Error(a(299));
    }
    var n = !1;
    var r = ``;
    var i = Sg;
    var o = Cg;
    var s = wg;
    return (
      t != null &&
        (!0 === t.unstable_strictMode && (n = !0),
        t.identifierPrefix !== void 0 && (r = t.identifierPrefix),
        t.onUncaughtError !== void 0 && (i = t.onUncaughtError),
        t.onCaughtError !== void 0 && (o = t.onCaughtError),
        t.onRecoverableError !== void 0 && (s = t.onRecoverableError)),
      (t = C5(e, 1, !1, null, null, n, r, null, i, o, s, n9)),
      (e[En] = t.current),
      h6(e),
      new r9(t)
    );
  };
});
var u = n((e, t) => {
  function n() {
    if (
      typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < `u` &&
      typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == `function`
    ) {
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
      } catch (e) {
        console.error(e);
      }
    }
  }
  n(), (t.exports = l());
});
var d = t(o(), 1);
var f = t(o());
var p = u();
function m(e) {
  var t;
  var n;
  var r = ``;
  if (typeof e == `string` || typeof e == `number`) {
    r += e;
  } else if (typeof e == `object`) {
    if (Array.isArray(e)) {
      var i = e.length;
      for (t = 0; t < i; t++) {
        e[t] && (n = m(e[t])) && (r && (r += ` `), (r += n));
      }
    } else {
      for (n in e) {
        e[n] && (r && (r += ` `), (r += n));
      }
    }
  }
  return r;
}
function h() {
  for (var e, t, n = 0, r = ``, i = arguments.length; n < i; n++) {
    (e = arguments[n]) && (t = m(e)) && (r && (r += ` `), (r += t));
  }
  return r;
}
var g = (e, t) => {
  const n = Array(e.length + t.length);
  for (let t = 0; t < e.length; t++) {
    n[t] = e[t];
  }
  for (let r = 0; r < t.length; r++) {
    n[e.length + r] = t[r];
  }
  return n;
};
var _ = (e, t) => ({ classGroupId: e, validator: t });
var v = (e = new Map(), t = null, n) => ({ nextPart: e, validators: t, classGroupId: n });
var y = `-`;
var b = [];
var x = `arbitrary..`;
var S = e => {
  const t = T(e);
  const { conflictingClassGroups: n, conflictingClassGroupModifiers: r } = e;
  return {
    getClassGroupId: e => {
      if (e.startsWith(`[`) && e.endsWith(`]`)) {
        return w(e);
      }
      const n = e.split(y);
      return C(n, +(n[0] === `` && n.length > 1), t);
    },
    getConflictingClassGroupIds: (e, t) => {
      if (t) {
        const t = r[e];
        const i = n[e];
        return t ? (i ? g(i, t) : t) : i || b;
      }
      return n[e] || b;
    },
  };
};
var C = (e, t, n) => {
  if (e.length - t === 0) {
    return n.classGroupId;
  }
  const r = e[t];
  const i = n.nextPart.get(r);
  if (i) {
    const n = C(e, t + 1, i);
    if (n) {
      return n;
    }
  }
  const a = n.validators;
  if (a === null) {
    return;
  }
  const o = t === 0 ? e.join(y) : e.slice(t).join(y);
  const s = a.length;
  for (let e = 0; e < s; e++) {
    const t = a[e];
    if (t.validator(o)) {
      return t.classGroupId;
    }
  }
};
var w = e =>
  e.slice(1, -1).indexOf(`:`) === -1
    ? void 0
    : (() => {
        const t = e.slice(1, -1);
        const n = t.indexOf(`:`);
        const r = t.slice(0, n);
        return r ? x + r : void 0;
      })();
var T = e => {
  const { theme: t, classGroups: n } = e;
  return E(n, t);
};
var E = (e, t) => {
  const n = v();
  for (const r in e) {
    D(e[r], n, r, t);
  }
  return n;
};
var D = (e, t, n, r) => {
  const i = e.length;
  for (let a = 0; a < i; a++) {
    O(e[a], t, n, r);
  }
};
var O = (e, t, n, r) => {
  typeof e == `string` ? ee(e, t, n) : typeof e == `function` ? te(e, t, n, r) : ne(e, t, n, r);
};
var ee = (e, t, n) => {
  const r = e === `` ? t : re(t, e);
  r.classGroupId = n;
};
var te = (e, t, n, r) => {
  ie(e)
    ? D(e(r), t, n, r)
    : (t.validators === null && (t.validators = []), t.validators.push(_(n, e)));
};
var ne = (e, t, n, r) => {
  const i = Object.entries(e);
  const a = i.length;
  for (let e = 0; e < a; e++) {
    const [a, o] = i[e];
    D(o, re(t, a), n, r);
  }
};
var re = (e, t) => {
  let n = e;
  const r = t.split(y);
  const i = r.length;
  for (let e = 0; e < i; e++) {
    const t = r[e];
    let i = n.nextPart.get(t);
    i || ((i = v()), n.nextPart.set(t, i)), (n = i);
  }
  return n;
};
var ie = e => `isThemeGetter` in e && e.isThemeGetter === !0;
var ae = e => {
  if (e < 1) {
    return { get: () => void 0, set: () => {} };
  }
  let t = 0;
  let n = Object.create(null);
  let r = Object.create(null);
  const i = (i, a) => {
    (n[i] = a), ++t > e && ((t = 0), (r = n), (n = Object.create(null)));
  };
  return {
    get(e) {
      let t = n[e];
      if (t !== void 0) {
        return t;
      }
      if ((t = r[e]) !== void 0) {
        return (i(e, t), t);
      }
    },
    set(e, t) {
      e in n ? (n[e] = t) : i(e, t);
    },
  };
};
var oe = `!`;
var k = `:`;
var se = [];
var ce = (e, t, n, r, i) => ({
  modifiers: e,
  hasImportantModifier: t,
  baseClassName: n,
  maybePostfixModifierPosition: r,
  isExternal: i,
});
var le = e => {
  const { prefix: t, experimentalParseClassName: n } = e;
  let r = e => {
    const t = [];
    let n = 0;
    let r = 0;
    let i = 0;
    let a;
    const o = e.length;
    for (let s = 0; s < o; s++) {
      const c = e[s];
      if (n === 0 && r === 0) {
        if (c === k) {
          t.push(e.slice(i, s)), (i = s + 1);
          continue;
        }
        if (c === `/`) {
          a = s;
          continue;
        }
      }
      if (c === `[`) {
        n++;
      } else if (c === `]`) {
        n--;
      } else if (c === `(`) {
        r++;
      } else if (c === `)`) {
        r--;
      } else if (c === `\\`) {
        s++;
      } else if (c === `"` || c === `'`) {
        for (; ++s < o; ) {
          const t = e[s];
          if (t === `\\`) {
            s++;
          } else if (t === c) {
            break;
          }
        }
      }
    }
    const s = t.length === 0 ? e : e.slice(i);
    let c = s;
    let l = !1;
    s.endsWith(oe)
      ? ((c = s.slice(0, -1)), (l = !0))
      : s.startsWith(oe) && ((c = s.slice(1)), (l = !0));
    const u = l && s.startsWith(oe) ? 1 : 0;
    const d = a && a > i ? a - i - u : void 0;
    return ce(t, l, c, d);
  };
  if (t) {
    const e = t + k;
    const n = r;
    r = t => (t.startsWith(e) ? n(t.slice(e.length)) : ce(se, !1, t, void 0, !0));
  }
  if (n) {
    const e = r;
    r = t => n({ className: t, parseClassName: e });
  }
  return r;
};
var ue = e => {
  const t = new Map();
  return (
    e.orderSensitiveModifiers.forEach((e, n) => {
      t.set(e, 1e6 + n);
    }),
    e => {
      const n = [];
      let r = [];
      for (let i = 0; i < e.length; i++) {
        const a = e[i];
        const o = a[0] === `[`;
        const s = t.has(a);
        o || s ? (r.length > 0 && (r.sort(), n.push(...r), (r = [])), n.push(a)) : r.push(a);
      }
      return (r.length > 0 && (r.sort(), n.push(...r)), n);
    }
  );
};
var de = e => ({
  cache: ae(e.cacheSize),
  parseClassName: le(e),
  sortModifiers: ue(e),
  postfixLookupClassGroupIds: fe(e),
  ...S(e),
});
var fe = e => {
  const t = Object.create(null);
  const n = e.postfixLookupClassGroups;
  if (n) {
    for (let e = 0; e < n.length; e++) {
      t[n[e]] = !0;
    }
  }
  return t;
};
var pe = /\s+/;
var me = (e, t) => {
  const {
    parseClassName: n,
    getClassGroupId: r,
    getConflictingClassGroupIds: i,
    sortModifiers: a,
    postfixLookupClassGroupIds: o,
  } = t;
  const s = [];
  const c = e.trim().split(pe);
  let l = ``;
  for (let e = c.length - 1; e >= 0; --e) {
    const t = c[e];
    const {
      isExternal: u,
      modifiers: d,
      hasImportantModifier: f,
      baseClassName: p,
      maybePostfixModifierPosition: m,
    } = n(t);
    if (u) {
      l = t + (l.length > 0 ? ` ` + l : l);
      continue;
    }
    let h = !!m;
    let g;
    if (h) {
      g = r(p.substring(0, m));
      const e = g && o[g] ? r(p) : void 0;
      e && e !== g && ((g = e), (h = !1));
    } else {
      g = r(p);
    }
    if (!g) {
      if (!h || !(g = r(p))) {
        l = t + (l.length > 0 ? ` ` + l : l);
        continue;
      }
      h = !1;
    }
    const _ = d.length === 0 ? `` : d.length === 1 ? d[0] : a(d).join(`:`);
    const v = f ? _ + oe : _;
    const y = v + g;
    if (s.indexOf(y) > -1) {
      continue;
    }
    s.push(y);
    const b = i(g, h);
    for (let e = 0; e < b.length; ++e) {
      const t = b[e];
      s.push(v + t);
    }
    l = t + (l.length > 0 ? ` ` + l : l);
  }
  return l;
};
var he = (...e) => {
  let t = 0;
  let n;
  let r;
  let i = ``;
  for (; t < e.length; ) {
    (n = e[t++]) && (r = ge(n)) && (i && (i += ` `), (i += r));
  }
  return i;
};
var ge = e => {
  if (typeof e == `string`) {
    return e;
  }
  let t;
  let n = ``;
  for (let r = 0; r < e.length; r++) {
    e[r] && (t = ge(e[r])) && (n && (n += ` `), (n += t));
  }
  return n;
};
var _e = (e, ...t) => {
  let n;
  let r;
  let i;
  let a;
  const o = o => (
    (n = de(t.reduce((e, t) => t(e), e()))), (r = n.cache.get), (i = n.cache.set), (a = s), s(o)
  );
  const s = e => {
    const t = r(e);
    if (t) {
      return t;
    }
    const a = me(e, n);
    return (i(e, a), a);
  };
  return ((a = o), (...e) => a(he(...e)));
};
var ve = [];
var ye = e => {
  const t = t => t[e] || ve;
  return ((t.isThemeGetter = !0), (t.themeKey = e), t);
};
var A = /^\[(?:(\w[\w-]*):)?(.+)\]$/i;
var j = /^\((?:(\w[\w-]*):)?(.+)\)$/i;
var be = /^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/;
var xe = /^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/;
var Se =
  /\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|Q|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^--spacing\(.+\)|^0$/;
var Ce = /^[+-]?(?:\d*\.)?\d+(?:[eE][+-]?\d+)?(?:r?ic|r(?:cap|ch|ex))$/;
var we =
  /^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix|color|light-dark|contrast-color|device-cmyk|--alpha)\(.+\)$/i;
var Te = /^(?:_*[+-]?(?:\d|\.\d)|[\w-]+\(|_*(?:inherit|initial|revert(?:-layer)?|unset)_*$)/i;
var Ee = /^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/;
var et =
  /^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/;
var tt = e => be.test(e);
var M = e => !!e && !Number.isNaN(Number(e));
var nt = e => !!e && Number.isInteger(Number(e));
var rt = e => e.endsWith(`%`) && M(e.slice(0, -1));
var it = e => xe.test(e);
var at = () => !0;
var ot = e => (Se.test(e) || Ce.test(e)) && !we.test(e);
var st = e => Te.test(e) && !we.test(e);
var ct = () => !1;
var lt = e => Ee.test(e);
var ut = e => et.test(e);
var dt = e => !N(e) && !P(e);
var ft = e =>
  e.startsWith(`@container`) &&
  ((e[10] === `/` && e[11] !== void 0) ||
    (e[11] === `s` && e[16] !== void 0 && e.startsWith(`-size/`, 10)) ||
    (e[11] === `n` && e[18] !== void 0 && e.startsWith(`-normal/`, 10)));
var pt = e => rn(e, cn, ct);
var N = e => A.test(e);
var mt = e => rn(e, ln, ot);
var ht = e => rn(e, un, st);
var gt = e => rn(e, dn, M);
var _t = e => rn(e, pn, at);
var vt = e => rn(e, fn, ct);
var yt = e => rn(e, on, ct);
var bt = e => rn(e, sn, ut);
var xt = e => rn(e, mn, lt);
var P = e => j.test(e);
var St = e => an(e, ln);
var Ct = e => an(e, un, !0);
var wt = e => an(e, fn);
var Tt = e => an(e, on);
var Et = e => an(e, cn);
var en = e => an(e, sn);
var tn = e => an(e, mn, !0);
var nn = e => an(e, pn, !0);
var rn = (e, t, n) => {
  const r = A.exec(e);
  return r ? (r[1] ? t(r[1]) : n(r[2])) : !1;
};
var an = (e, t, n = !1) => {
  const r = j.exec(e);
  return r ? (r[1] ? t(r[1]) : n) : !1;
};
var on = e => e === `position` || e === `percentage`;
var sn = e => e === `image` || e === `url`;
var cn = e => e === `length` || e === `size` || e === `bg-size`;
var ln = e => e === `length`;
var un = e => e !== `color`;
var dn = e => e === `number`;
var fn = e => e === `family-name`;
var pn = e => e === `number` || e === `weight`;
var mn = e => e === `shadow`;
var hn = _e(() => {
  const e = ye(`color`);
  const t = ye(`font`);
  const n = ye(`text`);
  const r = ye(`font-weight`);
  const i = ye(`tracking`);
  const a = ye(`leading`);
  const o = ye(`breakpoint`);
  const s = ye(`container`);
  const c = ye(`spacing`);
  const l = ye(`radius`);
  const u = ye(`shadow`);
  const d = ye(`inset-shadow`);
  const f = ye(`text-shadow`);
  const p = ye(`drop-shadow`);
  const m = ye(`blur`);
  const h = ye(`perspective`);
  const g = ye(`aspect`);
  const _ = ye(`ease`);
  const v = ye(`animate`);
  const y = () => [`auto`, `avoid`, `all`, `avoid-page`, `page`, `left`, `right`, `column`];
  const b = () => [
    `center`,
    `top`,
    `bottom`,
    `left`,
    `right`,
    `top-left`,
    `left-top`,
    `top-right`,
    `right-top`,
    `bottom-right`,
    `right-bottom`,
    `bottom-left`,
    `left-bottom`,
  ];
  const x = () => [...b(), P, N];
  const S = () => [`auto`, `hidden`, `clip`, `visible`, `scroll`];
  const C = () => [`auto`, `contain`, `none`];
  const w = () => [P, N, c];
  const T = () => [tt, `full`, `auto`, ...w()];
  const E = () => [nt, `none`, `subgrid`, P, N];
  const D = () => [`auto`, { span: [`full`, nt, P, N] }, nt, P, N];
  const O = () => [nt, `auto`, P, N];
  const ee = () => [`auto`, `min`, `max`, `fr`, M, P, N];
  const te = () => [
    `start`,
    `end`,
    `center`,
    `between`,
    `around`,
    `evenly`,
    `stretch`,
    `baseline`,
    `center-safe`,
    `end-safe`,
  ];
  const ne = () => [`start`, `end`, `center`, `stretch`, `center-safe`, `end-safe`];
  const re = () => [`auto`, ...w()];
  const ie = () => [
    tt,
    `auto`,
    `full`,
    `dvw`,
    `dvh`,
    `lvw`,
    `lvh`,
    `svw`,
    `svh`,
    `min`,
    `max`,
    `fit`,
    ...w(),
  ];
  const ae = () => [s, tt, `screen`, `full`, `dvw`, `lvw`, `svw`, `min`, `max`, `fit`, ...w()];
  const oe = () => [tt, `screen`, `full`, `lh`, `dvh`, `lvh`, `svh`, `min`, `max`, `fit`, ...w()];
  const k = () => [e, P, N];
  const se = () => [...b(), Tt, yt, { position: [P, N] }];
  const ce = () => [`no-repeat`, { repeat: [``, `x`, `y`, `space`, `round`] }];
  const le = () => [`auto`, `cover`, `contain`, Et, pt, { size: [P, N] }];
  const ue = () => [rt, St, mt];
  const de = () => [``, `none`, `full`, l, P, N];
  const fe = () => [``, M, St, mt];
  const pe = () => [`solid`, `dashed`, `dotted`, `double`];
  const me = () => [
    `normal`,
    `multiply`,
    `screen`,
    `overlay`,
    `darken`,
    `lighten`,
    `color-dodge`,
    `color-burn`,
    `hard-light`,
    `soft-light`,
    `difference`,
    `exclusion`,
    `hue`,
    `saturation`,
    `color`,
    `luminosity`,
  ];
  const he = () => [M, rt, Ct, ht];
  const ge = () => [``, `none`, m, P, N];
  const _e = () => [`none`, M, P, N];
  const ve = () => [`none`, M, P, N];
  const A = () => [M, P, N];
  const j = () => [tt, `full`, ...w()];
  return {
    cacheSize: 500,
    theme: {
      animate: [`spin`, `ping`, `pulse`, `bounce`],
      aspect: [`video`],
      blur: [it],
      breakpoint: [it],
      color: [at],
      container: [it],
      'drop-shadow': [it],
      ease: [`in`, `out`, `in-out`],
      font: [dt],
      'font-weight': [
        `thin`,
        `extralight`,
        `light`,
        `normal`,
        `medium`,
        `semibold`,
        `bold`,
        `extrabold`,
        `black`,
      ],
      'inset-shadow': [it],
      leading: [`none`, `tight`, `snug`, `normal`, `relaxed`, `loose`],
      perspective: [`dramatic`, `near`, `normal`, `midrange`, `distant`, `none`],
      radius: [it],
      shadow: [it],
      spacing: [`px`, M],
      text: [it],
      'text-shadow': [it],
      tracking: [`tighter`, `tight`, `normal`, `wide`, `wider`, `widest`],
    },
    classGroups: {
      aspect: [{ aspect: [`auto`, `square`, tt, N, P, g] }],
      container: [`container`],
      'container-type': [{ '@container': [``, `normal`, `size`, P, N] }],
      'container-named': [ft],
      columns: [{ columns: [M, `auto`, N, P, s] }],
      'break-after': [{ 'break-after': y() }],
      'break-before': [{ 'break-before': y() }],
      'break-inside': [{ 'break-inside': [`auto`, `avoid`, `avoid-page`, `avoid-column`] }],
      'box-decoration': [{ 'box-decoration': [`slice`, `clone`] }],
      box: [{ box: [`border`, `content`] }],
      display: [
        `block`,
        `inline-block`,
        `inline`,
        `flex`,
        `inline-flex`,
        `table`,
        `inline-table`,
        `table-caption`,
        `table-cell`,
        `table-column`,
        `table-column-group`,
        `table-footer-group`,
        `table-header-group`,
        `table-row-group`,
        `table-row`,
        `flow-root`,
        `grid`,
        `inline-grid`,
        `contents`,
        `list-item`,
        `hidden`,
      ],
      sr: [`sr-only`],
      'not-sr': [`not-sr-only`],
      float: [{ float: [`right`, `left`, `none`, `start`, `end`] }],
      clear: [{ clear: [`left`, `right`, `both`, `none`, `start`, `end`] }],
      isolation: [`isolate`, `isolation-auto`],
      contain: [{ contain: [`none`, `content`, `strict`, P, N] }],
      'contain-size': [{ contain: [`size`, `inline-size`] }],
      'contain-layout': [`contain-layout`],
      'contain-paint': [`contain-paint`],
      'contain-style': [`contain-style`],
      'object-fit': [{ object: [`contain`, `cover`, `fill`, `none`, `scale-down`] }],
      'object-position': [{ object: x() }],
      overflow: [{ overflow: S() }],
      'overflow-x': [{ 'overflow-x': S() }],
      'overflow-y': [{ 'overflow-y': S() }],
      overscroll: [{ overscroll: C() }],
      'overscroll-x': [{ 'overscroll-x': C() }],
      'overscroll-y': [{ 'overscroll-y': C() }],
      position: [`static`, `fixed`, `absolute`, `relative`, `sticky`],
      inset: [{ inset: T() }],
      'inset-x': [{ 'inset-x': T() }],
      'inset-y': [{ 'inset-y': T() }],
      start: [{ 'inset-s': T(), start: T() }],
      end: [{ 'inset-e': T(), end: T() }],
      'inset-bs': [{ 'inset-bs': T() }],
      'inset-be': [{ 'inset-be': T() }],
      top: [{ top: T() }],
      right: [{ right: T() }],
      bottom: [{ bottom: T() }],
      left: [{ left: T() }],
      visibility: [`visible`, `invisible`, `collapse`],
      z: [{ z: [nt, `auto`, P, N] }],
      basis: [{ basis: [tt, `full`, `auto`, s, ...w()] }],
      'flex-direction': [{ flex: [`row`, `row-reverse`, `col`, `col-reverse`] }],
      'flex-wrap': [{ flex: [`nowrap`, `wrap`, `wrap-reverse`] }],
      flex: [{ flex: [M, tt, `auto`, `initial`, `none`, P, N] }],
      grow: [{ grow: [``, M, P, N] }],
      shrink: [{ shrink: [``, M, P, N] }],
      order: [{ order: [nt, `first`, `last`, `none`, P, N] }],
      'grid-cols': [{ 'grid-cols': E() }],
      'col-start-end': [{ col: D() }],
      'col-start': [{ 'col-start': O() }],
      'col-end': [{ 'col-end': O() }],
      'grid-rows': [{ 'grid-rows': E() }],
      'row-start-end': [{ row: D() }],
      'row-start': [{ 'row-start': O() }],
      'row-end': [{ 'row-end': O() }],
      'grid-flow': [{ 'grid-flow': [`row`, `col`, `dense`, `row-dense`, `col-dense`] }],
      'auto-cols': [{ 'auto-cols': ee() }],
      'auto-rows': [{ 'auto-rows': ee() }],
      gap: [{ gap: w() }],
      'gap-x': [{ 'gap-x': w() }],
      'gap-y': [{ 'gap-y': w() }],
      'justify-content': [{ justify: [...te(), `normal`] }],
      'justify-items': [{ 'justify-items': [...ne(), `normal`] }],
      'justify-self': [{ 'justify-self': [`auto`, ...ne()] }],
      'align-content': [{ content: [`normal`, ...te()] }],
      'align-items': [{ items: [...ne(), { baseline: [``, `last`] }] }],
      'align-self': [{ self: [`auto`, ...ne(), { baseline: [``, `last`] }] }],
      'place-content': [{ 'place-content': te() }],
      'place-items': [{ 'place-items': [...ne(), `baseline`] }],
      'place-self': [{ 'place-self': [`auto`, ...ne()] }],
      p: [{ p: w() }],
      px: [{ px: w() }],
      py: [{ py: w() }],
      ps: [{ ps: w() }],
      pe: [{ pe: w() }],
      pbs: [{ pbs: w() }],
      pbe: [{ pbe: w() }],
      pt: [{ pt: w() }],
      pr: [{ pr: w() }],
      pb: [{ pb: w() }],
      pl: [{ pl: w() }],
      m: [{ m: re() }],
      mx: [{ mx: re() }],
      my: [{ my: re() }],
      ms: [{ ms: re() }],
      me: [{ me: re() }],
      mbs: [{ mbs: re() }],
      mbe: [{ mbe: re() }],
      mt: [{ mt: re() }],
      mr: [{ mr: re() }],
      mb: [{ mb: re() }],
      ml: [{ ml: re() }],
      'space-x': [{ 'space-x': w() }],
      'space-x-reverse': [`space-x-reverse`],
      'space-y': [{ 'space-y': w() }],
      'space-y-reverse': [`space-y-reverse`],
      size: [{ size: ie() }],
      'inline-size': [{ inline: [`auto`, ...ae()] }],
      'min-inline-size': [{ 'min-inline': [`auto`, ...ae()] }],
      'max-inline-size': [{ 'max-inline': [`none`, ...ae()] }],
      'block-size': [{ block: [`auto`, ...oe()] }],
      'min-block-size': [{ 'min-block': [`auto`, ...oe()] }],
      'max-block-size': [{ 'max-block': [`none`, ...oe()] }],
      w: [{ w: [s, `screen`, ...ie()] }],
      'min-w': [{ 'min-w': [s, `screen`, `none`, ...ie()] }],
      'max-w': [{ 'max-w': [s, `screen`, `none`, `prose`, { screen: [o] }, ...ie()] }],
      h: [{ h: [`screen`, `lh`, ...ie()] }],
      'min-h': [{ 'min-h': [`screen`, `lh`, `none`, ...ie()] }],
      'max-h': [{ 'max-h': [`screen`, `lh`, `none`, ...ie()] }],
      'font-size': [{ text: [`base`, n, St, mt] }],
      'font-smoothing': [`antialiased`, `subpixel-antialiased`],
      'font-style': [`italic`, `not-italic`],
      'font-weight': [{ font: [r, nn, _t] }],
      'font-stretch': [
        {
          'font-stretch': [
            `ultra-condensed`,
            `extra-condensed`,
            `condensed`,
            `semi-condensed`,
            `normal`,
            `semi-expanded`,
            `expanded`,
            `extra-expanded`,
            `ultra-expanded`,
            rt,
            P,
            N,
          ],
        },
      ],
      'font-family': [{ font: [wt, vt, t] }],
      'font-features': [{ 'font-features': [P, N] }],
      'fvn-normal': [`normal-nums`],
      'fvn-ordinal': [`ordinal`],
      'fvn-slashed-zero': [`slashed-zero`],
      'fvn-figure': [`lining-nums`, `oldstyle-nums`],
      'fvn-spacing': [`proportional-nums`, `tabular-nums`],
      'fvn-fraction': [`diagonal-fractions`, `stacked-fractions`],
      tracking: [{ tracking: [i, P, N] }],
      'line-clamp': [{ 'line-clamp': [M, `none`, P, N] }],
      leading: [{ leading: [`none`, a, ...w()] }],
      'list-image': [{ 'list-image': [`none`, P, N] }],
      'list-style-position': [{ list: [`inside`, `outside`] }],
      'list-style-type': [{ list: [`disc`, `decimal`, `none`, P, N] }],
      'text-alignment': [{ text: [`left`, `center`, `right`, `justify`, `start`, `end`] }],
      'placeholder-color': [{ placeholder: k() }],
      'text-color': [{ text: k() }],
      'text-decoration': [`underline`, `overline`, `line-through`, `no-underline`],
      'text-decoration-style': [{ decoration: [...pe(), `wavy`] }],
      'text-decoration-thickness': [{ decoration: [M, `from-font`, `auto`, St, Tt, mt] }],
      'text-decoration-color': [{ decoration: k() }],
      'underline-offset': [{ 'underline-offset': [M, `auto`, P, N] }],
      'text-transform': [`uppercase`, `lowercase`, `capitalize`, `normal-case`],
      'text-overflow': [`text-ellipsis`, `text-clip`],
      truncate: [`truncate`],
      'text-wrap': [{ text: [`wrap`, `nowrap`, `balance`, `pretty`] }],
      indent: [{ indent: w() }],
      'tab-size': [{ tab: [nt, P, N] }],
      'vertical-align': [
        {
          align: [
            `baseline`,
            `top`,
            `middle`,
            `bottom`,
            `text-top`,
            `text-bottom`,
            `sub`,
            `super`,
            P,
            N,
          ],
        },
      ],
      whitespace: [
        { whitespace: [`normal`, `nowrap`, `pre`, `pre-line`, `pre-wrap`, `break-spaces`] },
      ],
      break: [{ break: [`normal`, `words`, `all`, `keep`] }],
      wrap: [{ wrap: [`break-word`, `anywhere`, `normal`] }],
      hyphens: [{ hyphens: [`none`, `manual`, `auto`] }],
      content: [{ content: [`none`, P, N] }],
      'bg-attachment': [{ bg: [`fixed`, `local`, `scroll`] }],
      'bg-clip': [{ 'bg-clip': [`border`, `padding`, `content`, `text`] }],
      'bg-origin': [{ 'bg-origin': [`border`, `padding`, `content`] }],
      'bg-position': [{ bg: se() }],
      'bg-repeat': [{ bg: ce() }],
      'bg-size': [{ bg: le() }],
      'bg-image': [
        {
          bg: [
            `none`,
            {
              linear: [{ to: [`t`, `tr`, `r`, `br`, `b`, `bl`, `l`, `tl`] }, nt, P, N],
              radial: [``, P, N],
              conic: [``, nt, P, N],
            },
            en,
            bt,
          ],
        },
      ],
      'bg-color': [{ bg: k() }],
      'gradient-from-pos': [{ from: ue() }],
      'gradient-via-pos': [{ via: ue() }],
      'gradient-to-pos': [{ to: ue() }],
      'gradient-from': [{ from: k() }],
      'gradient-via': [{ via: k() }],
      'gradient-to': [{ to: k() }],
      rounded: [{ rounded: de() }],
      'rounded-s': [{ 'rounded-s': de() }],
      'rounded-e': [{ 'rounded-e': de() }],
      'rounded-t': [{ 'rounded-t': de() }],
      'rounded-r': [{ 'rounded-r': de() }],
      'rounded-b': [{ 'rounded-b': de() }],
      'rounded-l': [{ 'rounded-l': de() }],
      'rounded-ss': [{ 'rounded-ss': de() }],
      'rounded-se': [{ 'rounded-se': de() }],
      'rounded-ee': [{ 'rounded-ee': de() }],
      'rounded-es': [{ 'rounded-es': de() }],
      'rounded-tl': [{ 'rounded-tl': de() }],
      'rounded-tr': [{ 'rounded-tr': de() }],
      'rounded-br': [{ 'rounded-br': de() }],
      'rounded-bl': [{ 'rounded-bl': de() }],
      'border-w': [{ border: fe() }],
      'border-w-x': [{ 'border-x': fe() }],
      'border-w-y': [{ 'border-y': fe() }],
      'border-w-s': [{ 'border-s': fe() }],
      'border-w-e': [{ 'border-e': fe() }],
      'border-w-bs': [{ 'border-bs': fe() }],
      'border-w-be': [{ 'border-be': fe() }],
      'border-w-t': [{ 'border-t': fe() }],
      'border-w-r': [{ 'border-r': fe() }],
      'border-w-b': [{ 'border-b': fe() }],
      'border-w-l': [{ 'border-l': fe() }],
      'divide-x': [{ 'divide-x': fe() }],
      'divide-x-reverse': [`divide-x-reverse`],
      'divide-y': [{ 'divide-y': fe() }],
      'divide-y-reverse': [`divide-y-reverse`],
      'border-style': [{ border: [...pe(), `hidden`, `none`] }],
      'divide-style': [{ divide: [...pe(), `hidden`, `none`] }],
      'border-color': [{ border: k() }],
      'border-color-x': [{ 'border-x': k() }],
      'border-color-y': [{ 'border-y': k() }],
      'border-color-s': [{ 'border-s': k() }],
      'border-color-e': [{ 'border-e': k() }],
      'border-color-bs': [{ 'border-bs': k() }],
      'border-color-be': [{ 'border-be': k() }],
      'border-color-t': [{ 'border-t': k() }],
      'border-color-r': [{ 'border-r': k() }],
      'border-color-b': [{ 'border-b': k() }],
      'border-color-l': [{ 'border-l': k() }],
      'divide-color': [{ divide: k() }],
      'outline-style': [{ outline: [...pe(), `none`, `hidden`] }],
      'outline-offset': [{ 'outline-offset': [M, P, N] }],
      'outline-w': [{ outline: [``, M, St, mt] }],
      'outline-color': [{ outline: k() }],
      shadow: [{ shadow: [``, `inner`, `none`, u, tn, xt] }],
      'shadow-color': [{ shadow: k() }],
      'inset-shadow': [{ 'inset-shadow': [`none`, d, tn, xt] }],
      'inset-shadow-color': [{ 'inset-shadow': k() }],
      'ring-w': [{ ring: fe() }],
      'ring-w-inset': [`ring-inset`],
      'ring-color': [{ ring: k() }],
      'ring-offset-w': [{ 'ring-offset': [M, mt] }],
      'ring-offset-color': [{ 'ring-offset': k() }],
      'inset-ring-w': [{ 'inset-ring': fe() }],
      'inset-ring-color': [{ 'inset-ring': k() }],
      'text-shadow': [{ 'text-shadow': [`none`, f, tn, xt] }],
      'text-shadow-color': [{ 'text-shadow': k() }],
      opacity: [{ opacity: [M, P, N] }],
      'mix-blend': [{ 'mix-blend': [...me(), `plus-darker`, `plus-lighter`] }],
      'bg-blend': [{ 'bg-blend': me() }],
      'mask-clip': [
        { 'mask-clip': [`border`, `padding`, `content`, `fill`, `stroke`, `view`] },
        `mask-no-clip`,
      ],
      'mask-composite': [{ mask: [`add`, `subtract`, `intersect`, `exclude`] }],
      'mask-image-linear-pos': [{ 'mask-linear': [M, P, N] }],
      'mask-image-linear-from-pos': [{ 'mask-linear-from': he() }],
      'mask-image-linear-to-pos': [{ 'mask-linear-to': he() }],
      'mask-image-linear-from-color': [{ 'mask-linear-from': k() }],
      'mask-image-linear-to-color': [{ 'mask-linear-to': k() }],
      'mask-image-t-from-pos': [{ 'mask-t-from': he() }],
      'mask-image-t-to-pos': [{ 'mask-t-to': he() }],
      'mask-image-t-from-color': [{ 'mask-t-from': k() }],
      'mask-image-t-to-color': [{ 'mask-t-to': k() }],
      'mask-image-r-from-pos': [{ 'mask-r-from': he() }],
      'mask-image-r-to-pos': [{ 'mask-r-to': he() }],
      'mask-image-r-from-color': [{ 'mask-r-from': k() }],
      'mask-image-r-to-color': [{ 'mask-r-to': k() }],
      'mask-image-b-from-pos': [{ 'mask-b-from': he() }],
      'mask-image-b-to-pos': [{ 'mask-b-to': he() }],
      'mask-image-b-from-color': [{ 'mask-b-from': k() }],
      'mask-image-b-to-color': [{ 'mask-b-to': k() }],
      'mask-image-l-from-pos': [{ 'mask-l-from': he() }],
      'mask-image-l-to-pos': [{ 'mask-l-to': he() }],
      'mask-image-l-from-color': [{ 'mask-l-from': k() }],
      'mask-image-l-to-color': [{ 'mask-l-to': k() }],
      'mask-image-x-from-pos': [{ 'mask-x-from': he() }],
      'mask-image-x-to-pos': [{ 'mask-x-to': he() }],
      'mask-image-x-from-color': [{ 'mask-x-from': k() }],
      'mask-image-x-to-color': [{ 'mask-x-to': k() }],
      'mask-image-y-from-pos': [{ 'mask-y-from': he() }],
      'mask-image-y-to-pos': [{ 'mask-y-to': he() }],
      'mask-image-y-from-color': [{ 'mask-y-from': k() }],
      'mask-image-y-to-color': [{ 'mask-y-to': k() }],
      'mask-image-radial': [{ 'mask-radial': [P, N] }],
      'mask-image-radial-from-pos': [{ 'mask-radial-from': he() }],
      'mask-image-radial-to-pos': [{ 'mask-radial-to': he() }],
      'mask-image-radial-from-color': [{ 'mask-radial-from': k() }],
      'mask-image-radial-to-color': [{ 'mask-radial-to': k() }],
      'mask-image-radial-shape': [{ mask: [`circle`, `ellipse`] }],
      'mask-image-radial-size': [
        { 'mask-radial': [{ closest: [`side`, `corner`], farthest: [`side`, `corner`] }] },
      ],
      'mask-image-radial-pos': [{ 'mask-radial-at': x() }],
      'mask-image-conic-pos': [{ 'mask-conic': [M, P, N] }],
      'mask-image-conic-from-pos': [{ 'mask-conic-from': he() }],
      'mask-image-conic-to-pos': [{ 'mask-conic-to': he() }],
      'mask-image-conic-from-color': [{ 'mask-conic-from': k() }],
      'mask-image-conic-to-color': [{ 'mask-conic-to': k() }],
      'mask-mode': [{ mask: [`alpha`, `luminance`, `match`] }],
      'mask-origin': [
        { 'mask-origin': [`border`, `padding`, `content`, `fill`, `stroke`, `view`] },
      ],
      'mask-position': [{ mask: se() }],
      'mask-repeat': [{ mask: ce() }],
      'mask-size': [{ mask: le() }],
      'mask-type': [{ 'mask-type': [`alpha`, `luminance`] }],
      'mask-image': [{ mask: [`none`, P, N] }],
      filter: [{ filter: [``, `none`, P, N] }],
      blur: [{ blur: ge() }],
      brightness: [{ brightness: [M, P, N] }],
      contrast: [{ contrast: [M, P, N] }],
      'drop-shadow': [{ 'drop-shadow': [``, `none`, p, tn, xt] }],
      'drop-shadow-color': [{ 'drop-shadow': k() }],
      grayscale: [{ grayscale: [``, M, P, N] }],
      'hue-rotate': [{ 'hue-rotate': [M, P, N] }],
      invert: [{ invert: [``, M, P, N] }],
      saturate: [{ saturate: [M, P, N] }],
      sepia: [{ sepia: [``, M, P, N] }],
      'backdrop-filter': [{ 'backdrop-filter': [``, `none`, P, N] }],
      'backdrop-blur': [{ 'backdrop-blur': ge() }],
      'backdrop-brightness': [{ 'backdrop-brightness': [M, P, N] }],
      'backdrop-contrast': [{ 'backdrop-contrast': [M, P, N] }],
      'backdrop-grayscale': [{ 'backdrop-grayscale': [``, M, P, N] }],
      'backdrop-hue-rotate': [{ 'backdrop-hue-rotate': [M, P, N] }],
      'backdrop-invert': [{ 'backdrop-invert': [``, M, P, N] }],
      'backdrop-opacity': [{ 'backdrop-opacity': [M, P, N] }],
      'backdrop-saturate': [{ 'backdrop-saturate': [M, P, N] }],
      'backdrop-sepia': [{ 'backdrop-sepia': [``, M, P, N] }],
      'border-collapse': [{ border: [`collapse`, `separate`] }],
      'border-spacing': [{ 'border-spacing': w() }],
      'border-spacing-x': [{ 'border-spacing-x': w() }],
      'border-spacing-y': [{ 'border-spacing-y': w() }],
      'table-layout': [{ table: [`auto`, `fixed`] }],
      caption: [{ caption: [`top`, `bottom`] }],
      transition: [
        { transition: [``, `all`, `colors`, `opacity`, `shadow`, `transform`, `none`, P, N] },
      ],
      'transition-behavior': [{ transition: [`normal`, `discrete`] }],
      duration: [{ duration: [M, `initial`, P, N] }],
      ease: [{ ease: [`linear`, `initial`, _, P, N] }],
      delay: [{ delay: [M, P, N] }],
      animate: [{ animate: [`none`, v, P, N] }],
      backface: [{ backface: [`hidden`, `visible`] }],
      perspective: [{ perspective: [h, P, N] }],
      'perspective-origin': [{ 'perspective-origin': x() }],
      rotate: [{ rotate: _e() }],
      'rotate-x': [{ 'rotate-x': _e() }],
      'rotate-y': [{ 'rotate-y': _e() }],
      'rotate-z': [{ 'rotate-z': _e() }],
      scale: [{ scale: ve() }],
      'scale-x': [{ 'scale-x': ve() }],
      'scale-y': [{ 'scale-y': ve() }],
      'scale-z': [{ 'scale-z': ve() }],
      'scale-3d': [`scale-3d`],
      skew: [{ skew: A() }],
      'skew-x': [{ 'skew-x': A() }],
      'skew-y': [{ 'skew-y': A() }],
      transform: [{ transform: [P, N, ``, `none`, `gpu`, `cpu`] }],
      'transform-origin': [{ origin: x() }],
      'transform-style': [{ transform: [`3d`, `flat`] }],
      'transform-box': [{ transform: [`content`, `border`, `fill`, `stroke`, `view`] }],
      translate: [{ translate: j() }],
      'translate-x': [{ 'translate-x': j() }],
      'translate-y': [{ 'translate-y': j() }],
      'translate-z': [{ 'translate-z': j() }],
      'translate-none': [`translate-none`],
      'translate-3d': [`translate-3d`],
      zoom: [{ zoom: [nt, P, N] }],
      accent: [{ accent: k() }],
      appearance: [{ appearance: [`none`, `auto`] }],
      'caret-color': [{ caret: k() }],
      'color-scheme': [
        { scheme: [`normal`, `dark`, `light`, `light-dark`, `only-dark`, `only-light`] },
      ],
      cursor: [
        {
          cursor: [
            `auto`,
            `default`,
            `pointer`,
            `wait`,
            `text`,
            `move`,
            `help`,
            `not-allowed`,
            `none`,
            `context-menu`,
            `progress`,
            `cell`,
            `crosshair`,
            `vertical-text`,
            `alias`,
            `copy`,
            `no-drop`,
            `grab`,
            `grabbing`,
            `all-scroll`,
            `col-resize`,
            `row-resize`,
            `n-resize`,
            `e-resize`,
            `s-resize`,
            `w-resize`,
            `ne-resize`,
            `nw-resize`,
            `se-resize`,
            `sw-resize`,
            `ew-resize`,
            `ns-resize`,
            `nesw-resize`,
            `nwse-resize`,
            `zoom-in`,
            `zoom-out`,
            P,
            N,
          ],
        },
      ],
      'field-sizing': [{ 'field-sizing': [`fixed`, `content`] }],
      'pointer-events': [{ 'pointer-events': [`auto`, `none`] }],
      resize: [{ resize: [`none`, ``, `y`, `x`] }],
      'scroll-behavior': [{ scroll: [`auto`, `smooth`] }],
      'scrollbar-thumb-color': [{ 'scrollbar-thumb': k() }],
      'scrollbar-track-color': [{ 'scrollbar-track': k() }],
      'scrollbar-gutter': [{ 'scrollbar-gutter': [`auto`, `stable`, `both`] }],
      'scrollbar-w': [{ scrollbar: [`auto`, `thin`, `none`] }],
      'scroll-m': [{ 'scroll-m': w() }],
      'scroll-mx': [{ 'scroll-mx': w() }],
      'scroll-my': [{ 'scroll-my': w() }],
      'scroll-ms': [{ 'scroll-ms': w() }],
      'scroll-me': [{ 'scroll-me': w() }],
      'scroll-mbs': [{ 'scroll-mbs': w() }],
      'scroll-mbe': [{ 'scroll-mbe': w() }],
      'scroll-mt': [{ 'scroll-mt': w() }],
      'scroll-mr': [{ 'scroll-mr': w() }],
      'scroll-mb': [{ 'scroll-mb': w() }],
      'scroll-ml': [{ 'scroll-ml': w() }],
      'scroll-p': [{ 'scroll-p': w() }],
      'scroll-px': [{ 'scroll-px': w() }],
      'scroll-py': [{ 'scroll-py': w() }],
      'scroll-ps': [{ 'scroll-ps': w() }],
      'scroll-pe': [{ 'scroll-pe': w() }],
      'scroll-pbs': [{ 'scroll-pbs': w() }],
      'scroll-pbe': [{ 'scroll-pbe': w() }],
      'scroll-pt': [{ 'scroll-pt': w() }],
      'scroll-pr': [{ 'scroll-pr': w() }],
      'scroll-pb': [{ 'scroll-pb': w() }],
      'scroll-pl': [{ 'scroll-pl': w() }],
      'snap-align': [{ snap: [`start`, `end`, `center`, `align-none`] }],
      'snap-stop': [{ snap: [`normal`, `always`] }],
      'snap-type': [{ snap: [`none`, `x`, `y`, `both`] }],
      'snap-strictness': [{ snap: [`mandatory`, `proximity`] }],
      touch: [{ touch: [`auto`, `none`, `manipulation`] }],
      'touch-x': [{ 'touch-pan': [`x`, `left`, `right`] }],
      'touch-y': [{ 'touch-pan': [`y`, `up`, `down`] }],
      'touch-pz': [`touch-pinch-zoom`],
      select: [{ select: [`none`, `text`, `all`, `auto`] }],
      'will-change': [{ 'will-change': [`auto`, `scroll`, `contents`, `transform`, P, N] }],
      fill: [{ fill: [`none`, ...k()] }],
      'stroke-w': [{ stroke: [M, St, mt, gt] }],
      stroke: [{ stroke: [`none`, ...k()] }],
      'forced-color-adjust': [{ 'forced-color-adjust': [`auto`, `none`] }],
    },
    conflictingClassGroups: {
      'container-named': [`container-type`],
      overflow: [`overflow-x`, `overflow-y`],
      overscroll: [`overscroll-x`, `overscroll-y`],
      inset: [
        `inset-x`,
        `inset-y`,
        `inset-bs`,
        `inset-be`,
        `start`,
        `end`,
        `top`,
        `right`,
        `bottom`,
        `left`,
      ],
      'inset-x': [`start`, `end`, `right`, `left`],
      'inset-y': [`inset-bs`, `inset-be`, `top`, `bottom`],
      flex: [`basis`, `grow`, `shrink`],
      gap: [`gap-x`, `gap-y`],
      'place-content': [`align-content`, `justify-content`],
      'place-items': [`align-items`, `justify-items`],
      'place-self': [`align-self`, `justify-self`],
      p: [`px`, `py`, `ps`, `pe`, `pbs`, `pbe`, `pt`, `pr`, `pb`, `pl`],
      px: [`ps`, `pe`, `pr`, `pl`],
      py: [`pbs`, `pbe`, `pt`, `pb`],
      m: [`mx`, `my`, `ms`, `me`, `mbs`, `mbe`, `mt`, `mr`, `mb`, `ml`],
      mx: [`ms`, `me`, `mr`, `ml`],
      my: [`mbs`, `mbe`, `mt`, `mb`],
      size: [`w`, `h`],
      'font-size': [`leading`],
      'fvn-normal': [
        `fvn-ordinal`,
        `fvn-slashed-zero`,
        `fvn-figure`,
        `fvn-spacing`,
        `fvn-fraction`,
      ],
      'fvn-ordinal': [`fvn-normal`],
      'fvn-slashed-zero': [`fvn-normal`],
      'fvn-figure': [`fvn-normal`],
      'fvn-spacing': [`fvn-normal`],
      'fvn-fraction': [`fvn-normal`],
      'line-clamp': [`display`, `overflow`],
      truncate: [`text-overflow`, `overflow`, `overflow-x`, `overflow-y`, `whitespace`],
      sr: `not-sr.position.size.w.h.p.px.py.ps.pe.pbs.pbe.pt.pr.pb.pl.m.mx.my.ms.me.mbs.mbe.mt.mr.mb.ml.overflow.overflow-x.overflow-y.whitespace`.split(
        `.`,
      ),
      'not-sr': [`sr`],
      rounded: [
        `rounded-s`,
        `rounded-e`,
        `rounded-t`,
        `rounded-r`,
        `rounded-b`,
        `rounded-l`,
        `rounded-ss`,
        `rounded-se`,
        `rounded-ee`,
        `rounded-es`,
        `rounded-tl`,
        `rounded-tr`,
        `rounded-br`,
        `rounded-bl`,
      ],
      'rounded-s': [`rounded-ss`, `rounded-es`],
      'rounded-e': [`rounded-se`, `rounded-ee`],
      'rounded-t': [`rounded-tl`, `rounded-tr`],
      'rounded-r': [`rounded-tr`, `rounded-br`],
      'rounded-b': [`rounded-br`, `rounded-bl`],
      'rounded-l': [`rounded-tl`, `rounded-bl`],
      'border-spacing': [`border-spacing-x`, `border-spacing-y`],
      'border-w': [
        `border-w-x`,
        `border-w-y`,
        `border-w-s`,
        `border-w-e`,
        `border-w-bs`,
        `border-w-be`,
        `border-w-t`,
        `border-w-r`,
        `border-w-b`,
        `border-w-l`,
      ],
      'border-w-x': [`border-w-s`, `border-w-e`, `border-w-r`, `border-w-l`],
      'border-w-y': [`border-w-bs`, `border-w-be`, `border-w-t`, `border-w-b`],
      'border-color': [
        `border-color-x`,
        `border-color-y`,
        `border-color-s`,
        `border-color-e`,
        `border-color-bs`,
        `border-color-be`,
        `border-color-t`,
        `border-color-r`,
        `border-color-b`,
        `border-color-l`,
      ],
      'border-color-x': [`border-color-s`, `border-color-e`, `border-color-r`, `border-color-l`],
      'border-color-y': [`border-color-bs`, `border-color-be`, `border-color-t`, `border-color-b`],
      'mask-image-x-from-pos': [`mask-image-r-from-pos`, `mask-image-l-from-pos`],
      'mask-image-x-to-pos': [`mask-image-r-to-pos`, `mask-image-l-to-pos`],
      'mask-image-x-from-color': [`mask-image-r-from-color`, `mask-image-l-from-color`],
      'mask-image-x-to-color': [`mask-image-r-to-color`, `mask-image-l-to-color`],
      'mask-image-y-from-pos': [`mask-image-t-from-pos`, `mask-image-b-from-pos`],
      'mask-image-y-to-pos': [`mask-image-t-to-pos`, `mask-image-b-to-pos`],
      'mask-image-y-from-color': [`mask-image-t-from-color`, `mask-image-b-from-color`],
      'mask-image-y-to-color': [`mask-image-t-to-color`, `mask-image-b-to-color`],
      translate: [`translate-x`, `translate-y`, `translate-none`],
      'translate-none': [`translate`, `translate-x`, `translate-y`, `translate-z`, `translate-3d`],
      'translate-x': [`translate-none`],
      'translate-y': [`translate-none`],
      'translate-z': [`translate-none`],
      'translate-3d': [`translate-none`],
      'scroll-m': [
        `scroll-mx`,
        `scroll-my`,
        `scroll-ms`,
        `scroll-me`,
        `scroll-mbs`,
        `scroll-mbe`,
        `scroll-mt`,
        `scroll-mr`,
        `scroll-mb`,
        `scroll-ml`,
      ],
      'scroll-mx': [`scroll-ms`, `scroll-me`, `scroll-mr`, `scroll-ml`],
      'scroll-my': [`scroll-mbs`, `scroll-mbe`, `scroll-mt`, `scroll-mb`],
      'scroll-p': [
        `scroll-px`,
        `scroll-py`,
        `scroll-ps`,
        `scroll-pe`,
        `scroll-pbs`,
        `scroll-pbe`,
        `scroll-pt`,
        `scroll-pr`,
        `scroll-pb`,
        `scroll-pl`,
      ],
      'scroll-px': [`scroll-ps`, `scroll-pe`, `scroll-pr`, `scroll-pl`],
      'scroll-py': [`scroll-pbs`, `scroll-pbe`, `scroll-pt`, `scroll-pb`],
      contain: [`contain-size`, `contain-layout`, `contain-paint`, `contain-style`],
      'contain-size': [`contain`],
      'contain-layout': [`contain`],
      'contain-paint': [`contain`],
      'contain-style': [`contain`],
      touch: [`touch-x`, `touch-y`, `touch-pz`],
      'touch-x': [`touch`],
      'touch-y': [`touch`],
      'touch-pz': [`touch`],
    },
    conflictingClassGroupModifiers: { 'font-size': [`leading`] },
    postfixLookupClassGroups: [`container-type`],
    orderSensitiveModifiers: [
      `*`,
      `**`,
      `after`,
      `backdrop`,
      `before`,
      `details-content`,
      `file`,
      `first-letter`,
      `first-line`,
      `marker`,
      `placeholder`,
      `selection`,
    ],
  };
});
var gn = (...e) => hn(h(e));
var _n = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="46 52 420 420" fill="none" stroke="currentColor" stroke-width="30" stroke-linejoin="round" stroke-linecap="round"><path d="M212 166a44 44 0 1 1 62 40c-12 6-18 14-18 26v10M256 242 84 354c-24 16-13 50 16 50h312c29 0 40-34 16-50Z"/></svg>
`;
var vn = n(e => {
  var t = Symbol.for(`react.transitional.element`);
  function n(e, n, r) {
    var i = null;
    if ((r !== void 0 && (i = `` + r), n.key !== void 0 && (i = `` + n.key), `key` in n)) {
      for (var a in ((r = {}), n)) {
        a !== `key` && (r[a] = n[a]);
      }
    } else {
      r = n;
    }
    return ((n = r.ref), { $$typeof: t, type: e, key: i, ref: n === void 0 ? null : n, props: r });
  }
  (e.Fragment = Symbol.for(`react.fragment`)), (e.jsx = n), (e.jsxs = n);
});
var yn = n((e, t) => {
  t.exports = vn();
});
var F = yn();
var bn = /<svg([^>]*)>/.exec(_n)[1];
var xn = e => RegExp(`\\s${e}="([^"]*)"`).exec(bn)?.[1];
var Sn = _n.slice(_n.indexOf(`>`, _n.indexOf(`<svg`)) + 1, _n.lastIndexOf(`</svg>`));
function Cn(e, t) {
  const n = _n.replace(`<svg`, `<svg width="${t}" height="${t}"`);
  return `data:image/svg+xml,${encodeURIComponent(n.replaceAll(`currentColor`, e))}`;
}
var wn = ({ size: e = 28, title: t, className: n }) =>
  F.jsx(`svg`, {
    xmlns: `http://www.w3.org/2000/svg`,
    viewBox: xn(`viewBox`),
    width: e,
    height: e,
    fill: xn(`fill`) ?? `currentColor`,
    stroke: xn(`stroke`),
    strokeWidth: xn(`stroke-width`),
    strokeLinecap: xn(`stroke-linecap`),
    strokeLinejoin: xn(`stroke-linejoin`),
    fillRule: xn(`fill-rule`),
    className: gn(`shrink-0`, n),
    role: t ? `img` : void 0,
    'aria-label': t,
    'aria-hidden': !t || void 0,
    dangerouslySetInnerHTML: { __html: Sn },
  });
var Tn = t(c(), 1);
var En = `bar-spot`;
var er = 1024;
var tr = () => innerWidth < er;
function nr({ children: e, isAlone: t }) {
  const [n, r] = d.useState(null);
  const [i, a] = d.useState(tr);
  if (
    (d.useLayoutEffect(() => {
      const e = () => a(tr());
      return (
        r(document.getElementById(En)),
        addEventListener(`resize`, e),
        () => removeEventListener(`resize`, e)
      );
    }, []),
    !n)
  ) {
    return null;
  }
  const o = F.jsx(`div`, {
    'data-alone': t || void 0,
    className: `flex w-full items-center gap-1`,
    children: e,
  });
  return i ? Tn.createPortal(o, n) : F.jsx(`div`, { className: `mb-3`, children: o });
}
var rr = () => F.jsx(`div`, { id: En, className: `flex min-w-0 flex-1 empty:hidden lg:hidden` });
var ir = `max-lg:[&:has(#bar-spot:not(:empty))_[data-logo]]:hidden max-lg:[&:has([data-alone])_[data-you]]:hidden`;
var ar = e => (typeof e == `boolean` ? `${e}` : e === 0 ? `0` : e);
var or = h;
var sr = (e, t) => n => {
  if (t?.variants == null) {
    return or(e, n?.class, n?.className);
  }
  const { variants: r, defaultVariants: i } = t;
  const a = Object.keys(r).map(e => {
    const t = n?.[e];
    const a = i?.[e];
    if (t === null) {
      return null;
    }
    const o = ar(t) || ar(a);
    return r[e][o];
  });
  const o =
    n &&
    Object.entries(n).reduce((e, t) => {
      const [n, r] = t;
      return (r === void 0 || (e[n] = r), e);
    }, {});
  return or(
    e,
    a,
    t?.compoundVariants?.reduce((e, t) => {
      const { class: n, className: r, ...a } = t;
      return Object.entries(a).every(e => {
        const [t, n] = e;
        return Array.isArray(n) ? n.includes({ ...i, ...o }[t]) : { ...i, ...o }[t] === n;
      })
        ? [...e, n, r]
        : e;
    }, []),
    n?.class,
    n?.className,
  );
};
var cr = Object.defineProperty;
var lr = (e, t) => cr(e, `name`, { value: t, configurable: !0 });
function ur(e, t) {
  if (typeof e == `function`) {
    return e(t);
  }
  e != null && (e.current = t);
}
lr(ur, `setRef`);
function dr(...e) {
  return t => {
    let n = !1;
    const r = e.map(e => {
      const r = ur(e, t);
      return (!n && typeof r == `function` && (n = !0), r);
    });
    if (n) {
      return () => {
        for (let t = 0; t < r.length; t++) {
          const n = r[t];
          typeof n == `function` ? n() : ur(e[t], null);
        }
      };
    }
  };
}
lr(dr, `composeRefs`);
function fr(...e) {
  return d.useCallback(dr(...e), e);
}
lr(fr, `useComposedRefs`);
var pr = Object.defineProperty;
var mr = (e, t) => pr(e, `name`, { value: t, configurable: !0 });
mr(function (e) {
  return !(!e || {}.toString.call(e) !== `[object Function]`);
}, `isFunction`);
function hr(e) {
  return typeof e == `object` && !!e && `then` in e;
}
mr(hr, `isPromiseLike`);
var gr = Object.defineProperty;
var _r = (e, t) => gr(e, `name`, { value: t, configurable: !0 });
var vr = d.use;
var yr = Symbol.for(`react.lazy`);
function br(e) {
  return (
    typeof e == `object` &&
    !!e &&
    `$$typeof` in e &&
    e.$$typeof === yr &&
    `_payload` in e &&
    hr(e._payload)
  );
}
_r(br, `isLazyComponent`);
function I(e) {
  let t = e;
  for (; br(t) && typeof vr == `function`; ) {
    t = vr(t._payload);
  }
  return t;
}
_r(I, `useUnwrappedLazy`);
var xr = Object.defineProperty;
var Sr = (e, t) => xr(e, `name`, { value: t, configurable: !0 });
var Cr = d.use;
function wr(e) {
  const t = d.forwardRef((t, n) => {
    let { children: r, ...i } = t;
    let a = null;
    let o = !1;
    const s = [];
    (r = I(r)),
      d.Children.forEach(r, e => {
        if (ri(e)) {
          o = !0;
          const t = e;
          let n = `child` in t.props ? t.props.child : t.props.children;
          for (; br(n) && typeof Cr == `function`; ) {
            n = Cr(n._payload);
          }
          (a = ei(t, n)), s.push(a?.props?.children);
        } else {
          s.push(e);
        }
      }),
      a
        ? (a = d.cloneElement(a, void 0, s))
        : !o && d.Children.count(r) === 1 && d.isValidElement(r) && (a = r);
    const c = a ? ni(a) : void 0;
    const l = fr(n, c);
    if (!a) {
      if (r || r === 0) {
        throw Error(o ? oi(e) : ai(e));
      }
      return r;
    }
    const u = ti(i, a.props ?? {});
    return (a.type !== d.Fragment && (u.ref = n ? l : c), d.cloneElement(a, u));
  });
  return ((t.displayName = `${e}.Slot`), t);
}
Sr(wr, `createSlot`);
var Tr = wr(`Slot`);
var Er = Symbol.for(`radix.slottable`);
Sr(function (e) {
  const t = Sr(e => (`child` in e ? e.children(e.child) : e.children), `Slottable`);
  return ((t.displayName = `${e}.Slottable`), (t.__radixId = Er), t);
}, `createSlottable`);
var ei = Sr(
  (e, t) =>
    `child` in e.props
      ? d.isValidElement(t)
        ? d.cloneElement(t, void 0, e.props.children(t.props.children))
        : null
      : d.isValidElement(t)
        ? t
        : null,
  `getSlottableElementFromSlottable`,
);
function ti(e, t) {
  const n = { ...t };
  for (const r in t) {
    const i = e[r];
    const a = t[r];
    /^on[A-Z]/.test(r)
      ? i && a
        ? (n[r] = (...e) => {
            const t = a(...e);
            return (i(...e), t);
          })
        : i && (n[r] = i)
      : r === `style`
        ? (n[r] = { ...i, ...a })
        : r === `className`
          ? (n[r] = [i, a].filter(Boolean).join(` `))
          : r === `aria-describedby` && (n[r] = ii(a, i));
  }
  return { ...e, ...n };
}
Sr(ti, `mergeProps`);
function ni(e) {
  let t = Object.getOwnPropertyDescriptor(e.props, `ref`)?.get;
  let n = t && `isReactWarning` in t && t.isReactWarning;
  return n
    ? e.ref
    : ((t = Object.getOwnPropertyDescriptor(e, `ref`)?.get),
      (n = t && `isReactWarning` in t && t.isReactWarning) ? e.props.ref : e.props.ref || e.ref);
}
Sr(ni, `getElementRef`);
function ri(e) {
  return (
    d.isValidElement(e) &&
    typeof e.type == `function` &&
    `__radixId` in e.type &&
    e.type.__radixId === Er
  );
}
Sr(ri, `isSlottable`);
function ii(...e) {
  const t = new Set();
  for (const n of e) {
    if (typeof n == `string`) {
      for (const e of String(n).trim().split(/\s+/)) {
        e && t.add(e);
      }
    }
  }
  return t.size > 0 ? Array.from(t).join(` `) : void 0;
}
Sr(ii, `concatAriaDescribedby`);
var ai = Sr(
  e =>
    `${e} failed to slot onto its children. Expected a single React element child or \`Slottable\`.`,
  `createSlotError`,
);
var oi = Sr(
  e =>
    `${e} failed to slot onto its \`Slottable\`. Expected \`Slottable\` to receive a single React element child.`,
  `createSlottableError`,
);
var si = Object.defineProperty;
var ci = (e, t) => si(e, `name`, { value: t, configurable: !0 });
var li = [
  `a`,
  `button`,
  `div`,
  `form`,
  `h2`,
  `h3`,
  `img`,
  `input`,
  `label`,
  `li`,
  `nav`,
  `ol`,
  `p`,
  `select`,
  `span`,
  `svg`,
  `ul`,
].reduce((e, t) => {
  const n = wr(`Primitive.${t}`);
  const r = d.forwardRef((e, r) => {
    const { asChild: i, ...a } = e;
    const o = i ? n : t;
    return (
      typeof window < `u` && (window[Symbol.for(`radix-ui`)] = !0), F.jsx(o, { ...a, ref: r })
    );
  });
  return ((r.displayName = `Primitive.${t}`), { ...e, [t]: r });
}, {});
function ui(e, t) {
  e && Tn.flushSync(() => e.dispatchEvent(t));
}
ci(ui, `dispatchDiscreteCustomEvent`);
var di = Object.freeze({
  position: `absolute`,
  border: 0,
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: `hidden`,
  clip: `rect(0, 0, 0, 0)`,
  whiteSpace: `nowrap`,
  wordWrap: `normal`,
});
var fi = Object.defineProperty;
var pi = (e, t) => fi(e, `name`, { value: t, configurable: !0 });
pi(function (e, t) {
  const n = d.createContext(t);
  n.displayName = e + `Context`;
  const r = pi(e => {
    const { children: t, ...r } = e;
    const i = d.useMemo(() => r, Object.values(r));
    return F.jsx(n.Provider, { value: i, children: t });
  }, `Provider`);
  r.displayName = e + `Provider`;
  function i(r, i = {}) {
    const { optional: a = !1 } = i;
    const o = d.useContext(n);
    if (o) {
      return o;
    }
    if (t !== void 0) {
      return t;
    }
    if (!a) {
      throw Error(`\`${r}\` must be used within \`${e}\``);
    }
  }
  return (pi(i, `useContext`), [r, i]);
}, `createContext`);
function mi(e, t = []) {
  let n = [];
  function r(t, r) {
    const i = d.createContext(r);
    i.displayName = t + `Context`;
    const a = n.length;
    n = [...n, r];
    const o = pi(t => {
      const { scope: n, children: r, ...o } = t;
      const s = n?.[e]?.[a] || i;
      const c = d.useMemo(() => o, Object.values(o));
      return F.jsx(s.Provider, { value: c, children: r });
    }, `Provider`);
    o.displayName = t + `Provider`;
    function s(n, o, s = {}) {
      const { optional: c = !1 } = s;
      const l = o?.[e]?.[a] || i;
      const u = d.useContext(l);
      if (u) {
        return u;
      }
      if (r !== void 0) {
        return r;
      }
      if (!c) {
        throw Error(`\`${n}\` must be used within \`${t}\``);
      }
    }
    return (pi(s, `useContext`), [o, s]);
  }
  pi(r, `createContext`);
  const i = pi(() => {
    const t = n.map(e => d.createContext(e));
    return pi(function (n) {
      const r = n?.[e] || t;
      return d.useMemo(() => ({ [`__scope${e}`]: { ...n, [e]: r } }), [n, r]);
    }, `useScope`);
  }, `createScope`);
  return ((i.scopeName = e), [r, hi(i, ...t)]);
}
pi(mi, `createContextScope`);
function hi(...e) {
  const t = e[0];
  if (e.length === 1) {
    return t;
  }
  const n = pi(() => {
    const n = e.map(e => ({ useScope: e(), scopeName: e.scopeName }));
    return pi(function (e) {
      const r = n.reduce((t, { useScope: n, scopeName: r }) => {
        const i = n(e)[`__scope${r}`];
        return { ...t, ...i };
      }, {});
      return d.useMemo(() => ({ [`__scope${t.scopeName}`]: r }), [r]);
    }, `useComposedScopes`);
  }, `createScope`);
  return ((n.scopeName = t.scopeName), n);
}
pi(hi, `composeContextScopes`);
var gi = globalThis?.document ? d.useLayoutEffect : () => {};
var _i = Object.defineProperty;
var vi = (e, t) => _i(e, `name`, { value: t, configurable: !0 });
function yi(e) {
  const t = e + `CollectionProvider`;
  const [n, r] = mi(t);
  const [i, a] = n(t, { collectionRef: { current: null }, itemMap: new Map() });
  const o = vi(e => {
    const { scope: t, children: n } = e;
    const r = d.useRef(null);
    const a = d.useRef(new Map()).current;
    return F.jsx(i, { scope: t, itemMap: a, collectionRef: r, children: n });
  }, `CollectionProvider`);
  o.displayName = t;
  const s = e + `CollectionSlot`;
  const c = wr(s);
  const l = d.forwardRef((e, t) => {
    const { scope: n, children: r } = e;
    const i = fr(t, a(s, n).collectionRef);
    return F.jsx(c, { ref: i, children: r });
  });
  l.displayName = s;
  const u = e + `CollectionItemSlot`;
  const f = `data-radix-collection-item`;
  const p = wr(u);
  const m = d.forwardRef((e, t) => {
    const { scope: n, children: r, ...i } = e;
    const o = d.useRef(null);
    const s = fr(t, o);
    const c = a(u, n);
    return (
      d.useEffect(() => (c.itemMap.set(o, { ref: o, ...i }), () => void c.itemMap.delete(o))),
      F.jsx(p, { [f]: ``, ref: s, children: r })
    );
  });
  m.displayName = u;
  function h(t) {
    const n = a(e + `CollectionConsumer`, t);
    return d.useCallback(() => {
      const e = n.collectionRef.current;
      if (!e) {
        return [];
      }
      const t = Array.from(e.querySelectorAll(`[${f}]`));
      return Array.from(n.itemMap.values()).sort(
        (e, n) => t.indexOf(e.ref.current) - t.indexOf(n.ref.current),
      );
    }, [n.collectionRef, n.itemMap]);
  }
  return (vi(h, `useCollection`), [{ Provider: o, Slot: l, ItemSlot: m }, h, r]);
}
vi(yi, `createCollection`);
var bi = new WeakMap();
var xi = class e extends Map {
  static {
    vi(this, `OrderedDict`);
  }
  #e;
  constructor(e) {
    super(e), (this.#e = [...super.keys()]), bi.set(this, !0);
  }
  set(e, t) {
    return (bi.get(this) && !this.has(e) && this.#e.push(e), super.set(e, t), this);
  }
  insert(e, t, n) {
    const r = this.has(t);
    const i = r ? this.size : this.size + 1;
    const a = wi(e);
    const o = a >= 0 ? Math.min(a, i - 1) : Math.max(i + a, 0);
    if (r ? this.#e.indexOf(t) === o : o === this.size) {
      return (this.set(t, n), this);
    }
    const s = this.#e.filter(e => e !== t);
    s.splice(o, 0, t);
    const c = s.map(e => [e, e === t ? n : this.get(e)]);
    this.clear();
    for (const [e, t] of c) {
      this.set(e, t);
    }
    return this;
  }
  with(t, n, r) {
    const i = new e(this);
    return (i.insert(t, n, r), i);
  }
  before(e) {
    const t = this.#e.indexOf(e) - 1;
    if (!(t < 0)) {
      return this.entryAt(t);
    }
  }
  setBefore(e, t, n) {
    const r = this.#e.indexOf(e);
    if (r === -1) {
      return this;
    }
    const i = this.#e.indexOf(t);
    const a = i !== -1 && i < r ? r - 1 : r;
    return this.insert(a, t, n);
  }
  after(e) {
    let t = this.#e.indexOf(e);
    if ((t = t === -1 || t === this.size - 1 ? -1 : t + 1) !== -1) {
      return this.entryAt(t);
    }
  }
  setAfter(e, t, n) {
    const r = this.#e.indexOf(e);
    if (r === -1) {
      return this;
    }
    const i = this.#e.indexOf(t);
    const a = i !== -1 && i <= r ? r : r + 1;
    return this.insert(a, t, n);
  }
  first() {
    return this.entryAt(0);
  }
  last() {
    return this.entryAt(-1);
  }
  clear() {
    return ((this.#e = []), super.clear());
  }
  delete(e) {
    const t = super.delete(e);
    return (t && this.#e.splice(this.#e.indexOf(e), 1), t);
  }
  deleteAt(e) {
    const t = this.keyAt(e);
    return t !== void 0 && this.delete(t);
  }
  at(e) {
    const t = Si(this.#e, e);
    if (t !== void 0) {
      return this.get(t);
    }
  }
  entryAt(e) {
    const t = Si(this.#e, e);
    if (t !== void 0) {
      return [t, this.get(t)];
    }
  }
  indexOf(e) {
    return this.#e.indexOf(e);
  }
  keyAt(e) {
    return Si(this.#e, e);
  }
  from(e, t) {
    const n = this.indexOf(e);
    if (n === -1) {
      return;
    }
    let r = n + t;
    return (r < 0 && (r = 0), r >= this.size && (r = this.size - 1), this.at(r));
  }
  keyFrom(e, t) {
    const n = this.indexOf(e);
    if (n === -1) {
      return;
    }
    let r = n + t;
    return (r < 0 && (r = 0), r >= this.size && (r = this.size - 1), this.keyAt(r));
  }
  find(e, t) {
    let n = 0;
    for (const r of this) {
      if (Reflect.apply(e, t, [r, n, this])) {
        return r;
      }
      n++;
    }
  }
  findIndex(e, t) {
    let n = 0;
    for (const r of this) {
      if (Reflect.apply(e, t, [r, n, this])) {
        return n;
      }
      n++;
    }
    return -1;
  }
  filter(t, n) {
    const r = [];
    let i = 0;
    for (const e of this) {
      Reflect.apply(t, n, [e, i, this]) && r.push(e), i++;
    }
    return new e(r);
  }
  map(t, n) {
    const r = [];
    let i = 0;
    for (const e of this) {
      r.push([e[0], Reflect.apply(t, n, [e, i, this])]), i++;
    }
    return new e(r);
  }
  reduce(...e) {
    const [t, n] = e;
    const r = e.length > 1;
    if (!r && this.size === 0) {
      throw TypeError(`Reduce of empty OrderedDict with no initial value`);
    }
    let i = 0;
    let a = n;
    for (const e of this) {
      (a = i === 0 && !r ? e : Reflect.apply(t, this, [a, e, i, this])), i++;
    }
    return a;
  }
  reduceRight(...e) {
    const [t, n] = e;
    const r = e.length > 1;
    if (!r && this.size === 0) {
      throw TypeError(`Reduce of empty OrderedDict with no initial value`);
    }
    let i = n;
    for (let e = this.size - 1; e >= 0; e--) {
      const n = this.entryAt(e);
      i = e === this.size - 1 && !r ? n : Reflect.apply(t, this, [i, n, e, this]);
    }
    return i;
  }
  sort(e) {
    if (typeof e != `function`) {
      throw TypeError(`OrderedDict.sort requires a compare function`);
    }
    const t = [...this.entries()].sort(e);
    this.clear();
    for (const [e, n] of t) {
      this.set(e, n);
    }
    return this;
  }
  toSorted(t) {
    if (typeof t != `function`) {
      throw TypeError(`OrderedDict.toSorted requires a compare function`);
    }
    const n = [...this.entries()].sort(t);
    return new e(n);
  }
  toReversed() {
    const t = new e();
    for (let e = this.size - 1; e >= 0; e--) {
      const n = this.keyAt(e);
      const r = this.get(n);
      t.set(n, r);
    }
    return t;
  }
  toSpliced(...t) {
    const n = [...this.entries()];
    return (n.splice(...t), new e(n));
  }
  slice(t, n) {
    const r = new e();
    for (const e of this.#e.slice(t, n)) {
      r.set(e, this.get(e));
    }
    return r;
  }
  every(e, t) {
    let n = 0;
    for (const r of this) {
      if (!Reflect.apply(e, t, [r, n, this])) {
        return !1;
      }
      n++;
    }
    return !0;
  }
  some(e, t) {
    let n = 0;
    for (const r of this) {
      if (Reflect.apply(e, t, [r, n, this])) {
        return !0;
      }
      n++;
    }
    return !1;
  }
};
function Si(e, t) {
  if (`at` in Array.prototype) {
    return Array.prototype.at.call(e, t);
  }
  const n = Ci(e, t);
  return n === -1 ? void 0 : e[n];
}
vi(Si, `at`);
function Ci(e, t) {
  const n = e.length;
  const r = wi(t);
  const i = r >= 0 ? r : n + r;
  return i < 0 || i >= n ? -1 : i;
}
vi(Ci, `toSafeIndex`);
function wi(e) {
  return e !== e || e === 0 ? 0 : Math.trunc(e);
}
vi(wi, `toSafeInteger`);
function Ti(e) {
  const t = e + `CollectionProvider`;
  const [n, r] = mi(t);
  const [i, a] = n(t);
  i.displayName = e + `CollectionStableContextProvider`;
  const [o, s] = n(t);
  o.displayName = e + `CollectionStatefulContextProvider`;
  const c = vi(
    ({ state: e, ...t }) => (e ? F.jsx(u, { ...t, state: e }) : F.jsx(l, { ...t })),
    `CollectionProvider`,
  );
  c.displayName = t;
  const l = vi(e => {
    const t = v();
    return F.jsx(u, { ...e, state: t });
  }, `CollectionInit`);
  l.displayName = e + `CollectionInit`;
  const u = vi(e => {
    const { scope: t, children: n, state: r } = e;
    const a = d.useRef(null);
    const [s, c] = d.useState(null);
    const l = fr(a, c);
    const [u, f] = r;
    const p = d.useRef(new xi());
    const m = d.useCallback(() => {
      const e = p.current;
      return (ta(e) || e.sort(na), e);
    }, []);
    return (
      d.useEffect(() => {
        if (!s) {
          return;
        }
        const e = ra(() => {
          f(e => {
            const t = e.toSorted(na);
            return t.some(([t], n) => e.keyAt(n) !== t) ? t : e;
          });
        });
        return (
          e.observe(s, { childList: !0, subtree: !0 }),
          () => {
            e.disconnect();
          }
        );
      }, [s, f]),
      F.jsx(i, {
        scope: t,
        collectionElementRef: l,
        collectionElementRefObject: a,
        getCollection: m,
        setCollection: f,
        registryRef: p,
        children: F.jsx(o, { scope: t, collectionElement: s, collection: u, children: n }),
      })
    );
  }, `CollectionProviderImpl`);
  u.displayName = e + `CollectionProviderImpl`;
  const f = e + `CollectionSlot`;
  const p = wr(f);
  const m = d.forwardRef((e, t) => {
    const { scope: n, children: r } = e;
    const i = fr(t, a(f, n).collectionElementRef);
    return F.jsx(p, { ref: i, children: r });
  });
  m.displayName = f;
  const h = e + `CollectionItemSlot`;
  const g = wr(h);
  const _ = d.forwardRef((e, t) => {
    const { scope: n, children: r, ...i } = e;
    const o = d.useRef(null);
    const { setCollection: s, registryRef: c } = a(h, n);
    const l = d.useRef(i);
    Ei(l.current, i) || (l.current = i);
    const u = l.current;
    const f = fr(
      t,
      d.useCallback(
        e => {
          const t = c.current;
          e ? t.set(e, { ...l.current, element: e }) : o.current && t.delete(o.current);
        },
        [c],
      ),
      o,
    );
    gi(() => {
      const e = o.current;
      const t = c.current;
      e && t.has(e) && t.set(e, { ...u, element: e });
    }, [u, c]);
    const p = d.useRef(null);
    return (
      d.useEffect(() => {
        const e = o.current;
        const t = p.current;
        ((t?.element ?? null) !== e || (e && t?.itemData !== u)) &&
          ((p.current = e ? { element: e, itemData: u } : null),
          s(n => {
            const r = new xi(n);
            return (
              t && t.element !== e && r.delete(t.element),
              e && r.set(e, { ...u, element: e }),
              r.sort(na)
            );
          }));
      }),
      d.useEffect(
        () => () => {
          const e = p.current;
          (p.current = null),
            e &&
              s(t => {
                if (!t.has(e.element)) {
                  return t;
                }
                const n = new xi(t);
                return (n.delete(e.element), n);
              });
        },
        [s],
      ),
      F.jsx(g, { 'data-radix-collection-item': ``, ref: f, children: r })
    );
  });
  _.displayName = h;
  function v() {
    return d.useState(new xi());
  }
  vi(v, `useInitCollection`);
  function y(t) {
    const { collection: n } = s(e + `CollectionConsumer`, t);
    return n;
  }
  vi(y, `useCollection`);
  function b(t) {
    const { getCollection: n } = a(e + `CollectionConsumer`, t);
    return n;
  }
  return (
    vi(b, `useGetCollection`),
    [
      { Provider: c, Slot: m, ItemSlot: _ },
      { createCollectionScope: r, useCollection: y, useGetCollection: b, useInitCollection: v },
    ]
  );
}
vi(Ti, `createCollection`);
function Ei(e, t) {
  if (e === t) {
    return !0;
  }
  if (typeof e != `object` || typeof t != `object` || e == null || t == null) {
    return !1;
  }
  const n = Object.keys(e);
  const r = Object.keys(t);
  if (n.length !== r.length) {
    return !1;
  }
  for (const r of n) {
    if (!Object.prototype.hasOwnProperty.call(t, r) || e[r] !== t[r]) {
      return !1;
    }
  }
  return !0;
}
vi(Ei, `shallowEqual`);
function ea(e, t) {
  return !!(t.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING);
}
vi(ea, `isElementPreceding`);
function ta(e) {
  let t;
  for (const n of e.keys()) {
    if (t) {
      const e = t.compareDocumentPosition(n);
      if (!(e & Node.DOCUMENT_POSITION_DISCONNECTED) && e & Node.DOCUMENT_POSITION_PRECEDING) {
        return !1;
      }
    }
    t = n;
  }
  return !0;
}
vi(ta, `isInDocumentOrder`);
function na(e, t) {
  return !e[1].element || !t[1].element ? 0 : ea(e[1].element, t[1].element) ? -1 : 1;
}
vi(na, `sortByDocumentPosition`);
function ra(e) {
  return new MutationObserver(t => {
    for (const n of t) {
      if (n.type === `childList`) {
        e();
        return;
      }
    }
  });
}
vi(ra, `getChildListObserver`);
var ia = !!(typeof window < `u` && window.document && window.document.createElement);
var aa = Object.defineProperty;
var oa = (e, t) => aa(e, `name`, { value: t, configurable: !0 });
function sa(e, t, { checkForDefaultPrevented: n = !0 } = {}) {
  return oa(function (r) {
    if ((e?.(r), n === !1 || !r || !r.defaultPrevented)) {
      return t?.(r);
    }
  }, `handleEvent`);
}
oa(sa, `composeEventHandlers`),
  oa(function (e) {
    if (!ia) {
      throw Error(`Cannot access window outside of the DOM`);
    }
    return e?.ownerDocument?.defaultView ?? window;
  }, `getOwnerWindow`);
function ca(e) {
  if (!ia) {
    throw Error(`Cannot access document outside of the DOM`);
  }
  return e?.ownerDocument ?? document;
}
oa(ca, `getOwnerDocument`);
function la(e, t = !1) {
  const { activeElement: n } = ca(e);
  if (!n?.nodeName) {
    return null;
  }
  if (ua(n) && n.contentDocument) {
    return la(n.contentDocument.body, t);
  }
  if (t) {
    const e = n.getAttribute(`aria-activedescendant`);
    if (e) {
      const t = ca(n).getElementById(e);
      if (t) {
        return t;
      }
    }
  }
  return n;
}
oa(la, `getActiveElement`);
function ua(e) {
  return e.tagName === `IFRAME`;
}
oa(ua, `isFrame`);
var da = Object.defineProperty;
var fa = (e, t) => da(e, `name`, { value: t, configurable: !0 });
var pa = d.useEffectEvent;
var ma = d.useInsertionEffect;
function ha(e) {
  if (typeof pa == `function`) {
    return pa(e);
  }
  const t = d.useRef(() => {
    throw Error(`Cannot call an event handler while rendering.`);
  });
  return (
    typeof ma == `function`
      ? ma(() => {
          t.current = e;
        })
      : gi(() => {
          t.current = e;
        }),
    d.useMemo(
      () =>
        (...e) =>
          t.current?.(...e),
      [],
    )
  );
}
fa(ha, `useEffectEvent`);
var ga = Object.defineProperty;
var _a = (e, t) => ga(e, `name`, { value: t, configurable: !0 });
var va = d.useInsertionEffect || gi;
function ya({ prop: e, defaultProp: t, onChange: n = _a(() => {}, `onChange`), caller: r }) {
  const [i, a, o] = ba({ defaultProp: t, onChange: n });
  const s = e !== void 0;
  return [
    s ? e : i,
    d.useCallback(
      t => {
        if (s) {
          const n = xa(t) ? t(e) : t;
          n !== e && o.current?.(n);
        } else {
          a(t);
        }
      },
      [s, e, a, o],
    ),
  ];
}
_a(ya, `useControllableState`);
function ba({ defaultProp: e, onChange: t }) {
  const [n, r] = d.useState(e);
  const i = d.useRef(n);
  const a = d.useRef(t);
  return (
    va(() => {
      a.current = t;
    }, [t]),
    d.useEffect(() => {
      i.current !== n && (a.current?.(n), (i.current = n));
    }, [n, i]),
    [n, r, a]
  );
}
_a(ba, `useUncontrolledState`);
function xa(e) {
  return typeof e == `function`;
}
_a(xa, `isFunction`);
var Sa = Symbol(`RADIX:SYNC_STATE`);
_a(function (e, t, n, r) {
  const { prop: i, defaultProp: a, onChange: o, caller: s } = t;
  const c = i !== void 0;
  const l = ha(o);
  const u = [{ ...n, state: a }];
  r && u.push(r);
  const [f, p] = d.useReducer(
    (t, n) => {
      if (n.type === Sa) {
        return { ...t, state: n.state };
      }
      const r = e(t, n);
      return (c && !Object.is(r.state, t.state) && l(r.state), r);
    },
    ...u,
  );
  const m = f.state;
  const h = d.useRef(m);
  d.useEffect(() => {
    h.current !== m && ((h.current = m), c || l(m));
  }, [m, h, c]);
  const g = d.useMemo(() => (i === void 0 ? f : { ...f, state: i }), [f, i]);
  return (
    d.useEffect(() => {
      c && !Object.is(i, f.state) && p({ type: Sa, state: i });
    }, [i, f.state, c]),
    [g, p]
  );
}, `useControllableStateReducer`);
var Ca = Object.defineProperty;
var wa = (e, t) => Ca(e, `name`, { value: t, configurable: !0 });
function Ta(e, t) {
  const [n, r] = d.useState(e);
  const i = d.useRef(n);
  return [
    n,
    d.useCallback(
      e => {
        const n = t[i.current][e];
        n !== void 0 && ((i.current = n), r(n));
      },
      [t],
    ),
  ];
}
wa(Ta, `useStateMachine`);
var Ea = wa(e => {
  const { present: t, children: n } = e;
  const r = to(t);
  const i = typeof n == `function` ? n({ present: r.isPresent }) : d.Children.only(n);
  const a = ro(r.ref, ao(i));
  return typeof n == `function` || r.isPresent ? d.cloneElement(i, { ref: a }) : null;
}, `Presence`);
var eo = {
  mounted: { UNMOUNT: `unmounted`, ANIMATION_OUT: `unmountSuspended` },
  unmountSuspended: { MOUNT: `mounted`, ANIMATION_END: `unmounted` },
  unmounted: { MOUNT: `mounted` },
};
function to(e) {
  const [t, n] = d.useState();
  const r = d.useRef(null);
  const i = d.useRef(e);
  const a = d.useRef(`none`);
  const o = d.useRef(void 0);
  const [s, c] = Ta(e ? `mounted` : `unmounted`, eo);
  return (
    d.useEffect(() => {
      s === `mounted`
        ? ((a.current = o.current ?? io(r.current)), (o.current = void 0))
        : (a.current = `none`);
    }, [s]),
    gi(() => {
      const t = r.current;
      const n = i.current;
      if (n !== e) {
        const r = a.current;
        const s = io(t);
        e
          ? ((o.current = s), c(`MOUNT`))
          : s === `none` || t?.display === `none`
            ? c(`UNMOUNT`)
            : c(n && r !== s ? `ANIMATION_OUT` : `UNMOUNT`),
          (i.current = e);
      }
    }, [e, c]),
    gi(() => {
      if (t) {
        let e;
        const n = t.ownerDocument.defaultView ?? window;
        const o = wa(a => {
          const o = io(r.current).includes(CSS.escape(a.animationName));
          if (a.target === t && o && (c(`ANIMATION_END`), !i.current)) {
            const r = t.style.animationFillMode;
            (t.style.animationFillMode = `forwards`),
              (e = n.setTimeout(() => {
                t.style.animationFillMode === `forwards` && (t.style.animationFillMode = r);
              }));
          }
        }, `handleAnimationEnd`);
        const s = wa(e => {
          e.target === t && (a.current = io(r.current));
        }, `handleAnimationStart`);
        return (
          t.addEventListener(`animationstart`, s),
          t.addEventListener(`animationcancel`, o),
          t.addEventListener(`animationend`, o),
          () => {
            n.clearTimeout(e),
              t.removeEventListener(`animationstart`, s),
              t.removeEventListener(`animationcancel`, o),
              t.removeEventListener(`animationend`, o);
          }
        );
      }
      c(`ANIMATION_END`);
    }, [t, c]),
    {
      isPresent: [`mounted`, `unmountSuspended`].includes(s),
      ref: d.useCallback(e => {
        if (e) {
          const t = getComputedStyle(e);
          (r.current = t), (o.current = io(t));
        } else {
          r.current = null;
        }
        n(e);
      }, []),
    }
  );
}
wa(to, `usePresence`);
function no(e, t) {
  if (typeof e == `function`) {
    return e(t);
  }
  e != null && (e.current = t);
}
wa(no, `setRef`);
function ro(...e) {
  const t = d.useRef(e);
  t.current = e;
  const n = d.useRef([]);
  return d.useCallback(e => {
    if (e === null) {
      const e = n.current;
      n.current = [];
      for (const t of e) {
        no(t, null);
      }
      return;
    }
    const r = t.current;
    n.current = r;
    let i = !1;
    const a = r.map(t => {
      const n = no(t, e);
      return (!i && typeof n == `function` && (i = !0), n);
    });
    if (i) {
      return () => {
        n.current = [];
        for (let e = 0; e < a.length; e++) {
          const t = a[e];
          typeof t == `function` ? t() : no(r[e], null);
        }
      };
    }
  }, []);
}
wa(ro, `useStableComposedRefs`);
function io(e) {
  return e?.animationName || `none`;
}
wa(io, `getAnimationName`);
function ao(e) {
  let t = Object.getOwnPropertyDescriptor(e.props, `ref`)?.get;
  let n = t && `isReactWarning` in t && t.isReactWarning;
  return n
    ? e.ref
    : ((t = Object.getOwnPropertyDescriptor(e, `ref`)?.get),
      (n = t && `isReactWarning` in t && t.isReactWarning) ? e.props.ref : e.props.ref || e.ref);
}
wa(ao, `getElementRef`);
var oo = Object.defineProperty;
var so = (e, t) => oo(e, `name`, { value: t, configurable: !0 });
var co = d.useId;
var lo = 0;
function uo(e) {
  const t = co();
  return e || `radix-${t}`;
}
so(uo, `useIdModern`);
function fo(e) {
  const [t, n] = d.useState(void 0);
  return (
    gi(() => {
      e || n(e => e ?? String(lo++));
    }, [e]),
    e || (t ? `radix-${t}` : ``)
  );
}
so(fo, `useIdLegacy`);
var po = typeof co == `function` ? uo : fo;
var mo = Object.defineProperty;
var ho = (e, t) => mo(e, `name`, { value: t, configurable: !0 });
var go = { LTR: `ltr`, RTL: `rtl` };
var _o = d.createContext(void 0);
function vo(e) {
  const t = d.useContext(_o);
  return e || t || go.LTR;
}
ho(vo, `useDirection`);
var yo = Object.defineProperty;
var bo = (e, t) => yo(e, `name`, { value: t, configurable: !0 });
var xo = d.useInsertionEffect;
function So(e) {
  const t = d.useRef(e);
  return (
    typeof xo == `function`
      ? xo(() => {
          t.current = e;
        })
      : gi(() => {
          t.current = e;
        }),
    d.useMemo(
      () =>
        (...e) =>
          t.current?.(...e),
      [],
    )
  );
}
bo(So, `useCallbackRef`);
var Co = Object.defineProperty;
var wo = (e, t) => Co(e, `name`, { value: t, configurable: !0 });
var To = `dismissableLayer.update`;
var Eo = `dismissableLayer.pointerDownOutside`;
var es = `dismissableLayer.focusOutside`;
var ts;
var ns = d.createContext({
  layers: new Set(),
  layersWithOutsidePointerEventsDisabled: new Set(),
  branches: new Set(),
  dismissableSurfaces: new Set(),
  parentLayerRefs: new WeakMap(),
});
var rs = d.createContext(null);
var is = d.forwardRef(
  wo(function (e, t) {
    const {
      disableOutsidePointerEvents: n = !1,
      deferPointerDownOutside: r = !1,
      onEscapeKeyDown: i,
      onPointerDownOutside: a,
      onFocusOutside: o,
      onInteractOutside: s,
      onDismiss: c,
      ...l
    } = e;
    const u = d.useContext(ns);
    const f = d.useContext(rs);
    const [p, m] = d.useState(null);
    const h = d.useRef(null);
    const g = p?.ownerDocument ?? globalThis?.document;
    const [, _] = d.useState({});
    const v = fr(t, m, h);
    const y = Array.from(u.layers);
    const b = Math.max(
      -1,
      ...Array.from(u.layersWithOutsidePointerEventsDisabled, e => y.indexOf(e)),
    );
    const x = p ? y.indexOf(p) : -1;
    const S = u.layersWithOutsidePointerEventsDisabled.size > 0 || n;
    const C = x >= b;
    const w = d.useRef(!1);
    const T = ds(
      e => {
        a?.(e), s?.(e), e.defaultPrevented || c?.();
      },
      {
        ownerDocument: g,
        deferPointerDownOutside: r,
        isDeferredPointerDownOutsideRef: w,
        dismissableSurfaces: u.dismissableSurfaces,
        shouldHandlePointerDownOutside: d.useCallback(
          e => {
            if (!(e instanceof Node)) {
              return !1;
            }
            const t = [...u.branches].some(t => t.contains(e));
            return C && !t;
          },
          [u.branches, C],
        ),
      },
    );
    const E = d.useRef(!0);
    d.useEffect(() => {
      E.current = !0;
      const e = window.setTimeout(() => {
        E.current = !1;
      }, 0);
      return () => window.clearTimeout(e);
    }, []);
    const D = fs(e => {
      if (r && w.current) {
        return;
      }
      const t = e.target;
      [...u.branches].some(e => e.contains(t)) ||
        (E.current && os(u.parentLayerRefs, f, t)) ||
        (o?.(e), s?.(e), e.defaultPrevented || c?.());
    }, g);
    const O = p ? x === y.length - 1 : !1;
    const ee = So(e => {
      e.key === `Escape` &&
        (e.isComposing ||
          e.keyCode === 229 ||
          (i?.(e), !e.defaultPrevented && c && (e.preventDefault(), c())));
    });
    return (
      d.useEffect(() => {
        if (O) {
          return (
            g.addEventListener(`keydown`, ee, { capture: !0 }),
            () => g.removeEventListener(`keydown`, ee, { capture: !0 })
          );
        }
      }, [g, O, ee]),
      d.useEffect(() => {
        if (p) {
          return (
            n &&
              (u.layersWithOutsidePointerEventsDisabled.size === 0 &&
                ((ts = g.body.style.pointerEvents), (g.body.style.pointerEvents = `none`)),
              u.layersWithOutsidePointerEventsDisabled.add(p)),
            as(u, p, f),
            ps(),
            () => {
              n &&
                (u.layersWithOutsidePointerEventsDisabled.delete(p),
                u.layersWithOutsidePointerEventsDisabled.size === 0 &&
                  (g.body.style.pointerEvents = ts));
            }
          );
        }
      }, [p, g, n, u, f]),
      d.useEffect(
        () => () => {
          p &&
            (u.layers.delete(p),
            u.layersWithOutsidePointerEventsDisabled.delete(p),
            u.parentLayerRefs.delete(p),
            ps());
        },
        [p, u],
      ),
      d.useEffect(() => {
        const e = wo(() => _({}), `handleUpdate`);
        return (document.addEventListener(To, e), () => document.removeEventListener(To, e));
      }, []),
      F.jsx(rs.Provider, {
        value: h,
        children: F.jsx(li.div, {
          ...l,
          ref: v,
          style: { pointerEvents: S ? (C ? `auto` : `none`) : void 0, ...e.style },
          onFocusCapture: sa(e.onFocusCapture, D.onFocusCapture),
          onBlurCapture: sa(e.onBlurCapture, D.onBlurCapture),
          onPointerDownCapture: sa(e.onPointerDownCapture, T.onPointerDownCapture),
        }),
      })
    );
  }, `DismissableLayer`),
);
function as(e, t, n) {
  if ((n && e.parentLayerRefs.set(t, n), e.layers.has(t))) {
    return;
  }
  const r = [...e.layers];
  const i = r.findIndex(n => ss(e.parentLayerRefs, n, t));
  if (i === -1) {
    e.layers.add(t);
  } else {
    r.splice(i, 0, t), e.layers.clear();
    for (const t of r) {
      e.layers.add(t);
    }
  }
}
wo(as, `addLayer`);
function os(e, t, n) {
  let r = t?.current;
  for (; r; ) {
    if (r.contains(n)) {
      return !0;
    }
    r = e.get(r)?.current;
  }
  return !1;
}
wo(os, `isInsideAncestorLayer`);
function ss(e, t, n) {
  let r = e.get(t)?.current;
  for (; r; ) {
    if (r === n) {
      return !0;
    }
    r = e.get(r)?.current;
  }
  return !1;
}
wo(ss, `isNestedLayer`);
var cs = wo(() => {}, `NOOP_CLICK_LISTENER_FOR_IOS_SAFARI_TAPS`);
function ls() {
  const e = d.useContext(ns);
  const [t, n] = d.useState(null);
  return (
    d.useEffect(() => {
      if (t) {
        return (
          e.dismissableSurfaces.add(t),
          t.addEventListener(`click`, cs),
          () => {
            e.dismissableSurfaces.delete(t), t.removeEventListener(`click`, cs);
          }
        );
      }
    }, [t, e.dismissableSurfaces]),
    n
  );
}
wo(ls, `useDismissableLayerSurface`);
var us = wo(() => !0, `IS_TRUE`);
function ds(e, t) {
  const {
    ownerDocument: n = globalThis?.document,
    deferPointerDownOutside: r = !1,
    isDeferredPointerDownOutsideRef: i,
    dismissableSurfaces: a,
    shouldHandlePointerDownOutside: o = us,
  } = t;
  const s = So(e);
  const c = d.useRef(!1);
  const l = d.useRef(!1);
  const u = d.useRef(new Map());
  const f = d.useRef(e => {});
  return (
    d.useEffect(() => {
      let e = !0;
      const t = new Set();
      function d() {
        (l.current = !1), (i.current = !1), u.current.clear();
      }
      wo(d, `resetOutsideInteraction`);
      function p() {
        return Array.from(u.current.values()).some(Boolean);
      }
      wo(p, `isOutsideInteractionIntercepted`);
      function m(e) {
        if (!l.current) {
          return;
        }
        const n = e.target;
        if (
          ((n instanceof Node && [...a].some(e => e.contains(n))) || u.current.set(e.type, !0),
          e.type === `click`)
        ) {
          const n = window.setTimeout(() => {
            t.delete(n), l.current && f.current(e);
          }, 0);
          t.add(n);
        }
      }
      wo(m, `handleInteractionCapture`);
      function h(e) {
        l.current && u.current.set(e.type, !1);
      }
      wo(h, `handleInteractionBubble`);
      const g = wo(t => {
        if (t.target && !c.current) {
          const a = function () {
            n.removeEventListener(`click`, f.current);
            const e = p();
            d(), e || ms(Eo, s, m, { discrete: !0 });
          };
          if ((wo(a, `handleAndDispatchPointerDownOutsideEvent`), !o(t.target))) {
            n.removeEventListener(`click`, f.current), d(), (c.current = !1);
            return;
          }
          const m = { originalEvent: t };
          (l.current = !0),
            (i.current = r && t.button === 0),
            u.current.clear(),
            !r || t.button !== 0
              ? a()
              : (n.removeEventListener(`click`, f.current),
                (f.current = t => {
                  t.isTrusted
                    ? a()
                    : queueMicrotask(() => {
                        e && l.current && a();
                      });
                }),
                n.addEventListener(`click`, f.current, { once: !0 }));
        } else {
          n.removeEventListener(`click`, f.current), d();
        }
        c.current = !1;
      }, `handlePointerDown`);
      const _ = [`pointerup`, `mousedown`, `mouseup`, `touchstart`, `touchend`, `click`];
      for (const e of _) {
        n.addEventListener(e, m, !0), n.addEventListener(e, h);
      }
      const v = window.setTimeout(() => {
        t.delete(v), n.addEventListener(`pointerdown`, g);
      }, 0);
      return (
        t.add(v),
        () => {
          (e = !1), d();
          for (const e of t) {
            window.clearTimeout(e);
          }
          n.removeEventListener(`pointerdown`, g), n.removeEventListener(`click`, f.current);
          for (const e of _) {
            n.removeEventListener(e, m, !0), n.removeEventListener(e, h);
          }
        }
      );
    }, [n, s, r, i, a, o]),
    { onPointerDownCapture: wo(() => (c.current = !0), `onPointerDownCapture`) }
  );
}
wo(ds, `usePointerDownOutside`);
function fs(e, t = globalThis?.document) {
  const n = So(e);
  const r = d.useRef(!1);
  const i = d.useRef(null);
  return (
    d.useEffect(() => {
      const e = t.defaultView;
      let a;
      const o = wo(e => {
        e.target &&
          !r.current &&
          e.target !== i.current &&
          ms(es, n, { originalEvent: e }, { discrete: !1 });
      }, `handleFocus`);
      if ((t.addEventListener(`focusin`, o), !e)) {
        return () => {
          t.removeEventListener(`focusin`, o), (i.current = null);
        };
      }
      const s = wo(() => {
        a !== void 0 && (e.clearTimeout(a), (a = void 0)), (i.current = t.activeElement);
      }, `handleWindowBlur`);
      const c = wo(() => {
        a !== void 0 && e.clearTimeout(a),
          (a = e.setTimeout(() => {
            (i.current = null), (a = void 0);
          }, 0));
      }, `handleWindowFocus`);
      return (
        e.addEventListener(`blur`, s),
        e.addEventListener(`focus`, c),
        () => {
          t.removeEventListener(`focusin`, o),
            e.removeEventListener(`blur`, s),
            e.removeEventListener(`focus`, c),
            a !== void 0 && e.clearTimeout(a),
            (i.current = null);
        }
      );
    }, [t, n]),
    {
      onFocusCapture: wo(() => (r.current = !0), `onFocusCapture`),
      onBlurCapture: wo(() => (r.current = !1), `onBlurCapture`),
    }
  );
}
wo(fs, `useFocusOutside`);
function ps() {
  const e = new CustomEvent(To);
  document.dispatchEvent(e);
}
wo(ps, `dispatchUpdate`);
function ms(e, t, n, { discrete: r }) {
  const i = n.originalEvent.target;
  const a = new CustomEvent(e, { bubbles: !1, cancelable: !0, detail: n });
  t && i.addEventListener(e, t, { once: !0 }), r ? ui(i, a) : i.dispatchEvent(a);
}
wo(ms, `handleAndDispatchCustomEvent`);
var hs = Object.defineProperty;
var L = (e, t) => hs(e, `name`, { value: t, configurable: !0 });
var gs = `focusScope.autoFocusOnMount`;
var _s = `focusScope.autoFocusOnUnmount`;
var vs = { bubbles: !1, cancelable: !0 };
var ys = d.createContext(null);
ys.displayName = `ParentFocusScopeContext`;
var bs = d.forwardRef(
  L(function (e, t) {
    const {
      loop: n = !1,
      trapped: r = !1,
      branches: i,
      onMountAutoFocus: a,
      onUnmountAutoFocus: o,
      ...s
    } = e;
    const [c, l] = d.useState(null);
    const u = So(a);
    const f = So(o);
    const p = d.useRef(null);
    const m = fr(t, l);
    const h = d.useRef(i);
    d.useEffect(() => {
      h.current = i;
    });
    const g = d.useCallback(
      e => {
        if (!e) {
          return !1;
        }
        if (c?.contains(e)) {
          return !0;
        }
        const t = h.current;
        return t ? t.some(t => t.contains(e)) : !1;
      },
      [c],
    );
    const _ = d.useRef({
      paused: !1,
      pause() {
        this.paused = !0;
      },
      resume() {
        this.paused = !1;
      },
    }).current;
    const v = d.useContext(ys);
    const y = d.useRef({ isMounted: !1, pendingNestedMounts: new Set() }).current;
    d.useEffect(() => {
      if (!r) {
        return;
      }
      let e = !1;
      function t() {
        if (!e) {
          e = !0;
          try {
            ic(p.current, { select: !0 });
          } finally {
            e = !1;
          }
        }
      }
      L(t, `restoreFocus`);
      function n(e) {
        if (_.paused || !c) {
          return;
        }
        const n = e.target;
        g(n) ? (p.current = n) : t();
      }
      L(n, `handleFocusIn`);
      function i(e) {
        if (_.paused || !c) {
          return;
        }
        const n = e.relatedTarget;
        n !== null && (g(n) || t());
      }
      L(i, `handleFocusOut`);
      function a(e) {
        if (document.activeElement === document.body && !g(p.current)) {
          for (const t of e) {
            if (t.removedNodes.length > 0) {
              ic(c);
              return;
            }
          }
        }
      }
      L(a, `handleMutations`),
        document.addEventListener(`focusin`, n),
        document.addEventListener(`focusout`, i);
      const o = new MutationObserver(a);
      return (
        c && o.observe(c, { childList: !0, subtree: !0 }),
        () => {
          document.removeEventListener(`focusin`, n),
            document.removeEventListener(`focusout`, i),
            o.disconnect();
        }
      );
    }, [r, c, _.paused, g]),
      d.useEffect(() => {
        let e;
        function t(t) {
          const r = t ? t.focusedElementBeforeMount : document.activeElement;
          c && (e = n(c, r, !!t)), (y.isMounted = !0);
          for (const e of y.pendingNestedMounts) {
            e({ focusedElementBeforeMount: r });
          }
          y.pendingNestedMounts.clear();
        }
        L(t, `mount`);
        function n(e, t, n) {
          ac.add(_);
          const r = document.activeElement;
          const i = e.contains(t);
          const a = e.contains(r) ? t : r;
          if (!i) {
            const t = new CustomEvent(gs, vs);
            e.addEventListener(gs, u),
              e.dispatchEvent(t),
              t.defaultPrevented ||
                (Ts(cc(ec(e)), { select: !0 }),
                document.activeElement === r && !e.contains(r) && ic(e));
          }
          const o = e.ownerDocument;
          let s;
          if (n && !g(o.activeElement)) {
            ac.remove(_), _.pause();
            const e = L(() => {
              s?.(), _.resume(), ac.add(_);
            }, `activate`);
            const t = L(t => {
              g(t.relatedTarget) && e();
            }, `handleFocusOut`);
            const n = L(t => {
              g(t.target) && e();
            }, `handleFocusIn`);
            o.addEventListener(`focusout`, t, { capture: !0 }),
              o.addEventListener(`focusin`, n, { capture: !0 }),
              (s = L(() => {
                o.removeEventListener(`focusout`, t, { capture: !0 }),
                  o.removeEventListener(`focusin`, n, { capture: !0 }),
                  (s = void 0);
              }, `stopWaitingForFocus`));
          }
          return () => {
            s?.(), e.removeEventListener(gs, u);
            const t = CustomEvent;
            setTimeout(() => {
              const n = new t(_s, vs);
              e.addEventListener(_s, f),
                e.dispatchEvent(n),
                n.defaultPrevented || ic(a ?? o.body, { select: !0 }),
                e.removeEventListener(_s, f),
                ac.remove(_);
            }, 0);
          };
        }
        return (
          L(n, `mountFocusScope`),
          v && !v.isMounted ? v.pendingNestedMounts.add(t) : t(),
          () => {
            v?.pendingNestedMounts.delete(t), (y.isMounted = !1), e?.();
          }
        );
      }, [c, u, f, _, y, v, g]);
    const b = d.useCallback(
      e => {
        if ((!n && !r) || _.paused || e.nativeEvent.isComposing || e.keyCode === 229) {
          return;
        }
        const t = e.key === `Tab` && !e.altKey && !e.ctrlKey && !e.metaKey;
        const i = document.activeElement;
        if (t && i) {
          const t = e.currentTarget;
          const [r, a] = Es(t);
          r && a
            ? !e.shiftKey && i === a
              ? (e.preventDefault(), n && ic(r, { select: !0 }))
              : e.shiftKey && i === r && (e.preventDefault(), n && ic(a, { select: !0 }))
            : i === t && e.preventDefault();
        }
      },
      [n, r, _.paused],
    );
    return F.jsx(ys.Provider, {
      value: y,
      children: F.jsx(li.div, { tabIndex: -1, ...s, ref: m, onKeyDown: b }),
    });
  }, `FocusScope`),
);
var xs = d.createContext(null);
function Ss({ registry: e, children: t }) {
  return e ? F.jsx(xs.Provider, { value: e, children: t }) : t;
}
L(Ss, `FocusScopeBranchProvider`);
function Cs() {
  const [e, t] = d.useState([]);
  return {
    nodes: e,
    registry: d.useMemo(
      () => ({
        add: L(e => t(t => (t.includes(e) ? t : [...t, e])), `add`),
        remove: L(e => t(t => t.filter(t => t !== e)), `remove`),
      }),
      [],
    ),
  };
}
L(Cs, `useFocusScopeBranchRegistry`);
function ws(e) {
  const t = d.useContext(xs);
  d.useEffect(() => {
    if (e && t) {
      return (t.add(e), () => t.remove(e));
    }
  }, [e, t]);
}
L(ws, `useFocusScopeBranch`);
function Ts(e, { select: t = !1 } = {}) {
  const n = document.activeElement;
  for (const r of e) {
    if ((ic(r, { select: t }), document.activeElement !== n)) {
      return;
    }
  }
}
L(Ts, `focusFirst`);
function Es(e) {
  const t = ec(e);
  return [tc(t, e), tc(t.reverse(), e)];
}
L(Es, `getTabbableEdges`);
function ec(e) {
  const t = [];
  const n = e.ownerDocument.createTreeWalker(e, NodeFilter.SHOW_ELEMENT, {
    acceptNode: L(e => {
      const t = e.tagName === `INPUT` && e.type === `hidden`;
      return e.disabled || e.hidden || t
        ? NodeFilter.FILTER_SKIP
        : e.tabIndex >= 0
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP;
    }, `acceptNode`),
  });
  for (; n.nextNode(); ) {
    t.push(n.currentNode);
  }
  return t;
}
L(ec, `getTabbableCandidates`);
function tc(e, t) {
  const n = typeof t.checkVisibility == `function` && t.checkVisibility({ checkVisibilityCSS: !0 });
  for (const r of e) {
    if (!(n ? !r.checkVisibility({ checkVisibilityCSS: !0 }) : nc(r, { upTo: t }))) {
      return r;
    }
  }
}
L(tc, `findVisible`);
function nc(e, { upTo: t }) {
  if (getComputedStyle(e).visibility === `hidden`) {
    return !0;
  }
  for (; e; ) {
    if (t !== void 0 && e === t) {
      return !1;
    }
    if (getComputedStyle(e).display === `none`) {
      return !0;
    }
    e = e.parentElement;
  }
  return !1;
}
L(nc, `isHidden`);
function rc(e) {
  return e.tagName === `INPUT` && typeof e.select == `function`;
}
L(rc, `isSelectableInput`);
function ic(e, { select: t = !1 } = {}) {
  if (e && e.focus) {
    const n = (e.ownerDocument ?? document).activeElement;
    e.focus({ preventScroll: !0 }), e !== n && rc(e) && t && e.select();
  }
}
L(ic, `focus`);
var ac = oc();
function oc() {
  let e = [];
  return {
    add(t) {
      const n = e[0];
      t !== n && n?.pause(), (e = sc(e, t)), e.unshift(t);
    },
    remove(t) {
      (e = sc(e, t)), e[0]?.resume();
    },
  };
}
L(oc, `createFocusScopesStack`);
function sc(e, t) {
  const n = [...e];
  const r = n.indexOf(t);
  return (r !== -1 && n.splice(r, 1), n);
}
L(sc, `arrayRemove`);
function cc(e) {
  return e.filter(e => e.tagName !== `A`);
}
L(cc, `removeLinks`);
var lc = Object.defineProperty;
var uc = (e, t) => lc(e, `name`, { value: t, configurable: !0 });
var dc = d.createContext(null);
var fc = d.forwardRef(
  uc(function (e, t) {
    const { container: n, ...r } = e;
    const i = d.useContext(dc);
    const a = d.useContext(pc);
    const o = d.useRef(null);
    const s = fr(
      t,
      d.useCallback(
        e => {
          o.current?.(), (o.current = e && a ? a.register(e) : null);
        },
        [a],
      ),
    );
    if (!xc()) {
      return null;
    }
    const c = n || i || globalThis?.document?.body || null;
    return c ? Tn.createPortal(F.jsx(li.div, { ...r, ref: s }), c) : null;
  }, `Portal`),
);
var pc = d.createContext(null);
function mc({ registry: e, children: t }) {
  return F.jsx(pc.Provider, { value: e, children: t });
}
uc(mc, `PortalRegistryProvider`);
function hc() {
  const e = d.useContext(pc);
  const [t] = d.useState(() => {
    const t = new Set();
    const n = new Set();
    return {
      elements: t,
      register(r) {
        t.add(r);
        for (const e of n) {
          gc(e, r);
        }
        const i = e?.register(r);
        return () => {
          t.delete(r);
          for (const { cleanups: e } of n) {
            e.get(r)?.(), e.delete(r);
          }
          i?.();
        };
      },
      subscribe(e) {
        const r = { listener: e, cleanups: new Map() };
        n.add(r);
        for (const e of t) {
          gc(r, e);
        }
        return () => {
          n.delete(r);
        };
      },
    };
  });
  return t;
}
uc(hc, `usePortalRegistry`);
function gc(e, t) {
  const n = e.listener(t);
  n && e.cleanups.set(t, n);
}
uc(gc, `notifySubscription`);
var _c = d.useSyncExternalStore;
function vc() {
  return () => {};
}
uc(vc, `subscribe`);
function yc() {
  return _c(
    vc,
    () => !0,
    () => !1,
  );
}
uc(yc, `useIsHydratedModern`);
function bc() {
  const [e, t] = d.useState(!1);
  return (gi(() => t(!0), []), e);
}
uc(bc, `useIsHydratedLegacy`);
var xc = typeof _c == `function` ? yc : bc;
var Sc = Object.defineProperty;
var Cc = (e, t) => Sc(e, `name`, { value: t, configurable: !0 });
var wc = 0;
var Tc = null;
Cc(function (e) {
  return (Ec(), e.children);
}, `FocusGuards`);
function Ec() {
  d.useEffect(() => {
    Tc ||= { start: el(), end: el() };
    const { start: e, end: t } = Tc;
    return (
      document.body.firstElementChild !== e && document.body.insertAdjacentElement(`afterbegin`, e),
      document.body.lastElementChild !== t && document.body.insertAdjacentElement(`beforeend`, t),
      wc++,
      () => {
        wc === 1 && (Tc?.start.remove(), Tc?.end.remove(), (Tc = null)), (wc = Math.max(0, wc - 1));
      }
    );
  }, []);
}
Cc(Ec, `useFocusGuards`);
function el() {
  const e = document.createElement(`span`);
  return (
    e.setAttribute(`data-radix-focus-guard`, ``),
    (e.tabIndex = 0),
    (e.style.outline = `none`),
    (e.style.opacity = `0`),
    (e.style.position = `fixed`),
    (e.style.pointerEvents = `none`),
    e
  );
}
Cc(el, `createFocusGuard`);
var tl = function () {
  return (tl =
    Object.assign ||
    function (e) {
      for (var t, n = 1, r = arguments.length; n < r; n++) {
        for (var i in (t = arguments[n])) {
          Object.prototype.hasOwnProperty.call(t, i) && (e[i] = t[i]);
        }
      }
      return e;
    }).apply(this, arguments);
};
function nl(e, t) {
  var n = {};
  for (var r in e) {
    Object.prototype.hasOwnProperty.call(e, r) && t.indexOf(r) < 0 && (n[r] = e[r]);
  }
  if (e != null && typeof Object.getOwnPropertySymbols == `function`) {
    for (var i = 0, r = Object.getOwnPropertySymbols(e); i < r.length; i++) {
      t.indexOf(r[i]) < 0 &&
        Object.prototype.propertyIsEnumerable.call(e, r[i]) &&
        (n[r[i]] = e[r[i]]);
    }
  }
  return n;
}
function rl(e, t, n) {
  if (n || arguments.length === 2) {
    for (var r = 0, i = t.length, a; r < i; r++) {
      (a || !(r in t)) && ((a ||= Array.prototype.slice.call(t, 0, r)), (a[r] = t[r]));
    }
  }
  return e.concat(a || Array.prototype.slice.call(t));
}
var il = `right-scroll-bar-position`;
var al = `width-before-scroll-bar`;
var ol = `with-scroll-bars-hidden`;
var sl = `--removed-body-scroll-bar-size`;
function cl(e, t) {
  return (typeof e == `function` ? e(t) : e && (e.current = t), e);
}
function ll(e, t) {
  var n = f.useState(function () {
    return {
      value: e,
      callback: t,
      facade: {
        get current() {
          return n.value;
        },
        set current(e) {
          var t = n.value;
          t !== e && ((n.value = e), n.callback(e, t));
        },
      },
    };
  })[0];
  return ((n.callback = t), n.facade);
}
var ul = typeof window < `u` ? f.useLayoutEffect : f.useEffect;
var dl = new WeakMap();
function fl(e, t) {
  var n = ll(t || null, function (t) {
    return e.forEach(function (e) {
      return cl(e, t);
    });
  });
  return (
    ul(
      function () {
        var t = dl.get(n);
        if (t) {
          var r = new Set(t);
          var i = new Set(e);
          var a = n.current;
          r.forEach(function (e) {
            i.has(e) || cl(e, null);
          }),
            i.forEach(function (e) {
              r.has(e) || cl(e, a);
            });
        }
        dl.set(n, e);
      },
      [e],
    ),
    n
  );
}
function pl(e) {
  return e;
}
function ml(e, t) {
  t === void 0 && (t = pl);
  var n = [];
  var r = !1;
  return {
    read: function () {
      if (r) {
        throw Error(
          'Sidecar: could not `read` from an `assigned` medium. `read` could be used only with `useMedium`.',
        );
      }
      return n.length ? n[n.length - 1] : e;
    },
    useMedium: function (e) {
      var i = t(e, r);
      return (
        n.push(i),
        function () {
          n = n.filter(function (e) {
            return e !== i;
          });
        }
      );
    },
    assignSyncMedium: function (e) {
      for (r = !0; n.length; ) {
        var t = n;
        (n = []), t.forEach(e);
      }
      n = {
        push: function (t) {
          return e(t);
        },
        filter: function () {
          return n;
        },
      };
    },
    assignMedium: function (e) {
      r = !0;
      var t = [];
      if (n.length) {
        var i = n;
        (n = []), i.forEach(e), (t = n);
      }
      var a = function () {
        var n = t;
        (t = []), n.forEach(e);
      };
      var o = function () {
        return Promise.resolve().then(a);
      };
      o(),
        (n = {
          push: function (e) {
            t.push(e), o();
          },
          filter: function (e) {
            return ((t = t.filter(e)), n);
          },
        });
    },
  };
}
var hl = function (e) {
  var t = e.sideCar;
  var n = nl(e, [`sideCar`]);
  if (!t) {
    throw Error('Sidecar: please provide `sideCar` property to import the right car');
  }
  var r = t.read();
  if (!r) {
    throw Error(`Sidecar medium not found`);
  }
  return f.createElement(r, tl({}, n));
};
hl.isSideCarExport = !0;
var gl = (function (e) {
  e === void 0 && (e = {});
  var t = ml(null);
  return ((t.options = tl({ async: !0, ssr: !1 }, e)), t);
})();
var _l = function () {};
var vl = f.forwardRef(function (e, t) {
  var n = f.useRef(null);
  var r = f.useState({ onScrollCapture: _l, onWheelCapture: _l, onTouchMoveCapture: _l });
  var i = r[0];
  var a = r[1];
  var o = e.forwardProps;
  var s = e.children;
  var c = e.className;
  var l = e.removeScrollBar;
  var u = e.enabled;
  var d = e.shards;
  var p = e.sideCar;
  var m = e.noRelative;
  var h = e.noIsolation;
  var g = e.inert;
  var _ = e.allowPinchZoom;
  var v = e.as;
  var y = v === void 0 ? `div` : v;
  var b = e.gapMode;
  var x = nl(e, [
    `forwardProps`,
    `children`,
    `className`,
    `removeScrollBar`,
    `enabled`,
    `shards`,
    `sideCar`,
    `noRelative`,
    `noIsolation`,
    `inert`,
    `allowPinchZoom`,
    `as`,
    `gapMode`,
  ]);
  var S = p;
  var C = fl([n, t]);
  var w = tl(tl({}, x), i);
  return f.createElement(
    f.Fragment,
    null,
    u &&
      f.createElement(S, {
        sideCar: gl,
        removeScrollBar: l,
        shards: d,
        noRelative: m,
        noIsolation: h,
        inert: g,
        setCallbacks: a,
        allowPinchZoom: !!_,
        lockRef: n,
        gapMode: b,
      }),
    o
      ? f.cloneElement(f.Children.only(s), tl(tl({}, w), { ref: C }))
      : f.createElement(y, tl({}, w, { className: c, ref: C }), s),
  );
});
(vl.defaultProps = { enabled: !0, removeScrollBar: !0, inert: !1 }),
  (vl.classNames = { fullWidth: al, zeroRight: il });
var yl = function () {
  if (typeof __webpack_nonce__ < `u`) {
    return __webpack_nonce__;
  }
};
function bl() {
  if (!document) {
    return null;
  }
  var e = document.createElement(`style`);
  e.type = `text/css`;
  var t = yl();
  return (t && e.setAttribute(`nonce`, t), e);
}
var xl = function () {
  var e = 0;
  var t = null;
  return {
    add: function (n) {
      e == 0 &&
        (t = bl()) &&
        ((function (e, t) {
          e.styleSheet ? (e.styleSheet.cssText = t) : e.appendChild(document.createTextNode(t));
        })(t, n),
        (function (e) {
          (document.head || document.getElementsByTagName(`head`)[0]).appendChild(e);
        })(t)),
        e++;
    },
    remove: function () {
      !--e && t && (t.parentNode && t.parentNode.removeChild(t), (t = null));
    },
  };
};
var Sl = function () {
  var e = xl();
  return function (t, n) {
    f.useEffect(
      function () {
        return (
          e.add(t),
          function () {
            e.remove();
          }
        );
      },
      [t && n],
    );
  };
};
var Cl = function () {
  var e = Sl();
  return function (t) {
    return (e(t.styles, t.dynamic), null);
  };
};
var wl = { left: 0, top: 0, right: 0, gap: 0 };
var Tl = function (e) {
  return parseInt(e || ``, 10) || 0;
};
var El = function (e) {
  var t = window.getComputedStyle(document.body);
  var n = t[e === `padding` ? `paddingLeft` : `marginLeft`];
  var r = t[e === `padding` ? `paddingTop` : `marginTop`];
  var i = t[e === `padding` ? `paddingRight` : `marginRight`];
  return [Tl(n), Tl(r), Tl(i)];
};
var eu = function (e) {
  if ((e === void 0 && (e = `margin`), typeof window > `u`)) {
    return wl;
  }
  var t = El(e);
  var n = document.documentElement.clientWidth;
  var r = window.innerWidth;
  return { left: t[0], top: t[1], right: t[2], gap: Math.max(0, r - n + t[2] - t[0]) };
};
var tu = Cl();
var nu = `data-scroll-locked`;
var ru = function (e, t, n, r) {
  var i = e.left;
  var a = e.top;
  var o = e.right;
  var s = e.gap;
  return (
    n === void 0 && (n = `margin`),
    `
  .${ol} {
   overflow: hidden ${r};
   padding-right: ${s}px ${r};
  }
  body[${nu}] {
    overflow: hidden ${r};
    overscroll-behavior: contain;
    ${[
      t && `position: relative ${r};`,
      n === `margin` &&
        `
    padding-left: ${i}px;
    padding-top: ${a}px;
    padding-right: ${o}px;
    margin-left:0;
    margin-top:0;
    margin-right: ${s}px ${r};
    `,
      n === `padding` && `padding-right: ${s}px ${r};`,
    ]
      .filter(Boolean)
      .join(``)}
  }
  
  .${il} {
    right: ${s}px ${r};
  }
  
  .${al} {
    margin-right: ${s}px ${r};
  }
  
  .${il} .${il} {
    right: 0 ${r};
  }
  
  .${al} .${al} {
    margin-right: 0 ${r};
  }
  
  body[${nu}] {
    ${sl}: ${s}px;
  }
`
  );
};
var iu = function () {
  var e = parseInt(document.body.getAttribute(`data-scroll-locked`) || `0`, 10);
  return isFinite(e) ? e : 0;
};
var R = function () {
  f.useEffect(function () {
    return (
      document.body.setAttribute(nu, (iu() + 1).toString()),
      function () {
        var e = iu() - 1;
        e <= 0 ? document.body.removeAttribute(nu) : document.body.setAttribute(nu, e.toString());
      }
    );
  }, []);
};
var au = function (e) {
  var t = e.noRelative;
  var n = e.noImportant;
  var r = e.gapMode;
  var i = r === void 0 ? `margin` : r;
  R();
  var a = f.useMemo(
    function () {
      return eu(i);
    },
    [i],
  );
  return f.createElement(tu, { styles: ru(a, !t, i, n ? `` : `!important`) });
};
var ou = !1;
if (typeof window < `u`) {
  try {
    var su = Object.defineProperty({}, 'passive', {
      get: function () {
        return ((ou = !0), !0);
      },
    });
    window.addEventListener(`test`, su, su), window.removeEventListener(`test`, su, su);
  } catch {
    ou = !1;
  }
}
var cu = ou ? { passive: !1 } : !1;
var lu = function (e) {
  return e.tagName === `TEXTAREA`;
};
var uu = function (e, t) {
  if (!(e instanceof Element)) {
    return !1;
  }
  var n = window.getComputedStyle(e);
  return n[t] !== `hidden` && !(n.overflowY === n.overflowX && !lu(e) && n[t] === `visible`);
};
var du = function (e) {
  return uu(e, `overflowY`);
};
var fu = function (e) {
  return uu(e, `overflowX`);
};
var pu = function (e, t) {
  var n = t.ownerDocument;
  var r = t;
  do {
    if ((typeof ShadowRoot < `u` && r instanceof ShadowRoot && (r = r.host), gu(e, r))) {
      var i = _u(e, r);
      if (i[1] > i[2]) {
        return !0;
      }
    }
    r = r.parentNode;
  } while (r && r !== n.body);
  return !1;
};
var mu = function (e) {
  return [e.scrollTop, e.scrollHeight, e.clientHeight];
};
var hu = function (e) {
  return [e.scrollLeft, e.scrollWidth, e.clientWidth];
};
var gu = function (e, t) {
  return e === `v` ? du(t) : fu(t);
};
var _u = function (e, t) {
  return e === `v` ? mu(t) : hu(t);
};
var vu = function (e, t) {
  return e === `h` && t === `rtl` ? -1 : 1;
};
var yu = function (e, t, n, r, i) {
  var a = vu(e, window.getComputedStyle(t).direction);
  var o = a * r;
  var s = n.target;
  var c = t.contains(s);
  var l = !1;
  var u = o > 0;
  var d = 0;
  var f = 0;
  do {
    if (!s) {
      break;
    }
    var p = _u(e, s);
    var m = p[0];
    var h = p[1] - p[2] - a * m;
    (m || h) && gu(e, s) && ((d += h), (f += m));
    var g = s.parentNode;
    s = g && g.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? g.host : g;
  } while ((!c && s !== document.body) || (c && (t.contains(s) || t === s)));
  return (
    ((u && ((i && Math.abs(d) < 1) || (!i && o > d))) ||
      (!u && ((i && Math.abs(f) < 1) || (!i && -o > f)))) &&
      (l = !0),
    l
  );
};
var bu = function (e) {
  return `changedTouches` in e
    ? [e.changedTouches[0].clientX, e.changedTouches[0].clientY]
    : [0, 0];
};
var xu = function (e) {
  return [e.deltaX, e.deltaY];
};
var Su = function (e) {
  return e && `current` in e ? e.current : e;
};
var Cu = function (e, t) {
  return e[0] === t[0] && e[1] === t[1];
};
var wu = function (e) {
  return `
  .block-interactivity-${e} {pointer-events: none;}
  .allow-interactivity-${e} {pointer-events: all;}
`;
};
var Tu = 0;
var Eu = [];
var ed = (function (e, t) {
  return (e.useMedium(t), hl);
})(gl, function (e) {
  var t = f.useRef([]);
  var n = f.useRef([0, 0]);
  var r = f.useRef();
  var i = f.useState(Tu++)[0];
  var a = f.useState(Cl)[0];
  var o = f.useRef(e);
  f.useEffect(
    function () {
      o.current = e;
    },
    [e],
  ),
    f.useEffect(
      function () {
        if (e.inert) {
          document.body.classList.add(`block-interactivity-${i}`);
          var t = rl([e.lockRef.current], (e.shards || []).map(Su), !0).filter(Boolean);
          return (
            t.forEach(function (e) {
              return e.classList.add(`allow-interactivity-${i}`);
            }),
            function () {
              document.body.classList.remove(`block-interactivity-${i}`),
                t.forEach(function (e) {
                  return e.classList.remove(`allow-interactivity-${i}`);
                });
            }
          );
        }
      },
      [e.inert, e.lockRef.current, e.shards],
    );
  var s = f.useCallback(function (e, t) {
    if ((`touches` in e && e.touches.length === 2) || (e.type === `wheel` && e.ctrlKey)) {
      return !o.current.allowPinchZoom;
    }
    var i = bu(e);
    var a = n.current;
    var s = `deltaX` in e ? e.deltaX : a[0] - i[0];
    var c = `deltaY` in e ? e.deltaY : a[1] - i[1];
    var l;
    var u = e.target;
    var d = Math.abs(s) > Math.abs(c) ? `h` : `v`;
    if (`touches` in e && d === `h` && u.type === `range`) {
      return !1;
    }
    var f = window.getSelection();
    var p = f && f.anchorNode;
    if (p && (p === u || p.contains(u))) {
      return !1;
    }
    var m = pu(d, u);
    if (!m) {
      return !0;
    }
    if ((m ? (l = d) : ((l = d === `v` ? `h` : `v`), (m = pu(d, u))), !m)) {
      return !1;
    }
    if ((!r.current && `changedTouches` in e && (s || c) && (r.current = l), !l)) {
      return !0;
    }
    var h = r.current || l;
    return yu(h, t, e, h === `h` ? s : c, !0);
  }, []);
  var c = f.useCallback(function (e) {
    var n = e;
    if (Eu.length && Eu[Eu.length - 1] === a) {
      var r = `deltaY` in n ? xu(n) : bu(n);
      var i = t.current.filter(function (e) {
        return (
          e.name === n.type &&
          (e.target === n.target || n.target === e.shadowParent) &&
          Cu(e.delta, r)
        );
      })[0];
      if (i && i.should) {
        n.cancelable && n.preventDefault();
      } else if (!i) {
        var c = (o.current.shards || [])
          .map(Su)
          .filter(Boolean)
          .filter(function (e) {
            return e.contains(n.target);
          });
        (c.length > 0 ? s(n, c[0]) : !o.current.noIsolation) && n.cancelable && n.preventDefault();
      }
    }
  }, []);
  var l = f.useCallback(function (e, n, r, i) {
    var a = {
      name: e,
      delta: n,
      target: r,
      should: i,
      shadowParent: (function (e) {
        for (var t = null; e !== null; ) {
          e instanceof ShadowRoot && ((t = e.host), (e = e.host)), (e = e.parentNode);
        }
        return t;
      })(r),
    };
    t.current.push(a),
      setTimeout(function () {
        t.current = t.current.filter(function (e) {
          return e !== a;
        });
      }, 1);
  }, []);
  var u = f.useCallback(function (e) {
    (n.current = bu(e)), (r.current = void 0);
  }, []);
  var d = f.useCallback(function (t) {
    l(t.type, xu(t), t.target, s(t, e.lockRef.current));
  }, []);
  var p = f.useCallback(function (t) {
    l(t.type, bu(t), t.target, s(t, e.lockRef.current));
  }, []);
  f.useEffect(function () {
    return (
      Eu.push(a),
      e.setCallbacks({ onScrollCapture: d, onWheelCapture: d, onTouchMoveCapture: p }),
      document.addEventListener(`wheel`, c, cu),
      document.addEventListener(`touchmove`, c, cu),
      document.addEventListener(`touchstart`, u, cu),
      function () {
        (Eu = Eu.filter(function (e) {
          return e !== a;
        })),
          document.removeEventListener(`wheel`, c, cu),
          document.removeEventListener(`touchmove`, c, cu),
          document.removeEventListener(`touchstart`, u, cu);
      }
    );
  }, []);
  var m = e.removeScrollBar;
  var h = e.inert;
  return f.createElement(
    f.Fragment,
    null,
    h ? f.createElement(a, { styles: wu(i) }) : null,
    m ? f.createElement(au, { noRelative: e.noRelative, gapMode: e.gapMode }) : null,
  );
});
var td = f.forwardRef(function (e, t) {
  return f.createElement(vl, tl({}, e, { ref: t, sideCar: ed }));
});
td.classNames = vl.classNames;
var nd = Object.defineProperty;
var z = (e, t) => nd(e, `name`, { value: t, configurable: !0 });
var rd = new WeakMap();
var id = new WeakMap();
var ad = 0;
var od = new Map();
var sd = new Set([`link`, `meta`, `noscript`, `script`, `style`, `template`]);
var cd = `[aria-live], [data-radix-aria-hidden-exclude]`;
var ld = `radix-aria-hidden-exclude-mount`;
var ud = `radix-aria-hidden-exclude-unmount`;
z(function (e) {
  nf(e, new Event(ld, { bubbles: !0, composed: !0 }));
}, `notifyExcludedElementMounted`),
  z(function (e) {
    nf(e, new Event(ud, { bubbles: !0, composed: !0 }));
  }, `notifyExcludedElementUnmounting`);
var dd;
function fd() {
  const e = z((e, t) => Object.getOwnPropertyDescriptor(e, t).get, `getNativeGetter`);
  return {
    nodeType: e(Node.prototype, `nodeType`),
    parentNode: e(Node.prototype, `parentNode`),
    parentElement: e(Node.prototype, `parentElement`),
    isConnected: e(Node.prototype, `isConnected`),
    contains: Node.prototype.contains,
    localName: e(Element.prototype, `localName`),
    firstElementChild: e(Element.prototype, `firstElementChild`),
    nextElementSibling: e(Element.prototype, `nextElementSibling`),
    getAttribute: Element.prototype.getAttribute,
    setAttribute: Element.prototype.setAttribute,
    removeAttribute: Element.prototype.removeAttribute,
    querySelectorAll: Element.prototype.querySelectorAll,
    getElementsByTagName: Element.prototype.getElementsByTagName,
    addEventListener: EventTarget.prototype.addEventListener,
    removeEventListener: EventTarget.prototype.removeEventListener,
    dispatchEvent: EventTarget.prototype.dispatchEvent,
  };
}
z(fd, `getNativeDomMembers`);
function pd() {
  return (dd ??= fd());
}
z(pd, `getNativeDom`);
function md(e) {
  return pd().nodeType.call(e) === Node.ELEMENT_NODE;
}
z(md, `isElement`);
function hd(e) {
  return pd().parentNode.call(e);
}
z(hd, `getParentNode`);
function gd(e) {
  return pd().parentElement.call(e);
}
z(gd, `getParentElement`);
function _d(e) {
  return pd().isConnected.call(e);
}
z(_d, `isConnected`);
function vd(e, t) {
  return pd().contains.call(e, t);
}
z(vd, `contains`);
function yd(e) {
  return pd().localName.call(e);
}
z(yd, `getLocalName`);
function bd(e) {
  return md(e) ? pd().firstElementChild.call(e) : e.firstElementChild;
}
z(bd, `getFirstElementChild`);
function xd(e) {
  return pd().nextElementSibling.call(e);
}
z(xd, `getNextElementSibling`);
function Sd(e, t) {
  return pd().getAttribute.call(e, t);
}
z(Sd, `getAttribute`);
function Cd(e, t, n) {
  pd().setAttribute.call(e, t, n);
}
z(Cd, `setAttribute`);
function wd(e, t) {
  pd().removeAttribute.call(e, t);
}
z(wd, `removeAttribute`);
function Td(e, t) {
  return md(e) ? pd().querySelectorAll.call(e, t) : e.querySelectorAll(t);
}
z(Td, `querySelectorAll`);
function Ed(e) {
  const t = [];
  const n = z(e => {
    `assignedNodes` in e &&
      typeof e.assignedNodes == `function` &&
      e.assignedNodes().length > 0 &&
      t.push(e);
  }, `addIfRendering`);
  md(e) && yd(e) === `slot` && n(e);
  for (let t = bd(e); t !== null; t = xd(t)) {
    yd(t) === `slot` && n(t);
    for (const e of pd().getElementsByTagName.call(t, `slot`)) {
      n(e);
    }
  }
  return t;
}
z(Ed, `getRenderingSlots`);
function ef(e, t, n) {
  pd().addEventListener.call(e, t, n);
}
z(ef, `addEventListener`);
function tf(e, t, n) {
  pd().removeEventListener.call(e, t, n);
}
z(tf, `removeEventListener`);
function nf(e, t) {
  pd().dispatchEvent.call(e, t);
}
z(nf, `dispatchEvent`);
function rf(e) {
  const t = hd(e);
  return t
    ? pd().nodeType.call(t) === Node.DOCUMENT_FRAGMENT_NODE
      ? t.host
        ? t
        : null
      : rf(t)
    : null;
}
z(rf, `getContainingShadowRoot`);
function af(e) {
  return rf(e)?.host ?? null;
}
z(af, `unwrapHost`);
function of(e) {
  return e.composedPath()[0] ?? e.target;
}
z(of, `getEventTarget`);
function sf(e) {
  const t = hd(e);
  return t && pd().nodeType.call(t) === Node.DOCUMENT_FRAGMENT_NODE ? (t.host ?? null) : gd(e);
}
z(sf, `getComposedParentElement`);
function cf(e, t) {
  if (vd(e, t)) {
    return t;
  }
  const n = af(t);
  return n && vd(e, n) ? n : null;
}
z(cf, `getCorrectedTarget`);
function lf(e, t) {
  const n = new Map();
  for (const r of t) {
    const t = cf(e, r);
    t && n.set(r, t);
  }
  return n;
}
z(lf, `correctTargets`);
function uf(e, t, n, r) {
  const i = lf(t, e);
  const a = od.get(n) ?? new WeakMap();
  od.set(n, a);
  const o = new Set();
  const s = new WeakSet();
  const c = new Map(i);
  for (const e of Td(t, cd)) {
    c.set(e, e);
  }
  const l = new Set();
  for (const [e, t] of i) {
    if (t === e) {
      continue;
    }
    s.add(t);
    const n = rf(e);
    n && !_(t) && (l.add(n), m(n));
  }
  let u = new Set();
  let d = new Set();
  let f = !1;
  p(t, c.values());
  for (const e of l) {
    h(e);
  }
  return (
    ad++,
    ef(t, ld, x),
    ef(t, ud, S),
    Object.assign(
      z(() => {
        (f = !0), tf(t, ld, x), tf(t, ud, S);
        for (const e of o) {
          y(e);
        }
        --ad || ((rd = new WeakMap()), (id = new WeakMap()), od.clear());
      }, `undo`),
      {
        keep(e) {
          return (f || C(e), () => w(e));
        },
      },
    )
  );
  function p(e, t) {
    (u = new Set()), (d = new Set(c.keys()));
    for (const e of t) {
      E(e);
    }
    D(e), u.clear(), d.clear();
  }
  function m(e) {
    s.add(e.host);
    for (const t of Td(e, cd)) {
      c.has(t) || c.set(t, e.host);
    }
  }
  function h(e) {
    const t = Ed(e);
    for (const n of c.keys()) {
      vd(e, n) && t.push(n);
    }
    p(e, t);
  }
  function g(e, t) {
    return e !== null && vd(e, t) && Ed(t).length > 0;
  }
  function _(e) {
    for (const t of c.keys()) {
      if (vd(t, e)) {
        return !0;
      }
    }
    return !1;
  }
  function v(e) {
    const t = Sd(e, r);
    const i = r === `inert` ? t !== null : t !== null && t !== `false`;
    const s = (rd.get(e) || 0) + 1;
    const c = (a.get(e) || 0) + 1;
    rd.set(e, s),
      a.set(e, c),
      o.add(e),
      s === 1 && i && id.set(e, !0),
      c === 1 && Cd(e, n, `true`),
      i || Cd(e, r, `true`);
  }
  function y(e) {
    const t = rd.get(e) - 1;
    const i = a.get(e) - 1;
    rd.set(e, t),
      a.set(e, i),
      o.delete(e),
      t || (id.has(e) || wd(e, r), id.delete(e)),
      i || wd(e, n);
  }
  function b(e) {
    for (const [t, n] of c) {
      if (vd(e, t) || (n !== t && vd(e, n))) {
        return !0;
      }
    }
    return !1;
  }
  function x(e) {
    C(of(e));
  }
  function S(e) {
    w(of(e));
  }
  function C(e) {
    if (c.has(e)) {
      return;
    }
    const n = cf(t, e);
    if (!n) {
      return;
    }
    let r = null;
    let i = !1;
    let a = e;
    for (; a; ) {
      if (o.has(a)) {
        r = a;
        break;
      }
      s.has(a) && (i = !0), (a = T(a));
    }
    if ((!r && !i) || (c.set(e, n), n !== e && s.add(n), !r)) {
      return;
    }
    if ((y(r), vd(r, e))) {
      const t = rf(r) !== null;
      p(r, [e, ...(t ? Ed(r) : [])]);
      return;
    }
    const l = rf(e);
    l && m(l), p(r, [n]), l && h(l);
  }
  function w(e) {
    const t = c.get(e);
    if (!t) {
      return;
    }
    const n = [];
    let r = T(e);
    for (; r; ) {
      n.push(r), (r = T(r));
    }
    const i = t === e ? null : rf(e);
    queueMicrotask(() => {
      if (f || _d(e)) {
        return;
      }
      c.delete(e);
      for (const [e, t] of c) {
        t !== e && !_d(e) && c.delete(e);
      }
      let r = null;
      for (const e of n) {
        if (_d(e)) {
          if (b(e) || _(e)) {
            break;
          }
          s.has(e) && !g(i, e) && (r = e);
        }
      }
      if (!r) {
        return;
      }
      const a = i !== null && vd(r, t);
      for (const e of o) {
        (vd(r, e) || (a && vd(i, e))) && y(e);
      }
      v(r);
    });
  }
  function T(e) {
    return hd(e) === t ? null : sf(e);
  }
  function E(e) {
    e && !u.has(e) && (u.add(e), E(hd(e)));
  }
  function D(e) {
    if (e && !d.has(e)) {
      s.add(e);
      for (let t = bd(e); t !== null; t = xd(t)) {
        if (!sd.has(yd(t))) {
          if (u.has(t)) {
            D(t);
          } else {
            try {
              v(t);
            } catch {}
          }
        }
      }
    }
  }
}
z(uf, `applyAttributeToOthers`);
function df(e, t, n = `data-aria-hidden`) {
  return uf(e, t, n, `aria-hidden`);
}
z(df, `hideOthers`);
function ff(e, t, n = `data-inert-ed`) {
  return uf(e, t, n, `inert`);
}
z(ff, `inertOthers`);
function pf() {
  return typeof HTMLElement < `u` && HTMLElement.prototype.hasOwnProperty(`inert`);
}
z(pf, `supportsInert`),
  z(function (e, t, n = `data-suppressed`) {
    return (pf() ? ff : df)(e, t, n);
  }, `suppressOthers`);
var mf = Object.defineProperty;
var hf = (e, t) => mf(e, `name`, { value: t, configurable: !0 });
var gf = `Dialog`;
var [_f, vf] = mi(gf);
var [yf, bf] = _f(gf);
var xf = hf(e => {
  const {
    __scopeDialog: t,
    children: n,
    open: r,
    defaultOpen: i,
    onOpenChange: a,
    modal: o = !0,
  } = e;
  const s = d.useRef(null);
  const c = d.useRef(null);
  const { nodes: l, registry: u } = Cs();
  const [f, p] = ya({ prop: r, defaultProp: i ?? !1, onChange: a, caller: gf });
  const m = po();
  const h = po();
  const [g, _] = d.useState(m);
  const [v, y] = d.useState(h);
  const [b, x] = d.useState(() => new Set());
  const [S, C] = d.useState(0);
  return F.jsx(yf, {
    scope: t,
    triggerRef: s,
    contentRef: c,
    contentId: v || h,
    setContentId: y,
    titleId: g || m,
    setTitleId: _,
    descriptionIds: b,
    setDescriptionIds: x,
    titlePresent: S > 0,
    descriptionPresent: b.size > 0,
    setTitleCount: C,
    open: f,
    onOpenChange: p,
    onOpenToggle: d.useCallback(() => p(e => !e), [p]),
    modal: o,
    branchNodes: l,
    branchRegistry: u,
    children: n,
  });
}, `Dialog`);
var Sf = `DialogPortal`;
var [Cf, wf] = _f(Sf, { forceMount: void 0 });
var Tf = hf(e => {
  const { __scopeDialog: t, forceMount: n, children: r, container: i } = e;
  const a = bf(Sf, t);
  return F.jsx(Cf, {
    scope: t,
    forceMount: n,
    children: d.Children.map(r, e =>
      F.jsx(Ea, {
        present: n || a.open,
        children: F.jsx(fc, { asChild: !0, container: i, children: e }),
      }),
    ),
  });
}, `DialogPortal`);
var Ef = `DialogOverlay`;
var ep = d.forwardRef(
  hf(function (e, t) {
    const n = wf(Ef, e.__scopeDialog);
    const { forceMount: r = n.forceMount, ...i } = e;
    const a = bf(Ef, e.__scopeDialog);
    return a.modal
      ? F.jsx(Ea, { present: r || a.open, children: F.jsx(np, { ...i, ref: t }) })
      : null;
  }, `DialogOverlay`),
);
var tp = wr(`DialogOverlay.RemoveScroll`);
var np = d.forwardRef(
  hf(function (e, t) {
    const { __scopeDialog: n, ...r } = e;
    const i = bf(Ef, n);
    const a = fr(t, ls());
    return F.jsx(td, {
      as: tp,
      allowPinchZoom: !0,
      shards: d.useMemo(
        () => [i.contentRef, ...i.branchNodes.map(e => ({ current: e }))],
        [i.contentRef, i.branchNodes],
      ),
      children: F.jsx(li.div, {
        'data-state': fp(i.open),
        ...r,
        ref: a,
        style: { pointerEvents: `auto`, ...r.style },
      }),
    });
  }, `DialogOverlayImpl`),
);
var rp = `DialogContent`;
var ip = d.forwardRef(
  hf(function (e, t) {
    const n = wf(rp, e.__scopeDialog);
    const { forceMount: r = n.forceMount, ...i } = e;
    const a = bf(rp, e.__scopeDialog);
    return F.jsx(Ea, {
      present: r || a.open,
      children: a.modal ? F.jsx(ap, { ...i, ref: t }) : F.jsx(op, { ...i, ref: t }),
    });
  }, `DialogContent`),
);
var ap = d.forwardRef(
  hf(function (e, t) {
    const n = bf(rp, e.__scopeDialog);
    const r = d.useRef(null);
    const i = fr(t, n.contentRef, r);
    const a = hc();
    return (
      d.useEffect(() => {
        const e = r.current;
        if (e) {
          const t = e.ownerDocument;
          const n = [...a.elements].filter(e => e.ownerDocument === t);
          const r = df(new Set([e, ...n]), t.body);
          const i = a.subscribe(e => {
            if (e.ownerDocument === t) {
              return r.keep(e);
            }
          });
          return () => {
            i(), r();
          };
        }
      }, [a]),
      F.jsx(mc, {
        registry: a,
        children: F.jsx(sp, {
          ...e,
          ref: i,
          trapFocus: n.open,
          disableOutsidePointerEvents: n.open,
          onCloseAutoFocus: sa(e.onCloseAutoFocus, e => {
            e.preventDefault(), n.triggerRef.current?.focus();
          }),
          onPointerDownOutside: sa(e.onPointerDownOutside, e => {
            const t = e.detail.originalEvent;
            const n = t.button === 0 && t.ctrlKey === !0;
            (t.button === 2 || n) && e.preventDefault();
          }),
          onFocusOutside: sa(e.onFocusOutside, e => e.preventDefault()),
        }),
      })
    );
  }, `DialogContentModal`),
);
var op = d.forwardRef(
  hf(function (e, t) {
    const n = bf(rp, e.__scopeDialog);
    const r = d.useRef(!1);
    const i = d.useRef(!1);
    return F.jsx(sp, {
      ...e,
      ref: t,
      trapFocus: !1,
      disableOutsidePointerEvents: !1,
      onCloseAutoFocus: t => {
        e.onCloseAutoFocus?.(t),
          t.defaultPrevented || (r.current || n.triggerRef.current?.focus(), t.preventDefault()),
          (r.current = !1),
          (i.current = !1);
      },
      onInteractOutside: t => {
        e.onInteractOutside?.(t),
          t.defaultPrevented ||
            ((r.current = !0), t.detail.originalEvent.type === `pointerdown` && (i.current = !0));
        const a = t.target;
        n.triggerRef.current?.contains(a) && t.preventDefault(),
          t.detail.originalEvent.type === `focusin` && i.current && t.preventDefault();
      },
    });
  }, `DialogContentNonModal`),
);
var sp = d.forwardRef(
  hf(function (e, t) {
    const {
      __scopeDialog: n,
      trapFocus: r,
      onOpenAutoFocus: i,
      onCloseAutoFocus: a,
      'aria-describedby': o,
      children: s,
      id: c,
      ...l
    } = e;
    const u = bf(rp, n);
    Ec();
    const { setContentId: d } = u;
    return (
      gi(() => (d(pp(c) || void 0), () => d(void 0)), [c, d]),
      F.jsx(Ss, {
        registry: u.branchRegistry,
        children: F.jsx(bs, {
          asChild: !0,
          loop: !0,
          trapped: r,
          branches: u.branchNodes,
          onMountAutoFocus: i,
          onUnmountAutoFocus: a,
          children: F.jsx(is, {
            role: `dialog`,
            id: u.contentId,
            'aria-labelledby': u.titlePresent ? u.titleId : void 0,
            'aria-describedby': u.descriptionPresent ? dp(o, ...u.descriptionIds) : o,
            'data-state': fp(u.open),
            ...l,
            ref: t,
            deferPointerDownOutside: !0,
            onDismiss: () => u.onOpenChange(!1),
            children: s,
          }),
        }),
      })
    );
  }, `DialogContentImpl`),
);
var cp = d.forwardRef(
  hf(function (e, t) {
    const { __scopeDialog: n, id: r, ...i } = e;
    const a = bf(`DialogTitle`, n);
    const { setTitleCount: o, setTitleId: s } = a;
    return (
      gi(() => (o(e => e + 1), () => o(e => e - 1)), [o]),
      gi(() => (s(pp(r) || void 0), () => s(void 0)), [r, s]),
      F.jsx(li.h2, { id: a.titleId, ...i, ref: t })
    );
  }, `DialogTitle`),
);
var lp = `DialogClose`;
var up = d.forwardRef(
  hf(function (e, t) {
    const { __scopeDialog: n, ...r } = e;
    const i = bf(lp, n);
    return F.jsx(li.button, {
      type: `button`,
      ...r,
      ref: t,
      onClick: sa(e.onClick, () => i.onOpenChange(!1)),
    });
  }, `DialogClose`),
);
function dp(...e) {
  const t = new Set();
  for (const n of e) {
    if (typeof n == `string`) {
      for (const e of n.trim().split(/\s+/)) {
        e && t.add(e);
      }
    }
  }
  return t.size > 0 ? Array.from(t).join(` `) : void 0;
}
hf(dp, `concatAriaDescribedby`);
function fp(e) {
  return e ? `open` : `closed`;
}
hf(fp, `getState`);
function pp(e) {
  return typeof e == `number` ? String(e) : e;
}
hf(pp, `toValidId`);
var B = Object.defineProperty;
var V = (e, t) => B(e, `name`, { value: t, configurable: !0 });
var mp = !1;
function hp() {
  const [e, t] = d.useState(mp);
  return (
    d.useEffect(() => {
      mp || ((mp = !0), t(!0));
    }, []),
    e
  );
}
V(hp, `useIsHydrated`);
var gp = d.useSyncExternalStore;
function _p() {
  return () => {};
}
V(_p, `subscribe`);
function vp() {
  return gp(
    _p,
    () => !0,
    () => !1,
  );
}
V(vp, `useIsHydratedModern`);
var yp = typeof gp == `function` ? vp : hp;
var bp = Object.defineProperty;
function xp(e) {
  const [t, n] = d.useState(void 0);
  return (
    gi(() => {
      if (e) {
        const t = e.offsetWidth;
        const r = e.offsetHeight;
        n(e => (e && e.width === t && e.height === r ? e : { width: t, height: r }));
        let i = t;
        let a = r;
        let o = 0;
        const s = new ResizeObserver(t => {
          if (!Array.isArray(t) || !t.length) {
            return;
          }
          const r = t[0];
          window.cancelAnimationFrame(o),
            (o = window.requestAnimationFrame(() => {
              let t;
              let o;
              if (`borderBoxSize` in r) {
                const e = r.borderBoxSize;
                const n = Array.isArray(e) ? e[0] : e;
                (t = n.inlineSize), (o = n.blockSize);
              } else {
                (t = e.offsetWidth), (o = e.offsetHeight);
              }
              (t !== i || o !== a) && ((i = t), (a = o), n({ width: t, height: o }));
            }));
        });
        return (
          s.observe(e, { box: `border-box` }),
          () => {
            window.cancelAnimationFrame(o), s.unobserve(e);
          }
        );
      }
      n(void 0);
    }, [e]),
    t
  );
}
((e, t) => bp(e, `name`, { value: t, configurable: !0 }))(xp, `useSize`);
var Sp = [`top`, `right`, `bottom`, `left`];
var Cp = Math.min;
var wp = Math.max;
var Tp = Math.round;
var Ep = Math.floor;
var em = e => ({ x: e, y: e });
var tm = { left: `right`, right: `left`, bottom: `top`, top: `bottom` };
function nm(e, t, n) {
  return wp(e, Cp(t, n));
}
function rm(e, t) {
  return typeof e == `function` ? e(t) : e;
}
function im(e) {
  return e.split(`-`)[0];
}
function am(e) {
  return e.split(`-`)[1];
}
function om(e) {
  return e === `x` ? `y` : `x`;
}
function sm(e) {
  return e === `y` ? `height` : `width`;
}
function cm(e) {
  const t = e[0];
  return t === `t` || t === `b` ? `y` : `x`;
}
function lm(e) {
  return om(cm(e));
}
function um(e) {
  return e.includes(`start`) ? e.replace(`start`, `end`) : e.replace(`end`, `start`);
}
function dm(e) {
  const t = im(e);
  return tm[t] + e.slice(t.length);
}
function fm(e) {
  return typeof e == `number`
    ? { top: e, right: e, bottom: e, left: e }
    : { top: e.top ?? 0, right: e.right ?? 0, bottom: e.bottom ?? 0, left: e.left ?? 0 };
}
function pm(e) {
  const { x: t, y: n, width: r, height: i } = e;
  return { width: r, height: i, top: n, left: t, right: t + r, bottom: n + i, x: t, y: n };
}
function mm(e, t, n) {
  const { reference: r, floating: i } = e;
  const a = cm(t);
  const o = lm(t);
  const s = sm(a);
  const c = sm(o);
  const l = im(t);
  const u = am(t);
  const d = r[c] / 2 - i[c] / 2;
  return {
    [a]: l === `top` || l === `left` ? r[a] - i[s] : r[a] + r[s],
    [o]:
      r[o] + r[c] / 2 - i[c] / 2 + (u ? d * (u === `end` ? 1 : -1) * (n && a === `y` ? -1 : 1) : 0),
  };
}
async function hm(e, t) {
  t === void 0 && (t = {});
  const { x: n, y: r, platform: i, rects: a, elements: o, strategy: s } = e;
  const {
    boundary: c = `clippingAncestors`,
    rootBoundary: l = `viewport`,
    elementContext: u = `floating`,
    altBoundary: d = !1,
    padding: f = 0,
  } = rm(t, e);
  const p = fm(f);
  const m = o[d ? (u === `floating` ? `reference` : `floating`) : u];
  const h = pm(
    await i.getClippingRect({
      element:
        ((await (i.isElement == null ? void 0 : i.isElement(m))) ?? !0)
          ? m
          : m.contextElement ||
            (await (i.getDocumentElement == null ? void 0 : i.getDocumentElement(o.floating))),
      boundary: c,
      rootBoundary: l,
      strategy: s,
    }),
  );
  const g =
    u === `floating`
      ? { x: n, y: r, width: a.floating.width, height: a.floating.height }
      : a.reference;
  const _ = await (i.getOffsetParent == null ? void 0 : i.getOffsetParent(o.floating));
  const v = pm(
    i.convertOffsetParentRelativeRectToViewportRelativeRect
      ? await i.convertOffsetParentRelativeRectToViewportRelativeRect({
          elements: o,
          rect: g,
          offsetParent: _,
          strategy: s,
        })
      : g,
  );
  const y = g.width ? v.width / g.width : 0;
  const b = g.height ? v.height / g.height : 0;
  const x = ((await (i.isElement == null ? void 0 : i.isElement(_))) &&
    (await (i.getScale == null ? void 0 : i.getScale(_)))) || { x: y || b || 1, y: b || y || 1 };
  return {
    top: (h.top - v.top + p.top) / x.y,
    bottom: (v.bottom - h.bottom + p.bottom) / x.y,
    left: (h.left - v.left + p.left) / x.x,
    right: (v.right - h.right + p.right) / x.x,
  };
}
var gm = 50;
var _m = async (e, t, n) => {
  const { placement: r = `bottom`, strategy: i = `absolute`, middleware: a = [], platform: o } = n;
  const s = o.detectOverflow ? o : { ...o, detectOverflow: hm };
  const c = await (o.isRTL == null ? void 0 : o.isRTL(t));
  let l = await o.getElementRects({ reference: e, floating: t, strategy: i });
  let { x: u, y: d } = mm(l, r, c);
  let f = r;
  let p = 0;
  const m = {};
  for (let n = 0; n < a.length; n++) {
    const h = a[n];
    if (!h) {
      continue;
    }
    const { name: g, fn: _ } = h;
    const {
      x: v,
      y,
      data: b,
      reset: x,
    } = await _({
      x: u,
      y: d,
      initialPlacement: r,
      placement: f,
      strategy: i,
      middlewareData: m,
      rects: l,
      platform: s,
      elements: { reference: e, floating: t },
    });
    (u = v ?? u),
      (d = y ?? d),
      (m[g] = { ...m[g], ...b }),
      x &&
        p < gm &&
        (p++,
        typeof x == `object` &&
          (x.placement && (f = x.placement),
          x.rects &&
            (l =
              x.rects === !0
                ? await o.getElementRects({ reference: e, floating: t, strategy: i })
                : x.rects),
          ({ x: u, y: d } = mm(l, f, c))),
        (n = -1));
  }
  return { x: u, y: d, placement: f, strategy: i, middlewareData: m };
};
var vm = e => ({
  name: `arrow`,
  options: e,
  async fn(t) {
    const { placement: n, rects: r, platform: i, elements: a, middlewareData: o } = t;
    const { element: s, padding: c = 0 } = rm(e, t) || {};
    if (s == null) {
      return {};
    }
    const l = fm(c);
    const u = lm(n);
    const d = sm(u);
    const f = await i.getDimensions(s);
    const p = u === `y`;
    const m = p ? `top` : `left`;
    const h = p ? `bottom` : `right`;
    const g = p ? `clientHeight` : `clientWidth`;
    const _ = r.reference[d] + r.reference[u] - t[u] - r.floating[d];
    const v = t[u] - r.reference[u];
    const y = await (i.getOffsetParent == null ? void 0 : i.getOffsetParent(s));
    let b = y ? y[g] : 0;
    (b && (await (i.isElement == null ? void 0 : i.isElement(y)))) ||
      (b = a.floating[g] || r.floating[d]);
    const x = _ / 2 - v / 2;
    const S = b / 2 - f[d] / 2 - 1;
    const C = Cp(l[m], S);
    const w = Cp(l[h], S);
    const T = b - f[d] - w;
    const E = b / 2 - f[d] / 2 + x;
    const D = nm(C, E, T);
    const O =
      !o.arrow && am(n) != null && E !== D && r.reference[d] / 2 - (E < C ? C : w) - f[d] / 2 < 0;
    const ee = O ? (E < C ? E - C : E - T) : 0;
    return {
      [u]: t[u] + ee,
      data: { [u]: D, centerOffset: E - D - ee, ...(O && { alignmentOffset: ee }) },
      reset: O,
    };
  },
});
var ym = function (e) {
  return (
    e === void 0 && (e = {}),
    {
      name: `flip`,
      options: e,
      async fn(t) {
        var n;
        var r;
        var i;
        const {
          placement: a,
          middlewareData: o,
          rects: s,
          initialPlacement: c,
          platform: l,
          elements: u,
        } = t;
        const {
          mainAxis: d = !0,
          crossAxis: f = !0,
          fallbackPlacements: p,
          fallbackStrategy: m = `bestFit`,
          fallbackAxisSideDirection: h = `none`,
          flipAlignment: g = !0,
          ..._
        } = rm(e, t);
        if ((i = o.arrow) != null && i.alignmentOffset) {
          return {};
        }
        const v = im(a);
        const y = cm(c);
        const b = im(c) === c;
        const x = await (l.isRTL == null ? void 0 : l.isRTL(u.floating));
        const S = p || (b || !g ? [dm(c)] : ((n = c), (r = dm(n)), [um(n), r, um(r)]));
        const C = h !== `none`;
        !p &&
          C &&
          S.push(
            ...(function (e, t, n, r) {
              const i = am(e);
              let a = (function (e, t, n) {
                return cm(e) === `y`
                  ? t === !!n
                    ? [`right`, `left`]
                    : [`left`, `right`]
                  : t
                    ? [`top`, `bottom`]
                    : [`bottom`, `top`];
              })(e, n === `start`, r);
              return (i && ((a = a.map(e => e + `-` + i)), t && (a = a.concat(a.map(um)))), a);
            })(c, g, h, x),
          );
        const w = [c, ...S];
        const T = await l.detectOverflow(t, _);
        const E = [];
        let D = o.flip?.overflows || [];
        if ((d && E.push(T[v]), f)) {
          const e = (function (e, t, n) {
            n === void 0 && (n = !1);
            const r = am(e);
            const i = lm(e);
            const a = sm(i);
            let o =
              i === `x`
                ? r === (n ? `end` : `start`)
                  ? `right`
                  : `left`
                : r === `start`
                  ? `bottom`
                  : `top`;
            return (t.reference[a] > t.floating[a] && (o = dm(o)), [o, dm(o)]);
          })(a, s, x);
          E.push(T[e[0]], T[e[1]]);
        }
        if (((D = [...D, { placement: a, overflows: E }]), !E.every(e => e <= 0))) {
          const e = (o.flip?.index || 0) + 1;
          const t = w[e];
          if (
            t &&
            (f !== `alignment` ||
              y === cm(t) ||
              D.every(e => cm(e.placement) !== y || e.overflows[0] > 0))
          ) {
            return { data: { index: e, overflows: D }, reset: { placement: t } };
          }
          let n = D.filter(e => e.overflows[0] <= 0).sort(
            (e, t) => e.overflows[1] - t.overflows[1],
          )[0]?.placement;
          if (
            (n ||
              (m === `bestFit`
                ? (n = D.filter(e => {
                    const t = cm(e.placement);
                    return !C || t === y || t === `y`;
                  })
                    .map(e => [e.placement, e.overflows.reduce((e, t) => e + (t > 0 ? t : 0), 0)])
                    .sort((e, t) => e[1] - t[1])[0]?.[0])
                : m === `initialPlacement` && (n = c)),
            a !== n)
          ) {
            return { reset: { placement: n } };
          }
        }
        return {};
      },
    }
  );
};
var bm = function (e) {
  return (
    e === void 0 && (e = {}),
    {
      name: `hide`,
      options: e,
      async fn(t) {
        const { rects: n, platform: r } = t;
        const { strategy: i = `referenceHidden`, ...a } = rm(e, t);
        const o = i === `escaped`;
        const s = (function (e, t) {
          return {
            top: e.top - t.height,
            right: e.right - t.width,
            bottom: e.bottom - t.height,
            left: e.left - t.width,
          };
        })(
          await r.detectOverflow(t, {
            ...a,
            ...(o ? { altBoundary: !0 } : { elementContext: `reference` }),
          }),
          o ? n.floating : n.reference,
        );
        return {
          data: {
            [i + `Offsets`]: s,
            [i]: (function (e) {
              return Sp.some(t => e[t] >= 0);
            })(s),
          },
        };
      },
    }
  );
};
var xm = new Set([`left`, `top`]);
async function Sm(e, t) {
  const { placement: n, platform: r, elements: i } = e;
  const a = await (r.isRTL == null ? void 0 : r.isRTL(i.floating));
  const o = im(n);
  const s = am(n);
  const c = cm(n) === `y`;
  const l = xm.has(o) ? -1 : 1;
  const u = a && c ? -1 : 1;
  const d = rm(t, e);
  let f;
  let p = 0;
  let m;
  return (
    typeof d == `number`
      ? (f = d)
      : ((f = d.mainAxis || 0), (p = d.crossAxis || 0), (m = d.alignmentAxis)),
    s && typeof m == `number` && (p = s === `end` ? m * -1 : m),
    c ? { x: p * u, y: f * l } : { x: f * l, y: p * u }
  );
}
var Cm = function (e) {
  return (
    e === void 0 && (e = 0),
    {
      name: `offset`,
      options: e,
      async fn(t) {
        var n;
        const { x: r, y: i, placement: a, middlewareData: o } = t;
        const s = await Sm(t, e);
        return a === o.offset?.placement && (n = o.arrow) != null && n.alignmentOffset
          ? {}
          : { x: r + s.x, y: i + s.y, data: { ...s, placement: a } };
      },
    }
  );
};
var wm = function (e) {
  return (
    e === void 0 && (e = {}),
    {
      name: `shift`,
      options: e,
      async fn(t) {
        const { x: n, y: r, placement: i, platform: a } = t;
        const {
          mainAxis: o = !0,
          crossAxis: s = !1,
          limiter: c = {
            fn: e => {
              const { x: t, y: n } = e;
              return { x: t, y: n };
            },
          },
          ...l
        } = rm(e, t);
        const u = await a.detectOverflow(t, l);
        const d = cm(i);
        const f = om(d);
        let p = t[f];
        let m = t[d];
        const h = (e, t) =>
          nm(t + u[e === `y` ? `top` : `left`], t, t - u[e === `y` ? `bottom` : `right`]);
        o && (p = h(f, p)), s && (m = h(d, m));
        const g = c.fn({ ...t, [f]: p, [d]: m });
        return { ...g, data: { x: g.x - n, y: g.y - r, enabled: { [f]: o, [d]: s } } };
      },
    }
  );
};
var Tm = function (e) {
  return (
    e === void 0 && (e = {}),
    {
      options: e,
      fn(t) {
        const { placement: n, rects: r, middlewareData: i } = t;
        const { offset: a = 0, mainAxis: o = !0, crossAxis: s = !0 } = rm(e, t);
        const c = cm(n);
        const l = om(c);
        let u = t[l];
        let d = t[c];
        const f = rm(a, t);
        const { mainAxis: p = 0, crossAxis: m = 0 } = typeof f == `number` ? { mainAxis: f } : f;
        if (o) {
          const e = l === `y` ? `height` : `width`;
          const t = r.reference[l] - r.floating[e] + p;
          const n = r.reference[l] + r.reference[e] - p;
          u < t ? (u = t) : u > n && (u = n);
        }
        if (s) {
          const e = l === `y` ? `width` : `height`;
          const t = xm.has(im(n));
          const a = i.offset?.[c] || 0;
          const o = r.reference[c] - r.floating[e] + (t ? a : m);
          const s = r.reference[c] + r.reference[e] + (t ? -m : a);
          d < o ? (d = o) : d > s && (d = s);
        }
        return { [l]: u, [c]: d };
      },
    }
  );
};
var Em = function (e) {
  return (
    e === void 0 && (e = {}),
    {
      name: `size`,
      options: e,
      async fn(t) {
        const { placement: n, rects: r, platform: i, elements: a } = t;
        const { apply: o = () => {}, ...s } = rm(e, t);
        const c = await i.detectOverflow(t, s);
        const l = im(n);
        const u = am(n);
        const d = cm(n) === `y`;
        const { width: f, height: p } = r.floating;
        let m;
        let h;
        d
          ? ((m = l),
            (h =
              u === ((await (i.isRTL == null ? void 0 : i.isRTL(a.floating))) ? `start` : `end`)
                ? `left`
                : `right`))
          : ((h = l), (m = u === `end` ? `top` : `bottom`));
        const g = p - c.top - c.bottom;
        const _ = f - c.left - c.right;
        const v = Cp(p - c[m], g);
        const y = Cp(f - c[h], _);
        const b = t.middlewareData.shift;
        const x = !b;
        let S = v;
        let C = y;
        b != null && b.enabled.x && (C = _),
          b != null && b.enabled.y && (S = g),
          x && !u && (d ? (C = f - 2 * wp(c.left, c.right)) : (S = p - 2 * wp(c.top, c.bottom))),
          await o({ ...t, availableWidth: C, availableHeight: S });
        const w = await i.getDimensions(a.floating);
        return f !== w.width || p !== w.height ? { reset: { rects: !0 } } : {};
      },
    }
  );
};
function eh() {
  return typeof window < `u`;
}
function th(e) {
  return ih(e) ? (e.nodeName || ``).toLowerCase() : `#document`;
}
function nh(e) {
  var t;
  return (e == null || (t = e.ownerDocument) == null ? void 0 : t.defaultView) || window;
}
function rh(e) {
  return ((ih(e) ? e.ownerDocument : e.document) || window.document)?.documentElement;
}
function ih(e) {
  return eh() ? e instanceof Node || e instanceof nh(e).Node : !1;
}
function ah(e) {
  return eh() ? e instanceof Element || e instanceof nh(e).Element : !1;
}
function oh(e) {
  return eh() ? e instanceof HTMLElement || e instanceof nh(e).HTMLElement : !1;
}
function sh(e) {
  return !eh() || typeof ShadowRoot > `u`
    ? !1
    : e instanceof ShadowRoot || e instanceof nh(e).ShadowRoot;
}
function ch(e) {
  const { overflow: t, overflowX: n, overflowY: r, display: i } = bh(e);
  return /auto|scroll|overlay|hidden|clip/.test(t + r + n) && i !== `inline` && i !== `contents`;
}
function lh(e) {
  return /^(table|td|th)$/.test(th(e));
}
var uh = [`:popover-open`, `:modal`];
function dh(e) {
  if (typeof e.matches != `function`) {
    return !1;
  }
  for (let t = 0; t < uh.length; ) {
    try {
      if (e.matches(uh[t])) {
        return !0;
      }
      t++;
    } catch {
      uh.splice(t, 1);
    }
  }
  return !1;
}
var fh = /transform|translate|scale|rotate|perspective|filter/;
var ph = /paint|layout|strict|content/;
var mh = e => !!e && e !== `none`;
var hh;
function gh(e) {
  const t = ah(e) ? bh(e) : e;
  return (
    mh(t.transform) ||
    mh(t.translate) ||
    mh(t.scale) ||
    mh(t.rotate) ||
    mh(t.perspective) ||
    (!vh() && (mh(t.backdropFilter) || mh(t.filter))) ||
    fh.test(t.willChange || ``) ||
    ph.test(t.contain || ``)
  );
}
function _h(e) {
  let t = Sh(e);
  for (; oh(t) && !yh(t); ) {
    if (gh(t)) {
      return t;
    }
    if (dh(t)) {
      return null;
    }
    t = Sh(t);
  }
  return null;
}
function vh() {
  return (hh ??=
    typeof CSS < `u` && CSS.supports && CSS.supports(`-webkit-backdrop-filter`, `none`));
}
function yh(e) {
  return /^(html|body|#document)$/.test(th(e));
}
function bh(e) {
  return nh(e).getComputedStyle(e);
}
function xh(e) {
  return ah(e)
    ? { scrollLeft: e.scrollLeft, scrollTop: e.scrollTop }
    : { scrollLeft: e.scrollX, scrollTop: e.scrollY };
}
function Sh(e) {
  if (th(e) === `html`) {
    return e;
  }
  const t = e.assignedSlot || e.parentNode || (sh(e) && e.host) || rh(e);
  return sh(t) ? t.host : t;
}
function Ch(e) {
  const t = Sh(e);
  return yh(t) ? (e.ownerDocument || e).body || rh(e) : oh(t) && ch(t) ? t : Ch(t);
}
function wh(e, t, n) {
  t === void 0 && (t = []), n === void 0 && (n = !0);
  const r = Ch(e);
  const i = r === e.ownerDocument?.body || r === rh(e);
  const a = nh(r);
  if (i) {
    const e = Th(a);
    return t.concat(a, a.visualViewport || [], r && ch(r) ? r : [], e && n ? wh(e) : []);
  }
  return t.concat(r, wh(r, [], n));
}
function Th(e) {
  return e.parent && Object.getPrototypeOf(e.parent) ? e.frameElement : null;
}
function Eh(e) {
  const t = bh(e);
  let n = parseFloat(t.width) || 0;
  let r = parseFloat(t.height) || 0;
  const i = oh(e);
  const a = i ? e.offsetWidth : n;
  const o = i ? e.offsetHeight : r;
  const s = Tp(n) !== a || Tp(r) !== o;
  return (s && ((n = a), (r = o)), { width: n, height: r, $: s });
}
function eg(e) {
  return ah(e) ? e : e.contextElement;
}
function tg(e) {
  const t = eg(e);
  if (!oh(t)) {
    return em(1);
  }
  const n = t.getBoundingClientRect();
  const { width: r, height: i, $: a } = Eh(t);
  const o = (a ? Tp(n.width) : n.width) / r;
  const s = (a ? Tp(n.height) : n.height) / i;
  return { x: o && Number.isFinite(o) ? o : 1, y: s && Number.isFinite(s) ? s : 1 };
}
var ng = em(0);
function rg(e) {
  const t = nh(e);
  return !vh() || !t.visualViewport
    ? ng
    : { x: t.visualViewport.offsetLeft, y: t.visualViewport.offsetTop };
}
function ig(e, t, n, r) {
  t === void 0 && (t = !1), n === void 0 && (n = !1);
  const i = e.getBoundingClientRect();
  const a = eg(e);
  const o = t && (!r || ah(r)) ? tg(r || e) : em(1);
  const s = (function (e, t, n) {
    return (t === void 0 && (t = !1), !!n && t && n === nh(e));
  })(a, n, r)
    ? rg(a)
    : em(0);
  let c = (i.left + s.x) / o.x;
  let l = (i.top + s.y) / o.y;
  let u = i.width / o.x;
  let d = i.height / o.y;
  if (a && r) {
    const e = nh(a);
    const t = ah(r) ? nh(r) : r;
    let n = e;
    let i = Th(n);
    for (; i && t !== n; ) {
      const e = tg(i);
      const t = i.getBoundingClientRect();
      const r = bh(i);
      const a = t.left + (i.clientLeft + parseFloat(r.paddingLeft)) * e.x;
      const o = t.top + (i.clientTop + parseFloat(r.paddingTop)) * e.y;
      (c *= e.x), (l *= e.y), (u *= e.x), (d *= e.y), (c += a), (l += o), (n = nh(i)), (i = Th(n));
    }
  }
  return pm({ width: u, height: d, x: c, y: l });
}
function ag(e) {
  return e.currentCSSZoom || 1;
}
function og(e, t) {
  return (t === void 0 && (t = e.getBoundingClientRect()), t.left + e.scrollLeft);
}
function sg(e, t) {
  const n = e.getBoundingClientRect();
  return { x: n.left + t.scrollLeft - og(e, n), y: n.top + t.scrollTop };
}
function cg(e) {
  const t = xh(e);
  const n = e.ownerDocument.body || e;
  const r = wp(e.scrollWidth, e.clientWidth, n.scrollWidth, n.clientWidth);
  const i = wp(e.scrollHeight, e.clientHeight, n.scrollHeight, n.clientHeight);
  let a = -t.scrollLeft + og(e);
  const o = -t.scrollTop;
  return (
    bh(n).direction === `rtl` && (a += wp(e.clientWidth, n.clientWidth) - r),
    { width: r, height: i, x: a, y: o }
  );
}
var lg = 25;
function ug(e, t, n) {
  n === void 0 && (n = `viewport`);
  const r = n === `layoutViewport`;
  const i = nh(e);
  const a = rh(e);
  const o = i.visualViewport;
  let s = a.clientWidth;
  let c = a.clientHeight;
  let l = 0;
  let u = 0;
  if (o) {
    const e = !vh() || t === `fixed`;
    r
      ? e || ((l = -o.offsetLeft), (u = -o.offsetTop))
      : ((s = o.width), (c = o.height), e && ((l = o.offsetLeft), (u = o.offsetTop)));
  }
  const d = og(a, a.getBoundingClientRect());
  const f =
    i.document.compatMode === `BackCompat`
      ? s - a.clientWidth
      : a.clientWidth - a.offsetWidth * ag(a);
  if (d <= 0 && f > 0 && f / ag(a.ownerDocument.body || a) <= lg) {
    const e = bh(a).scrollbarGutter;
    e && e !== `auto` && (s -= f);
  }
  return { width: s, height: c, x: l, y: u };
}
function dg(e, t, n) {
  let r;
  if (t === `viewport` || t === `layoutViewport`) {
    r = ug(e, n, t);
  } else if (t === `document`) {
    r = cg(rh(e));
  } else if (ah(t)) {
    r = (function (e, t) {
      const n = ig(e, !0, t === `fixed`);
      const r = n.top + e.clientTop;
      const i = n.left + e.clientLeft;
      const a = tg(e);
      return { width: e.clientWidth * a.x, height: e.clientHeight * a.y, x: i * a.x, y: r * a.y };
    })(t, n);
  } else {
    const n = rg(e);
    r = { x: t.x - n.x, y: t.y - n.y, width: t.width, height: t.height };
  }
  return pm(r);
}
function fg(e, t) {
  const n = t.get(e);
  if (n) {
    return n;
  }
  let r = wh(e, [], !1).filter(e => ah(e) && !yh(e));
  let i = null;
  const a = bh(e).position === `fixed`;
  let o = a ? Sh(e) : e;
  for (; ah(o) && !yh(o); ) {
    const e = bh(o);
    const t = gh(o);
    const n = i ? i.position : a ? `fixed` : ``;
    if (
      (!t && (n === `fixed` || (n === `absolute` && e.position === `static`))
        ? (r = r.filter(e => e !== o))
        : (i = e),
      dh(o))
    ) {
      const e = wh(o, [], !1);
      r = r.filter(t => !e.includes(t));
      break;
    }
    o = Sh(o);
  }
  return (t.set(e, r), r);
}
function pg(e, t, n, r) {
  const i = oh(t);
  const a = rh(t);
  const o = n === `fixed`;
  const s = ig(e, !0, o, t);
  let c = { scrollLeft: 0, scrollTop: 0 };
  let l = 0;
  let u = 0;
  if ((i || !o) && ((th(t) !== `body` || ch(a)) && (c = xh(t)), i)) {
    const e = ig(t, !0, o, t);
    (l = e.x + t.clientLeft), (u = e.y + t.clientTop);
  }
  i || (l = og(a));
  const d = !i && !o ? sg(a, c) : em(0);
  const f = ah(t) ? 1 : ag(r);
  return {
    x: (s.left + c.scrollLeft - l - d.x) / f,
    y: (s.top + c.scrollTop - u - d.y) / f,
    width: s.width / f,
    height: s.height / f,
  };
}
function mg(e) {
  return bh(e).position === `static`;
}
function hg(e, t) {
  if (!oh(e) || bh(e).position === `fixed`) {
    return null;
  }
  if (t) {
    return t(e);
  }
  let n = e.offsetParent;
  return (rh(e) === n && (n = n.ownerDocument.body), n);
}
function gg(e, t) {
  const n = nh(e);
  if (dh(e)) {
    return n;
  }
  if (!oh(e)) {
    let t = Sh(e);
    for (; t && !yh(t); ) {
      if (ah(t) && !mg(t)) {
        return t;
      }
      t = Sh(t);
    }
    return n;
  }
  let r = hg(e, t);
  for (; r && lh(r) && mg(r); ) {
    r = hg(r, t);
  }
  return r && yh(r) && mg(r) && !gh(r) ? n : r || _h(e) || n;
}
var _g = {
  convertOffsetParentRelativeRectToViewportRelativeRect: function (e) {
    const { elements: t, rect: n, offsetParent: r, strategy: i } = e;
    const a = i === `fixed`;
    const o = rh(r);
    if (r === o) {
      return n;
    }
    let s = { scrollLeft: 0, scrollTop: 0 };
    let c = em(1);
    let l = 0;
    let u = 0;
    const d = oh(r);
    if ((d || !a) && ((th(r) !== `body` || ch(o)) && (s = xh(r)), d)) {
      const e = ig(r);
      (c = tg(r)), (l = e.x + r.clientLeft * c.x), (u = e.y + r.clientTop * c.y);
    }
    const f = !d && !a ? sg(o, s) : em(0);
    return (
      !ah(r) && t && (c = em(ag(t.floating))),
      {
        width: n.width * c.x,
        height: n.height * c.y,
        x: n.x * c.x - s.scrollLeft * (d ? c.x : 1) + l + f.x,
        y: n.y * c.y - s.scrollTop * (d ? c.y : 1) + u + f.y,
      }
    );
  },
  getDocumentElement: rh,
  getClippingRect: function (e) {
    const { element: t, boundary: n, rootBoundary: r, strategy: i } = e;
    const a = [...(n === `clippingAncestors` ? (dh(t) ? [] : fg(t, this._c)) : [].concat(n)), r];
    const o = dg(t, a[0], i);
    let s = o.top;
    let c = o.right;
    let l = o.bottom;
    let u = o.left;
    for (let e = 1; e < a.length; e++) {
      const n = dg(t, a[e], i);
      (s = wp(n.top, s)), (c = Cp(n.right, c)), (l = Cp(n.bottom, l)), (u = wp(n.left, u));
    }
    return { width: c - u, height: l - s, x: u, y: s };
  },
  getOffsetParent: gg,
  getElementRects: async function (e) {
    const t = this.getOffsetParent || gg;
    const n = await (0, this.getDimensions)(e.floating);
    return {
      reference: pg(e.reference, await t(e.floating), e.strategy, e.floating),
      floating: { x: 0, y: 0, width: n.width, height: n.height },
    };
  },
  getClientRects: function (e) {
    return e.getClientRects ? Array.from(e.getClientRects()) : [];
  },
  getDimensions: function (e) {
    const { width: t, height: n } = Eh(e);
    return { width: t, height: n };
  },
  getScale: tg,
  isElement: ah,
  isRTL: function (e) {
    return bh(e).direction === `rtl`;
  },
};
function vg(e, t) {
  return e.x === t.x && e.y === t.y && e.width === t.width && e.height === t.height;
}
function yg(e, t, n) {
  let r = null;
  let i;
  const a = rh(e);
  function o() {
    var e;
    clearTimeout(i), (e = r) == null || e.disconnect(), (r = null);
  }
  function s(n, c) {
    n === void 0 && (n = !1), c === void 0 && (c = 1), o();
    const l = e.getBoundingClientRect();
    const { left: u, top: d, width: f, height: p } = l;
    if ((n || t(), !f || !p)) {
      return;
    }
    const m = Ep(d);
    const h = Ep(a.clientWidth - (u + f));
    const g = Ep(a.clientHeight - (d + p));
    const _ = Ep(u);
    const v = {
      rootMargin: -m + `px ` + -h + `px ` + -g + `px ` + -_ + `px`,
      threshold: nm(0, c, 1) || 1,
    };
    let y = !0;
    function b(t) {
      const n = t[0].intersectionRatio;
      if (!vg(l, e.getBoundingClientRect())) {
        return s();
      }
      if (n !== c) {
        if (!y) {
          return s();
        }
        n
          ? s(!1, n)
          : (i = setTimeout(() => {
              s(!1, 1e-7);
            }, 1e3));
      }
      y = !1;
    }
    try {
      r = new IntersectionObserver(b, { ...v, root: a.ownerDocument });
    } catch {
      r = new IntersectionObserver(b, v);
    }
    r.observe(e);
  }
  const c = nh(e);
  const l = () => s(n);
  return (
    c.addEventListener(`resize`, l),
    s(!0),
    () => {
      c.removeEventListener(`resize`, l), o();
    }
  );
}
function bg(e, t, n, r) {
  r === void 0 && (r = {});
  const {
    ancestorScroll: i = !0,
    ancestorResize: a = !0,
    elementResize: o = typeof ResizeObserver == `function`,
    layoutShift: s = typeof IntersectionObserver == `function`,
    animationFrame: c = !1,
  } = r;
  const l = eg(e);
  const u = i || a ? [...(l ? wh(l) : []), ...(t ? wh(t) : [])] : [];
  u.forEach(e => {
    i && e.addEventListener(`scroll`, n), a && e.addEventListener(`resize`, n);
  });
  const d = l && s ? yg(l, n, a) : null;
  let f = -1;
  let p = null;
  let m = -1;
  let h = -1;
  let g = !1;
  o &&
    ((p = new ResizeObserver(e => {
      let r = !1;
      let i = !1;
      e.forEach(e => {
        const { target: n, contentRect: a } = e;
        if (n !== t) {
          (r = !0), (i = !0);
          return;
        }
        g && ((g = !1), (r = !0));
        const { width: o, height: s } = a;
        (o !== m || s !== h) && (r = !0), (m = o), (h = s);
      }),
        r &&
          (p &&
            t &&
            (p.unobserve(t),
            cancelAnimationFrame(f),
            (f = requestAnimationFrame(() => {
              var e;
              (e = p) == null || e.observe(t);
            })),
            (g = i)),
          n());
    })),
    l && !c && p.observe(l),
    t && p.observe(t));
  let _;
  let v = null;
  let y = !1;
  c && b();
  function b() {
    const t = ig(e);
    v && !vg(v, t) && n(), (v = t), y || (_ = requestAnimationFrame(b));
  }
  return (
    n(),
    () => {
      var e;
      u.forEach(e => {
        i && e.removeEventListener(`scroll`, n), a && e.removeEventListener(`resize`, n);
      }),
        d?.(),
        (e = p) == null || e.disconnect(),
        (p = null),
        c && ((y = !0), cancelAnimationFrame(_));
    }
  );
}
var xg = Cm;
var Sg = wm;
var Cg = ym;
var wg = Em;
var Tg = bm;
var Eg = vm;
var e_ = Tm;
var t_ = (e, t, n) => {
  const r = new Map();
  const i = n ?? {};
  const a = { ..._g, ...i.platform, _c: r };
  return _m(e, t, { ...i, platform: a });
};
var n_ = typeof document < `u` ? d.useLayoutEffect : function () {};
function r_(e, t) {
  if (e === t) {
    return !0;
  }
  if (typeof e != typeof t) {
    return !1;
  }
  if (typeof e == `function` && e.toString() === t.toString()) {
    return !0;
  }
  let n;
  let r;
  let i;
  if (e && t && typeof e == `object`) {
    if (Array.isArray(e)) {
      if ((n = e.length) !== t.length) {
        return !1;
      }
      for (r = n; r-- !== 0; ) {
        if (!r_(e[r], t[r])) {
          return !1;
        }
      }
      return !0;
    }
    if (((i = Object.keys(e)), (n = i.length) !== Object.keys(t).length)) {
      return !1;
    }
    for (r = n; r-- !== 0; ) {
      if (!{}.hasOwnProperty.call(t, i[r])) {
        return !1;
      }
    }
    for (r = n; r-- !== 0; ) {
      const n = i[r];
      if (!(n === `_owner` && e.$$typeof) && !r_(e[n], t[n])) {
        return !1;
      }
    }
    return !0;
  }
  return e !== e && t !== t;
}
function i_(e) {
  return typeof window > `u` ? 1 : (e.ownerDocument.defaultView || window).devicePixelRatio || 1;
}
function a_(e, t) {
  const n = i_(e);
  return Math.round(t * n) / n;
}
var o_ = { ...d }.useInsertionEffect || (e => e());
function s_(e) {
  const t = d.useRef(e);
  return (
    o_(() => {
      t.current = e;
    }),
    t
  );
}
function c_(e) {
  e === void 0 && (e = {});
  const {
    placement: t = `bottom`,
    strategy: n = `absolute`,
    middleware: r = [],
    platform: i,
    elements: { reference: a, floating: o } = {},
    transform: s = !0,
    whileElementsMounted: c,
    open: l,
  } = e;
  const [u, f] = d.useState({
    x: 0,
    y: 0,
    strategy: n,
    placement: t,
    middlewareData: {},
    isPositioned: !1,
  });
  const [p, m] = d.useState(r);
  r_(p, r) || m(r);
  const [h, g] = d.useState(null);
  const [_, v] = d.useState(null);
  const y = d.useCallback(e => {
    e !== C.current && ((C.current = e), g(e));
  }, []);
  const b = d.useCallback(e => {
    e !== w.current && ((w.current = e), v(e));
  }, []);
  const x = a || h;
  const S = o || _;
  const C = d.useRef(null);
  const w = d.useRef(null);
  const T = d.useRef(u);
  const E = c != null;
  const D = s_(c);
  const O = s_({ placement: t, strategy: n, middleware: p, ...(i && { platform: i }), open: l });
  const ee = d.useCallback(() => {
    C.current &&
      w.current &&
      t_(C.current, w.current, O.current).then(e => {
        const t = { ...e, isPositioned: O.current.open !== !1 };
        te.current &&
          !r_(T.current, t) &&
          ((T.current = t),
          Tn.flushSync(() => {
            f(t);
          }));
      });
  }, [O]);
  n_(() => {
    l === !1 &&
      T.current.isPositioned &&
      ((T.current.isPositioned = !1), f(e => ({ ...e, isPositioned: !1 })));
  }, [l]);
  const te = d.useRef(!1);
  n_(
    () => (
      (te.current = !0),
      () => {
        te.current = !1;
      }
    ),
    [],
  );
  const ne = d.useRef(!1);
  n_(() => {
    if ((x && (C.current = x), S && (w.current = S), x && S)) {
      if (((ne.current = !0), D.current)) {
        return D.current(x, S, ee);
      }
      ee();
    }
  }, [x, S, ee, D, E]),
    n_(() => {
      x && S && !ne.current && ee(), (ne.current = !1);
    }, [x, S, ee, E, t, n, p]);
  const re = d.useMemo(
    () => ({ reference: C, floating: w, setReference: y, setFloating: b }),
    [y, b],
  );
  const ie = d.useMemo(() => ({ reference: x, floating: S }), [x, S]);
  const ae = d.useMemo(() => {
    const e = { position: n, left: 0, top: 0 };
    if (!ie.floating) {
      return e;
    }
    const t = a_(ie.floating, u.x);
    const r = a_(ie.floating, u.y);
    return s
      ? {
          ...e,
          transform: `translate(` + t + `px, ` + r + `px)`,
          ...(i_(ie.floating) >= 1.5 && { willChange: `transform` }),
        }
      : { position: n, left: t, top: r };
  }, [n, s, ie.floating, u.x, u.y]);
  return d.useMemo(
    () => ({ ...u, update: ee, refs: re, elements: ie, floatingStyles: ae }),
    [u, ee, re, ie, ae],
  );
}
var l_ = e => ({
  name: `arrow`,
  options: e,
  fn(t) {
    const { element: n, padding: r } = typeof e == `function` ? e(t) : e;
    const i =
      n &&
      (function (e) {
        return {}.hasOwnProperty.call(e, `current`);
      })(n)
        ? n.current
        : n;
    return i ? Eg({ element: i, padding: r }).fn(t) : {};
  },
});
var u_ = e => (t, n) => ({ ...e(t), options: [t, n] });
var d_ = u_(xg);
var f_ = u_(Sg);
var p_ = u_(e_);
var m_ = u_(Cg);
var h_ = u_(wg);
var g_ = u_(Tg);
var __ = u_(l_);
var v_ = Object.defineProperty;
var y_ = (e, t) => v_(e, `name`, { value: t, configurable: !0 });
var b_ = { Partial: `partial`, Always: `always` };
var x_ = { Flip: `flip`, Shift: `shift` };
var S_ = { Optimized: `optimized`, Always: `always` };
var C_ = `Popper`;
var [w_, T_] = mi(C_);
var [E_, e1] = w_(C_);
var t1 = y_(e => {
  const { __scopePopper: t, children: n } = e;
  const r = d.useRef(null);
  const [i] = d.useState(() => new Set());
  const [a, o] = d.useState(void 0);
  const s = d.useCallback(
    e => {
      r.current = e;
      for (const t of i) {
        t(e);
      }
    },
    [i],
  );
  const c = d.useCallback(
    e => (
      i.add(e),
      () => {
        i.delete(e);
      }
    ),
    [i],
  );
  return F.jsx(E_, {
    scope: t,
    anchorRef: r,
    onAnchorChange: s,
    subscribeToAnchorChange: c,
    placementState: a,
    setPlacementState: o,
    children: n,
  });
}, `Popper`);
var n1 = `PopperAnchor`;
var r1 = d.forwardRef(
  y_(function (e, t) {
    const { __scopePopper: n, virtualRef: r, ...i } = e;
    const a = e1(n1, n);
    const o = d.useRef(null);
    const s = a.onAnchorChange;
    const c = fr(
      t,
      d.useCallback(
        e => {
          (o.current = e), e && s(e);
        },
        [s],
      ),
    );
    d.useEffect(() => {
      const e = r?.current || o.current;
      a.anchorRef.current !== e && s(e);
    });
    const l = a.placementState && u1(a.placementState);
    const u = l?.[0];
    const f = l?.[1];
    return r
      ? null
      : F.jsx(li.div, { 'data-radix-popper-side': u, 'data-radix-popper-align': f, ...i, ref: c });
  }, `PopperAnchor`),
);
var i1 = `PopperContent`;
var [a1, o1] = w_(i1);
var s1 = d.forwardRef(
  y_(function (e, t) {
    const {
      __scopePopper: n,
      side: r = `bottom`,
      sideOffset: i = 0,
      align: a = `center`,
      alignOffset: o = 0,
      arrowPadding: s = 0,
      avoidCollisions: c = !0,
      collisionBoundary: l = [],
      collisionPadding: u = 0,
      collisionStrategy: f = x_.Flip,
      sticky: p = b_.Partial,
      hideWhenDetached: m = !1,
      updatePositionStrategy: h = S_.Optimized,
      onPlaced: g,
      ..._
    } = e;
    const v = e1(i1, n);
    const [y, b] = d.useState(null);
    const { anchorRef: x, subscribeToAnchorChange: S } = v;
    gi(() => (b(x.current), S(b)), [x, S]);
    const [C, w] = d.useState(null);
    const T = fr(t, w);
    const [E, D] = d.useState(null);
    const O = xp(E);
    const ee = O?.width ?? 0;
    const te = O?.height ?? 0;
    const ne = r + (a === `center` ? `` : `-` + a);
    const re = typeof u == `number` ? u : { top: 0, right: 0, bottom: 0, left: 0, ...u };
    const ie = Array.isArray(l) ? l : [l];
    const ae = ie.length > 0;
    const oe = { padding: re, boundary: ie.filter(c1), altBoundary: ae };
    const {
      refs: k,
      floatingStyles: se,
      placement: ce,
      isPositioned: le,
      middlewareData: ue,
    } = c_({
      strategy: `fixed`,
      placement: ne,
      whileElementsMounted: y_(
        (...e) => bg(...e, { animationFrame: h === S_.Always }),
        `whileElementsMounted`,
      ),
      elements: { reference: y },
      middleware: [
        d_({ mainAxis: i + te, alignmentAxis: o }),
        c &&
          f_({
            mainAxis: !0,
            crossAxis: f === x_.Shift,
            ...(p === b_.Partial ? { limiter: p_() } : {}),
            ...oe,
          }),
        c && f === x_.Flip && m_({ ...oe }),
        h_({
          ...oe,
          apply: y_(({ elements: e, rects: t, availableWidth: n, availableHeight: r }) => {
            const { width: i, height: a } = t.reference;
            const o = e.floating.style;
            o.setProperty(`--radix-popper-available-width`, `${n}px`),
              o.setProperty(`--radix-popper-available-height`, `${r}px`),
              o.setProperty(`--radix-popper-anchor-width`, `${i}px`),
              o.setProperty(`--radix-popper-anchor-height`, `${a}px`);
          }, `apply`),
        }),
        E && __({ element: E, padding: s }),
        l1({ arrowWidth: ee, arrowHeight: te }),
        m &&
          g_(
            ae
              ? { strategy: `referenceHidden`, ...oe }
              : { strategy: `referenceHidden`, padding: oe.padding, altBoundary: oe.altBoundary },
          ),
      ],
    });
    const de = v.setPlacementState;
    gi(
      () => (
        de(ce),
        () => {
          de(void 0);
        }
      ),
      [ce, de],
    );
    const [fe, pe] = u1(ce);
    const me = So(g);
    gi(() => {
      le && me?.();
    }, [le, me]);
    const he = ue.arrow?.x;
    const ge = ue.arrow?.y;
    const _e = ue.arrow?.centerOffset !== 0;
    const [ve, ye] = d.useState();
    return (
      gi(() => {
        C && ye(window.getComputedStyle(C).zIndex);
      }, [C]),
      F.jsx(`div`, {
        ref: k.setFloating,
        'data-radix-popper-content-wrapper': ``,
        style: {
          ...se,
          transform: le ? se.transform : `translate(0, -200%)`,
          minWidth: `max-content`,
          zIndex: ve,
          '--radix-popper-transform-origin': [ue.transformOrigin?.x, ue.transformOrigin?.y].join(
            ` `,
          ),
          ...(ue.hide?.referenceHidden && { visibility: `hidden`, pointerEvents: `none` }),
        },
        dir: e.dir,
        children: F.jsx(a1, {
          scope: n,
          placedSide: fe,
          placedAlign: pe,
          onArrowChange: D,
          arrowX: he,
          arrowY: ge,
          shouldHideArrow: _e,
          children: F.jsx(li.div, {
            'data-side': fe,
            'data-align': pe,
            ..._,
            ref: T,
            style: { ..._.style, animation: le ? _.style?.animation : `none` },
          }),
        }),
      })
    );
  }, `PopperContent`),
);
function c1(e) {
  return e !== null;
}
y_(c1, `isNotNull`);
var l1 = y_(
  e => ({
    name: `transformOrigin`,
    options: e,
    fn(t) {
      const { placement: n, rects: r, middlewareData: i } = t;
      const a = i.arrow?.centerOffset !== 0;
      const o = a ? 0 : e.arrowWidth;
      const s = a ? 0 : e.arrowHeight;
      const [c, l] = u1(n);
      const u = { start: `0%`, center: `50%`, end: `100%` }[l];
      const d = (i.arrow?.x ?? 0) + o / 2;
      const f = (i.arrow?.y ?? 0) + s / 2;
      let p = ``;
      let m = ``;
      return (
        c === `bottom`
          ? ((p = a ? u : `${d}px`), (m = `${-s}px`))
          : c === `top`
            ? ((p = a ? u : `${d}px`), (m = `${r.floating.height + s}px`))
            : c === `right`
              ? ((p = `${-s}px`), (m = a ? u : `${f}px`))
              : c === `left` && ((p = `${r.floating.width + s}px`), (m = a ? u : `${f}px`)),
        { data: { x: p, y: m } }
      );
    },
  }),
  `transformOrigin`,
);
function u1(e) {
  const [t, n = `center`] = e.split(`-`);
  return [t, n];
}
y_(u1, `getSideAndAlignFromPlacement`);
var d1 = Object.defineProperty;
var f1 = (e, t) => d1(e, `name`, { value: t, configurable: !0 });
f1(function (e, t) {
  return (
    e.width === t.width &&
    e.height === t.height &&
    e.top === t.top &&
    e.right === t.right &&
    e.bottom === t.bottom &&
    e.left === t.left
  );
}, `rectEquals`);
function p1(e, [t, n]) {
  return Math.min(n, Math.max(t, e));
}
f1(p1, `clamp`);
var m1 = Object.defineProperty;
var H = (e, t) => m1(e, `name`, { value: t, configurable: !0 });
var h1 = { ItemAligned: `item-aligned`, Popper: `popper` };
var g1 = { LTR: `ltr`, RTL: `rtl` };
var _1 = [` `, `Enter`, `ArrowUp`, `ArrowDown`];
var v1 = [` `, `Enter`];
var y1 = `Select`;
var [b1, x1, S1] = yi(y1);
var [C1, w1] = mi(y1, [S1, T_]);
var T1 = T_();
var [E1, e0] = C1(y1);
var [t0, n0] = C1(y1);
function r0(e) {
  const {
    __scopeSelect: t,
    children: n,
    open: r,
    defaultOpen: i,
    onOpenChange: a,
    value: o,
    defaultValue: s,
    onValueChange: c,
    dir: l,
    name: u,
    autoComplete: f,
    disabled: p,
    required: m,
    form: h,
    internal_do_not_use_render: g,
  } = e;
  const _ = T1(t);
  const [v, y] = d.useState(null);
  const [b, x] = d.useState(null);
  const [S, C] = d.useState(!1);
  const w = vo(l);
  const [T, E] = ya({ prop: r, defaultProp: i ?? !1, onChange: a, caller: y1 });
  const [D, O] = ya({ prop: o, defaultProp: s, onChange: c, caller: y1 });
  const ee = d.useRef(null);
  const te = d.useRef(!1);
  const [ne, re] = d.useState(null);
  const ie = H(e => {
    re({ value: e, hasConsumerStoppedPropagation: te.current }), O(e);
  }, `handleUserSelect`);
  const ae = d.useRef(D);
  d.useEffect(() => {
    const e = h ? v?.ownerDocument.getElementById(h) : v?.form;
    if (e instanceof HTMLFormElement) {
      const t = H(() => O(ae.current), `reset`);
      return (e.addEventListener(`reset`, t), () => e.removeEventListener(`reset`, t));
    }
  }, [h, v, O]);
  const oe = !v || !!h || !!v.closest(`form`);
  const [k, se] = d.useState(new Set());
  const ce = po();
  const le = Array.from(k)
    .map(e => e.props.value)
    .join(`;`);
  const ue = d.useCallback(e => {
    se(t => new Set(t).add(e));
  }, []);
  const de = d.useCallback(e => {
    se(t => {
      const n = new Set(t);
      return (n.delete(e), n);
    });
  }, []);
  const fe = {
    required: m,
    trigger: v,
    onTriggerChange: y,
    valueNode: b,
    onValueNodeChange: x,
    valueNodeHasChildren: S,
    onValueNodeHasChildrenChange: C,
    contentId: ce,
    value: D,
    onValueChange: O,
    hasConsumerStoppedPropagationRef: te,
    userSelection: ne,
    onUserSelect: ie,
    open: T,
    onOpenChange: E,
    dir: w,
    triggerPointerDownPosRef: ee,
    disabled: p,
    name: u,
    autoComplete: f,
    form: h,
    nativeOptions: k,
    nativeSelectKey: le,
    isFormControl: oe,
  };
  return F.jsx(t1, {
    ..._,
    children: F.jsx(E1, {
      scope: t,
      ...fe,
      children: F.jsx(b1.Provider, {
        scope: t,
        children: F.jsx(t0, {
          scope: t,
          onNativeOptionAdd: ue,
          onNativeOptionRemove: de,
          children: yv(g) ? g(fe) : n,
        }),
      }),
    }),
  });
}
H(r0, `SelectProvider`);
var i0 = H(e => {
  const { __scopeSelect: t, children: n, ...r } = e;
  return F.jsx(r0, {
    __scopeSelect: t,
    ...r,
    internal_do_not_use_render: ({ isFormControl: e }) =>
      F.jsxs(F.Fragment, { children: [n, e ? F.jsx(vv, { __scopeSelect: t }) : null] }),
  });
}, `Select`);
var a0 = `SelectTrigger`;
var o0 = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, disabled: r = !1, ...i } = e;
    const a = T1(n);
    const o = e0(a0, n);
    const s = o.disabled || r;
    const c = fr(t, o.onTriggerChange);
    const l = x1(n);
    const u = d.useRef(`touch`);
    const [f, p, m] = xv(e => {
      const t = l().filter(e => !e.disabled);
      const n = Sv(
        t,
        e,
        t.find(e => e.value === o.value),
      );
      n !== void 0 && o.onUserSelect(n.value);
    });
    const h = H(e => {
      s || (o.onOpenChange(!0), m()),
        e &&
          (o.triggerPointerDownPosRef.current = { x: Math.round(e.pageX), y: Math.round(e.pageY) });
    }, `handleOpen`);
    return F.jsx(r1, {
      asChild: !0,
      ...a,
      children: F.jsx(li.button, {
        type: `button`,
        role: `combobox`,
        'aria-controls': o.open ? o.contentId : void 0,
        'aria-expanded': o.open,
        'aria-required': o.required,
        'aria-autocomplete': `none`,
        dir: o.dir,
        'data-state': o.open ? `open` : `closed`,
        disabled: s,
        'data-disabled': s ? `` : void 0,
        'data-placeholder': bv(o.value) ? `` : void 0,
        ...i,
        ref: c,
        onClick: sa(i.onClick, e => {
          e.currentTarget.focus(), u.current !== `mouse` && h(e);
        }),
        onPointerDown: sa(i.onPointerDown, e => {
          u.current = e.pointerType;
          const t = e.target;
          t.hasPointerCapture(e.pointerId) && t.releasePointerCapture(e.pointerId),
            e.button === 0 &&
              e.ctrlKey === !1 &&
              e.pointerType === `mouse` &&
              (h(e), e.preventDefault());
        }),
        onKeyDown: sa(i.onKeyDown, e => {
          const t = f.current !== ``;
          !(e.ctrlKey || e.altKey || e.metaKey) &&
            e.key.length === 1 &&
            ((o.hasConsumerStoppedPropagationRef.current = e.isPropagationStopped()), p(e.key)),
            (t && e.key === ` `) || (_1.includes(e.key) && (h(), e.preventDefault()));
        }),
      }),
    });
  }, `SelectTrigger`),
);
var s0 = `SelectValue`;
var c0 = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, className: r, style: i, children: a, placeholder: o = ``, ...s } = e;
    const c = e0(s0, n);
    const { onValueNodeHasChildrenChange: l } = c;
    const u = a !== void 0;
    const f = fr(t, c.onValueNodeChange);
    gi(() => {
      l(u);
    }, [l, u]);
    const p = bv(c.value);
    return F.jsx(li.span, {
      ...s,
      asChild: !p && s.asChild,
      ref: f,
      style: { pointerEvents: `none` },
      children: F.jsx(d.Fragment, { children: p ? o : a }, p ? `placeholder` : `value`),
    });
  }, `SelectValue`),
);
var l0 = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, children: r, ...i } = e;
    return F.jsx(li.span, { 'aria-hidden': !0, ...i, ref: t, children: r || `▼` });
  }, `SelectIcon`),
);
var [u0, d0] = C1(`SelectPortal`, { forceMount: void 0 });
var f0 = H(e => {
  const { __scopeSelect: t, forceMount: n, ...r } = e;
  return F.jsx(u0, {
    scope: e.__scopeSelect,
    forceMount: n,
    children: F.jsx(fc, { asChild: !0, ...r }),
  });
}, `SelectPortal`);
var p0 = `SelectContent`;
var m0 = d.forwardRef(
  H(function (e, t) {
    const n = d0(p0, e.__scopeSelect);
    const { forceMount: r = n.forceMount, ...i } = e;
    const a = e0(p0, e.__scopeSelect);
    const [o, s] = d.useState();
    return (
      gi(() => {
        s(new DocumentFragment());
      }, []),
      F.jsx(Ea, {
        present: r || a.open,
        children: ({ present: e }) =>
          e ? F.jsx(b0, { ...i, ref: t }) : F.jsx(h0, { ...i, fragment: o }),
      })
    );
  }, `SelectContent`),
);
var h0 = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, children: r, fragment: i } = e;
    return i
      ? Tn.createPortal(
          F.jsx(_0, {
            scope: n,
            children: F.jsx(b1.Slot, { scope: n, children: F.jsx(`div`, { ref: t, children: r }) }),
          }),
          i,
        )
      : null;
  }, `SelectContentFragment`),
);
var g0 = 10;
var [_0, v0] = C1(p0);
var y0 = wr(`SelectContent.RemoveScroll`);
var b0 = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n } = e;
    const {
      position: r = h1.ItemAligned,
      onCloseAutoFocus: i,
      onEscapeKeyDown: a,
      onPointerDownOutside: o,
      side: s,
      sideOffset: c,
      align: l,
      alignOffset: u,
      arrowPadding: f,
      collisionBoundary: p,
      collisionPadding: m,
      collisionStrategy: h,
      sticky: g,
      hideWhenDetached: _,
      avoidCollisions: v,
      ...y
    } = e;
    const b = e0(p0, n);
    const [x, S] = d.useState(null);
    const [C, w] = d.useState(null);
    const T = fr(t, S);
    const [E, D] = d.useState(null);
    const [O, ee] = d.useState(null);
    const te = x1(n);
    const [ne, re] = d.useState(!1);
    const ie = d.useRef(!1);
    const ae = d.useRef(!1);
    const oe = d.useRef(!1);
    const k = hc();
    d.useEffect(() => {
      if (x) {
        const e = x.ownerDocument;
        const t = [...k.elements].filter(t => t.ownerDocument === e);
        const n = df(new Set([x, ...t]), e.body);
        const r = k.subscribe(t => {
          if (t.ownerDocument === e) {
            return n.keep(t);
          }
        });
        return () => {
          r(), n();
        };
      }
    }, [x, k]),
      Ec();
    const se = d.useCallback(
      e => {
        const [t, ...n] = te().map(e => e.ref.current);
        const [r] = n.slice(-1);
        const i = document.activeElement;
        for (const n of e) {
          if (
            n === i ||
            (n?.scrollIntoView({ block: `nearest` }),
            n === t && C && (C.scrollTop = 0),
            n === r && C && (C.scrollTop = C.scrollHeight),
            n?.focus(),
            document.activeElement !== i)
          ) {
            return;
          }
        }
      },
      [te, C],
    );
    const ce = d.useCallback(() => se([E, x]), [se, E, x]);
    d.useEffect(() => {
      ne && ce();
    }, [ne, ce]);
    const { onOpenChange: le, triggerPointerDownPosRef: ue } = b;
    d.useEffect(() => {
      if (x) {
        let e = { x: 0, y: 0 };
        const t = H(t => {
          e = {
            x: Math.abs(Math.round(t.pageX) - (ue.current?.x ?? 0)),
            y: Math.abs(Math.round(t.pageY) - (ue.current?.y ?? 0)),
          };
        }, `handlePointerMove`);
        const n = H(n => {
          e.x <= 10 && e.y <= 10 ? n.preventDefault() : n.composedPath().includes(x) || le(!1),
            document.removeEventListener(`pointermove`, t),
            (ue.current = null);
        }, `handlePointerUp`);
        return (
          ue.current !== null &&
            (document.addEventListener(`pointermove`, t),
            document.addEventListener(`pointerup`, n, { capture: !0, once: !0 })),
          () => {
            document.removeEventListener(`pointermove`, t),
              document.removeEventListener(`pointerup`, n, { capture: !0 });
          }
        );
      }
    }, [x, le, ue]),
      d.useEffect(() => {
        const e = H(() => le(!1), `close`);
        return (
          window.addEventListener(`blur`, e),
          window.addEventListener(`resize`, e),
          () => {
            window.removeEventListener(`blur`, e), window.removeEventListener(`resize`, e);
          }
        );
      }, [le]);
    const [de, fe] = xv(e => {
      const t = te().filter(e => !e.disabled);
      const n = Sv(
        t,
        e,
        t.find(e => e.ref.current === document.activeElement),
      );
      n && setTimeout(() => n.ref.current?.focus());
    });
    const pe = d.useCallback(
      (e, t, n) => {
        const r = !ae.current;
        r && (ae.current = !0);
        const i = !ie.current && !n;
        (b.value !== void 0 && b.value === t) || i ? (D(e), i && (ie.current = !0)) : r && D(e);
      },
      [b.value],
    );
    const me = d.useCallback(() => x?.focus(), [x]);
    const he = d.useCallback(
      (e, t, n) => {
        if (!e) {
          return;
        }
        const r = !oe.current;
        r && (oe.current = !0);
        const i = !ie.current && !n;
        ((b.value !== void 0 && b.value === t) || i || r) && ee(e);
      },
      [b.value],
    );
    const ge = r === h1.Popper ? S0 : x0;
    const _e =
      ge === S0
        ? {
            side: s,
            sideOffset: c,
            align: l,
            alignOffset: u,
            arrowPadding: f,
            collisionBoundary: p,
            collisionPadding: m,
            collisionStrategy: h,
            sticky: g,
            hideWhenDetached: _,
            avoidCollisions: v,
          }
        : {};
    return F.jsx(_0, {
      scope: n,
      content: x,
      viewport: C,
      onViewportChange: w,
      itemRefCallback: pe,
      selectedItem: E,
      onItemLeave: me,
      itemTextRefCallback: he,
      focusSelectedItem: ce,
      selectedItemText: O,
      position: r,
      isPositioned: ne,
      searchRef: de,
      children: F.jsx(mc, {
        registry: k,
        children: F.jsx(td, {
          as: y0,
          allowPinchZoom: !0,
          children: F.jsx(bs, {
            asChild: !0,
            trapped: b.open,
            onMountAutoFocus: e => {
              e.preventDefault();
            },
            onUnmountAutoFocus: sa(i, e => {
              b.trigger?.focus({ preventScroll: !0 }), e.preventDefault();
            }),
            children: F.jsx(is, {
              asChild: !0,
              disableOutsidePointerEvents: !0,
              onEscapeKeyDown: a,
              onPointerDownOutside: o,
              onFocusOutside: e => e.preventDefault(),
              onDismiss: () => b.onOpenChange(!1),
              children: F.jsx(ge, {
                role: `listbox`,
                id: b.contentId,
                'data-state': b.open ? `open` : `closed`,
                dir: b.dir,
                onContextMenu: e => e.preventDefault(),
                ...y,
                ..._e,
                onPlaced: () => re(!0),
                ref: T,
                style: { display: `flex`, flexDirection: `column`, outline: `none`, ...y.style },
                onKeyDown: sa(y.onKeyDown, e => {
                  const t = e.ctrlKey || e.altKey || e.metaKey;
                  if (
                    (e.key === `Tab` && e.preventDefault(),
                    !t && e.key.length === 1 && fe(e.key),
                    [`ArrowUp`, `ArrowDown`, `Home`, `End`].includes(e.key))
                  ) {
                    let t = te()
                      .filter(e => !e.disabled)
                      .map(e => e.ref.current);
                    if (
                      ([`ArrowUp`, `End`].includes(e.key) && (t = t.slice().reverse()),
                      [`ArrowUp`, `ArrowDown`].includes(e.key))
                    ) {
                      const n = e.target;
                      const r = t.indexOf(n);
                      t = t.slice(r + 1);
                    }
                    setTimeout(() => se(t)), e.preventDefault();
                  }
                }),
              }),
            }),
          }),
        }),
      }),
    });
  }, `SelectContentImpl`),
);
var x0 = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, onPlaced: r, ...i } = e;
    const a = e0(p0, n);
    const o = v0(p0, n);
    const [s, c] = d.useState(null);
    const [l, u] = d.useState(null);
    const f = fr(t, u);
    const p = x1(n);
    const m = d.useRef(!1);
    const h = d.useRef(!0);
    const { viewport: g, selectedItem: _, selectedItemText: v, focusSelectedItem: y } = o;
    const b = d.useCallback(() => {
      if (a.trigger && a.valueNode && s && l && g && _ && v) {
        const e = a.trigger.getBoundingClientRect();
        const t = l.getBoundingClientRect();
        const n = a.valueNode.getBoundingClientRect();
        const i = v.getBoundingClientRect();
        if (a.dir !== g1.RTL) {
          const r = i.left - t.left;
          const a = n.left - r;
          const o = e.left - a;
          const c = e.width + o;
          const l = Math.max(c, t.width);
          const u = window.innerWidth - g0;
          const d = p1(a, [g0, Math.max(g0, u - l)]);
          (s.style.minWidth = c + `px`), (s.style.left = d + `px`);
        } else {
          const r = t.right - i.right;
          const a = window.innerWidth - n.right - r;
          const o = window.innerWidth - e.right - a;
          const c = e.width + o;
          const l = Math.max(c, t.width);
          const u = window.innerWidth - g0;
          const d = p1(a, [g0, Math.max(g0, u - l)]);
          (s.style.minWidth = c + `px`), (s.style.right = d + `px`);
        }
        const o = p();
        const c = window.innerHeight - g0 * 2;
        const u = g.scrollHeight;
        const d = window.getComputedStyle(l);
        const f = parseInt(d.borderTopWidth, 10);
        const h = parseInt(d.paddingTop, 10);
        const y = parseInt(d.borderBottomWidth, 10);
        const b = parseInt(d.paddingBottom, 10);
        const x = f + h + u + b + y;
        const S = Math.min(_.offsetHeight * 5, x);
        const C = window.getComputedStyle(g);
        const w = parseInt(C.paddingTop, 10);
        const T = parseInt(C.paddingBottom, 10);
        const E = e.top + e.height / 2 - g0;
        const D = c - E;
        const O = _.offsetHeight / 2;
        const ee = _.offsetTop + O;
        const te = f + h + ee;
        const ne = x - te;
        if (te <= E) {
          const e = o.length > 0 && _ === o[o.length - 1].ref.current;
          s.style.bottom = `0px`;
          const t = l.clientHeight - g.offsetTop - g.offsetHeight;
          const n = te + Math.max(D, O + (e ? T : 0) + t + y);
          s.style.height = n + `px`;
        } else {
          const e = o.length > 0 && _ === o[0].ref.current;
          s.style.top = `0px`;
          const t = Math.max(E, f + g.offsetTop + (e ? w : 0) + O) + ne;
          (s.style.height = t + `px`), (g.scrollTop = te - E + g.offsetTop);
        }
        (s.style.margin = `${g0}px 0`),
          (s.style.minHeight = S + `px`),
          (s.style.maxHeight = c + `px`),
          r?.(),
          requestAnimationFrame(() => (m.current = !0));
      }
    }, [p, a.trigger, a.valueNode, s, l, g, _, v, a.dir, r]);
    gi(() => b(), [b]);
    const [x, S] = d.useState();
    gi(() => {
      l && S(window.getComputedStyle(l).zIndex);
    }, [l]);
    const C = d.useCallback(
      e => {
        e && h.current === !0 && (b(), y?.(), (h.current = !1));
      },
      [b, y],
    );
    return F.jsx(C0, {
      scope: n,
      contentWrapper: s,
      shouldExpandOnScrollRef: m,
      onScrollButtonChange: C,
      children: F.jsx(`div`, {
        ref: c,
        style: { display: `flex`, flexDirection: `column`, position: `fixed`, zIndex: x },
        children: F.jsx(li.div, {
          ...i,
          ref: f,
          style: { boxSizing: `border-box`, maxHeight: `100%`, ...i.style },
        }),
      }),
    });
  }, `SelectItemAlignedPosition`),
);
var S0 = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, align: r = `start`, collisionPadding: i = g0, ...a } = e;
    const o = T1(n);
    return F.jsx(s1, {
      ...o,
      ...a,
      ref: t,
      align: r,
      collisionPadding: i,
      style: {
        boxSizing: `border-box`,
        ...a.style,
        '--radix-select-content-transform-origin': `var(--radix-popper-transform-origin)`,
        '--radix-select-content-available-width': `var(--radix-popper-available-width)`,
        '--radix-select-content-available-height': `var(--radix-popper-available-height)`,
        '--radix-select-trigger-width': `var(--radix-popper-anchor-width)`,
        '--radix-select-trigger-height': `var(--radix-popper-anchor-height)`,
      },
    });
  }, `SelectPopperPosition`),
);
var [C0, w0] = C1(p0, {});
var T0 = `SelectViewport`;
var E0 = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, nonce: r, ...i } = e;
    const a = v0(T0, n);
    const o = w0(T0, n);
    const s = fr(t, a.onViewportChange);
    const c = d.useRef(0);
    return F.jsxs(F.Fragment, {
      children: [
        F.jsx(`style`, {
          dangerouslySetInnerHTML: {
            __html: `[data-radix-select-viewport]{scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;}[data-radix-select-viewport]::-webkit-scrollbar{display:none}`,
          },
          nonce: r,
        }),
        F.jsx(b1.Slot, {
          scope: n,
          children: F.jsx(li.div, {
            'data-radix-select-viewport': ``,
            role: `presentation`,
            ...i,
            ref: s,
            style: {
              position: `relative`,
              flex: 1,
              overflowX: `hidden`,
              overflowY: `auto`,
              ...i.style,
            },
            onScroll: sa(i.onScroll, e => {
              const t = e.currentTarget;
              const { contentWrapper: n, shouldExpandOnScrollRef: r } = o;
              if (r?.current && n) {
                const e = Math.abs(c.current - t.scrollTop);
                if (e > 0) {
                  const r = window.innerHeight - g0 * 2;
                  const i = parseFloat(n.style.minHeight);
                  const a = parseFloat(n.style.height);
                  const o = Math.max(i, a);
                  if (o < r) {
                    const i = o + e;
                    const a = Math.min(r, i);
                    const s = i - a;
                    (n.style.height = a + `px`),
                      n.style.bottom === `0px` &&
                        ((t.scrollTop = s > 0 ? s : 0), (n.style.justifyContent = `flex-end`));
                  }
                }
              }
              c.current = t.scrollTop;
            }),
          }),
        }),
      ],
    });
  }, `SelectViewport`),
);
var [ev, tv] = C1(`SelectGroup`);
var nv = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, ...r } = e;
    const i = po();
    return F.jsx(ev, {
      scope: n,
      id: i,
      children: F.jsx(li.div, { role: `group`, 'aria-labelledby': i, ...r, ref: t }),
    });
  }, `SelectGroup`),
);
var rv = `SelectLabel`;
var U = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, ...r } = e;
    const i = tv(rv, n);
    return F.jsx(li.div, { id: i.id, ...r, ref: t });
  }, `SelectLabel`),
);
var iv = `SelectItem`;
var [av, ov] = C1(iv);
var sv = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, value: r, disabled: i = !1, textValue: a, ...o } = e;
    const s = e0(iv, n);
    const c = i || s.disabled === !0;
    const l = v0(iv, n);
    const u = s.value === r;
    const [f, p] = d.useState(a ?? ``);
    const [m, h] = d.useState(!1);
    const g = fr(
      t,
      So(e => l.itemRefCallback?.(e, r, c)),
    );
    const _ = po();
    const v = d.useRef(`touch`);
    function y(e) {
      (s.hasConsumerStoppedPropagationRef.current = e.isPropagationStopped()),
        s.onUserSelect(r),
        s.onOpenChange(!1);
    }
    return (
      H(y, `handleSelect`),
      F.jsx(av, {
        scope: n,
        value: r,
        disabled: c,
        textId: _,
        isSelected: u,
        onItemTextChange: d.useCallback(e => {
          p(t => t || (e?.textContent ?? ``).trim());
        }, []),
        children: F.jsx(b1.ItemSlot, {
          scope: n,
          value: r,
          disabled: c,
          textValue: f,
          children: F.jsx(li.div, {
            role: `option`,
            'aria-labelledby': _,
            'data-highlighted': m ? `` : void 0,
            'aria-selected': u && m,
            'data-state': u ? `checked` : `unchecked`,
            'aria-disabled': c || void 0,
            'data-disabled': c ? `` : void 0,
            tabIndex: c ? void 0 : -1,
            ...o,
            ref: g,
            onFocus: sa(o.onFocus, () => h(!0)),
            onBlur: sa(o.onBlur, () => h(!1)),
            onClick: sa(o.onClick, e => {
              c || (v.current !== `mouse` && y(e));
            }),
            onPointerUp: sa(o.onPointerUp, e => {
              c || (v.current === `mouse` && y(e));
            }),
            onPointerDown: sa(o.onPointerDown, e => {
              v.current = e.pointerType;
            }),
            onPointerMove: sa(o.onPointerMove, e => {
              (v.current = e.pointerType),
                c
                  ? l.onItemLeave?.()
                  : v.current === `mouse` && e.currentTarget.focus({ preventScroll: !0 });
            }),
            onPointerLeave: sa(o.onPointerLeave, e => {
              e.currentTarget === document.activeElement && l.onItemLeave?.();
            }),
            onKeyDown: sa(o.onKeyDown, e => {
              c ||
                e.target !== e.currentTarget ||
                ((l.searchRef?.current === `` || e.key !== ` `) &&
                  (v1.includes(e.key) && y(e), e.key === ` ` && e.preventDefault()));
            }),
          }),
        }),
      })
    );
  }, `SelectItem`),
);
var cv = `SelectItemText`;
var lv = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, className: r, style: i, ...a } = e;
    const o = e0(cv, n);
    const s = v0(cv, n);
    const c = ov(cv, n);
    const l = n0(cv, n);
    const [u, f] = d.useState(null);
    const p = So(e => s.itemTextRefCallback?.(e, c.value, c.disabled));
    const m = fr(t, f, c.onItemTextChange, p);
    const h = u?.textContent;
    const g = d.useMemo(
      () => F.jsx(`option`, { value: c.value, disabled: c.disabled, children: h }, c.value),
      [c.disabled, c.value, h],
    );
    const { onNativeOptionAdd: _, onNativeOptionRemove: v } = l;
    return (
      gi(() => (_(g), () => v(g)), [_, v, g]),
      F.jsxs(F.Fragment, {
        children: [
          F.jsx(li.span, { id: c.textId, ...a, ref: m }),
          c.isSelected && o.valueNode && !o.valueNodeHasChildren && !bv(o.value)
            ? Tn.createPortal(a.children, o.valueNode)
            : null,
        ],
      })
    );
  }, `SelectItemText`),
);
var uv = `SelectItemIndicator`;
var dv = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, ...r } = e;
    return ov(uv, n).isSelected ? F.jsx(li.span, { 'aria-hidden': !0, ...r, ref: t }) : null;
  }, `SelectItemIndicator`),
);
var fv = `SelectScrollUpButton`;
var pv = d.forwardRef(
  H(function (e, t) {
    const n = v0(fv, e.__scopeSelect);
    const r = w0(fv, e.__scopeSelect);
    const [i, a] = d.useState(!1);
    const o = fr(t, r.onScrollButtonChange);
    return (
      gi(() => {
        if (n.viewport && n.isPositioned) {
          const e = function () {
            const e = t.scrollTop > 0;
            a(e);
          };
          H(e, `handleScroll`);
          const t = n.viewport;
          return (e(), t.addEventListener(`scroll`, e), () => t.removeEventListener(`scroll`, e));
        }
      }, [n.viewport, n.isPositioned]),
      i
        ? F.jsx(gv, {
            ...e,
            ref: o,
            onAutoScroll: () => {
              const { viewport: e, selectedItem: t } = n;
              e && t && (e.scrollTop -= t.offsetHeight);
            },
          })
        : null
    );
  }, `SelectScrollUpButton`),
);
var mv = `SelectScrollDownButton`;
var hv = d.forwardRef(
  H(function (e, t) {
    const n = v0(mv, e.__scopeSelect);
    const r = w0(mv, e.__scopeSelect);
    const [i, a] = d.useState(!1);
    const o = fr(t, r.onScrollButtonChange);
    return (
      gi(() => {
        if (n.viewport && n.isPositioned) {
          const e = function () {
            const e = t.scrollHeight - t.clientHeight;
            const n = Math.ceil(t.scrollTop) < e;
            a(n);
          };
          H(e, `handleScroll`);
          const t = n.viewport;
          return (e(), t.addEventListener(`scroll`, e), () => t.removeEventListener(`scroll`, e));
        }
      }, [n.viewport, n.isPositioned]),
      i
        ? F.jsx(gv, {
            ...e,
            ref: o,
            onAutoScroll: () => {
              const { viewport: e, selectedItem: t } = n;
              e && t && (e.scrollTop += t.offsetHeight);
            },
          })
        : null
    );
  }, `SelectScrollDownButton`),
);
var gv = d.forwardRef(
  H(function (e, t) {
    const { __scopeSelect: n, onAutoScroll: r, ...i } = e;
    const a = v0(`SelectScrollButton`, n);
    const o = d.useRef(null);
    const s = x1(n);
    const c = d.useCallback(() => {
      o.current !== null && (window.clearInterval(o.current), (o.current = null));
    }, []);
    return (
      d.useEffect(() => () => c(), [c]),
      gi(() => {
        s()
          .find(e => e.ref.current === document.activeElement)
          ?.ref.current?.scrollIntoView({ block: `nearest` });
      }, [s]),
      F.jsx(li.div, {
        'aria-hidden': !0,
        ...i,
        ref: t,
        style: { flexShrink: 0, ...i.style },
        onPointerDown: sa(i.onPointerDown, () => {
          o.current === null && (o.current = window.setInterval(r, 50));
        }),
        onPointerMove: sa(i.onPointerMove, () => {
          a.onItemLeave?.(), o.current === null && (o.current = window.setInterval(r, 50));
        }),
        onPointerLeave: sa(i.onPointerLeave, () => {
          c();
        }),
      })
    );
  }, `SelectScrollButtonImpl`),
);
var _v = `SelectBubbleInput`;
var vv = d.forwardRef(
  H(function ({ __scopeSelect: e, ...t }, n) {
    const r = e0(_v, e);
    const {
      value: i,
      onValueChange: a,
      required: o,
      disabled: s,
      name: c,
      autoComplete: l,
      form: u,
      userSelection: f,
    } = r;
    const { nativeOptions: p, nativeSelectKey: m } = r;
    const h = d.useRef(null);
    const g = fr(n, h);
    const _ = i ?? ``;
    const v = d.useRef(_);
    const y = d.useRef(f);
    const b = d.useRef(!1);
    const x = Array.from(p).some(e => (e.props.value ?? ``) === ``);
    return (
      d.useEffect(() => {
        const e = h.current;
        if (!e) {
          return;
        }
        const t = window.HTMLSelectElement.prototype;
        const n = Object.getOwnPropertyDescriptor(t, `value`).set;
        const r = f !== null && f !== y.current;
        y.current = f;
        const i = v.current !== _;
        v.current = _;
        const a = r && i;
        if (r && !i && f.value !== _ && !f.hasConsumerStoppedPropagation && n) {
          b.current = !0;
          try {
            n.call(e, f.value), e.dispatchEvent(new Event(`change`, { bubbles: !0 }));
          } finally {
            (b.current = !1), n.call(e, _);
          }
          return;
        }
        const o = a && !f.hasConsumerStoppedPropagation;
        if (i && n) {
          const t = new Event(`change`, { bubbles: o });
          n.call(e, _), e.dispatchEvent(t);
        }
      }, [_, f]),
      F.jsxs(
        li.select,
        {
          'aria-hidden': !0,
          required: o,
          tabIndex: -1,
          name: c,
          autoComplete: l,
          disabled: s,
          form: u,
          onChange: e => {
            b.current || a(e.target.value);
          },
          ...t,
          style: { ...di, ...t.style },
          ref: g,
          defaultValue: _,
          children: [bv(i) && !x ? F.jsx(`option`, { value: `` }) : null, Array.from(p)],
        },
        m,
      )
    );
  }, `SelectBubbleInput`),
);
function yv(e) {
  return typeof e == `function`;
}
H(yv, `isFunction`);
function bv(e) {
  return e === `` || e === void 0;
}
H(bv, `shouldShowPlaceholder`);
function xv(e) {
  const t = So(e);
  const n = d.useRef(``);
  const r = d.useRef(0);
  const i = d.useCallback(
    e => {
      const i = n.current + e;
      t(i);
      function a(e) {
        (n.current = e),
          window.clearTimeout(r.current),
          e !== `` && (r.current = window.setTimeout(() => a(``), 1e3));
      }
      H(a, `updateSearch`), a(i);
    },
    [t],
  );
  const a = d.useCallback(() => {
    (n.current = ``), window.clearTimeout(r.current);
  }, []);
  return (d.useEffect(() => () => window.clearTimeout(r.current), []), [n, i, a]);
}
H(xv, `useTypeaheadSearch`);
function Sv(e, t, n) {
  const r = t.length > 1 && Array.from(t).every(e => e === t[0]) ? t[0] : t;
  const i = n ? e.indexOf(n) : -1;
  let a = Cv(e, Math.max(i, 0));
  r.length === 1 && (a = a.filter(e => e !== n));
  const o = a.find(e => e.textValue.toLowerCase().startsWith(r.toLowerCase()));
  return o === n ? void 0 : o;
}
H(Sv, `findNextItem`);
function Cv(e, t) {
  return e.map((n, r) => e[(t + r) % e.length]);
}
H(Cv, `wrapArray`);
var wv = Object.defineProperty;
var Tv = (e, t) => wv(e, `name`, { value: t, configurable: !0 });
var Ev = `Switch`;
var [ey, ty] = mi(Ev);
var [ny, ry] = ey(Ev);
function iy(e) {
  const {
    __scopeSwitch: t,
    checked: n,
    children: r,
    defaultChecked: i,
    disabled: a,
    form: o,
    name: s,
    onCheckedChange: c,
    required: l,
    value: u = `on`,
    internal_do_not_use_render: f,
  } = e;
  const [p, m] = ya({ prop: n, defaultProp: i ?? !1, onChange: c, caller: Ev });
  const [h, g] = d.useState(null);
  const [_, v] = d.useState(null);
  const [y, b] = d.useState(null);
  const x = yp();
  const S = {
    checked: p,
    setChecked: m,
    disabled: a,
    control: h,
    setControl: g,
    name: s,
    form: o,
    value: u,
    userClick: y,
    onUserClick: b,
    required: l,
    defaultChecked: i,
    isFormControl: h ? !!o || !!h.closest(`form`) : !x,
    bubbleInput: _,
    setBubbleInput: v,
  };
  return F.jsx(ny, { scope: t, ...S, children: fy(f) ? f(S) : r });
}
Tv(iy, `SwitchProvider`);
var ay = `SwitchTrigger`;
var oy = d.forwardRef(
  Tv(function ({ __scopeSwitch: e, onClick: t, ...n }, r) {
    const {
      control: i,
      form: a,
      value: o,
      disabled: s,
      checked: c,
      required: l,
      setControl: u,
      setChecked: f,
      onUserClick: p,
      isFormControl: m,
      bubbleInput: h,
    } = ry(ay, e);
    const g = fr(r, u);
    const _ = d.useRef(c);
    return (
      d.useEffect(() => {
        const e = a ? i?.ownerDocument.getElementById(a) : i?.form;
        if (e instanceof HTMLFormElement) {
          const t = Tv(() => f(_.current), `reset`);
          return (e.addEventListener(`reset`, t), () => e.removeEventListener(`reset`, t));
        }
      }, [i, a, f]),
      F.jsx(li.button, {
        type: `button`,
        role: `switch`,
        'aria-checked': c,
        'aria-required': l,
        'data-state': py(c),
        'data-disabled': s ? `` : void 0,
        disabled: s,
        value: o,
        ...n,
        ref: g,
        onClick: sa(t, e => {
          const t = e.isPropagationStopped();
          p({ requestedChecked: !c, hasConsumerStoppedPropagation: t }),
            f(e => !e),
            h && m && (t || e.stopPropagation());
        }),
      })
    );
  }, `SwitchTrigger`),
);
var sy = d.forwardRef(
  Tv(function (e, t) {
    const {
      __scopeSwitch: n,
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
    return F.jsx(iy, {
      __scopeSwitch: n,
      checked: i,
      defaultChecked: a,
      disabled: s,
      required: o,
      onCheckedChange: l,
      name: r,
      form: u,
      value: c,
      internal_do_not_use_render: ({ isFormControl: e }) =>
        F.jsxs(F.Fragment, {
          children: [
            F.jsx(oy, { ...d, ref: t, __scopeSwitch: n }),
            e && F.jsx(dy, { __scopeSwitch: n }),
          ],
        }),
    });
  }, `Switch`),
);
var cy = `SwitchThumb`;
var ly = d.forwardRef(
  Tv(function (e, t) {
    const { __scopeSwitch: n, ...r } = e;
    const i = ry(cy, n);
    return F.jsx(li.span, {
      'data-state': py(i.checked),
      'data-disabled': i.disabled ? `` : void 0,
      ...r,
      ref: t,
    });
  }, `SwitchThumb`),
);
var uy = `SwitchBubbleInput`;
var dy = d.forwardRef(
  Tv(function ({ __scopeSwitch: e, onClick: t, ...n }, r) {
    const {
      control: i,
      userClick: a,
      checked: o,
      defaultChecked: s,
      required: c,
      disabled: l,
      name: u,
      value: f,
      form: p,
      bubbleInput: m,
      setBubbleInput: h,
    } = ry(uy, e);
    const g = fr(r, h);
    const _ = xp(i);
    const v = d.useRef(!1);
    const y = d.useRef(o);
    const b = d.useRef(a);
    const x = d.useRef(null);
    d.useEffect(() => {
      const e = m;
      if (!e) {
        return;
      }
      const t = window.HTMLInputElement.prototype;
      const n = Object.getOwnPropertyDescriptor(t, `checked`).set;
      if (!n) {
        return;
      }
      const r = y.current !== o;
      y.current = o;
      const i = a !== null && a !== b.current;
      if (((b.current = a), i)) {
        (x.current = r ? null : a),
          r && n.call(e, o),
          e.dispatchEvent(new Event(`click`, { bubbles: !a.hasConsumerStoppedPropagation }));
      } else if (r) {
        const t = x.current;
        x.current = null;
        const r = t?.requestedChecked === o;
        (v.current = !0),
          n.call(e, o),
          e.dispatchEvent(new Event(`click`, { bubbles: !(r && t.hasConsumerStoppedPropagation) })),
          (v.current = !1);
      }
    }, [m, o, a]);
    const S = d.useRef(o);
    return F.jsx(li.input, {
      type: `checkbox`,
      'aria-hidden': !0,
      defaultChecked: s ?? S.current,
      required: c,
      disabled: l,
      name: u,
      value: f,
      form: p,
      ...n,
      tabIndex: -1,
      ref: g,
      onClick: sa(t, e => {
        v.current && e.stopPropagation();
      }),
      style: {
        ...n.style,
        ..._,
        position: `absolute`,
        pointerEvents: `none`,
        opacity: 0,
        margin: 0,
        transform: `translateX(-100%)`,
      },
    });
  }, `SwitchBubbleInput`),
);
function fy(e) {
  return typeof e == `function`;
}
Tv(fy, `isFunction`);
function py(e) {
  return e ? `checked` : `unchecked`;
}
Tv(py, `getState`);
var my = sr(
  `inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm cursor-pointer no-underline font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,opacity,scale] duration-(--snap-time) ease-(--snap) [-webkit-tap-highlight-color:transparent] outline-none active:scale-[.97] active:duration-75 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
  {
    variants: {
      variant: {
        default: `bg-primary text-primary-foreground hover:bg-primary/90`,
        destructive: `bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40`,
        outline: `border bg-background hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50`,
        secondary: `bg-secondary text-secondary-foreground hover:bg-secondary/80`,
        ghost: `hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50`,
        link: `text-primary underline-offset-4 hover:underline`,
      },
      size: {
        default: `h-11 px-5 has-[>svg]:px-4 pointer-fine:h-10`,
        xs: `h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3`,
        sm: `h-11 px-4 pointer-fine:h-9 has-[>svg]:px-3`,
        lg: `h-12 px-6 text-[15px]`,
        icon: `size-11 active:scale-90 pointer-fine:size-9`,
        'icon-xs': `size-6 rounded-md [&_svg:not([class*='size-'])]:size-3`,
        'icon-sm': `size-8`,
        'icon-lg': `size-10`,
      },
    },
    defaultVariants: { variant: `default`, size: `default` },
  },
);
function hy({ className: e, variant: t = `default`, size: n = `default`, asChild: r = !1, ...i }) {
  const a = r ? Tr : `button`;
  return F.jsx(a, {
    'data-slot': `button`,
    'data-variant': t,
    'data-size': n,
    className: gn(my({ variant: t, size: n, className: e })),
    ...i,
  });
}
var gy = e =>
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(e)
    ? e
    : (e.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join(`-`).toLowerCase();
function _y(e, t, n = []) {
  if (t == null) {
    throw Error(`[lucide]: iconNode is required when icon name is used`);
  }
  return { name: gy(e), size: 24, node: t, ...(n.length > 0 ? { aliases: n } : {}) };
}
var vy = e => {
  let t = ``;
  let n = !1;
  for (const r of e) {
    r === `-` || r === `_` || r <= ` `
      ? (n = t.length > 0)
      : (t.length === 0 ? (t += r.toLowerCase()) : (t += n ? r.toUpperCase() : r), (n = !1));
  }
  return t;
};
var yy = e => {
  const t = vy(e);
  return t.charAt(0).toUpperCase() + t.slice(1);
};
var by = (...e) => {
  const t = new Set();
  for (const n of e) {
    if (typeof n == `string`) {
      for (const e of n.split(/\s+/)) {
        e && t.add(e);
      }
    }
  }
  return [...t].join(` `);
};
var xy = {
  xmlns: `http://www.w3.org/2000/svg`,
  width: 24,
  height: 24,
  viewBox: `0 0 24 24`,
  fill: `none`,
  stroke: `currentColor`,
  'stroke-width': 2,
  'stroke-linecap': `round`,
  'stroke-linejoin': `round`,
};
function Sy(e) {
  return e != null;
}
function Cy(e, t = {}) {
  const n = t.attributeNames ?? {};
  const r = e => n[e] ?? e;
  const i = e.size ?? e.width ?? xy.width;
  const a = e.size ?? e.height ?? xy.height;
  const o =
    e.aliases?.filter(e => typeof e == `string` && e.trim() !== ``).map(e => `lucide-${e}`) ?? [];
  const s = [...(e.name ? [`lucide-${e.name}`] : []), ...o];
  const c = t.className?.split(` `).filter(Boolean) ?? [];
  const l = t.includeDefaultClasses === !1 ? by(...c) : by(`lucide`, ...s, ...c);
  let u = t.strokeWidth ?? xy[`stroke-width`];
  if (t.absoluteStrokeWidth) {
    const n =
      (Number(u) * Number(e.size ?? e.width ?? xy.width)) / Number(t.size ?? t.width ?? xy.width);
    Number.isFinite(n) && (u = n);
  }
  return [
    `svg`,
    {
      ...Object.entries(xy).reduce((e, [t, n]) => ((e[r(t)] = n), e), {}),
      ...(`color` in t && t.color && { [r(`stroke`)]: t.color }),
      ...(`size` in t && Sy(t.size) && { [r(`width`)]: t.size, [r(`height`)]: t.size }),
      ...(`width` in t && Sy(t.width) && { [r(`width`)]: t.width }),
      ...(`height` in t && Sy(t.height) && { [r(`height`)]: t.height }),
      [r(`stroke-width`)]: u,
      ...(l && { [r(`class`)]: l }),
      [r(`viewBox`)]: `0 0 ${i} ${a}`,
      ...(t.hasA11yProp === !1 ? { [r(`aria-hidden`)]: `true` } : {}),
      ...(`attributes` in t && t.attributes),
    },
    e.node.map(e => {
      const [n, i, a] = e;
      const o = t.nonScalingStroke ? { [r(`vector-effect`)]: `non-scaling-stroke`, ...i } : i;
      return a ? [n, o, a] : [n, o];
    }),
  ];
}
function wy(e, t = {}) {
  return Cy(e, {
    ...t,
    attributeNames: {
      ...t.attributeNames,
      class: `className`,
      'stroke-width': `strokeWidth`,
      'stroke-linecap': `strokeLinecap`,
      'stroke-linejoin': `strokeLinejoin`,
      'vector-effect': `vectorEffect`,
    },
  });
}
var Ty = e => {
  if (typeof e != `object` || !e) {
    return !1;
  }
  for (const t in e) {
    if (
      Object.prototype.hasOwnProperty.call(e, t) &&
      (t.startsWith(`aria-`) || t === `role` || t === `title`) &&
      e[t] != null
    ) {
      return !0;
    }
  }
  return !1;
};
var W = d.createContext({});
var Ey = () => d.useContext(W);
var G = d.forwardRef(
  (
    {
      color: e,
      size: t,
      width: n,
      height: r,
      strokeWidth: i,
      absoluteStrokeWidth: a,
      nonScalingStroke: o,
      className: s = ``,
      children: c,
      iconNode: l = [],
      icon: u = { node: l, aliases: [], size: 24 },
      ...f
    },
    p,
  ) => {
    const {
      size: m = 24,
      strokeWidth: h = 2,
      absoluteStrokeWidth: g = !1,
      nonScalingStroke: _ = !1,
      color: v = `currentColor`,
      className: y = ``,
    } = Ey() ?? {};
    const b = Ty(f);
    const [x, S, C = []] = wy(u, {
      color: e ?? v,
      width: n ?? t ?? m,
      height: r ?? t ?? m,
      strokeWidth: i ?? h,
      absoluteStrokeWidth: a ?? g,
      nonScalingStroke: o ?? _,
      className: by(y, s),
      hasA11yProp: b,
      attributes: f,
    });
    return d.createElement(x, { ref: p, ...S }, [
      ...C.map(([e, t]) => d.createElement(e, t)),
      ...(Array.isArray(c) ? c : [c]),
    ]);
  },
);
function K(e, t = [], n = []) {
  const r = typeof e == `string` ? _y(e, t, n) : e;
  const i = d.forwardRef(({ className: e, ...t }, n) =>
    d.createElement(G, { ref: n, icon: r, className: e, ...t }),
  );
  return (r.name && (i.displayName = yy(r.name)), i);
}
var q = {
  name: `app-window`,
  size: 24,
  node: [
    [`rect`, { x: `2`, y: `4`, width: `20`, height: `16`, rx: `2`, key: `izxlao` }],
    [`path`, { d: `M14 4v4`, key: `o72zus` }],
    [`path`, { d: `M18 4v4`, key: `3b56o8` }],
    [`path`, { d: `M2 8h20`, key: `d11cs7` }],
  ],
};
q.node;
var e2 = K(q);
var t2 = {
  name: `arrow-left-right`,
  size: 24,
  node: [
    [`path`, { d: `M8 3 4 7l4 4`, key: `9rb6wj` }],
    [`path`, { d: `M4 7h16`, key: `6tx8e3` }],
    [`path`, { d: `m16 21 4-4-4-4`, key: `siv7j2` }],
    [`path`, { d: `M20 17H4`, key: `h6l3hr` }],
  ],
};
t2.node;
var n2 = K(t2);
var r2 = {
  name: `barcode`,
  size: 24,
  node: [
    [`path`, { d: `M3 5v14`, key: `1nt18q` }],
    [`path`, { d: `M8 5v14`, key: `1ybrkv` }],
    [`path`, { d: `M12 5v14`, key: `s699le` }],
    [`path`, { d: `M17 5v14`, key: `ycjyhj` }],
    [`path`, { d: `M21 5v14`, key: `nzette` }],
  ],
};
r2.node;
var i2 = K(r2);
var a2 = {
  name: `bell`,
  size: 24,
  node: [
    [`path`, { d: `M10.268 21a2 2 0 0 0 3.464 0`, key: `vwvbt9` }],
    [
      `path`,
      {
        d: `M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326`,
        key: `11g9vi`,
      },
    ],
  ],
};
a2.node;
var o2 = K(a2);
var s2 = {
  name: `calendar-plus`,
  size: 24,
  node: [
    [`path`, { d: `M16 18h6`, key: `987eiv` }],
    [`path`, { d: `M16 2v3`, key: `otl347` }],
    [`path`, { d: `M19 15v6`, key: `10aioa` }],
    [`path`, { d: `M21 11.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.3`, key: `19px6g` }],
    [`path`, { d: `M3 9h18`, key: `1pudct` }],
    [`path`, { d: `M8 2v3`, key: `1ioesn` }],
  ],
};
s2.node;
var c2 = K(s2);
var l2 = {
  name: `calendar`,
  size: 24,
  node: [
    [`path`, { d: `M8 2v3`, key: `1ioesn` }],
    [`path`, { d: `M16 2v3`, key: `otl347` }],
    [`rect`, { x: `3`, y: `3`, width: `18`, height: `18`, rx: `2`, key: `h1oib` }],
    [`path`, { d: `M3 9h18`, key: `1pudct` }],
  ],
};
l2.node;
var u2 = K(l2);
var d2 = {
  name: `camera`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z`,
        key: `18u6gg`,
      },
    ],
    [`circle`, { cx: `12`, cy: `13`, r: `3`, key: `1vg3eu` }],
  ],
};
d2.node;
var f2 = K(d2);
var p2 = {
  name: `check-check`,
  size: 24,
  node: [
    [`path`, { d: `M18 6 7 17l-5-5`, key: `116fxf` }],
    [`path`, { d: `m22 10-7.5 7.5L13 16`, key: `ke71qq` }],
  ],
};
p2.node;
var m2 = K(p2);
var h2 = { name: `check`, size: 24, node: [[`path`, { d: `M20 6 9 17l-5-5`, key: `1gmf2c` }]] };
h2.node;
var g2 = K(h2);
var _2 = { name: `chevron-down`, size: 24, node: [[`path`, { d: `m6 9 6 6 6-6`, key: `qrunsl` }]] };
_2.node;
var v2 = K(_2);
var y2 = {
  name: `chevron-left`,
  size: 24,
  node: [[`path`, { d: `m15 18-6-6 6-6`, key: `1wnfg3` }]],
};
y2.node;
var b2 = K(y2);
var x2 = { name: `chevron-up`, size: 24, node: [[`path`, { d: `m18 15-6-6-6 6`, key: `153udz` }]] };
x2.node;
var S2 = K(x2);
var C2 = {
  name: `chevron-right`,
  size: 24,
  node: [[`path`, { d: `m9 18 6-6-6-6`, key: `mthhwq` }]],
};
C2.node;
var w2 = K(C2);
var T2 = {
  name: `cloud-drizzle`,
  size: 24,
  node: [
    [`path`, { d: `M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242`, key: `1pljnt` }],
    [`path`, { d: `M8 19v1`, key: `1dk2by` }],
    [`path`, { d: `M8 14v1`, key: `84yxot` }],
    [`path`, { d: `M16 19v1`, key: `v220m7` }],
    [`path`, { d: `M16 14v1`, key: `g12gj6` }],
    [`path`, { d: `M12 21v1`, key: `q8vafk` }],
    [`path`, { d: `M12 16v1`, key: `1mx6rx` }],
  ],
};
T2.node;
var E2 = K(T2);
var e4 = {
  name: `cloud-fog`,
  size: 24,
  node: [
    [`path`, { d: `M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242`, key: `1pljnt` }],
    [`path`, { d: `M16 17H7`, key: `pygtm1` }],
    [`path`, { d: `M17 21H9`, key: `1u2q02` }],
  ],
};
e4.node;
var t4 = K(e4);
var n4 = {
  name: `cloud-hail`,
  size: 24,
  node: [
    [`path`, { d: `M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242`, key: `1pljnt` }],
    [`path`, { d: `M16 14v2`, key: `a1is7l` }],
    [`path`, { d: `M8 14v2`, key: `1e9m6t` }],
    [`path`, { d: `M16 20h.01`, key: `xwek51` }],
    [`path`, { d: `M8 20h.01`, key: `1vjney` }],
    [`path`, { d: `M12 16v2`, key: `z66u1j` }],
    [`path`, { d: `M12 22h.01`, key: `1urd7a` }],
  ],
};
n4.node;
var r4 = K(n4);
var i4 = {
  name: `cloud-lightning`,
  size: 24,
  node: [
    [`path`, { d: `M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973`, key: `1cez44` }],
    [`path`, { d: `m13 12-3 5h4l-3 5`, key: `1t22er` }],
  ],
};
i4.node;
var a4 = K(i4);
var o4 = {
  name: `cloud-moon`,
  size: 24,
  node: [
    [`path`, { d: `M13 16a3 3 0 0 1 0 6H7a5 5 0 1 1 4.9-6z`, key: `ie2ih4` }],
    [
      `path`,
      {
        d: `M18.376 14.512a6 6 0 0 0 3.461-4.127c.148-.625-.659-.97-1.248-.714a4 4 0 0 1-5.259-5.26c.255-.589-.09-1.395-.716-1.248a6 6 0 0 0-4.594 5.36`,
        key: `zwnc1e`,
      },
    ],
  ],
};
o4.node;
var s4 = K(o4);
var c4 = {
  name: `cloud-rain`,
  size: 24,
  node: [
    [`path`, { d: `M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242`, key: `1pljnt` }],
    [`path`, { d: `M16 14v6`, key: `1j4efv` }],
    [`path`, { d: `M8 14v6`, key: `17c4r9` }],
    [`path`, { d: `M12 16v6`, key: `c8a4gj` }],
  ],
};
c4.node;
var l4 = K(c4);
var u4 = {
  name: `cloud-snow`,
  size: 24,
  node: [
    [`path`, { d: `M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242`, key: `1pljnt` }],
    [`path`, { d: `M8 15h.01`, key: `a7atzg` }],
    [`path`, { d: `M8 19h.01`, key: `puxtts` }],
    [`path`, { d: `M12 17h.01`, key: `p32p05` }],
    [`path`, { d: `M12 21h.01`, key: `h35vbk` }],
    [`path`, { d: `M16 15h.01`, key: `rnfrdf` }],
    [`path`, { d: `M16 19h.01`, key: `1vcnzz` }],
  ],
};
u4.node;
var d4 = K(u4);
var f4 = {
  name: `cloud-sun`,
  size: 24,
  node: [
    [`path`, { d: `M12 2v2`, key: `tus03m` }],
    [`path`, { d: `m4.93 4.93 1.41 1.41`, key: `149t6j` }],
    [`path`, { d: `M20 12h2`, key: `1q8mjw` }],
    [`path`, { d: `m19.07 4.93-1.41 1.41`, key: `1shlcs` }],
    [`path`, { d: `M15.947 12.65a4 4 0 0 0-5.925-4.128`, key: `dpwdj0` }],
    [`path`, { d: `M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6`, key: `13v94r` }],
  ],
};
f4.node;
var p4 = K(f4);
var m4 = {
  name: `cloud`,
  size: 24,
  node: [[`path`, { d: `M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9`, key: `1dankx` }]],
};
m4.node;
var h4 = K(m4);
var g4 = {
  name: `delete`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z`,
        key: `1yo7s0`,
      },
    ],
    [`path`, { d: `m12 9 6 6`, key: `anjzzh` }],
    [`path`, { d: `m18 9-6 6`, key: `1fp51s` }],
  ],
};
g4.node;
var _4 = K(g4);
var v4 = {
  name: `dock`,
  size: 24,
  node: [
    [`path`, { d: `M2 8h20`, key: `d11cs7` }],
    [`rect`, { width: `20`, height: `16`, x: `2`, y: `4`, rx: `2`, key: `18n3k1` }],
    [`path`, { d: `M6 16h12`, key: `u522kt` }],
  ],
};
v4.node;
var y4 = K(v4);
var b4 = {
  name: `download`,
  size: 24,
  node: [
    [`path`, { d: `M12 15V3`, key: `m9g1x1` }],
    [`path`, { d: `M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4`, key: `ih7n3h` }],
    [`path`, { d: `m7 10 5 5 5-5`, key: `brsn70` }],
  ],
};
b4.node;
var x4 = K(b4);
var S4 = {
  name: `droplets`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05`,
        key: `1y4i2v`,
      },
    ],
    [
      `path`,
      {
        d: `M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97`,
        key: `6i0rpb`,
      },
    ],
  ],
};
S4.node;
var C4 = K(S4);
var w4 = {
  name: `ellipsis-vertical`,
  size: 24,
  node: [
    [`circle`, { cx: `12`, cy: `12`, r: `1`, key: `41hilf` }],
    [`circle`, { cx: `12`, cy: `5`, r: `1`, key: `gxeob9` }],
    [`circle`, { cx: `12`, cy: `19`, r: `1`, key: `lyex9k` }],
  ],
  aliases: [`more-vertical`],
};
w4.node;
var T4 = K(w4);
var E4 = {
  name: `ellipsis`,
  size: 24,
  node: [
    [`circle`, { cx: `12`, cy: `12`, r: `1`, key: `41hilf` }],
    [`circle`, { cx: `19`, cy: `12`, r: `1`, key: `1wjl8i` }],
    [`circle`, { cx: `5`, cy: `12`, r: `1`, key: `1pcz8c` }],
  ],
  aliases: [`more-horizontal`],
};
E4.node;
var e3 = K(E4);
var t3 = {
  name: `eye-off`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49`,
        key: `sschsj`,
      },
    ],
    [`path`, { d: `M14.084 14.158a3 3 0 0 1-4.242-4.242`, key: `151rxh` }],
    [
      `path`,
      {
        d: `M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143`,
        key: `13bj9a`,
      },
    ],
    [`path`, { d: `m2 2 20 20`, key: `1ooewy` }],
  ],
};
t3.node;
var n3 = K(t3);
var r3 = {
  name: `eye`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0`,
        key: `1nclc0`,
      },
    ],
    [`circle`, { cx: `12`, cy: `12`, r: `3`, key: `1v7zrd` }],
  ],
};
r3.node;
var i3 = K(r3);
var a3 = {
  name: `hand`,
  size: 24,
  node: [
    [`path`, { d: `M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2`, key: `9oxfbm` }],
    [`path`, { d: `M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2`, key: `xd57qx` }],
    [`path`, { d: `M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8`, key: `1ej2ej` }],
    [
      `path`,
      {
        d: `M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15`,
        key: `1s1gnw`,
      },
    ],
  ],
};
a3.node;
var o3 = K(a3);
var s3 = {
  name: `heart`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5`,
        key: `mvr1a0`,
      },
    ],
  ],
};
s3.node;
var c3 = K(s3);
var l3 = {
  name: `house`,
  size: 24,
  node: [
    [`path`, { d: `M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8`, key: `5wwlr5` }],
    [
      `path`,
      {
        d: `M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z`,
        key: `r6nss1`,
      },
    ],
  ],
  aliases: [`home`],
};
l3.node;
var u3 = K(l3);
var d3 = {
  name: `image`,
  size: 24,
  node: [
    [`rect`, { width: `18`, height: `18`, x: `3`, y: `3`, rx: `2`, ry: `2`, key: `1m3agn` }],
    [`circle`, { cx: `9`, cy: `9`, r: `2`, key: `af1f0g` }],
    [`path`, { d: `m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21`, key: `1xmnt7` }],
  ],
};
d3.node;
var f3 = K(d3);
var p3 = {
  name: `layers`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z`,
        key: `zw3jo`,
      },
    ],
    [
      `path`,
      {
        d: `M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12`,
        key: `1wduqc`,
      },
    ],
    [
      `path`,
      {
        d: `M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17`,
        key: `kqbvx6`,
      },
    ],
  ],
  aliases: [`layers-3`],
};
p3.node;
var m3 = K(p3);
var h3 = {
  name: `link-horizontal`,
  size: 24,
  node: [
    [`path`, { d: `M9 17H7A5 5 0 0 1 7 7h2`, key: `8i5ue5` }],
    [`path`, { d: `M15 7h2a5 5 0 1 1 0 10h-2`, key: `1b9ql8` }],
    [`line`, { x1: `8`, x2: `16`, y1: `12`, y2: `12`, key: `1jonct` }],
  ],
  aliases: [`link-2`],
};
h3.node;
var g3 = K(h3);
var _3 = {
  name: `loader-circle`,
  size: 24,
  node: [[`path`, { d: `M21 12a9 9 0 1 1-6.219-8.56`, key: `13zald` }]],
  aliases: [`loader-2`],
};
_3.node;
var v3 = K(_3);
var y3 = {
  name: `log-out`,
  size: 24,
  node: [
    [`path`, { d: `m16 17 5-5-5-5`, key: `1bji2h` }],
    [`path`, { d: `M21 12H9`, key: `dn1m92` }],
    [`path`, { d: `M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4`, key: `1uf3rs` }],
  ],
};
y3.node;
var b3 = K(y3);
var x3 = {
  name: `luggage`,
  size: 24,
  node: [
    [
      `path`,
      { d: `M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2`, key: `1m57jg` },
    ],
    [`path`, { d: `M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14`, key: `1l99gc` }],
    [`path`, { d: `M10 20h4`, key: `ni2waw` }],
    [`circle`, { cx: `16`, cy: `20`, r: `2`, key: `1vifvg` }],
    [`circle`, { cx: `8`, cy: `20`, r: `2`, key: `ckkr5m` }],
  ],
};
x3.node;
var S3 = K(x3);
var C3 = {
  name: `mail`,
  size: 24,
  node: [
    [`path`, { d: `m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7`, key: `132q7q` }],
    [`rect`, { x: `2`, y: `4`, width: `20`, height: `16`, rx: `2`, key: `izxlao` }],
  ],
};
C3.node;
var w3 = K(C3);
var T3 = {
  name: `message-circle`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719`,
        key: `1sd12s`,
      },
    ],
  ],
};
T3.node;
var E3 = K(T3);
var e6 = {
  name: `mic`,
  size: 24,
  node: [
    [`path`, { d: `M12 19v3`, key: `npa21l` }],
    [`path`, { d: `M19 10v2a7 7 0 0 1-14 0v-2`, key: `1vc78b` }],
    [`rect`, { x: `9`, y: `2`, width: `6`, height: `13`, rx: `3`, key: `s6n7sd` }],
  ],
};
e6.node;
var t6 = K(e6);
var n6 = { name: `minus`, size: 24, node: [[`path`, { d: `M5 12h14`, key: `1ays0h` }]] };
n6.node;
var r6 = K(n6);
var i6 = {
  name: `moon`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401`,
        key: `kfwtm`,
      },
    ],
  ],
};
i6.node;
var a6 = K(i6);
var o6 = {
  name: `pencil`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z`,
        key: `1a8usu`,
      },
    ],
    [`path`, { d: `m15 5 4 4`, key: `1mk7zo` }],
  ],
};
o6.node;
var s6 = K(o6);
var c6 = {
  name: `plus`,
  size: 24,
  node: [
    [`path`, { d: `M5 12h14`, key: `1ays0h` }],
    [`path`, { d: `M12 5v14`, key: `s699le` }],
  ],
};
c6.node;
var l6 = K(c6);
var u6 = {
  name: `receipt-text`,
  size: 24,
  node: [
    [`path`, { d: `M13 16H8`, key: `wsln4y` }],
    [`path`, { d: `M14 8H8`, key: `1l3xfs` }],
    [`path`, { d: `M16 12H8`, key: `1fr5h0` }],
    [
      `path`,
      {
        d: `M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z`,
        key: `ycz6yz`,
      },
    ],
  ],
};
u6.node;
var d6 = K(u6);
var f6 = {
  name: `refresh-cw`,
  size: 24,
  node: [
    [`path`, { d: `M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8`, key: `v9h5vc` }],
    [`path`, { d: `M21 3v5h-5`, key: `1q7to0` }],
    [`path`, { d: `M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16`, key: `3uifl3` }],
    [`path`, { d: `M8 16H3v5`, key: `1cv678` }],
  ],
};
f6.node;
var J = K(f6);
var p6 = {
  name: `repeat`,
  size: 24,
  node: [
    [`path`, { d: `m17 2 4 4-4 4`, key: `nntrym` }],
    [`path`, { d: `M3 11v-1a4 4 0 0 1 4-4h14`, key: `84bu3i` }],
    [`path`, { d: `m7 22-4-4 4-4`, key: `1wqhfi` }],
    [`path`, { d: `M21 13v1a4 4 0 0 1-4 4H3`, key: `1rx37r` }],
  ],
};
p6.node;
var m6 = K(p6);
var h6 = {
  name: `ruler`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z`,
        key: `icamh8`,
      },
    ],
    [`path`, { d: `m14.5 12.5 2-2`, key: `inckbg` }],
    [`path`, { d: `m11.5 9.5 2-2`, key: `fmmyf7` }],
    [`path`, { d: `m8.5 6.5 2-2`, key: `vc6u1g` }],
    [`path`, { d: `m17.5 15.5 2-2`, key: `wo5hmg` }],
  ],
};
h6.node;
var g6 = K(h6);
var _6 = {
  name: `search`,
  size: 24,
  node: [
    [`path`, { d: `m21 21-4.34-4.34`, key: `14j7rj` }],
    [`circle`, { cx: `11`, cy: `11`, r: `8`, key: `4ej97u` }],
  ],
};
_6.node;
var v6 = K(_6);
var y6 = {
  name: `settings`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915`,
        key: `1i5ecw`,
      },
    ],
    [`circle`, { cx: `12`, cy: `12`, r: `3`, key: `1v7zrd` }],
  ],
};
y6.node;
var b6 = K(y6);
var x6 = {
  name: `share`,
  size: 24,
  node: [
    [`path`, { d: `M12 2v13`, key: `1km8f5` }],
    [`path`, { d: `m16 6-4-4-4 4`, key: `13yo43` }],
    [`path`, { d: `M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8`, key: `1b2hhj` }],
  ],
};
x6.node;
var S6 = K(x6);
var C6 = {
  name: `shirt`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23`,
        key: `1k5iqs`,
      },
    ],
  ],
};
C6.node;
var w6 = K(C6);
var T6 = {
  name: `shopping-bag`,
  size: 24,
  node: [
    [`path`, { d: `M16 10a4 4 0 0 1-8 0`, key: `1ltviw` }],
    [`path`, { d: `M3.103 6.034h17.794`, key: `awc11p` }],
    [
      `path`,
      {
        d: `M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z`,
        key: `o988cm`,
      },
    ],
  ],
};
T6.node;
var E6 = K(T6);
var eb = {
  name: `shopping-basket`,
  size: 24,
  node: [
    [`path`, { d: `m15 11-1 9`, key: `5wnq3a` }],
    [`path`, { d: `m19 11-4-7`, key: `cnml18` }],
    [`path`, { d: `M2 11h20`, key: `3eubbj` }],
    [`path`, { d: `m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4`, key: `yiazzp` }],
    [`path`, { d: `M4.5 15.5h15`, key: `13mye1` }],
    [`path`, { d: `m5 11 4-7`, key: `116ra9` }],
    [`path`, { d: `m9 11 1 9`, key: `1ojof7` }],
  ],
};
eb.node;
var tb = K(eb);
var nb = {
  name: `shuffle`,
  size: 24,
  node: [
    [`path`, { d: `m18 14 4 4-4 4`, key: `10pe0f` }],
    [`path`, { d: `m18 2 4 4-4 4`, key: `pucp1d` }],
    [`path`, { d: `M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22`, key: `1ailkh` }],
    [`path`, { d: `M2 6h1.972a4 4 0 0 1 3.6 2.2`, key: `km57vx` }],
    [`path`, { d: `M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45`, key: `os18l9` }],
  ],
};
nb.node;
var rb = K(nb);
var ib = {
  name: `sliders-horizontal`,
  size: 24,
  node: [
    [`path`, { d: `M10 5H3`, key: `1qgfaw` }],
    [`path`, { d: `M12 19H3`, key: `yhmn1j` }],
    [`path`, { d: `M14 3v4`, key: `1sua03` }],
    [`path`, { d: `M16 17v4`, key: `1q0r14` }],
    [`path`, { d: `M21 12h-9`, key: `1o4lsq` }],
    [`path`, { d: `M21 19h-5`, key: `1rlt1p` }],
    [`path`, { d: `M21 5h-7`, key: `1oszz2` }],
    [`path`, { d: `M8 10v4`, key: `tgpxqk` }],
    [`path`, { d: `M8 12H3`, key: `a7s4jb` }],
  ],
};
ib.node;
var ab = K(ib);
var ob = {
  name: `sofa`,
  size: 24,
  node: [
    [`path`, { d: `M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3`, key: `1dgpiv` }],
    [
      `path`,
      {
        d: `M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z`,
        key: `xacw8m`,
      },
    ],
    [`path`, { d: `M4 18v2`, key: `jwo5n2` }],
    [`path`, { d: `M20 18v2`, key: `1ar1qi` }],
    [`path`, { d: `M12 4v9`, key: `oqhhn3` }],
  ],
};
ob.node;
var sb = K(ob);
var cb = {
  name: `sparkles`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z`,
        key: `1s2grr`,
      },
    ],
    [`path`, { d: `M20 2v4`, key: `1rf3ol` }],
    [`path`, { d: `M22 4h-4`, key: `gwowj6` }],
    [`circle`, { cx: `4`, cy: `20`, r: `2`, key: `6kqj1y` }],
  ],
  aliases: [`stars`],
};
cb.node;
var lb = K(cb);
var ub = {
  name: `square-plus`,
  size: 24,
  node: [
    [`rect`, { width: `18`, height: `18`, x: `3`, y: `3`, rx: `2`, key: `afitv7` }],
    [`path`, { d: `M8 12h8`, key: `1wcyev` }],
    [`path`, { d: `M12 8v8`, key: `napkw2` }],
  ],
  aliases: [`plus-square`],
};
ub.node;
var db = K(ub);
var fb = {
  name: `sun`,
  size: 24,
  node: [
    [`circle`, { cx: `12`, cy: `12`, r: `4`, key: `4exip2` }],
    [`path`, { d: `M12 2v2`, key: `tus03m` }],
    [`path`, { d: `M12 20v2`, key: `1lh1kg` }],
    [`path`, { d: `m4.93 4.93 1.41 1.41`, key: `149t6j` }],
    [`path`, { d: `m17.66 17.66 1.41 1.41`, key: `ptbguv` }],
    [`path`, { d: `M2 12h2`, key: `1t8f8n` }],
    [`path`, { d: `M20 12h2`, key: `1q8mjw` }],
    [`path`, { d: `m6.34 17.66-1.41 1.41`, key: `1m8zz5` }],
    [`path`, { d: `m19.07 4.93-1.41 1.41`, key: `1shlcs` }],
  ],
};
fb.node;
var pb = K(fb);
var mb = {
  name: `switch-camera`,
  size: 24,
  node: [
    [`path`, { d: `M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5`, key: `mtk2lu` }],
    [`path`, { d: `M13 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5`, key: `120jsl` }],
    [`circle`, { cx: `12`, cy: `12`, r: `3`, key: `1v7zrd` }],
    [`path`, { d: `m18 22-3-3 3-3`, key: `kgdoj7` }],
    [`path`, { d: `m6 2 3 3-3 3`, key: `1fnbkv` }],
  ],
};
mb.node;
var hb = K(mb);
var gb = {
  name: `tablet`,
  size: 24,
  node: [
    [`rect`, { width: `16`, height: `20`, x: `4`, y: `2`, rx: `2`, ry: `2`, key: `76otgf` }],
    [`line`, { x1: `12`, x2: `12.01`, y1: `18`, y2: `18`, key: `1dp563` }],
  ],
};
gb.node;
var _b = K(gb);
var vb = {
  name: `tag`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z`,
        key: `vktsd0`,
      },
    ],
    [`circle`, { cx: `7.5`, cy: `7.5`, r: `.5`, fill: `currentColor`, key: `kqv944` }],
  ],
};
vb.node;
var yb = K(vb);
var bb = {
  name: `text-align-start`,
  size: 24,
  node: [
    [`path`, { d: `M21 5H3`, key: `1fi0y6` }],
    [`path`, { d: `M15 12H3`, key: `6jk70r` }],
    [`path`, { d: `M17 19H3`, key: `z6ezky` }],
  ],
  aliases: [`text`, `align-left`],
};
bb.node;
var xb = K(bb);
var Sb = {
  name: `thumbs-down`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88`,
        key: `nqahsp`,
      },
    ],
    [`path`, { d: `M17 14V2`, key: `8ymqnk` }],
  ],
};
Sb.node;
var Cb = K(Sb);
var wb = {
  name: `thumbs-up`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88`,
        key: `txridt`,
      },
    ],
    [`path`, { d: `M7 10v12`, key: `1qc93n` }],
  ],
};
wb.node;
var Tb = K(wb);
var Eb = {
  name: `trash`,
  size: 24,
  node: [
    [`path`, { d: `M10 11v6`, key: `nco0om` }],
    [`path`, { d: `M14 11v6`, key: `outv1u` }],
    [`path`, { d: `M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6`, key: `miytrc` }],
    [`path`, { d: `M3 6h18`, key: `d0wm0j` }],
    [`path`, { d: `M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2`, key: `e791ji` }],
  ],
  aliases: [`trash-2`],
};
Eb.node;
var e8 = K(Eb);
var t8 = {
  name: `triangle-exclamation-point`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3`,
        key: `wmoenq`,
      },
    ],
    [`path`, { d: `M12 9v4`, key: `juzpu7` }],
    [`path`, { d: `M12 17h.01`, key: `p32p05` }],
  ],
  aliases: [`alert-triangle`, `triangle-alert`],
};
t8.node;
var n8 = K(t8);
var r8 = {
  name: `undo-2`,
  size: 24,
  node: [
    [`path`, { d: `M9 14 4 9l5-5`, key: `102s5s` }],
    [`path`, { d: `M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11`, key: `1hiwst` }],
  ],
};
r8.node;
var i8 = K(r8);
var a8 = {
  name: `upload`,
  size: 24,
  node: [
    [`path`, { d: `M12 3v12`, key: `1x0j5s` }],
    [`path`, { d: `m17 8-5-5-5 5`, key: `7q97r8` }],
    [`path`, { d: `M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4`, key: `ih7n3h` }],
  ],
};
a8.node;
var o8 = K(a8);
var s8 = {
  name: `user`,
  size: 24,
  node: [
    [`path`, { d: `M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2`, key: `975kel` }],
    [`circle`, { cx: `12`, cy: `7`, r: `4`, key: `17ys0d` }],
  ],
};
s8.node;
var c8 = K(s8);
var l8 = {
  name: `volume-2`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z`,
        key: `uqj9uw`,
      },
    ],
    [`path`, { d: `M16 9a5 5 0 0 1 0 6`, key: `1q6k2b` }],
    [`path`, { d: `M19.364 18.364a9 9 0 0 0 0-12.728`, key: `ijwkga` }],
  ],
};
l8.node;
var u8 = K(l8);
var d8 = {
  name: `volume-x`,
  size: 24,
  node: [
    [
      `path`,
      {
        d: `M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z`,
        key: `1p7khw`,
      },
    ],
    [`path`, { d: `m16.5 14.5 5-5`, key: `cul3yw` }],
    [`path`, { d: `m16.5 9.5 5 5`, key: `1akey5` }],
  ],
};
d8.node;
var f8 = K(d8);
var p8 = {
  name: `washing-machine`,
  size: 24,
  node: [
    [`path`, { d: `M3 6h3`, key: `155dbl` }],
    [`path`, { d: `M17 6h.01`, key: `e2y6kg` }],
    [`rect`, { width: `18`, height: `20`, x: `3`, y: `2`, rx: `2`, key: `od3kk9` }],
    [`circle`, { cx: `12`, cy: `13`, r: `5`, key: `nlbqau` }],
    [`path`, { d: `M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5`, key: `17lach` }],
  ],
};
p8.node;
var m8 = K(p8);
var h8 = {
  name: `wind`,
  size: 24,
  node: [
    [`path`, { d: `M12.8 19.6A2 2 0 1 0 14 16H2`, key: `148xed` }],
    [`path`, { d: `M17.5 8a2.5 2.5 0 1 1 2 4H2`, key: `1u4tom` }],
    [`path`, { d: `M9.8 4.4A2 2 0 1 1 11 8H2`, key: `75valh` }],
  ],
};
h8.node;
var g8 = K(h8);
var _8 = {
  name: `x`,
  size: 24,
  node: [
    [`path`, { d: `M18 6 6 18`, key: `1bl5f8` }],
    [`path`, { d: `m6 6 12 12`, key: `d8bk6v` }],
  ],
};
_8.node;
var v8 = K(_8);
var y8 = {
  today: u3,
  wardrobe: w6,
  laundry: m8,
  plan: u2,
  shop: E6,
  fit: g6,
  ok: g2,
  bad: v8,
  warn: n8,
  camera: f2,
  code: i2,
  mail: w3,
  receipt: d6,
  link: g3,
  gear: b6,
  close: v8,
  plus: l6,
  minus: r6,
  out: b3,
  tag: yb,
  search: v6,
  back: b2,
  next: w2,
  tablet: _b,
  sliders: ab,
  bell: o2,
  sun: pb,
  moon: a6,
  erase: _4,
  rain: l4,
  cloud: h4,
  swap: n2,
  shuffle: rb,
  trash: e8,
  edit: s6,
  home: sb,
  up: Tb,
  down: Cb,
  again: m6,
  undo: i8,
  worn: m3,
  basket: tb,
  washing: m8,
  soap: C4,
  dry: g8,
  hand: o3,
  more: e3,
  eye: i3,
  hide: n3,
  chevron: v2,
  heart: c3,
  person: c8,
  photo: f3,
  flip: hb,
  sound: u8,
  mute: f8,
  share: S6,
  addhome: db,
  dock: y4,
  menu: T4,
  apps: e2,
  pagemenu: xb,
  house: u3,
  refresh: J,
  clean: lb,
  addplan: c2,
  luggage: S3,
  all: m2,
  download: x4,
  upload: o8,
};
function b8({ name: e, size: t = 20, stroke: n = `currentColor` }) {
  const r = y8[e];
  return F.jsx(r, {
    size: t,
    strokeWidth: 1.5,
    color: n,
    'aria-hidden': `true`,
    className: `shrink-0`,
  });
}
var x8 = {
  move: { seconds: 0.32, bounce: 0 },
  snap: { seconds: 0.3, bounce: 0.2 },
  page: { seconds: 0.38, bounce: 0 },
  sheet: { seconds: 0.42, bounce: 0 },
};
var S8 = 0.001;
var C8 = 3;
var w8 = 1 / 120;
var T8 = 32;
function E8({ seconds: e, bounce: t }, n = 0) {
  const r = (2 * Math.PI) / e;
  const i = 1 - t;
  if (i >= 1) {
    return e => 1 + ((n - r) * e - 1) * Math.exp(-r * e);
  }
  const a = r * Math.sqrt(1 - i ** 2);
  const o = (n - i * r) / a;
  return e => 1 + Math.exp(-i * r * e) * (o * Math.sin(a * e) - Math.cos(a * e));
}
function ex(e) {
  let t = C8;
  for (; t > w8 && Math.abs(e(t - w8) - 1) < S8; ) {
    t -= w8;
  }
  return t;
}
var tx = e => Number(e.toFixed(4));
function nx(e, t = 0) {
  const n = E8(e, t);
  const r = ex(n);
  const i = Array.from({ length: 33 }, (e, t) => tx(n((r * t) / T8)));
  return (
    (i[0] = 0), (i[T8] = 1), { easing: `linear(${i.join(`, `)})`, duration: Math.round(r * 1e3) }
  );
}
var rx = () => matchMedia(`(prefers-reduced-motion: reduce)`).matches;
var ix = `cubic-bezier(.32, .72, 0, 1)`;
var ax;
var ox = (e, t, n, { speed: r = 0, isAdded: i, stays: a } = {}) =>
  e.animate(t, {
    ...(function (e, t) {
      const { easing: n, duration: r } = nx(e, t);
      return (
        (ax ??= CSS.supports(`transition-timing-function`, `linear(0, 1)`)),
        { duration: r, easing: ax ? n : ix }
      );
    })(n, r),
    composite: i ? `add` : `replace`,
    fill: a ? `forwards` : `none`,
  });
var sx = ({ offsetLeft: e, offsetTop: t, offsetWidth: n, offsetHeight: r }) => ({
  left: `${e}px`,
  top: `${t}px`,
  width: `${n}px`,
  height: `${r}px`,
});
function cx(e, t) {
  const n = n => {
    const r = e.current;
    const i = r?.parentElement?.querySelector(t);
    if (!r || !i) {
      r?.style.setProperty(`display`, `none`);
      return;
    }
    const a = !!r.style.width && r.style.display !== `none`;
    const o = sx(i);
    const s = [`left`, `top`, `width`].some(e => r.style[e] !== o[e]);
    if (!s && r.style.height === o.height && a) {
      return;
    }
    const { left: c, top: l, width: u, height: d } = getComputedStyle(r);
    for (const e of r.getAnimations()) {
      e.cancel();
    }
    Object.assign(r.style, o, { display: `` }),
      n && a && s && !rx() && ox(r, [{ left: c, top: l, width: u, height: d }, o], x8.move);
  };
  d.useLayoutEffect(() => n(!0)),
    d.useEffect(() => {
      let t = 0;
      const r = new ResizeObserver(() => {
        cancelAnimationFrame(t), (t = requestAnimationFrame(() => n(!1)));
      });
      const i = e.current?.parentElement;
      return (
        i && r.observe(i),
        () => {
          cancelAnimationFrame(t), r.disconnect();
        }
      );
    }, []);
}
function lx({ chosen: e, className: t }) {
  const n = d.useRef(null);
  return (
    cx(n, e), F.jsx(`span`, { ref: n, 'aria-hidden': `true`, className: gn(`absolute -z-10`, t) })
  );
}
var ux = {
  shop: `wardrobe-wanted`,
  'shop-saved': `wardrobe-wanted`,
  'fit-check': `wardrobe-wanted`,
  fit: `you-size`,
  'fit-style': `you-style`,
  'fit-tryon': `you-photos`,
  setup: `you-settings`,
};
var dx = e =>
  ux[e] ??
  e
    .replace(/^setup-/, `you-`)
    .replace(/^you-photos\//, `tryon-`)
    .replace(/^fit-(.+)$/, `item-$1/fit`);
var fx = () => location.hash.slice(1);
var px = (e, t, n) => n();
var mx = e => {
  px = e;
};
var hx = new Set();
var gx = ``;
var _x = !1;
function vx() {
  (_x = !1), (gx = fx());
  for (const e of hx) {
    e();
  }
}
function yx() {
  (_x = !0), px(gx, fx(), vx);
}
function bx(e) {
  return (
    hx.size || ((gx = fx()), addEventListener(`hashchange`, yx)),
    hx.add(e),
    () => {
      hx.delete(e), hx.size || removeEventListener(`hashchange`, yx);
    }
  );
}
var xx = () => (_x ? gx : fx());
function Sx(e) {
  const t = dx(e || `today`);
  const n = t.indexOf(`-`);
  if (n < 0) {
    return { name: t, id: ``, part: `` };
  }
  const [r, i = ``] = t.slice(n + 1).split(`/`);
  return { name: t.slice(0, n), id: decodeURIComponent(r), part: i };
}
var Cx = () => Sx(d.useSyncExternalStore(bx, xx));
var wx = e => `#tryon-${e.map(e => encodeURIComponent(e.id)).join()}`;
function Tx(e) {
  location.hash = e;
}
var Ex = Object.assign({
  './drawings/all-worn.webp': `/assets/all-worn-Ba0IkAx6.webp`,
  './drawings/broken.webp': `/assets/broken-DT7QMJyu.webp`,
  './drawings/empty.webp': `/assets/empty-DNI838MW.webp`,
  './drawings/folded.webp': `/assets/folded-dDzenALK.webp`,
  './drawings/full.webp': `/assets/full-BAs5GsNg.webp`,
  './drawings/hangers.webp': `/assets/hangers-Bu8Km9FC.webp`,
  './drawings/mirror.webp': `/assets/mirror-BzwK-nVA.webp`,
  './drawings/missing.webp': `/assets/missing-DUpRNxm4.webp`,
  './drawings/parcels.webp': `/assets/parcels-Dj874teB.webp`,
  './drawings/searched.webp': `/assets/searched-B4FxG0oe.webp`,
  './drawings/suitcase.webp': `/assets/suitcase-wz1hUoC6.webp`,
});
var e5 = ({ name: e, className: t }) =>
  F.jsx(`img`, {
    src: Ex[`./drawings/${e}.webp`],
    alt: ``,
    width: 292,
    height: 274,
    draggable: !1,
    className: gn(`h-auto w-56 max-w-full select-none`, t),
  });
var t5 = 5;
function n5({ onRetry: e }) {
  return (
    d.useEffect(() => {
      const t = setInterval(e, t5 * 1e3);
      return () => clearInterval(t);
    }, [e]),
    F.jsxs(`main`, {
      className: `grid min-h-dvh place-content-center justify-items-center gap-5 p-6 text-center`,
      children: [
        F.jsx(e5, { name: `broken` }),
        F.jsxs(`div`, {
          className: `grid gap-1.5`,
          children: [
            F.jsx(`h1`, {
              className: `text-base font-medium`,
              children: `Komoda can't be reached`,
            }),
            F.jsxs(`p`, {
              className: `text-[15px] text-muted-foreground`,
              children: [`Trying again every `, t5, ` seconds`],
            }),
          ],
        }),
        F.jsxs(hy, {
          variant: `outline`,
          onClick: e,
          children: [F.jsx(b8, { name: `refresh` }), `Try again`],
        }),
      ],
    })
  );
}
var r5 = class extends Error {
  code;
  status;
  constructor(e, t) {
    super(e.error), (this.code = e.code), (this.status = t);
  }
};
var i5 = ``;
var a5 = e => {
  i5 = e;
};
var o5 = () => i5;
async function s5(e, t, n, r, i) {
  let a;
  try {
    a = await fetch(t, {
      method: e,
      signal: r,
      credentials: `same-origin`,
      headers: {
        ...i,
        'x-dresser': `1`,
        ...(i5 && e !== `GET` && { 'x-dresser-who': i5 }),
        ...(n !== void 0 && !(n instanceof FormData) && { 'content-type': `application/json` }),
      },
      body: n === void 0 ? void 0 : n instanceof FormData ? n : JSON.stringify(n),
    });
  } catch (e) {
    throw e.name === `AbortError` ? e : new r5({ error: `No connection`, code: `offline` }, 0);
  }
  const o = a.headers.get(`content-type`)?.includes(`json`) ? await a.json() : null;
  if (!a.ok) {
    const e = new r5(
      o ?? { error: `The server did not answer properly. Try again in a moment.`, code: `away` },
      a.status,
    );
    throw (
      (e.code === `signed_out` || e.code === `other_person`) &&
        window.dispatchEvent(new Event(`dresser:signed-out`)),
      e
    );
  }
  return o;
}
var c5 = class extends Error {
  status;
  code;
  constructor(e, t, n) {
    super(n), (this.status = e), (this.code = t);
  }
};
var l5 = {
  tee: { slot: `top`, label: `T-shirt`, after: `laundry`, clo: 0.09, dry: 12, f: 2 },
  shirt: { slot: `top`, label: `Shirt`, after: `laundry`, clo: 0.22, dry: 20, f: 3.6 },
  polo: { slot: `top`, label: `Polo`, after: `laundry`, clo: 0.14, dry: 14, f: 2.8 },
  roll: { slot: `top`, label: `Roll neck`, after: `worn`, clo: 0.26, dry: 24, f: 3.6 },
  knit: { slot: `mid`, label: `Jumper`, after: `worn`, clo: 0.32, dry: 30, f: 3 },
  cardigan: { slot: `mid`, label: `Cardigan`, after: `worn`, clo: 0.3, dry: 30, f: 3 },
  hoodie: { slot: `mid`, label: `Hoodie`, after: `worn`, clo: 0.34, dry: 36, f: 1.6 },
  overshirt: { slot: `mid`, label: `Overshirt`, after: `worn`, clo: 0.3, dry: 24, f: 2.8 },
  blazer: { slot: `mid`, label: `Blazer`, after: `wardrobe`, clo: 0.36, dry: 24, f: 4.2 },
  gilet: { slot: `mid`, label: `Gilet`, after: `wardrobe`, clo: 0.24, dry: 24, f: 2.4 },
  coat: { slot: `outer`, label: `Coat`, after: `wardrobe`, clo: 0.62, dry: 48, f: 3.8 },
  jacket: { slot: `outer`, label: `Jacket`, after: `wardrobe`, clo: 0.42, dry: 36, f: 2.6 },
  shell: { slot: `outer`, label: `Rain jacket`, after: `wardrobe`, clo: 0.34, dry: 12, f: 2.2 },
  jeans: { slot: `bottom`, label: `Jeans`, after: `worn`, clo: 0.24, dry: 36, f: 2.6 },
  chinos: { slot: `bottom`, label: `Chinos`, after: `worn`, clo: 0.22, dry: 24, f: 3 },
  trousers: { slot: `bottom`, label: `Trousers`, after: `worn`, clo: 0.26, dry: 24, f: 4 },
  sweats: { slot: `bottom`, label: `Sweatpants`, after: `worn`, clo: 0.28, dry: 24, f: 1 },
  leggings: { slot: `bottom`, label: `Leggings`, after: `laundry`, clo: 0.16, dry: 10, f: 1.4 },
  shorts: { slot: `bottom`, label: `Shorts`, after: `worn`, clo: 0.08, dry: 10, f: 1.6 },
  skirt: { slot: `bottom`, label: `Skirt`, after: `worn`, clo: 0.18, dry: 18, f: 3.2 },
  dress: { slot: `full`, label: `Dress`, after: `worn`, clo: 0.3, dry: 20, f: 3.6 },
  jumpsuit: { slot: `full`, label: `Jumpsuit`, after: `worn`, clo: 0.4, dry: 24, f: 3.2 },
  sneaker: { slot: `shoes`, label: `Trainers`, after: `wardrobe`, clo: 0.03, dry: 0, f: 2.2 },
  boot: { slot: `shoes`, label: `Boots`, after: `wardrobe`, clo: 0.1, dry: 0, f: 3.4 },
  loafer: { slot: `shoes`, label: `Shoes`, after: `wardrobe`, clo: 0.03, dry: 0, f: 4 },
  sandal: { slot: `shoes`, label: `Sandals`, after: `wardrobe`, clo: 0.01, dry: 0, f: 1.8 },
  heel: { slot: `shoes`, label: `Heels`, after: `wardrobe`, clo: 0.02, dry: 0, f: 4.2 },
  beanie: { slot: `extra`, label: `Beanie`, after: `wardrobe`, clo: 0.05, dry: 12, f: 2 },
  cap: { slot: `extra`, label: `Cap`, after: `wardrobe`, clo: 0.02, dry: 12, f: 1.8 },
  scarf: { slot: `extra`, label: `Scarf`, after: `wardrobe`, clo: 0.06, dry: 20, f: 3.2 },
  gloves: { slot: `extra`, label: `Gloves`, after: `wardrobe`, clo: 0.04, dry: 20, f: 3 },
  belt: { slot: `extra`, label: `Belt`, after: `wardrobe`, clo: 0, dry: 0, f: 3.4 },
  bag: { slot: `extra`, label: `Bag`, after: `wardrobe`, clo: 0, dry: 0, f: 3 },
  sleepwear: { slot: `base`, label: `Pyjamas`, after: `worn`, clo: 0.4, dry: 20, f: 1 },
  swimwear: { slot: `base`, label: `Swimwear`, after: `laundry`, clo: 0.02, dry: 8, f: 1.4 },
};
var u5 = [`outer`, `mid`, `top`, `full`, `bottom`, `shoes`, `extra`];
var d5 = {
  outer: `Coats and jackets`,
  mid: `Jumpers and layers`,
  top: `Tops`,
  full: `Dresses`,
  bottom: `Bottoms`,
  shoes: `Shoes`,
  extra: `Accessories`,
  base: `Sleep and swim`,
};
var f5 = e => l5[e.type] ?? l5.tee;
var Y = e => f5(e).slot;
var p5 = e => Y(e) === `shoes`;
var m5 = e => e.f ?? f5(e).f;
var h5 = /silk|seide|soie|seda|seta/i;
var g5 = /viscose|rayon|modal|lyocell|tencel|cupro|acetate|lace/i;
var _5 = (e, t) => (e.comp ?? []).some(e => t.test(e.fibre) && e.pct >= 40);
var v5 = e => _5(e, /wool|cashmere|merino|alpaca|mohair|laine|lana|wolle/i);
var y5 = e => (e.comp ?? []).some(e => h5.test(e.fibre) && e.pct >= 15);
var b5 = e => y5(e) || _5(e, g5);
var x5 = e => _5(e, /polyester|nylon|polyamid|acrylic/i);
var S5 = e => e.texture === `leather` || _5(e, /leather|suede|nubuck|leder|cuir|cuero|pelle/i);
var C5 = e =>
  e.type === `leggings` ||
  (e.comp ?? []).some(e => /elast|spandex|lycra/i.test(e.fibre) && e.pct >= 1);
var w5 = e => !!e.pattern && e.pattern !== `plain`;
var T5 = e => [`cable`, `waffle`, `cord`, `rib`, `twill`, `melange`, `fleece`].includes(e.texture);
var E5 = new WeakMap();
var e7 = e => {
  let t = E5.get(e);
  return (
    t === void 0 &&
      ((t =
        e.warm ??
        f5(e).clo *
          (v5(e) && Y(e) === `mid`
            ? 1.1
            : e.texture === `fleece`
              ? 1.2
              : e.texture === `linen`
                ? 0.8
                : 1)),
      E5.set(e, t)),
    t
  );
};
var t7 = e => e.after ?? n7(e);
function n7(e) {
  const t = f5(e).after;
  if (Y(e) === `outer` || p5(e) || S5(e) || t === `wardrobe`) {
    return `wardrobe`;
  }
  if (e.sport) {
    return `laundry`;
  }
  const n = (e.home && Y(e) !== `base`) || (e.type === `tee` && v5(e));
  return t === `laundry` && n ? `worn` : t;
}
var r7 = e => p5(e) || e.type === `belt` || e.type === `bag`;
var i7 = 5e3;
var a7 = new Map();
var o7 = e => {
  let t = a7.get(e);
  return (t || (a7.size > i7 && a7.clear(), (t = c7(e)), a7.set(e, t)), t);
};
function s7(e) {
  const t = parseInt((/^#[0-9a-f]{6}$/i.test(e) ? e : `#888888`).slice(1), 16);
  return [t >> 16, (t >> 8) & 255, t & 255];
}
function c7(e) {
  const [t, n, r] = s7(e).map(e => e / 255);
  const i = Math.max(t, n, r);
  const a = Math.min(t, n, r);
  const o = (i + a) / 2;
  const s = i - a;
  if (!s) {
    return { h: 0, s: 0, l: o };
  }
  let c = (t - n) / s + 4;
  return (
    i === t ? (c = ((n - r) / s + 6) % 6) : i === n && (c = (r - t) / s + 2),
    { h: c * 60, s: s / (1 - Math.abs(2 * o - 1)), l: o }
  );
}
var l7 = e => {
  const { h: t, s: n, l: r } = o7(e);
  return (
    n < 0.18 ||
    r < 0.16 ||
    r > 0.9 ||
    (t > 205 && t < 250 && r < 0.4) ||
    (t > 25 && t < 50 && n < 0.42) ||
    (t > 12 && t < 40 && r < 0.3)
  );
};
var u7 = { stripe: `striped `, check: `checked `, print: `printed `, colourblock: `two-coloured ` };
var d7 = e => (e ? e[0].toUpperCase() + e.slice(1) : ``);
var f7 = e => (e && !/^T-/.test(e) ? e[0].toLowerCase() + e.slice(1) : e);
var p7 = e => f7(f5(e).label);
var m7 = e => `${f7(e.colour ?? ``)} ${p7(e)}`.trim();
var h7 = e => {
  if (e.look) {
    return e.look;
  }
  const t = e.pattern === `plain` ? `` : u7[e.pattern];
  const n = e.brand ? ` by ${e.brand}` : ``;
  return d7(`${t}${m7(e)}${n}`);
};
var g7 = ({ photos: e }) => !!e.shop && !e.worn;
var _7 = [
  [
    `sport`,
    `sporty`,
    /\b(gym|run|running|sport|hike|hiking|climb|training|workout|football|tennis|padel|yoga|cycling|swim|ski)/i,
  ],
  [
    `formal`,
    `smart`,
    /\b(wedding|smart(?![\s-]?casual)|formal|funeral|ceremony|gala|black tie|graduation)/i,
  ],
  [`date`, `smartcasual`, /\b(date|girlfriend|boyfriend|anniversar|valentine|wife|husband)/i],
  [
    `evening`,
    `smartcasual`,
    /\b(dinner|restaurant|theatre|theater|gallery|party|drinks|birthday|opera|bar\b)/i,
  ],
  [
    `work`,
    `smartcasual`,
    /\b(work|office|meeting|client|interview|present|conference|standup|onsite)/i,
  ],
  [
    `day`,
    `casual`,
    /\b(every|casual|errand|coffee|walk|shopping|nothing|relax|pub|cinema|friends?|brunch|lunch|market|park|travel|flight|train to)/i,
  ],
];
var v7 = [
  [`smartcasual`, /\b(smart|business)[\s-]?casual\b/i],
  [`street`, /\b(street(?:wear| style)?|skat(?:e|ing)|hip.?hop|festival|gig|concert|rave)\b/i],
  [`sporty`, /\bsporty\b/i],
];
var y7 = e =>
  new RegExp(
    [
      ...v7.filter(([t]) => t === e).map(([, e]) => e.source),
      ..._7.filter(([, t]) => t === e).map(([, , e]) => e.source),
    ].join(`|`),
    `i`,
  );
var b7 = {
  casual: { label: `Casual`, f: 2.5, tol: 0.8, words: y7(`casual`) },
  street: { label: `Street`, f: 2, tol: 0.9, words: y7(`street`) },
  smartcasual: { label: `Smart casual`, f: 3.4, tol: 0.6, words: y7(`smartcasual`) },
  smart: { label: `Smart`, f: 4.2, tol: 0.5, words: y7(`smart`) },
  sporty: { label: `Sporty`, f: 1.1, tol: 0.6, words: y7(`sporty`) },
};
var x7 = Object.keys(b7);
var S7 = 36e5;
var C7 = 864e5;
var w7 = e => new Date(e).setHours(12, 0, 0, 0);
var T7 = (e, t) => Math.round((w7(t) - w7(e)) / C7);
var E7 = (e, t = Date.now()) => {
  const n = T7(t, e);
  return n <= 0
    ? `today`
    : n === 1
      ? `tomorrow`
      : new Date(e)
          .toLocaleDateString(`en-GB`, {
            weekday: `short`,
            ...(n > 6 && { day: `numeric`, month: `short` }),
          })
          .replace(`,`, ``);
};
var e9 = e => new Date(e - 4 * S7).toDateString();
var t9 = e => new Date(e - 4 * S7).setHours(28, 0, 0, 0);
var n9 = /cotton|baumwoll|coton|algod|katoen/i;
var r9 = /cotton|baumwoll|coton|algod|katoen|polyester|polyamid|nylon/i;
var i9 = e =>
  [`tee`, `sweats`, `hoodie`, `sleepwear`].includes(e.type) &&
  !e.sport &&
  e.pattern !== `print` &&
  !x5(e) &&
  _5(e, n9) &&
  e.comp.every(e => r9.test(e.fibre) || (/elast|spandex|lycra/i.test(e.fibre) && e.pct <= 3));
var a9 = e =>
  ([`coat`, `trousers`, `blazer`].includes(e.type) && v5(e)) ||
  e.type === `blazer` ||
  S5(e) ||
  (_5(e, /silk|viscose/i) && e.type === `dress`);
function o9(e) {
  return e.care
    ? e.care.tumble === void 0 && e.care.wash === `machine`
      ? { ...e.care, tumble: i9(e) }
      : e.care
    : r7(e)
      ? { wash: `wipe`, iron: 0, bleach: !1, tumble: !1 }
      : a9(e)
        ? { wash: `dryclean`, iron: 1, bleach: !1, tumble: !1 }
        : v5(e)
          ? { wash: `wool`, temp: 30, iron: 1, bleach: !1, tumble: !1 }
          : b5(e)
            ? { wash: `machine`, temp: 30, mild: !0, iron: 1, bleach: !1, tumble: !1 }
            : {
                wash: `machine`,
                temp: o7(e.hex).l > 0.85 && !x5(e) ? 40 : 30,
                iron: x5(e) ? 1 : 2,
                bleach: !1,
                tumble: i9(e),
              };
}
var s9 = e => o9(e).wash === `dryclean`;
var c9 = {
  'inside-out': `Wash inside out`,
  'like-colours': `Wash with like colours`,
  alone: `Wash separately`,
  'dye-runs': `Colour may rub off`,
  fasten: `Close fasteners first`,
  'wash-bag': `Wash in a mesh bag`,
  'no-softener': `No fabric softener`,
  'dry-flat': `Dry flat`,
  'line-dry': `Hang to dry`,
  'dry-inside-out': `Dry inside out`,
  shade: `Dry away from sunlight`,
  reshape: `Reshape while damp`,
};
Object.keys(c9);
var l9 = (e, t) => !!e.careRules?.includes(t);
var u9 = e => l9(e, `dye-runs`) || l9(e, `like-colours`) || l9(e, `alone`);
var d9 = e => l9(e, `alone`) && !l9(e, `like-colours`);
var f9 = [`normal`, `mild`, `verymild`];
var p9 = e => f9.indexOf(e);
var m9 = {
  cotton: 1200,
  synthetic: 800,
  delicate: 600,
  silk: 600,
  wool: 800,
  outdoor: 800,
  down: 1e3,
};
var h9 = e => (e.comp ?? []).some(e => /\bdown\b|daune|duvet|plum/i.test(e.fibre));
var g9 = e => e.type === `jeans` || e.texture === `denim`;
function _9(e) {
  return v5(e) || o9(e).wash === `wool`
    ? `wool`
    : y5(e)
      ? `silk`
      : b5(e)
        ? `delicate`
        : h9(e)
          ? `down`
          : e.type === `shell`
            ? `outdoor`
            : x5(e)
              ? `synthetic`
              : `cotton`;
}
var v9 = e => !e.care && !e.comp?.length;
function y9(e) {
  const t = _9(e);
  if (t === `wool` || t === `silk`) {
    return `verymild`;
  }
  if (e.care?.mild !== void 0 && t !== `delicate`) {
    return e.care.mild ? `mild` : `normal`;
  }
  const n = v9(e) && !g9(e);
  return t !== `cotton` || n ? `mild` : `normal`;
}
var b9 = e =>
  Math.min(
    ...e.map(e => {
      const t = m9[_9(e)];
      return o9(e).mild ? Math.min(800, t) : t;
    }),
  );
var x9 = e => o7(e.hex).l;
var S9 = e => x9(e) <= 0.72;
var C9 = e => (v9(e) ? 30 : (o9(e).temp ?? 30));
var w9 = e => e.care?.wash === `machine`;
var T9 = e => [`cotton`, `synthetic`].includes(_9(e));
var E9 = {
  dark: e => S9(e) && T9(e),
  denim: e => g9(e) && S9(e),
  shirts: e => e.type === `shirt` && T9(e),
  sport: e => (_9(e) === `synthetic` && !!e.sport) || (_9(e) === `outdoor` && w9(e)),
  outdoor: e => _9(e) === `outdoor`,
  down: e => _9(e) === `down`,
  wool: e => _9(e) === `wool`,
  silk: e => _9(e) === `silk`,
  delicate: e => _9(e) === `delicate`,
};
var eS = (e, t) => !!E9[e]?.(t);
var tS = e =>
  (u9(e) && x9(e) <= 0.58) ||
  (g9(e) && x9(e) < 0.45 && x9(e) > 0.13) ||
  (e.total < 4 && (x9(e) < 0.35 || (o7(e.hex).s > 0.5 && x9(e) < 0.6)));
var nS = e => x9(e) > 0.58 && !tS(e);
var rS = {
  tee: 0.2,
  shirt: 0.25,
  polo: 0.25,
  roll: 0.3,
  knit: 0.45,
  cardigan: 0.5,
  hoodie: 0.7,
  overshirt: 0.6,
  blazer: 0.8,
  coat: 1.6,
  jacket: 0.9,
  shell: 0.5,
  gilet: 0.5,
  jeans: 0.8,
  chinos: 0.55,
  trousers: 0.5,
  sweats: 0.55,
  leggings: 0.2,
  shorts: 0.25,
  skirt: 0.35,
  dress: 0.45,
  jumpsuit: 0.6,
  beanie: 0.1,
  cap: 0.1,
  scarf: 0.2,
  gloves: 0.1,
  sleepwear: 0.45,
  swimwear: 0.15,
};
var iS = 0.3;
var aS = e => e.reduce((e, t) => e + (rS[t.type] ?? iS), 0);
var oS = {
  cotton: [`cotton`, `mixed`, `synthetic`],
  synthetic: [`synthetic`, `mixed`],
  delicate: [`delicate`, `synthetic`],
  silk: [`silk`],
  wool: [`wool`],
  outdoor: [`outdoor`, `synthetic`],
  down: [`down`, `synthetic`],
};
var sS = [`cotton`, `synthetic`, `outdoor`, `down`];
var cS = 0.01;
var lS = e => l9(e, `line-dry`) || l9(e, `dry-flat`);
function uS(e) {
  const { wash: t, tumble: n, heat: r } = o9(e);
  return (t !== `machine` && t !== `wool`) || !n || lS(e)
    ? 0
    : r === 2 && sS.includes(_9(e))
      ? 2
      : 1;
}
function dS(e, t) {
  return t.special ? (eS(t.special, e) ? 0 : -1) : oS[_9(e)].findIndex(e => t.fabrics.includes(e));
}
function fS({ level: e }, t) {
  switch (e) {
    case `iron`:
      return t ? 0 : 2;
    case `extra`:
      return 1.5;
    case `time`:
      return 2.5;
    default:
      return +!!t;
  }
}
function pS(e, t) {
  if (!t?.dryer || !t.dries || !e.length || e.some(e => !uS(e))) {
    return [];
  }
  const n = +!!e.some(e => uS(e) === 1);
  const r = aS(e);
  const i = e.every(e => e.type === `shirt` && o9(e).iron > 0);
  const a = [];
  for (const o of t.dries) {
    const t = p9(o.action) - n;
    if (o.use !== `dry` || t < 0) {
      continue;
    }
    const s = e.map(e => dS(e, o));
    if (s.includes(-1)) {
      continue;
    }
    const c =
      (o.special ? 1.5 : 0) -
      s.reduce((e, t) => e + t, 0) / s.length -
      t * 0.8 -
      fS(o, i) -
      (o.quick ? 3 : 0) -
      (o.kg && r > o.kg ? 2 : 0) -
      o.unsure.length * 0.5;
    a.push({ programme: o, score: c });
  }
  return a.sort((e, t) => t.score - e.score).map(({ programme: e }) => e);
}
function mS(e, t) {
  return !t?.dryer || !uS(e)
    ? null
    : t.dries?.length
      ? (pS([e], t)[0] ?? null)
      : ![`wool`, `silk`].includes(_9(e)) || null;
}
var hS = e => _9(e) === `wool` || e.type === `knit` || e.type === `cardigan`;
var gS = e => l9(e, `dry-flat`) || (hS(e) && !l9(e, `line-dry`));
function _S(e, t) {
  const n = e.filter(e => mS(e, t));
  const r = e.filter(e => !n.includes(e));
  return { tumble: vS(n, t), hang: r.filter(e => !gS(e)), flat: r.filter(gS) };
}
function vS(e, t) {
  if (!e.length) {
    return [];
  }
  if (!t?.dries?.length) {
    return [{ heat: Math.min(...e.map(uS)), items: e }];
  }
  const n = [];
  for (const r of e) {
    const e = mS(r, t);
    const i = n.find(t => t.programme.id === e.id);
    i ? i.items.push(r) : n.push({ programme: e, items: [r] });
  }
  for (; yS(n, e, t); ) {}
  return n.flatMap(({ programme: e, items: t }) =>
    bS(t, e.kg).map(t => ({ programme: e, heat: p9(e.action) ? 1 : 2, items: t })),
  );
}
function yS(e, t, n) {
  for (const r of e) {
    for (const i of e) {
      if (r === i) {
        continue;
      }
      const a = t.filter(e => r.items.includes(e) || i.items.includes(e));
      const o = pS(a, n).find(({ kg: e }) => !e || aS(a) <= e + cS);
      if (o) {
        return ((r.programme = o), (r.items = a), e.splice(e.indexOf(i), 1), !0);
      }
    }
  }
  return !1;
}
function bS(e, t = 1 / 0) {
  const n = [];
  for (const r of e) {
    const e = n.find(e => aS([...e, r]) <= t + cS);
    e ? e.push(r) : n.push([r]);
  }
  return n;
}
var xS = {
  dark: { name: `Darks`, how: `30°, inside out` },
  light: { name: `Lights`, how: `40°` },
  delicate: { name: `Delicates`, how: `Gentle cycle at 30°` },
  wool: { name: `Wool`, how: `Wool cycle at 30°, dry flat` },
  hand: { name: `Hand wash`, how: `Cool water, press dry` },
  clean: { name: `Dry cleaner`, how: `Drop off, allow 4 days` },
  wipe: { name: `Wipe clean`, how: `Damp cloth, no machine` },
};
function SS(e) {
  switch (o9(e).wash) {
    case `dryclean`:
      return `clean`;
    case `wool`:
      return `wool`;
    case `wipe`:
      return `wipe`;
    case `hand`:
      return `hand`;
  }
  return v5(e) ? `wool` : b5(e) ? `delicate` : o7(e.hex).l > 0.72 ? `light` : `dark`;
}
var CS = 2 * S7;
var wS = 4 * C7;
function TS(e, t = Date.now()) {
  const n = e.washAt ?? t;
  return s9(e) ? n + wS : n + (typeof e.washMin == `number` ? e.washMin * 6e4 : CS);
}
function ES(e, t) {
  if (r7(e)) {
    return 12;
  }
  const n = t?.dryer && uS(e) ? mS(e, t) : null;
  return n
    ? n === !0 || !n.minutes
      ? 2
      : n.minutes / 60 + 0.5
    : Math.round(f5(e).dry * (x5(e) ? 0.6 : 1));
}
var eC = (e, t) => (s9(e) ? wS : CS + ES(e, t) * S7 + S7);
function tC(e) {
  const t = new Date(e);
  const n = t.getHours();
  return (
    n < 8
      ? (t.setDate(t.getDate() - 1), t.setHours(21, 0, 0, 0))
      : n >= 22
        ? t.setHours(21, 0, 0, 0)
        : t.setMinutes(0, 0, 0),
    t.getTime()
  );
}
function nC(e, t, n = []) {
  if (!n.length) {
    return;
  }
  const r = new Date(e);
  for (r.setHours(9, 0, 0, 0); r.getTime() > t; r.setDate(r.getDate() - 1)) {
    const i = r.getTime();
    const a = i + 3 * S7 <= e;
    if (n.includes(r.getDay()) && a && T7(t, i) > 0) {
      return i;
    }
  }
  return t;
}
function rC(e, t = Date.now(), n) {
  switch (e.status) {
    case `washing`:
      return iC(e, t, n);
    case `basket`:
      return { k: `basket` };
    case `away`:
    case `repair`:
    case `packed`:
      return { k: `away` };
    default:
      return { k: `ready` };
  }
}
function iC(e, t, n) {
  const r = TS(e, t);
  const i = s9(e) ? r : r + ES(e, n) * S7;
  return t < r
    ? { k: `washing`, until: r, ready: i }
    : t < i
      ? { k: `drying`, until: i, ready: i }
      : { k: `ready`, fresh: !0 };
}
function aC(e, t = Date.now()) {
  var n = new Date(e).getHours();
  const r = n < 12 ? `morning` : n < 17 ? `afternoon` : `evening`;
  return T7(t, e) > 0 ? `${E7(e, t)} ${r}` : r === `evening` ? `tonight` : `this ${r}`;
}
function oC(e, t = Date.now(), n) {
  const r = e.filter(e => !s9(e));
  const i = (r.length ? r : e).map(e => rC(e, t, n).ready ?? t);
  const a = Math.max(t, ...i);
  if (!r.length) {
    return a <= t ? `Back today` : `Back ${E7(a, t)}`;
  }
  if (a <= t) {
    return `Dry now`;
  }
  const o = aC(a, t);
  return (i.some(e => aC(e, t) !== o) ? `All dry ` : `Dry `) + o;
}
var sC = (e, t = Date.now(), n) => {
  const r = rC(e, t, n);
  return r.k === `ready` && !r.fresh && e.wears > 0 && t7(e) !== `wardrobe`;
};
function cC(e, t, n = Date.now(), r, i) {
  const a = rC(e, n, r);
  if (i !== void 0 && i <= t && a.k !== `away`) {
    return lC(e, t, Math.max(n, i), r);
  }
  switch (a.k) {
    case `ready`:
      return { k: `yes` };
    case `away`:
      return { k: `no` };
    case `basket`:
      return lC(e, t, n, r);
    default:
      return { k: a.ready <= t ? `yes` : `no`, from: a.ready };
  }
}
function lC(e, t, n, r) {
  const i = eC(e, r);
  const a = tC(t - i);
  return a > n ? { k: `wash`, by: a } : { k: `no`, from: n + i };
}
var uC = { women: [160, 173], men: [171, 186], any: [165, 181] };
function dC(e, t, n) {
  const r = e - n;
  return Math.min(e, n) - t >= 20 && Math.abs(r) < 8
    ? `hourglass`
    : r >= 4 && e - t >= 16
      ? `v`
      : r <= -8
        ? `hips`
        : `straight`;
}
function fC({ body: e, look: t, dept: n }) {
  const { height: r, inseam: i, waist: a, chest: o, hip: s } = e ?? {};
  const c = {};
  r &&
    (c.tall = (function (e, t) {
      const [n, r] = uC[t] ?? uC.any;
      return e < n ? `short` : e > r ? `tall` : `average`;
    })(r, n)),
    r &&
      i &&
      (c.legs = (function (e, t) {
        const n = t / e;
        return n < 0.435 ? `short` : n > 0.487 ? `long` : `average`;
      })(r, i)),
    r &&
      a &&
      (c.build = (function (e, t, n) {
        const r = t / e;
        return r > 0.57
          ? `full`
          : r > 0.505
            ? `broad`
            : n && n - t >= 20 && n / e > 0.545
              ? `athletic`
              : r < 0.435
                ? `slim`
                : `average`;
      })(r, a, o)),
    o && a && s && (c.line = dC(o, a, s));
  const l = t?.src?.build === `photo`;
  return (t?.build && !(c.build && l) && (c.build = t.build), c);
}
var pC = {
  white: { name: `White`, hex: `#f7f7f5`, warm: 0 },
  cream: { name: `Cream`, hex: `#e9e2d0`, warm: 1 },
  beige: { name: `Beige`, hex: `#bfa67f`, warm: 1 },
  brown: { name: `Brown`, hex: `#54382a`, warm: 1 },
  grey: { name: `Grey`, hex: `#8b8f96`, warm: -1 },
  charcoal: { name: `Charcoal`, hex: `#3a3c42`, warm: 0 },
  black: { name: `Black`, hex: `#1b1b1d`, warm: 0 },
  navy: { name: `Navy`, hex: `#232d4b`, warm: -1 },
  blue: { name: `Blue`, hex: `#2f5597`, warm: -1 },
  sky: { name: `Light blue`, hex: `#a9c0dc`, warm: -1 },
  teal: { name: `Teal`, hex: `#1f5a5c`, warm: -1 },
  green: { name: `Green`, hex: `#2f4f3c`, warm: 0 },
  olive: { name: `Olive`, hex: `#585b3b`, warm: 1 },
  yellow: { name: `Yellow`, hex: `#d9b03a`, warm: 1 },
  orange: { name: `Rust`, hex: `#a9502a`, warm: 1 },
  red: { name: `Red`, hex: `#b3302b`, warm: 1 },
  burgundy: { name: `Burgundy`, hex: `#642331`, warm: 0 },
  pink: { name: `Pink`, hex: `#dba7ac`, warm: 0 },
  purple: { name: `Purple`, hex: `#553a68`, warm: -1 },
};
function mC(e) {
  var t;
  var n;
  const { h: r, s: i, l: a } = o7(e);
  return a < 0.15 || (a < 0.2 && i < 0.15)
    ? `black`
    : a > 0.93 || (a > 0.88 && i < 0.12)
      ? `white`
      : i < 0.1 || (r > 190 && r < 260 && i < 0.16)
        ? (t = a) < 0.33
          ? `charcoal`
          : t > 0.9
            ? `white`
            : `grey`
        : r < 14
          ? (function (e, t) {
              return t < 0.32 ? (e < 0.35 ? `brown` : `burgundy`) : t > 0.7 ? `pink` : `red`;
            })(i, a)
          : r < 50
            ? (function (e, t, n) {
                return n > 0.76
                  ? `cream`
                  : n < 0.33
                    ? `brown`
                    : t > 0.52
                      ? e >= 38
                        ? `yellow`
                        : `orange`
                      : n < 0.42
                        ? `brown`
                        : `beige`;
              })(r, i, a)
            : r < 95
              ? (function (e, t) {
                  return t > 0.76
                    ? `cream`
                    : e > 0.5 && t > 0.45
                      ? `yellow`
                      : t < 0.5
                        ? `olive`
                        : `beige`;
                })(i, a)
              : r < 150
                ? `green`
                : r < 200
                  ? (function (e, t) {
                      return t > 0.7 ? `sky` : e < 165 ? `green` : `teal`;
                    })(r, a)
                  : r < 262
                    ? (n = a) < 0.32
                      ? `navy`
                      : n > 0.66
                        ? `sky`
                        : `blue`
                    : r < 318
                      ? a > 0.72
                        ? `pink`
                        : `purple`
                      : (function (e, t) {
                          return t < 0.34 ? `burgundy` : t > 0.62 || e < 345 ? `pink` : `red`;
                        })(r, a);
}
function hC(e) {
  const [t, n, r] = s7(e).map(gC);
  const i = _C((t * 0.4124 + n * 0.3576 + r * 0.1805) / 0.95047);
  const a = _C(t * 0.2126 + n * 0.7152 + r * 0.0722);
  const o = _C((t * 0.0193 + n * 0.1192 + r * 0.9505) / 1.08883);
  return [116 * a - 16, 500 * (i - a), 200 * (a - o)];
}
function gC(e) {
  const t = e / 255;
  return t > 0.04045 ? ((t + 0.055) / 1.055) ** 2.4 : t / 12.92;
}
var _C = e => (e > 0.008856 ? Math.cbrt(e) : 7.787 * e + 16 / 116);
var vC = (e, t) => {
  const [n, r] = [hC(e), hC(t)];
  return Math.hypot(n[0] - r[0], n[1] - r[1], n[2] - r[2]);
};
var yC = (e, t) => vC(e, t) < 10;
var bC = (e, t, n) => [...t].sort((t, r) => vC(n(t), e) - vC(n(r), e))[0];
var xC = new Set([`yellow`, `orange`, `red`, `pink`, `purple`]);
var SC = new Set([`white`, `cream`, `yellow`, `pink`, `sky`]);
var CC = e => xC.has(e);
var wC = e => SC.has(e);
var TC = e => [`top`, `mid`, `outer`, `full`].includes(Y(e)) || e.type === `scarf`;
var EC = new WeakMap();
function ew(e, t, n = new Date().getFullYear()) {
  let r = EC.get(e);
  r || ((r = new WeakMap()), EC.set(e, r));
  let i = r.get(t);
  return (i || ((i = tw(e, t, n)), r.set(t, i)), i);
}
function tw(e, t, n) {
  const r = t.look ?? {};
  const i = e.filter(e => !e.home && !e.sport && Y(e) !== `base`);
  const a = i.filter(TC);
  const o = i.filter(e => Y(e) === `bottom`);
  const s = (function (e, t) {
    return e.derived ? e.derived.age || void 0 : e.born ? t - e.born : void 0;
  })(r, n);
  return {
    look: r,
    shape: r.derived?.shape ?? fC(t),
    dept: t.dept,
    ...(s !== void 0 && { age: s }),
    near: nw(a, e => mC(e.hex)),
    low: nw(o, e => mC(e.hex)),
    kinds: nw(i, e => e.type),
    own: i.length,
    bottoms: o.length,
    tops: a.length,
    loud: i.length ? a.filter(e => CC(mC(e.hex))).length / i.length : 0,
  };
}
function nw(e, t) {
  const n = new Map();
  for (const r of e) {
    const e = 1 + Math.min(40, r.total || 0) / 10;
    n.set(t(r), (n.get(t(r)) ?? 0) + e);
  }
  return n;
}
var rw = ({ age: e, look: t }) => {
  if (e !== void 0) {
    return t.seems === `younger` ? e - Math.min(5, e * 0.15) : t.seems === `older` ? e + 4 : e;
  }
};
var iw = ({ name: e, art: t }) =>
  /\bskinny\b/i.test(e)
    ? `slim`
    : (t?.cut ??
      (/\b(slim|tapered)\b/i.test(e)
        ? `slim`
        : /\b(wide|relaxed|baggy|loose|barrel)\b/i.test(e)
          ? `wide`
          : /\bstraight\b/i.test(e)
            ? `straight`
            : void 0));
var aw = (e, t) =>
  (!e.slot || e.slot === Y(t)) &&
  (!e.type || e.type === t.type) &&
  (!e.tone || e.tone === mC(t.hex)) &&
  (!e.cut || e.cut === iw(t)) &&
  (!e.pattern || e.pattern === t.pattern) &&
  !!(e.slot || e.type || e.tone || e.cut || e.pattern);
var ow = e =>
  Number(!!e.slot) +
  Number(!!e.type) * 2 +
  Number(!!e.tone) +
  Number(!!e.cut) +
  Number(!!e.pattern);
var sw = {
  bottom: `trousers`,
  top: `tops`,
  mid: `jumpers`,
  outer: `coats`,
  shoes: `shoes`,
  full: `dresses`,
  extra: `accessories`,
};
var cw = {
  plain: `plain`,
  stripe: `striped`,
  check: `checked`,
  print: `printed`,
  colourblock: `colour-block`,
};
function lw({ type: e, slot: t }) {
  return e ? l5[e].label.toLowerCase().replace(/^t-shirt/, `T-shirt`) : t ? (sw[t] ?? ``) : ``;
}
function uw(e) {
  const t = lw(e);
  const n = !t || /(s|ops)$/i.test(t);
  const r = [
    e.tone && pC[e.tone].name.toLowerCase(),
    e.cut,
    e.pattern && cw[e.pattern],
    n ? t : `${t}s`,
  ]
    .filter(Boolean)
    .join(` `);
  return r ? r[0].toUpperCase() + r.slice(1) : ``;
}
var dw = {
  hoodie: -0.45,
  sweats: -0.6,
  cap: -0.35,
  tee: -0.15,
  jeans: -0.1,
  sneaker: -0.15,
  polo: 0.2,
  cardigan: 0.3,
  blazer: 0.5,
  gilet: 0.65,
  loafer: 0.3,
  chinos: 0.25,
  trousers: 0.15,
  coat: 0.15,
  heel: 0.1,
};
var fw = { print: -0.45, check: 0.15 };
function pw(e) {
  const t = mC(e.hex);
  const n = t === `beige` || t === `cream`;
  const r =
    (dw[e.type] ?? 0) +
    (fw[e.pattern] ?? 0) +
    ([`chinos`, `coat`].includes(e.type) && n ? 0.3 : 0) +
    (iw(e) === `wide` ? -0.2 : 0) +
    (/\b(tweed|quilted|boat|deck|trench|waxed)\b/i.test(e.name) ? 0.3 : 0) +
    (/\b(graphic|logo|cargo|varsity)\b/i.test(e.name) ? -0.3 : 0);
  return Math.max(-1, Math.min(1, r));
}
function mw(e, t) {
  const n = rw(t);
  const r = pw(e);
  if (n === void 0) {
    return [];
  }
  if (n < 33 && r > 0.4) {
    const e = n < 27 ? 2.4 : 1.6;
    return [{ k: `age`, v: -Math.min(0.9, (r - 0.4) * e + 0.2), text: `Looks older than you` }];
  }
  return n >= 21 && r < -0.55
    ? [
        (function (e, t) {
          let n = t ? -0.45 : -0.2;
          return (
            e > 30 && (n = -0.6),
            { k: `age`, v: n, text: t ? `Makes you look younger still` : `Looks younger than you` }
          );
        })(n, t.look.seems === `younger`),
      ]
    : [];
}
var hw = new Set([`rib`, `satin`]);
var gw = new Set([`cable`, `waffle`, `cord`, `melange`, `fleece`, `denim`, `twill`, `knit`]);
var _w = (e, t) => ({ k: `build`, v: e, text: t });
var vw = ({ tall: e, legs: t }) => e === `short` || t === `short`;
function yw(e, { shape: t }) {
  const n = Y(e);
  const r = iw(e);
  return [
    ...(n === `bottom` && ![`shorts`, `skirt`, `leggings`].includes(e.type) && r
      ? [bw(r, t), xw(e, r, t)]
      : []),
    n === `outer` || e.type === `blazer` ? Sw(e, t) : null,
    ...([`top`, `mid`, `full`].includes(n) ? Cw(e, t) : []),
  ].filter(e => e !== null);
}
function bw(e, { build: t, line: n }) {
  const r = e === `wide` ? `A wide leg` : `A straight leg`;
  return t === `slim`
    ? e === `slim`
      ? _w(-0.35, `Slim legs make a slim build look thinner`)
      : _w(0.3, `${r} adds shape to a slim build`)
    : t === `athletic` || t === `broad` || n === `v`
      ? e === `slim`
        ? _w(-0.3, `Slim legs look top-heavy with broad shoulders`)
        : _w(0.3, `${r} balances your shoulders`)
      : t === `full`
        ? e === `straight`
          ? _w(0.35, `A straight leg gives a clean line`)
          : _w(-0.3, e === `slim` ? `Slim legs cling` : `Wide legs add bulk`)
        : null;
}
function xw(e, t, n) {
  return t === `wide`
    ? n.tall === `short`
      ? _w(-0.35, `Wide legs shorten you`)
      : n.tall === `tall`
        ? _w(0.15, `You have the height for a wide leg`)
        : null
    : vw(n) && o7(e.hex).l < 0.35
      ? _w(0.15, `Dark, narrow legs look longer`)
      : null;
}
function Sw({ type: e, name: t }, n) {
  const r = e === `coat` || /\b(long|thigh|trench|overcoat|parka)\b/i.test(t);
  const i = e === `jacket` || /\b(short|cropped|bomber|trucker|harrington)\b/i.test(t);
  return r && vw(n)
    ? _w(-0.35, `A long coat shortens your legs`)
    : i && vw(n)
      ? _w(0.3, `A short jacket makes your legs look longer`)
      : r && n.tall === `tall`
        ? _w(0.25, `You have the height for a long coat`)
        : null;
}
function Cw(e, { build: t, tall: n }) {
  const { type: r, texture: i } = e;
  const a = [];
  return (
    t === `slim` &&
      gw.has(i) &&
      Y(e) === `mid` &&
      a.push(_w(0.3, `Thicker cloth adds shape to a slim build`)),
    (t === `full` || t === `broad`) &&
      hw.has(i) &&
      a.push(_w(-0.35, `Clingy cloth shows every line`)),
    t === `full` && r === `overshirt` && a.push(_w(0.3, `An open layer makes a long line`)),
    t === `athletic` &&
      [`tee`, `knit`, `polo`, `roll`].includes(r) &&
      a.push(_w(0.15, `Simple tops show your shape`)),
    t === `slim` &&
      r === `roll` &&
      n === `tall` &&
      a.push(_w(-0.1, `A tight roll neck makes you look longer`)),
    a
  );
}
var ww = [
  `#f6ede4`,
  `#f3e7db`,
  `#f7ead0`,
  `#eadaba`,
  `#d7bd96`,
  `#a07e56`,
  `#825c43`,
  `#604134`,
  `#3a312a`,
  `#292420`,
];
var Tw = [
  [`Black`, `#1d1a19`],
  [`Dark brown`, `#3a2a22`],
  [`Brown`, `#5c4231`],
  [`Light brown`, `#8a6a4c`],
  [`Blond`, `#c9a873`],
  [`Red`, `#8e4526`],
  [`Grey`, `#8f8f8f`],
  [`White`, `#dcdad6`],
];
var Ew = [
  [`Dark brown`, `#3b2418`],
  [`Brown`, `#6a4326`],
  [`Hazel`, `#7d6a3a`],
  [`Green`, `#66794f`],
  [`Blue`, `#5f83a6`],
  [`Grey`, `#7f8a92`],
];
var eT = e => {
  const [t, , n] = hC(e);
  const r = (Math.atan2(t - 50, n) * 180) / Math.PI;
  return r > 55 ? `fair` : r > 5 ? `medium` : `deep`;
};
var tT = e => (hC(e)[0] < 38 ? `dark` : `light`);
var nT = e => {
  if (!e.skin || !e.hair || e.bald) {
    return;
  }
  const t = Math.abs(hC(e.skin)[0] - hC(e.hair)[0]);
  return t < 24 ? `low` : t < 48 ? `medium` : `high`;
};
function rT(e, { look: t }) {
  if (!TC(e)) {
    return [];
  }
  const n = mC(e.hex);
  const { name: r } = pC[n];
  const i = t.tones?.[n];
  if (i !== void 0 && Math.abs(i) > 0.15) {
    const e = i > 0 ? `You like` : `You don’t like`;
    return [{ k: `colour`, v: i * 1.1, text: `${e} ${r.toLowerCase()}` }];
  }
  const a = n === `black` || n === `white`;
  return [
    t.eyes && aT(e, n, t.eyes),
    t.skin && cT(e, n, t.skin),
    nT(t) === `low` &&
      a &&
      [`top`, `mid`].includes(Y(e)) &&
      iT(-0.2, `${r} is strong next to your soft colouring`),
  ].filter(e => !!e);
}
var iT = (e, t) => ({ k: `colour`, v: e, text: t });
function aT(e, t, n) {
  const r = tT(n);
  const i = r === `dark` ? oT(e, t) : sT(e, t);
  if (!i) {
    return null;
  }
  const a = i > 0 ? `works` : `works less`;
  return iT(i, `${pC[t].name} ${a} with ${r} eyes`);
}
function oT({ hex: e }, t) {
  const { l: n } = o7(e);
  const r = pC[t].warm === 1 && t !== `cream`;
  let i = 0;
  return (n < 0.4 ? (i = 0.15) : n > 0.8 && (i = -0.1), (r ? 0.3 : 0) + i);
}
function sT({ hex: e }, t) {
  if ([`navy`, `blue`, `sky`, `teal`].includes(t)) {
    return 0.45;
  }
  const { s: n, l: r } = o7(e);
  const i = n > 0.25 && r > 0.12 && r < 0.85;
  return pC[t].warm === 1 && i ? -0.25 : 0;
}
function cT({ hex: e }, t, n) {
  const { name: r } = pC[t];
  const i = eT(n);
  return vC(e, n) < 17
    ? iT(-0.7, `${r} is too close to your skin colour`)
    : i === `fair`
      ? [`navy`, `blue`, `sky`].includes(t)
        ? iT(0.2, `${r} works with fair skin`)
        : null
      : [`orange`, `red`, `burgundy`, `brown`].includes(t)
        ? iT(0.25, `${r} works with your skin colour`)
        : i === `deep` && [`white`, `cream`, `sky`, `yellow`].includes(t)
          ? iT(0.25, `${r} stands out on your skin colour`)
          : null;
}
var lT = 3;
var uT = 5;
var dT = 10;
var fT = 12;
var pT = [
  `blazer`,
  `gilet`,
  `cardigan`,
  `roll`,
  `heel`,
  `skirt`,
  `dress`,
  `jumpsuit`,
  `cap`,
  `sandal`,
];
var mT = (e, t) => ({ k: `habit`, v: e, text: t });
var hT = (e, t) => (e.get(t) ?? 0) / [...e.values()].reduce((e, t) => e + t, 0);
function gT(e, t) {
  const n = mC(e.hex);
  const r = [];
  return (
    Y(e) === `bottom` &&
      t.bottoms >= lT &&
      r.push(
        (function (e, t) {
          const n = `${pC[e].name.toLowerCase()} trousers`;
          return t > 0.2
            ? mT(0.25, `You wear ${n} a lot`)
            : t
              ? mT(0.1, `You wear ${n}`)
              : mT(wC(e) || CC(e) ? -0.9 : -0.2, `You own no ${n}`);
        })(n, hT(t.low, n)),
      ),
    TC(e) &&
      t.tops >= uT &&
      r.push(
        (function (e, t, n) {
          const r = pC[e].name.toLowerCase();
          return t > 0.15
            ? mT(0.25, `You wear ${r} a lot`)
            : t
              ? null
              : mT(CC(e) && n < 0.06 ? -0.6 : -0.1, `You own nothing in ${r}`);
        })(n, hT(t.near, n), t.loud),
      ),
    pT.includes(e.type) &&
      !t.kinds.get(e.type) &&
      t.own >= fT &&
      r.push(mT(-0.35, `You own no ${p7(e)}`)),
    e.pattern === `print` && t.own >= dT && r.push(mT(-0.3, `You wear almost no prints`)),
    r.filter(e => e !== null)
  );
}
var _T = e => e.reduce((e, { v: t }) => e + t, 0);
var vT = -0.3;
function yT(e, t, { owned: n, smart: r } = {}) {
  const i = (t.look.rules ?? []).filter(t => aw(t, e));
  const a = i.find(e => e.say === `never`);
  const o = i.find(e => e.say === `love`);
  if (a && !(o && ow(o) > ow(a))) {
    return (function (e) {
      const t = `You said no to ${uw(e).toLowerCase()}`;
      return { v: -2, notes: [{ k: `you`, v: -2, text: t }], no: t };
    })(a);
  }
  const s = [];
  o && s.push({ k: `you`, v: 0.8, text: `You like ${uw(o).toLowerCase()}` }),
    s.push(...rT(e, t), ...yw(e, t)),
    r || s.push(...mw(e, t)),
    n || s.push(...gT(e, t).filter(e => !o || e.v > 0));
  const c = Math.max(-2, Math.min(2, _T(s)));
  const l = [...s].sort((e, t) => e.v - t.v)[0];
  return {
    v: c,
    notes: s.sort((e, t) => Math.abs(t.v) - Math.abs(e.v)),
    ...(!n && c <= vT && { no: l.text }),
  };
}
var bT = (e, t = 0) => Math.max(0.3, Math.min(2.2, 1.62 - e * 0.056 + t));
var xT = e => b7[e.occ] ?? b7.casual;
var ST = e => u5.map(t => e[t]).filter(e => !!e);
var CT = e => ST(e).map(e => e.id);
var wT = e => e.mid ?? e.full ?? e.top;
var TT = e => [wT(e)?.id, e.bottom?.id].join();
var ET = e => Object.fromEntries(e.map(e => [Y(e), e]));
var eE = (e, t) => ET(e.map(e => t.find(t => t.id === e)).filter(e => !!e));
var tE = e => {
  const t = e.findLast(e => !e.end && !e.home);
  return t ? { ids: t.ids, since: t.at, occ: t.occ, ...(t.planId && { planId: t.planId }) } : null;
};
var nE = e => {
  const t = new Set(
    Object.entries(e.skips ?? {})
      .filter(([, t]) => {
        const [n, r] = t.slice(-2);
        return r !== void 0 && r - n < 2592e6 && e.now - r < 2592e6;
      })
      .map(([e]) => e),
  );
  return e => t.has(TT(e));
};
var rE = e => {
  const t = wT(e);
  if (!t) {
    return `Outfit`;
  }
  const n = e.bottom ?? e.outer;
  return d7(m7(t)) + (n ? ` with ${m7(n)}` : ``);
};
var iE = 0.5;
var aE = 0.36;
var oE = 32;
var sE = 150;
var cE = e => {
  const { s: t, l: n } = o7(e);
  return t >= iE && n >= aE && n <= 0.8;
};
var lE = (e, t) => {
  const n = Math.abs(o7(e).h - o7(t).h);
  return Math.min(n, 360 - n);
};
function uE(e, t) {
  if (l7(e) || l7(t)) {
    return 0;
  }
  const n = lE(e, t);
  const r = Number(cE(e)) + Number(cE(t));
  if (n < oE) {
    return r === 1 ? 0.35 : 0;
  }
  const i = [0.15, 0.6, 1][r];
  return n > sE ? i * 0.6 : i;
}
var dE = new WeakMap();
function fE(e) {
  let t = dE.get(e);
  if (!t) {
    const n = [e.hex, e.art?.color2, e.art?.accent];
    (t = [...new Set(n.filter(e => !!e && !l7(e)))]), dE.set(e, t);
  }
  return t;
}
function pE(e, t) {
  let n = 0;
  for (const r of fE(e)) {
    for (const i of fE(t)) {
      const a = r === e.hex && i === t.hex;
      n = Math.max(n, uE(r, i) * (a ? 1 : 0.5));
    }
  }
  return n;
}
var mE = new WeakMap();
function hE(e, t) {
  let n = mE.get(e);
  n || mE.set(e, (n = new WeakMap()));
  let r = n.get(t);
  return (r === void 0 && n.set(t, (r = pE(e, t))), r);
}
var gE = new WeakMap();
function _E(e, t) {
  let n = gE.get(t);
  n || ((n = new WeakMap()), gE.set(t, n));
  let r = n.get(e);
  return (r === void 0 && ((r = yT(e, t, { owned: !0, smart: !0 }).v * 0.5), n.set(e, r)), r);
}
function vE(e, t, n) {
  let r = 0;
  n !== `smart` && n !== `sporty` && (r = yE(r, e, t));
  const i = e.mid ?? e.full ?? e.top;
  if (i) {
    const e = _T(rT(i, t));
    r += e < 0 ? e * 1.6 : e * 0.4;
  }
  return bE(r, e, t);
}
function yE(e, t, n) {
  const { outer: r, mid: i, top: a, full: o, bottom: s, shoes: c } = t;
  const l = [r, i, a, o, s, c].filter(e => !!e);
  const u = rw(n);
  if (u === void 0 || !l.length) {
    return e;
  }
  const d = l.reduce((e, t) => e + pw(t), 0) / l.length;
  return (
    u < 33 && d > 0.2 && (e -= Math.min(1, (d - 0.2) * 3.5)),
    u >= 21 && d < -0.3 && (e -= Math.min(0.8, (-0.3 - d) * (n.look.seems === `younger` ? 4 : 2))),
    e
  );
}
function bE(e, t, { shape: n }) {
  const r = t.mid ?? t.top;
  if ((n.tall !== `short` && n.legs !== `short`) || !r || !t.bottom) {
    return e;
  }
  const i = Math.abs(o7(r.hex).l - o7(t.bottom.hex).l);
  return i > 0.55 ? e - 0.25 : i < 0.3 && i > 0.07 ? e + 0.15 : e;
}
function xE(e, t) {
  const n = xT(t);
  const r = m5(e) - n.f;
  const i = r > 0 && Y(e) === `outer` && t.occ !== `sporty` ? 0.6 : 0;
  const a = Math.max(0, Math.abs(r) - n.tol - i);
  const o = e.styles?.includes(t.occ) ? 0.3 : 1;
  return -(a * a * 2.2 + a * 0.8) * o;
}
function SE(e, t) {
  const n = Y(e);
  const r = ((t.at ?? t.now) - (e.last ?? 0)) / C7;
  return n === `outer`
    ? r < 1.5
      ? -0.25
      : 0
    : n === `shoes` || n === `extra`
      ? 0
      : r < 1.5
        ? -0.7
        : !t.packed && sC(e, t.now)
          ? 0.6
          : Math.min(0.45, r / 40);
}
function CE(e, t) {
  return (
    Math.max(-1.2, Math.min(1.2, (t.likes?.[e.id] ?? 0) * 0.25)) +
    (t.occ === `smartcasual` && e.tags?.some(e => /^dates?$/i.test(e)) ? 0.55 : 0)
  );
}
function wE(e, { packed: t, light: n }) {
  if (!t) {
    return 0;
  }
  if (t.has(e.id)) {
    return 0.8;
  }
  const r = Y(e);
  return r === `outer` || r === `shoes`
    ? n
      ? -3.2
      : -1.6
    : n && (r === `mid` || r === `bottom`)
      ? -1.6
      : 0;
}
function TE(e, t) {
  const n = Y(e) !== `extra`;
  const r = !!t.again?.has(e.id);
  const i = r ? 2.6 : SE(e, t);
  return {
    value: (n ? xE(e, t) + i : 0) + CE(e, t) + (t.person ? _E(e, t.person) : 0) + wE(e, t),
    warmth: e7(e),
    dressiness: m5(e),
    isCore: n,
    isLoud: !l7(e.hex),
    isColoured: fE(e).length > 0,
    isPatterned: w5(e),
    isChunky: T5(e),
    worn: r ? [] : EE(e, t),
  };
}
function EE(e, t) {
  const n = t.at ?? t.now;
  return (t.log ?? [])
    .filter(t => t.ids.includes(e.id))
    .map(e => ({ daysAgo: (n - e.at) / C7, ids: e.ids }))
    .filter(({ daysAgo: e }) => !(e < 0 || e > 14));
}
var eD = new WeakMap();
var tD = 10;
var nD = 1.4;
var rD = 0.12;
function iD(e, t, n) {
  let r = tD;
  let i = rD;
  let a = 1 / 0;
  let o = -1 / 0;
  let s = 0;
  let c = 0;
  let l = !1;
  const u = [];
  for (const d of u5) {
    const f = e[d];
    if (!f) {
      continue;
    }
    let p = n.get(f);
    p || ((p = TE(f, t)), n.set(f, p)),
      (r += p.value),
      (i += p.warmth),
      p.isCore && ((a = Math.min(a, p.dressiness)), (o = Math.max(o, p.dressiness))),
      p.isColoured && u.push(f),
      (s += +!!p.isLoud),
      (c += +!!p.isPatterned),
      (l ||= p.isChunky);
  }
  return {
    score: r,
    warmth: i,
    spread: o - a,
    loudCount: s,
    patternCount: c,
    isTextured: l,
    coloured: u,
  };
}
function aD(e, t) {
  var n = eD.get(t);
  const r = (n || ((n = new Map()), eD.set(t, n)), n);
  const i = iD(e, t, r);
  let a = i.score;
  return (
    i.spread > 1.7 && (a -= (i.spread - 1.7) * 1.6),
    (a = oD(a, e, i.warmth, t)),
    (a = sD(a, e, t)),
    e.shoes?.type === `sandal` && t.temp < 18 && (a -= 3),
    (a = cD(a, e, i)),
    (a = dD(a, e, t)),
    i.patternCount > 1 && (a -= 1.3),
    wT(e)?.pattern === `print` && xT(t).f >= 3.4 && --a,
    i.isTextured && (a += 0.25),
    t.occ === `street` && (a += mD(e)),
    t.person && (a += vE(e, t.person, t.occ)),
    hD(a, e, r)
  );
}
function oD(e, t, n, r) {
  const { temp: i, warm: a, occ: o } = r;
  const s = o === `sporty` ? 0.7 : 1;
  const c = bT(i, a) * s;
  if (n < c) {
    e -= (c - n) * 4.6;
  } else {
    const r = t.outer ? 0.2 : 0;
    e -= Math.max(0, n - c - r) * 3.4;
  }
  return (i < 13 && !t.outer && (e -= 1.4), i > 19 && t.outer && (e -= 2), e);
}
function sD(e, { outer: t, shoes: n }, r) {
  return r.rain
    ? (t?.rain ? (e += 1) : t && (e -= 0.5),
      n && [`loafer`, `heel`, `sandal`].includes(n.type) && (e -= 1.6),
      (n?.type === `boot` || n?.rain) && (e += 0.4),
      e)
    : t?.type === `shell` && r.occ !== `sporty`
      ? e - 0.9
      : e;
}
function cD(e, t, n) {
  n.loudCount === 1 ? (e += 0.35) : n.loudCount > 1 && (e += -0.35 * (n.loudCount - 1)),
    (e -= lD(n.coloured) * nD);
  const r = t.mid ?? t.top;
  const { bottom: i } = t;
  if (!r || !i) {
    return e;
  }
  const [a, o] = [o7(r.hex).l, o7(i.hex).l];
  const s = Math.abs(a - o);
  return (
    s < 0.07 && !(a < 0.16 && o < 0.16) && (e -= uD(r.hex, i.hex) ? 0.9 : 0.3),
    r.texture === `denim` && i.type === `jeans` && s < 0.25 && --e,
    e + Math.min(0.5, s)
  );
}
function lD(e) {
  let t = 0;
  let n = 0;
  for (let r = 0; r < e.length; r++) {
    for (let i = r + 1; i < e.length; i++) {
      const a = hE(e[r], e[i]);
      (t += a), (n = Math.max(n, a));
    }
  }
  return n + (t - n) / 2;
}
var uD = (e, t) => {
  const n = Math.abs(o7(e).h - o7(t).h);
  return (l7(e) && l7(t)) || Math.min(n, 360 - n) < 30;
};
function dD(e, { outer: t, mid: n, top: r, bottom: i }, a) {
  return (
    n &&
      r &&
      (n.type === `knit` && r.type === `roll` && (e -= 2.4),
      n.type === `hoodie` && ![`tee`, `polo`].includes(r.type) && (e -= 1.2),
      r.type === `tee` && xT(a).f > 3.4 && (e -= 0.5),
      r.type === `polo` && n.type === `knit` && (e -= 0.4)),
    t && n?.type === `blazer` && t.type !== `coat` && (e -= 0.8),
    i?.type === `sweats` && n?.type === `blazer` && (e -= 3),
    e
  );
}
var fD = { hoodie: 0.7, overshirt: 0.4, knit: -0.3 };
var pD = e => e?.art?.cut === `wide` || (e?.fit?.hem ?? 0) > 23;
function mD({ outer: e, mid: t, top: n, bottom: r, shoes: i }) {
  let a = 0;
  return (
    pD(r) ? (a = 0.5) : r?.type === `trousers` && (a = -0.6),
    ((t && fD[t.type]) ?? 0) +
      (n?.pattern === `print` ? 0.7 : 0) +
      (i?.type === `sneaker` ? 0.5 : 0) +
      a +
      (e?.type === `coat` ? -0.3 : 0)
  );
}
function hD(e, t, n) {
  const r = wT(t);
  for (const { daysAgo: i, ids: a } of r ? n.get(r).worn : []) {
    i < 3 && (e -= 0.8), t.bottom && a.includes(t.bottom.id) && (e -= 0.9);
  }
  return e;
}
var gD = (e, { person: t }) =>
  t &&
  ST(e)
    .flatMap(n => yT(n, t).notes.filter(t => t.k !== `colour` || n === wT(e)))
    .filter(e => e.v >= 0.2 && e.k !== `habit`)
    .sort((e, t) => t.v - e.v)[0]?.text;
function _D(e, t) {
  if (t.occ === `sporty`) {
    return [];
  }
  const { mid: n, top: r, bottom: i, shoes: a } = e;
  const o = [];
  return (
    r?.type === `shirt` &&
      o.push(
        (function (e, t) {
          return e && e.type !== `blazer`
            ? t
              ? `Collar inside the jumper, top button open`
              : `Leave the shirt hem out under the layer`
            : t
              ? `Tuck the shirt in, sleeves down`
              : `Wear it untucked, sleeves rolled twice`;
        })(n, xT(t).f > 3.2),
      ),
    n?.type === `overshirt` && o.push(`Leave the overshirt open`),
    r?.type === `roll` && o.push(`Tuck the roll neck in for a clean waist`),
    i?.type === `jeans` && a?.type === `boot` && o.push(`Single cuff so the boot shows`),
    pD(i) && o.push(`Keep the top half close to the body`),
    o.slice(0, 2)
  );
}
var vD = new Set([
  `tee`,
  `hoodie`,
  `sweats`,
  `leggings`,
  `shorts`,
  `shell`,
  `gilet`,
  `sneaker`,
  `swimwear`,
  `cap`,
  `beanie`,
  `gloves`,
]);
var yD = {
  casual: new Set([`heel`]),
  smartcasual: new Set([`hoodie`, `sweats`, `leggings`, `cap`, `sandal`]),
  smart: new Set([`hoodie`, `sweats`, `leggings`, `shorts`, `cap`, `sandal`, `gilet`]),
  street: new Set([
    `polo`,
    `roll`,
    `cardigan`,
    `blazer`,
    `chinos`,
    `dress`,
    `jumpsuit`,
    `loafer`,
    `heel`,
    `sandal`,
  ]),
};
function bD(e, t) {
  if (e.home) {
    return !1;
  }
  if (e.styles?.length) {
    const n = Y(e) === `extra` || (Y(e) === `outer` && !!e.rain);
    return e.styles.includes(t) || n;
  }
  if (t === `sporty`) {
    return !!e.sport || vD.has(e.type);
  }
  const n = e.type === `shirt` && !w5(e);
  return (!e.sport || p5(e)) && !yD[t]?.has(e.type) && !(t === `street` && n);
}
var xD = (e, t, n) =>
  Y(e) === `extra` || !!e.styles?.includes(t) || Math.abs(m5(e) - (b7[t] ?? b7.casual).f) <= n;
var SD = e => x7.filter(t => bD(e, t) && xD(e, t, 1.3));
var CD = [
  [`outer`, 5],
  [`mid`, 12],
  [`top`, 14],
  [`full`, 8],
  [`bottom`, 12],
  [`shoes`, 6],
];
var wD = e => xD(e, `smart`, 1.6) && e.type !== `jeans`;
function TD(e, t, n, r) {
  const i = { outer: [], mid: [], top: [], full: [], bottom: [], shoes: [], extra: [], base: [] };
  const a = new Set(t.occ === `smart` ? e.filter(e => bD(e, `smart`) && wD(e)).map(Y) : []);
  for (const r of e) {
    bD(r, t.occ) && n(r) && (a.has(Y(r)) ? wD(r) : xD(r, t.occ, 2)) && i[Y(r)].push(r);
  }
  for (const [e, n] of CD) {
    i[e].length > n && (i[e] = ED(i[e], t).slice(0, n));
  }
  for (const [e, t] of Object.entries(r)) {
    t !== void 0 && (i[e] = t ? [t] : []);
  }
  return i;
}
function ED(e, t) {
  const n = new Map(e.map(e => [e.id, eO(e, t)]));
  return e.sort((e, t) => n.get(t.id) - n.get(e.id));
}
function eO(e, t) {
  const n = Math.max(0, bT(t.temp, t.warm) - 0.75);
  return (
    xE(e, t) +
    SE(e, t) * 1.5 +
    CE(e, t) +
    (t.person ? _E(e, t.person) : 0) +
    (t.packed?.has(e.id) ? 1.2 : 0) +
    (t.rain && e.rain ? 1 : 0) -
    (Y(e) === `outer` ? Math.abs(e7(e) - n) * 2 : 0)
  );
}
function tO(e, t) {
  const { shoes: n, mids: r, outers: i } = e;
  const [a, o] = e.separates;
  const s = [
    ...a.flatMap(e => o.map(t => ({ top: e, bottom: t }))),
    ...e.fulls.map(e => ({ full: e })),
  ];
  for (const e of s) {
    for (const a of n) {
      for (const n of r) {
        for (const r of i) {
          const i = { ...e };
          a && (i.shoes = a), n && (i.mid = n), r && (i.outer = r), t(i);
        }
      }
    }
  }
}
var nO = (e, t) => (t.length || e.some(e => p5(e) && !e.home) ? t : [void 0]);
function rO(e, t, n, r) {
  return {
    separates: r.full ? [[], []] : [t.top, t.bottom],
    fulls: r.top || r.bottom ? [] : t.full,
    shoes: nO(e, t.shoes),
    mids: (function (e, t, n) {
      return n.mid === void 0
        ? t.temp >= 21 && xT(t).f < 4
          ? [null]
          : [null, ...e]
        : e.length
          ? e
          : [null];
    })(t.mid, n, r),
    outers: (function (e, t, n) {
      return n.outer === void 0
        ? t.temp >= 20
          ? [null]
          : t.temp < 10 && e.length
            ? e
            : [null, ...e]
        : e.length
          ? e
          : [null];
    })(t.outer, n, r),
  };
}
function iO(e, t, { usable: n = () => !0, lock: r = {}, n: i = 6, ban: a } = {}) {
  const o = TD(e, t, n, r);
  const s = new Map();
  tO(rO(e, o, t, r), e => {
    if (a?.(e)) {
      return;
    }
    r.extra && (e.extra = r.extra);
    const n = aD(e, t);
    const i = TT(e);
    const o = s.get(i);
    (!o || n > o.score) && s.set(i, { score: n, outfit: e });
  });
  const c = r.extra === void 0 && t.temp < 7;
  return [...s.values()]
    .sort((e, t) => t.score - e.score)
    .slice(0, Math.max(1, i))
    .map(({ score: e, outfit: n }) => {
      const r = c ? aO(n, o.extra, t) : void 0;
      return (r && (n.extra = r), { score: e, o: n, ids: CT(n) });
    });
}
function aO(e, t, n) {
  const r = wT(e);
  const i = t => {
    const i = w5(t) && r && w5(r);
    return -Math.abs(m5(t) - xT(n).f) - +!!i - Math.max(0, ...ST(e).map(e => hE(e, t))) + CE(t, n);
  };
  return t
    .filter(e => [`beanie`, `scarf`, `gloves`].includes(e.type))
    .map(e => ({ extra: e, value: i(e) }))
    .sort((e, t) => t.value - e.value)[0]?.extra;
}
var oO = 0.3;
function sO(e, t, n = {}) {
  const { now: r } = t;
  const i = t.at ?? r;
  const a = { dryer: !!t.dryer, dries: t.dries };
  const o = new Map(e.map(e => [e.id, n.avail?.(e) ?? cC(e, i, r, a)]));
  const s = e => o.get(e.id);
  const c = r => iO(e, t, { ...n, n: 1, usable: r })[0];
  const l = iO(e, t, { ...n, usable: e => s(e).k === `yes` });
  const u = e.some(e => s(e).k === `wash`) ? c(e => s(e).k !== `no`) : l[0];
  let d = null;
  if (!l[0] && !u) {
    const e = c(e => s(e).k !== `no` || !!s(e).from);
    d = e ? Math.max(...ST(e.o).map(e => s(e).from ?? r)) : null;
  }
  return {
    ready: l,
    wash: u
      ? (function (e, t, n) {
          const r = ST(e.o).filter(e => n(e).k === `wash`);
          const i = t ? e.score - t.score : 9;
          return !r.length || i <= oO
            ? null
            : { need: r, by: Math.min(...r.map(e => n(e).by)), outfit: e, gain: i };
        })(u, l[0], s)
      : null,
    soonest: d,
    missing: (function (e, t) {
      const n = new Set(e.filter(e => bD(e, t.occ) && Y(e) !== `extra` && xD(e, t.occ, 2)).map(Y));
      return [`top`, `bottom`, `shoes`].filter(e => !n.has(e) && !(n.has(`full`) && e !== `shoes`));
    })(e, t),
  };
}
var cO = (e, t) => e.type === t.type && yC(e.hex, t.hex) && Math.abs(m5(e) - m5(t)) < 0.5;
var lO = e => e.reduce((e, t) => e + t, 0);
function uO(e, t, n) {
  if (n?.temp !== void 0) {
    return { temp: n.temp, rain: !!n.rain, known: !0 };
  }
  const { forecast: r } = e;
  if (!r) {
    return { temp: 12, rain: !1, known: !1 };
  }
  const { hours: i, days: a } = r;
  const o = i.filter(e => e.at >= t - 36e5 && e.at <= t + 18e6);
  if (o.length) {
    return {
      temp: Math.round(lO(o.map(e => e.feels)) / o.length),
      rain: o.some(e => e.rain >= 0.3),
      known: !0,
    };
  }
  const s = i.at(-1);
  if (s && t > s.at) {
    const e = a.map(e => (e.min + e.max) / 2);
    return { temp: Math.round(lO(e) / Math.max(1, a.length)), rain: !1, known: !1 };
  }
  return { temp: Math.round(r.now.feels), rain: r.now.rain, known: !0 };
}
function dO(e, t, n, r) {
  const { settings: i } = e;
  const { temp: a, rain: o } = uO(e, n ?? e.now, r);
  return {
    occ: t,
    now: e.now,
    at: n,
    temp: a,
    rain: o,
    warm: i.warm,
    likes: i.likes,
    log: e.log,
    again: e.again?.length ? new Set(e.again) : void 0,
    dryer: i.dryer,
    dries: i.dries,
    person: ew(e.items, i),
  };
}
var fO = [
  [`shirt`, `polo`],
  [`tee`, `polo`],
  [`knit`, `cardigan`],
  [`knit`, `hoodie`],
  [`overshirt`, `cardigan`],
  [`coat`, `jacket`],
  [`jacket`, `shell`],
  [`jeans`, `chinos`, `trousers`],
  [`sweats`, `leggings`],
  [`dress`, `jumpsuit`],
  [`boot`, `loafer`],
  [`heel`, `loafer`],
  [`beanie`, `cap`],
];
var pO = 45;
var mO = 0.85;
var hO = 0.55;
var gO = 0.1;
function _O(e, t) {
  const n =
    Y(e) === Y(t)
      ? (function (e, t) {
          return e === t ? 1 : fO.some(n => n.includes(e) && n.includes(t)) ? 0.75 : 0;
        })(e.type, t.type)
      : 0;
  if (!n) {
    return 0;
  }
  const r = (pO - vC(e.hex, t.hex)) / 37;
  const i = iw(t);
  const a = e.cut && i && e.cut !== i;
  return (
    n *
    (0.35 +
      0.55 * Math.min(1, Math.max(0, r)) +
      (e.pattern === t.pattern ? 0.1 : 0) -
      (a ? 0.05 : 0))
  );
}
function vO(e, t) {
  const n = e.pieces
    .flatMap(e => t.map(t => ({ wanted: e, item: t, value: _O(e, t) })))
    .filter(({ value: e }) => e >= hO)
    .sort((e, t) => t.value - e.value);
  const r = new Map();
  const i = new Set();
  for (const { wanted: e, item: t, value: a } of n) {
    !r.has(e) && !i.has(t) && (r.set(e, { item: t, value: a }), i.add(t));
  }
  return r;
}
function yO({ items: e, now: t, settings: n }) {
  const r = [];
  const i = [];
  for (const a of e.filter(e => !e.home)) {
    const { k: e } = rC(a, t, n);
    e === `ready` ? r.push(a) : e !== `away` && i.push(a);
  }
  return { ready: r, inLaundry: i };
}
function bO(e, t, n) {
  const r = vO(e, t);
  const i = vO(e, n);
  return e.pieces
    .filter(e => r.has(e) || Y(e) !== `extra`)
    .map(e => {
      const t = r.get(e);
      const n = i.get(e);
      const a = n && n.value > (t?.value ?? 0) + gO;
      return {
        wanted: e,
        ...(t && { item: t.item }),
        ...(t && t.value < mO && { isStandIn: !0 }),
        ...(a && { inLaundry: n.item }),
      };
    });
}
function xO(e, t) {
  const { ready: n } = yO(t);
  return new Map(
    e.map(e => {
      const t = bO(e, n, []);
      return [e.id, { have: t.filter(e => e.item).length, of: t.length }];
    }),
  );
}
function SO(e, t) {
  const n = t => e.pieces.some(e => Y(e) === t);
  const r = {};
  n(`mid`) || (r.mid = null), !n(`full`) && (n(`top`) || n(`bottom`)) && (r.full = null);
  for (const { item: e } of t) {
    e && (r[Y(e)] ??= e);
  }
  return r;
}
function CO(e, t) {
  const { ready: n, inLaundry: r } = yO(t);
  const i = bO(e, n, r);
  const a = SO(e, i);
  const o = i.flatMap(({ item: e }) => e ?? []);
  const s = e.style === `casual` ? [`casual`] : [e.style, `casual`];
  let c = [];
  for (const e of s) {
    const [r] = iO(n, dO(t, e), { lock: a, n: 1 });
    if (r) {
      c = ST(r.o);
      break;
    }
  }
  const l = c.filter(e => !o.includes(e));
  return { items: [...new Set([...c, ...o])], matches: i, added: l };
}
function wO({ type: e, colour: t, pattern: n }) {
  const r = { plain: ``, stripe: `striped`, check: `checked`, print: `printed`, colourblock: `` };
  const i = p7({ type: e });
  const a = t.toLowerCase().includes(i.toLowerCase());
  return d7([t.toLowerCase(), r[n], !a && i].filter(Boolean).join(` `) || f5({ type: e }).label);
}
var TO = `Underwear and socks`;
var EO = `Sleepwear`;
var ek = 8;
var tk = /\b(beach|swim|pool|surf|snorkel|div(e|ing)|sauna|spa)/i;
function nk(e, t) {
  let n = 0;
  let r = 0;
  for (let i = 0; i < e; i++) {
    (n = Math.max(n, ++r)), t.has(i) && (r = 0);
  }
  return n;
}
function rk(e, t) {
  const n = nk(e.days, t);
  const r = Object.values(e.how?.what ?? {}).some(e => tk.test(e));
  return [
    { what: TO, n: t.size ? Math.min(ek, n + 1) : e.days },
    { what: EO, n: Math.max(1, Math.ceil(n / 5)) },
    ...(r ? [{ what: `Swimwear`, n: 1 }] : []),
  ];
}
function ik({ what: e, n: t }) {
  return e === TO
    ? `${t} underwear, ${t} ${t === 1 ? `pair` : `pairs`} of socks`
    : e === EO
      ? t === 1
        ? `pyjamas`
        : `${t} pairs of pyjamas`
      : t === 1
        ? e.toLowerCase()
        : `${t} ${e.toLowerCase()}`;
}
var ak = e => [`top`, `full`, `base`].includes(Y(e)) || e.type === `leggings`;
function ok(e) {
  return t7(e) === `wardrobe`
    ? 1 / 0
    : e.after === `laundry` || Y(e) === `base`
      ? 1
      : ak(e)
        ? v5(e)
          ? 3
          : e.sport || t7(e) === `worn`
            ? 2
            : 1
        : 4;
}
function sk(e, t) {
  const n = ok(e);
  return n === 1 / 0 ? 0 : t > 1 ? n : t && ak(e) ? Math.min(2, n) : 1;
}
var ck = (e, t) => e.how?.sweat?.[t] ?? +(e.acts[t] === `sporty`);
var lk = e => Array.from({ length: Math.floor((e - 1) / 7) }, (e, t) => t * 7 + 6);
var uk = e =>
  (e.how?.wash ?? (e.laundry && e.days > 7 ? lk(e.days) : []))
    .filter(t => t >= 0 && t < e.days - 1)
    .sort((e, t) => e - t);
var dk = (e, t) => t + 1 + Math.max(0, Math.ceil((ES(e) - 13) / 24));
var fk = e => [e.lat, e.lon, e.from, e.days].join();
var pk = (e, t) =>
  e.how?.sky?.key === fk(e) && !e.weather?.set?.temp ? (e.how.sky.days[t] ?? null) : null;
var mk = (e, t) => t.includes(e.id) || (t.includes(e.type) && !t.includes(`+${e.id}`));
var hk = ({ usedUp: e }, t) => ok(t) - (e.get(t.id) ?? 0);
var gk = ({ dryFrom: e }, t, n) => (e.get(t.id) ?? 0) > n;
var _k = (e, t, n) => !gk(e, t, n) && hk(e, t) >= (ak(t) ? sk(t, ck(e.trip, n)) : 1);
function vk({ state: e, trip: t, days: n, packed: r }, i) {
  const a = pk(t, i) ?? { temp: t.temp ?? 15, rain: !!t.rain };
  return {
    ...dO(e, t.acts[i] ?? `casual`, t.from + i * C7, a),
    log: n.flatMap(({ at: e, outfit: t, occ: n }) =>
      t ? [{ id: ``, at: e, ids: t.ids, occ: n }] : [],
    ),
    packed: r.size ? r : null,
    light: t.how?.bag === `hand`,
  };
}
function yk(e, t, n, r) {
  const { items: i, avail: a, usedBefore: o } = e;
  const s = e => iO(i, n, { n: 1, lock: r, usable: t => e(t, a.get(t.id)) })[0] ?? null;
  const c = (e, { k: t }) => t !== `no`;
  const l = n => _k(e, n, t);
  const u = [(e, t) => c(e, t) && !o.has(e.id) && l(e)];
  o.size &&
    u.push(
      (e, t) => c(e, t) && l(e),
      (e, t) => (c(e, t) || (o.has(e.id) && !!t.from)) && l(e),
    ),
    u.push(bk(e, t, n), c);
  for (const e of u) {
    const t = s(e);
    if (t) {
      return t;
    }
  }
  return null;
}
function bk(e, t, n) {
  const { items: r, avail: i, worn: a } = e;
  const o = n => i.get(n.id).k !== `no` && !gk(e, n, t);
  const s = e => a[e.id] ?? 0;
  const c = r.filter(e => o(e) && bD(e, n.occ));
  const l = new Set(c.filter(n => _k(e, n, t)).map(Y));
  const u = new Map();
  for (const e of c) {
    u.set(Y(e), Math.min(u.get(Y(e)) ?? 1 / 0, s(e)));
  }
  return n => o(n) && (_k(e, n, t) || (!l.has(Y(n)) && s(n) <= u.get(Y(n))));
}
function xk(e, t, n) {
  return mk(t, e.leftOut)
    ? `left`
    : e.avail.get(t.id).k === `no`
      ? `away`
      : gk(e, t, n)
        ? `wet`
        : _k(e, t, n)
          ? null
          : `worn`;
}
var Sk = e => [`top`, `bottom`, `shoes`].filter(t => !e[t] && !(e.full && t !== `shoes`));
function Ck(e, t) {
  const n = {};
  for (const r of u5) {
    t.has(r) || (n[r] = e[r] ?? null);
  }
  return (
    t.has(`full`)
      ? (delete n.top, delete n.bottom)
      : e.full
        ? ((n.top = null), (n.bottom = null))
        : !e.top && !e.bottom && delete n.full,
    n
  );
}
function wk(e, t, n, r, i) {
  const a = ST(r).flatMap(n => {
    const r = xk(e, n, t);
    return r ? [{ item: n, why: r }] : [];
  });
  const o = Sk(r);
  if ((n.temp < 10 && !r.outer && o.push(`outer`), !a.length && !o.length)) {
    return r;
  }
  const s = yk(e, t, n, Ck(r, new Set([...a.map(({ item: e }) => Y(e)), ...o])))?.o;
  if (!s) {
    return Tk(r, a, t, i);
  }
  for (const { item: e, why: n } of a) {
    const r = s[Y(e)] ?? (Y(e) === `full` ? wT(s) : void 0);
    r?.id !== e.id && i.push({ d: t, why: n, item: e, ...(r && { to: r }) });
  }
  for (const e of o) {
    s[e] && i.push({ d: t, why: `bare`, to: s[e] });
  }
  return s;
}
function Tk(e, t, n, r) {
  const i = { ...e };
  for (const { item: e, why: a } of t) {
    a !== `worn` && (delete i[Y(e)], r.push({ d: n, why: a, item: e }));
  }
  return wT(i) ? i : null;
}
function Ek(e, t, n) {
  const r = t.how?.not ?? [];
  const i = r =>
    t.state === `away`
      ? { k: r.status === `packed` ? `yes` : `no` }
      : cC(r, t.from, e.now, e.settings, n.get(r.id)?.end);
  return {
    state: e,
    trip: t,
    items: r.length ? e.items.filter(e => !mk(e, r)) : e.items,
    leftOut: r,
    usedBefore: n,
    avail: new Map(e.items.map(e => [e.id, i(e)])),
    packed: new Set(),
    days: [],
    worn: {},
    stale: [],
    usedUp: new Map(),
    dryFrom: new Map(),
  };
}
function eA(e, t, n, r) {
  const { state: i, trip: a } = e;
  const o = a.swaps?.[t];
  if (!o?.length) {
    return null;
  }
  const s = eE(o, i.items);
  const c = r ? wk(e, t, n, s, r) : s;
  return c && (r || ST(c).length) ? { score: 0, o: c, ids: CT(c) } : null;
}
function tA(e, t, n) {
  const { trip: r, packed: i, worn: a, stale: o, usedUp: s } = e;
  const c = ck(r, t);
  for (const r of n ? ST(n.o) : []) {
    _k(e, r, t) || o.push({ d: t, item: r }),
      i.add(r.id),
      (a[r.id] = (a[r.id] ?? 0) + 1),
      s.set(r.id, (s.get(r.id) ?? 0) + sk(r, c));
  }
}
function nA(e, t) {
  const { state: n, usedUp: r, dryFrom: i } = e;
  for (const a of n.items) {
    const n = ak(a) || hk(e, a) < 1;
    r.get(a.id) && n && !s9(a) && (r.delete(a.id), i.set(a.id, dk(a, t)));
  }
}
function rA(e, t, n, r) {
  const i = Ek(e, t, n);
  const { days: a, worn: o, stale: s, avail: c, packed: l } = i;
  const u = new Set(uk(t));
  for (let e = 0; e < t.days; e++) {
    const n = vk(i, e);
    const o = eA(i, e, n, r) ?? yk(i, e, n);
    tA(i, e, o), a.push({ d: e, occ: n.occ, at: t.from + e * C7, outfit: o }), u.has(e) && nA(i, e);
  }
  const d = [...l]
    .map(t => e.items.find(e => e.id === t))
    .sort((e, t) => u5.indexOf(Y(e)) - u5.indexOf(Y(t)));
  const f = d.flatMap(e => {
    const { k: t, by: n } = c.get(e.id);
    return t === `wash` ? [{ i: e, by: n }] : [];
  });
  return {
    days: a,
    list: d,
    worn: o,
    stale: s,
    wash: f,
    by: f.length ? Math.min(...f.map(({ by: e }) => e)) : null,
    basics: rk(t, u),
  };
}
var iA = new WeakMap();
var aA = (e, t) => iA.get(e)?.get(t);
function oA(e, t, n) {
  let r = iA.get(e);
  r || ((r = new Map()), iA.set(e, r));
  let i = r.get(t);
  return (i || ((i = rA(e, t, n)), r.set(t, i)), i);
}
var sA = e => e.filter(e => t7(e) === `laundry`).map(e => e.id);
function cA(e) {
  const { wearing: t } = e;
  const n = [...(e.day ?? [])];
  if (t && !tE(e.day ?? [])) {
    const { planId: e, since: r, ids: i } = t;
    n.push({ id: `now`, planId: e, at: r, ids: i, did: {} });
  }
  return n.map(({ id: t, planId: n, at: r, end: i, ids: a, did: o }) => ({
    id: n ?? t,
    title: e.plans.find(e => e.id === n)?.title ?? ``,
    at: r,
    end: i ?? t9(r),
    ids: sA(e.items.filter(t => a.includes(t.id) && !o[t.id] && !e.again?.includes(t.id))),
  }));
}
function lA(e, t, n) {
  const r = new Map();
  for (const i of e) {
    if (!(i.id === n || i.end > t)) {
      for (const e of i.ids) {
        (r.get(e)?.end ?? 0) < i.end && r.set(e, i);
      }
    }
  }
  return r;
}
function uA({ state: e, uses: t, tripsAhead: n }, r) {
  for (; n.length && n[0].from < r; ) {
    const r = n.shift();
    const i = oA(e, r, lA(t, r.from, r.id));
    const a = new Set([...i.list.map(e => e.id), ...r.packed]);
    t.push({
      id: r.id,
      title: r.place,
      at: r.from,
      end: new Date(r.from + (r.days - 1) * C7).setHours(17, 0, 0, 0),
      ids: sA(e.items.filter(e => a.has(e.id))),
    });
  }
}
function dA(e, t) {
  for (const n of e.trips) {
    const e = T7(n.from, t);
    const r = e < n.days - 1 || new Date(t).getHours() < 17;
    if ((n.state ?? `planned`) !== `done` && t >= n.from && e < n.days && r) {
      return { trip: n, day: e };
    }
  }
  return null;
}
var fA = 6 * C7;
var pA = 8;
var mA = e => !!e.ids?.length;
function hA(e, t) {
  const { state: n, uses: r } = e;
  uA(e, t.at + 1);
  const i = mA(t) ? null : dA(n, t.at);
  if (i) {
    return gA(e, t, i);
  }
  const a = _A(e, t);
  if (a) {
    return vA(t, a);
  }
  const o = lA(r, t.at, t.id);
  return yA({
    timeline: e,
    plan: t,
    context: dO(n, t.occ, Math.max(t.at, n.now), t),
    shownNear: e.shown.filter(e => t.at - e.plan.at < fA),
    spent: o,
    stillOn: new Set(r.flatMap(e => (e.id !== t.id && e.at < t.at && e.end > t.at ? e.ids : []))),
    availOf: e => cC(e, t.at, n.now, n.settings, o.get(e.id)?.end),
  });
}
function gA({ state: e, uses: t }, n, r) {
  const { trip: i, day: a } = r;
  const { outfit: o } = oA(e, i, lA(t, i.from, i.id)).days[a];
  return {
    plan: n,
    answer: { ready: o ? [o] : [], wash: null, soonest: null, missing: [] },
    pick: o,
    reserve: [],
    away: r,
  };
}
var _A = ({ planned: e }, t) =>
  mA(t) || t.skip
    ? void 0
    : e.findLast(
        e =>
          e.pick &&
          !e.away &&
          e.plan.occ === t.occ &&
          new Date(e.plan.at).toDateString() === new Date(t.at).toDateString(),
      );
var vA = (e, t) => ({
  plan: e,
  answer: {
    ready: [t.pick],
    wash: t.answer.ready.length ? null : t.answer.wash,
    soonest: null,
    missing: [],
  },
  pick: t.pick,
  reserve: t.reserve,
  same: t.plan,
});
function yA(e) {
  const { plan: t } = e;
  const n = bA(e);
  const r =
    (mA(t) ? xA(e) : null) ?? n.ready[(t.skip ?? 0) % n.ready.length] ?? n.wash?.outfit ?? null;
  if (!r) {
    return { plan: t, answer: n, pick: r, reserve: [] };
  }
  const i = mA(t) || t.skip ? void 0 : SA(e, r);
  const a = CA(e, r);
  return (
    wA(e, r),
    {
      plan: t,
      answer: mA(t) ? { ...n, wash: TA(e, r) } : n,
      pick: r,
      reserve: sA(ST(r.o)),
      ...(i && { gave: i }),
      ...(a && { clash: a }),
    }
  );
}
function bA(e) {
  const { timeline: t, context: n, shownNear: r, spent: i, stillOn: a, availOf: o } = e;
  const { items: s } = t.state;
  const c = s.filter(e => !i.has(e.id));
  const l = c.filter(e => !a.has(e.id));
  const u = e => r.some(({ item: t }) => t.id === wT(e)?.id);
  const d = sO(l, n, { n: pA, ban: e => u(e) || t.isRefused(e) });
  if (d.ready.length) {
    return d;
  }
  const f = sO(l, n, { n: pA, ban: u });
  if (f.ready.length || !(r.length || i.size || a.size)) {
    return f;
  }
  let p = sO(c, n, { n: pA });
  for (const e of [o, void 0]) {
    p.ready.length || p.wash || f.wash || (p = sO(s, n, { n: pA, avail: e }));
  }
  return { ...p, wash: f.wash ?? p.wash };
}
function xA({ timeline: e, plan: t }) {
  const n = eE(t.ids, e.state.items);
  return wT(n) ? { score: 0, o: n, ids: CT(n) } : null;
}
function SA(e, t) {
  const { timeline: n, plan: r, context: i, shownNear: a } = e;
  const { items: o, now: s, settings: c } = n.state;
  for (const { item: e, plan: n } of a) {
    const a = iO(o, i, {
      n: 1,
      lock: { [Y(e)]: e },
      ban: t => wT(t)?.id !== e.id,
      usable: e => cC(e, r.at, s, c).k === `yes`,
    })[0];
    if (a && a.score > t.score + 0.4) {
      return { item: e, to: n };
    }
  }
}
function CA({ spent: e, availOf: t }, n) {
  const r = ST(n.o).find(n => e.has(n.id) && t(n).k === `no`);
  return r && { item: r, with: e.get(r.id) };
}
function wA({ timeline: e, plan: t }, n) {
  const r = wT(n.o);
  r && e.shown.push({ item: r, plan: t }),
    e.started.has(t.id) ||
      e.uses.push({ id: t.id, title: t.title, at: t.at, end: t9(t.at), ids: sA(ST(n.o)) });
}
function TA({ availOf: e }, t) {
  const n = ST(t.o)
    .map(t => ({ item: t, avail: e(t) }))
    .filter(({ avail: e }) => e.k === `wash`);
  return n.length
    ? {
        need: n.map(({ item: e }) => e),
        by: Math.min(...n.map(({ avail: e }) => e.by)),
        outfit: t,
        gain: 9,
      }
    : null;
}
function EA(e, t) {
  const n = {
    state: e,
    days: t,
    planned: [],
    uses: cA(e),
    shown: [],
    isRefused: nE(e),
    started: new Set((e.day ?? []).map(e => e.planId)),
    tripsAhead: e.trips
      .filter(t => t.state !== `done` && (t.state === `away` || t.from + t.days * 864e5 > e.now))
      .sort((e, t) => e.from - t.from),
  };
  const r = e.plans
    .filter(n => !n.hidden && n.at > e.now - 108e5 && n.at < e.now + t * 864e5)
    .sort((e, t) => e.at - t.at);
  for (const e of r) {
    n.planned.push(hA(n, e));
  }
  return n;
}
var ej = new WeakMap();
function tj(e, t = 14) {
  let n = ej.get(e);
  return ((!n || n.days < t) && ((n = EA(e, Math.max(14, t))), ej.set(e, n)), n);
}
var nj = (e, t = 14) => tj(e, t).planned.filter(({ plan: n }) => n.at < e.now + t * C7);
function rj(e, t, n) {
  const r = tj(e);
  return (uA(r, t), lA(r.uses, t, n));
}
function ij(e, t, n) {
  const r = rj(e, t, n);
  return n => cC(n, t, e.now, e.settings, r.get(n.id)?.end);
}
var aj = (e, t) => aA(e, t) ?? oA(e, t, rj(e, t.from, t.id));
function oj(e, t, n, r) {
  const i = rj(e, r.at, t);
  const a = ij(e, r.at, t);
  const o = n.filter(t => (i.get(t.id)?.end ?? 0) <= e.now);
  const s = Math.min(...o.map(e => a(e).by ?? 1 / 0));
  return s < 1 / 0 ? { ...r, items: o, by: s } : null;
}
function sj(e, t = 10, n = nj(e, t)) {
  const r = n.map(({ plan: t, answer: n }) =>
    n.wash
      ? oj(e, t.id, n.wash.need, {
          title: t.title,
          at: t.at,
          link: `#plan`,
          must: !n.ready.length || !!t.ids?.length,
        })
      : null,
  );
  const i = e.now + (t + 4) * C7;
  const a = e.trips
    .filter(t => (t.state ?? `planned`) === `planned` && t.from > e.now && t.from < i)
    .map(t => {
      const { wash: n, by: r } = aj(e, t);
      return r
        ? oj(
            e,
            t.id,
            n.map(({ i: e }) => e),
            { title: t.place, at: t.from, link: `#trip-${t.id}`, must: !0 },
          )
        : null;
    });
  return [...r, ...a].filter(e => e !== null).sort((e, t) => e.by - t.by);
}
var cj = 0.08;
var lj = 0.6;
var uj = 4;
function dj(e, t, n) {
  const { outing: r, to: i = {}, feel: a, like: o } = n;
  const s = t.today();
  const c = r ? s.find(({ id: e }) => e === r) : t.current(s);
  if (!c) {
    if (t.isOvertaken(s)) {
      fj(e, t, n);
      return;
    }
    throw new c5(409, `not_out`, `Nothing is being worn right now.`);
  }
  for (const n of c.ids) {
    c.did[n] || mj(e, t, c, n, i[n]);
  }
  t.finish(c, { ...(a && { feel: a }), ...(o && { like: o }) }),
    t.saveToday(s),
    hj(e, c.ids, { feel: a, like: o }),
    t.current(s) || t.home();
}
function fj(e, t, { to: n = {}, feel: r, like: i }) {
  const a = Object.keys(n).filter(t => e.get(`item`, t));
  for (const e of a) {
    t.piece(e, pj(n[e]));
  }
  hj(e, a, { feel: r, like: i });
}
var pj = e => (e === `wash` ? `basket` : e);
function mj(e, t, n, r, i) {
  if (!i) {
    t.putAwayAsUsual(n, r);
    return;
  }
  const a = e.get(`item`, r);
  const o = i === `again` && a && t7(a) === `wardrobe`;
  t.putAway(n, r, o ? `worn` : pj(i), !0);
}
function hj(e, t, { feel: n, like: r }) {
  const { warm: i, likes: a } = e.settings();
  const o = {};
  n && n !== `right` && (o.warm = _j(lj, i + (n === `cold` ? cj : -0.08))),
    r && (o.likes = gj(a, t, r)),
    Object.keys(o).length && e.setSettings(o);
}
function gj(e, t, n) {
  const r = { ...e };
  for (const e of t) {
    r[e] = _j(uj, (r[e] ?? 0) + n);
  }
  return r;
}
var _j = (e, t) => Math.max(-e, Math.min(e, t));
var vj = 5e3;
var yj = (e, t) => e > t + vj;
function bj(e) {
  const t = t => rC(t, e.now(), e.settings()).fresh;
  const n = e => (t(e) ? { ...e, status: `ready`, wears: 0, washAt: void 0, load: void 0 } : e);
  const r = t => e.put(`item`, { ...t, updated: Math.max(t.updated ?? 0, e.now()) });
  const i = t => t.status === `washing` && yj(t.washAt ?? 0, e.now());
  const a = t => yj(t.last ?? 0, e.now());
  const o = t => {
    const n = e.get(`item`, t);
    return !!n && rC(n, e.now(), e.settings()).k === `ready`;
  };
  const s = (t, n) => {
    const r = e.kv(`again`) ?? [];
    n !== r.includes(t) && e.setKv(`again`, n ? [...r, t].slice(-20) : r.filter(e => e !== t));
  };
  const c = (e, r) => {
    const i = n(e);
    const a = t7(i) === `wardrobe`;
    if (i.last && e9(i.last) === e9(r) && (i.wears || a)) {
      return i;
    }
    const o = t(i) ? 0 : i.wears || 0;
    return {
      ...i,
      wears: a ? 0 : o + 1,
      total: (i.total || 0) + 1,
      last: Math.max(i.last ?? 0, r),
    };
  };
  const l = (t, i, a, o = !1) => {
    const l = e.get(`item`, i);
    if (!l) {
      return;
    }
    const u = !!t && !t.did[i];
    const d = t ? c(l, t.at) : n(l);
    const f = a ?? (t7(d) === `laundry` ? `basket` : `worn`);
    const p = {
      ...d,
      ...(function (e, t) {
        const n = e === `washing`;
        return {
          status: e === `basket` || n ? e : `ready`,
          washAt: n ? t.now() : void 0,
          washMin: void 0,
          load: n ? t.newId(`l`) : void 0,
        };
      })(f, e),
    };
    o && u && xj(p, d, f), r(p), s(i, f === `again`), t && (t.did = { ...t.did, [i]: f });
  };
  return {
    settle: n,
    save: r,
    isWashedSince: i,
    isWornSince: a,
    isClean: o,
    setAgain: s,
    countWearing: c,
    putAway: l,
    putAwayAsUsual: (t, i) => {
      const a = e.get(`item`, i);
      if (!a) {
        return;
      }
      const { status: o } = n(a);
      if (o === `ready`) {
        const e = t.home && Y(a) !== `base` && t7(a) === `laundry`;
        l(t, i, e ? `worn` : void 0);
        return;
      }
      r(c(a, t.at));
      const s = o === `basket` || o === `washing`;
      t.did = { ...t.did, [i]: s ? o : `worn` };
    },
  };
}
function xj(e, t, n) {
  const r = (function (e, t) {
    const n = t7(e);
    const r = t === `basket` || t === `washing`;
    return n === `laundry` && !r ? 1 : n === `worn` && r && e.wears === 1 ? -1 : 0;
  })(t, n);
  const i = t.swing ?? 0;
  (e.swing = r && Math.sign(i) === r ? i + r : r),
    Math.abs(e.swing) >= 2 && ((e.after = r > 0 ? `worn` : `laundry`), (e.swing = 0)),
    e.swing || delete e.swing;
}
function Sj(e, t) {
  const n = () => e.kv(`day`) ?? [];
  const r = t => e.setKv(`day`, t.length ? t : null);
  const i = e => e.findLast(e => !e.end && !e.home);
  const a = (t, n = {}) => {
    if (((t.end ??= e.now()), t.home)) {
      return;
    }
    const r = `w` + t.id;
    e.addLog({
      ...e.log(t.at).find(e => e.id === r),
      id: r,
      at: t.at,
      ids: t.ids,
      occ: t.occ,
      ...n,
    });
  };
  const o = (e, t) => {
    for (const n of e) {
      !n.end && n !== t && a(n);
    }
  };
  const s = e => {
    for (const n of e.ids) {
      e.did[n] || t.putAwayAsUsual(e, n);
    }
  };
  const c = (n, r, i) => {
    const a = t.settle(e.need(`item`, i));
    const o = n.filter(e => e !== r && e.ids.includes(i) && !e.did[i]);
    (a.status === `basket` || a.status === `washing`) && (r.was = { ...r.was, [i]: Cj(a) });
    const s = wj(a);
    const c = o[0]?.at ?? (r.home ? e.now() : void 0);
    t.save(c === void 0 ? s : t.countWearing(s, c)), t.setAgain(i, !1);
    for (const e of o) {
      (e.did = { ...e.did, [i]: `worn` }), (e.moved = [...(e.moved ?? []), i]);
    }
  };
  const l = (e, t, n) => {
    for (const r of n) {
      c(e, t, r);
    }
  };
  const u = (n, r, i) => {
    const a = r.was?.[i];
    if (a) {
      const n = e.get(`item`, i);
      n?.status === `ready` && t.save({ ...n, ...a }), delete r.was[i];
    }
    const o = n.findLast(e => e !== r && e.moved?.includes(i));
    o &&
      ((o.did = Tj(o.did, i)),
      (o.moved = o.moved.filter(e => e !== i)),
      o.moved.length || delete o.moved);
  };
  const d = (e, t, n) => {
    for (const r of n) {
      u(e, t, r);
    }
  };
  const f = ({ ids: t, occ: i, planId: a, home: s }) => {
    const c = n();
    const u = {
      id: e.newId(`o`),
      at: e.now(),
      ids: t,
      occ: i,
      ...(a !== void 0 && { planId: a }),
      ...(s !== void 0 && { home: s }),
      did: {},
    };
    o(c), l(c, u, t), r([...c, u]);
  };
  const p = t => t.some(t => yj(t.at, e.now()));
  const m = ({ ids: i, occ: o, planId: s }) => {
    const c = n();
    const l = e.now();
    const u = c.find(e => yj(e.at, l));
    const d = {
      id: e.newId(`o`),
      at: l,
      ids: i.filter(t => e.get(`item`, t)),
      occ: o,
      ...(s !== void 0 && { planId: s }),
      did: {},
    };
    const f = e9(l) === e9(u.at);
    for (const n of d.ids) {
      const r = e.need(`item`, n);
      c.some(e => e.at > l && e.ids.includes(n) && !e.did[n]) || t.isWashedSince(r)
        ? (t.save(t.countWearing(r, l)), (d.did[n] = `worn`))
        : f
          ? t.save(t.countWearing(r, l))
          : t.putAwayAsUsual(d, n);
    }
    (d.end = u.at), a(d), f && r(c.toSpliced(c.indexOf(u), 0, d));
  };
  const h = () => {
    const t = n();
    for (const n of t) {
      n.home && !n.end && (s(n), (n.end = e.now()));
    }
    r(t);
  };
  const g = () => {
    for (const e of n()) {
      s(e), e.end || a(e);
    }
    e.setKv(`day`, null);
  };
  const _ = t => e9(t.at) === e9(e.now());
  return {
    today: n,
    saveToday: r,
    current: i,
    finish: a,
    finishAll: o,
    putOn: l,
    takeOff: d,
    start: f,
    isOvertaken: p,
    startEarlier: m,
    endHome: h,
    closeDay: g,
    closeYesterday: () => {
      const e = n();
      e.length > 0 && !e.some(_) && !p(e) && g();
    },
    isFromToday: _,
  };
}
var Cj = ({ status: e, washAt: t, washMin: n, load: r, wears: i }) => ({
  status: e,
  washAt: t,
  washMin: n,
  load: r,
  wears: i,
});
var wj = e =>
  e.status === `ready`
    ? e
    : {
        ...e,
        status: `ready`,
        wears: e.status === `washing` ? 0 : e.wears,
        washAt: void 0,
        washMin: void 0,
        load: void 0,
      };
function Tj(e, t) {
  const { [t]: n, ...r } = e;
  return r;
}
function Ej(e, t, n) {
  const r = () =>
    e.all(`trip`).some(t => t.state === `away` && e.now() < t.from + (t.days + 1) * 864e5);
  const i = (i, o = i) => {
    if (!i && r()) {
      return;
    }
    if ((n.closeYesterday(), i)) {
      for (const t of i) {
        e.need(`item`, t);
      }
      e.setSettings({ homeSet: o });
    }
    if (n.isOvertaken(n.today())) {
      return;
    }
    e.setKv(`homeAt`, e.now());
    const s = i ?? e.settings().homeSet.filter(t.isClean);
    const c = n.today();
    const l = c.findLast(e => e.home);
    l
      ? (l.end || i) && a(c, l, s)
      : s.length
        ? n.start({ ids: s, occ: `casual`, home: !0 })
        : (n.finishAll(c), n.saveToday(c));
  };
  const a = (e, r, i) => {
    if ((n.finishAll(e, r), delete r.end, i.length)) {
      for (const e of r.ids) {
        !i.includes(e) && !r.did[e] && t.putAwayAsUsual(r, e);
      }
      (r.ids = i), (r.did = {}), n.putOn(e, r, i);
    }
    n.saveToday(e);
  };
  const o = r => {
    const a = Y(e.need(`item`, r));
    const o = e.settings().homeSet.filter(t => {
      const n = e.get(`item`, t);
      return !!n && t !== r && !eM(Y(n), a);
    });
    const s = n.today().findLast(e => e.home && !e.end);
    const c = o.filter(e => t.isClean(e) && !s?.did[e]);
    i([...c, r], [...o, r]);
  };
  const s = (n, r) => {
    const i = e => (e.home ? 0 : 4) + (e.type === n.type ? 0 : 2) + (e.wears ? 8 : 0) + +!!e.sport;
    return e
      .all(`item`)
      .map(t.settle)
      .filter(
        e =>
          e.id !== n.id &&
          !r.includes(e.id) &&
          t.isClean(e.id) &&
          Y(e) === Y(n) &&
          (e.type === n.type || !!e.home),
      )
      .sort((e, t) => i(e) - i(t) || (e.last ?? 0) - (t.last ?? 0))[0];
  };
  return {
    away: r,
    home: i,
    addHome: o,
    replaceAtHome: (t, r, i) => {
      const a = s(e.need(`item`, i), r.ids);
      if (!a) {
        return;
      }
      const o = e => e.map(e => (e === i ? a.id : e));
      (r.ids = o(r.ids)),
        (r.did = Tj(r.did, i)),
        n.putOn(t, r, [a.id]),
        e.setSettings({ homeSet: o(e.settings().homeSet) });
    },
  };
}
var eM = (e, t) =>
  (e === t && t !== `base`) ||
  (t === `full` && (e === `top` || e === `bottom`)) ||
  (e === `full` && (t === `top` || t === `bottom`));
var tM = 60 * C7;
function nM(e) {
  const t = () => e.kv(`skips`) ?? {};
  const n = t => e.setKv(`skips`, Object.keys(t).length ? t : null);
  const r = t => TT(ET(t.flatMap(t => e.get(`item`, t) ?? [])));
  return {
    skip: (i, a = e.now()) => {
      const o = r(i);
      const s = Object.fromEntries(Object.entries(t()).filter(([, e]) => a - e.at(-1) < tM));
      const c = s[o] ?? [];
      o.length > 1 && !c.some(e => e9(e) === e9(a)) && n({ ...s, [o]: [...c, a].slice(-2) });
    },
    unskip: e => {
      const { [r(e)]: i, ...a } = t();
      i && n(a);
    },
    forgetItems: e => {
      const r = Object.entries(t());
      const i = r.filter(([t]) => !t.split(`,`).some(t => e.has(t)));
      i.length < r.length && n(Object.fromEntries(i));
    },
  };
}
var rM = 2e3;
function iM(e) {
  const t = bj(e);
  const n = Sj(e, t);
  const r = Ej(e, t, n);
  const i = nM(e);
  const { today: a, saveToday: o, current: s, finish: c } = n;
  const l = (t, r, o) => {
    n.closeYesterday(),
      n.isOvertaken(a())
        ? n.startEarlier({ ids: t, occ: r, planId: o })
        : (n.start({ ids: t, occ: r, planId: o }), e.setKv(`homeAt`, null)),
      i.unskip(t);
  };
  const u = t => {
    const r = a();
    const i = s(r);
    if (!i || n.isOvertaken(r)) {
      return !1;
    }
    const c = t.filter(e => !i.ids.includes(e));
    const l = i.ids.filter(e => !t.includes(e));
    return (
      n.putOn(r, i, c),
      n.takeOff(r, i, l),
      (i.ids = t),
      (i.did = Object.fromEntries(Object.entries(i.did).filter(([e]) => t.includes(e)))),
      o(r),
      e.setKv(`homeAt`, null),
      !0
    );
  };
  const d = () => {
    const e = a();
    const t = s(e);
    if (!t || n.isOvertaken(e)) {
      return;
    }
    n.takeOff(e, t, t.ids);
    const i = e.findLast(e => e !== t && !e.home && !!e.end && Math.abs(e.end - t.at) < rM);
    i && delete i.end, o(e.filter(e => e !== t)), i || r.home();
  };
  const f = (e, t, n) =>
    e.find(e => e.id === n && e.ids.includes(t)) ?? e.findLast(e => e.ids.includes(t));
  return {
    settle: t.settle,
    save: t.save,
    putAway: t.putAway,
    putAwayAsUsual: t.putAwayAsUsual,
    isWashedSince: t.isWashedSince,
    isWornSince: t.isWornSince,
    today: a,
    saveToday: o,
    current: s,
    finish: c,
    isOvertaken: n.isOvertaken,
    endHome: n.endHome,
    away: r.away,
    home: r.home,
    addHome: r.addHome,
    skip: i.skip,
    wear: l,
    change: u,
    cancel: d,
    piece: (n, i, l) => {
      const u = e.need(`item`, n);
      if (t.isWashedSince(u)) {
        return;
      }
      const d = a();
      const p = f(d, n, l);
      if (!p) {
        t.putAway(null, n, i, !0);
        return;
      }
      t.putAway(p, n, i, !0),
        p.home && !p.end && (i === `basket` || i === `washing`) && r.replaceAtHome(d, p, n);
      const m = !p.home && !p.end && p.ids.every(t => p.did[t] || !e.get(`item`, t));
      m && c(p), o(d), m && !s(d) && r.home();
    },
    turn: () => {
      const i = a();
      (i.length ? i.some(n.isFromToday) : r.away() || !e.settings().homeSet.some(t.isClean)) ||
        e.change(() => {
          n.closeDay(), r.home();
        });
    },
    forget: t => {
      const n = e => !t.has(e);
      aM(e, n), i.forgetItems(t);
      const r = a();
      if (!r.every(e => e.ids.every(n))) {
        const e = r.map(e => ({ ...e, ids: e.ids.filter(n) }));
        o(e.filter(e => e.ids.length));
      }
      const { homeSet: s } = e.settings();
      s.every(n) || e.setSettings({ homeSet: s.filter(n) });
    },
  };
}
function aM(e, t) {
  for (const n of e.all(`outfit`)) {
    const r = n.ids.filter(t);
    r.length < 2
      ? e.del(`outfit`, n.id)
      : r.length < n.ids.length && e.put(`outfit`, { ...n, ids: r });
  }
}
var oM = 6e4;
var sM = { washAt: void 0, load: void 0 };
var cM = () => new c5(409, `empty`, `There is nothing in that load.`);
function lM(e, t, { ids: n, on: r }) {
  const i = t.today().findLast(e => e.home && !e.end);
  for (const a of n) {
    if (r && i?.ids.includes(a) && !i.did[a]) {
      t.piece(a, `basket`, i.id);
      continue;
    }
    const n = e.need(`item`, a);
    (r ? t.isWashedSince(n) : t.isWornSince(n)) ||
      t.save({ ...t.settle(n), status: r ? `basket` : `ready`, ...sM });
  }
}
function uM(e, t, n) {
  const { ids: r, load: i, minutes: a, minutesAgo: o = 0 } = n;
  const s = e => (r ? r.includes(e.id) : e.status === `basket` && SS(e) === i);
  const c = e.all(`item`).filter(e => s(e) && !t.isWashedSince(e));
  if (!c.length) {
    throw cM();
  }
  const l = { washAt: e.now() - o * oM, washMin: a, load: e.newId(`l`) };
  for (const e of c) {
    t.save({ ...e, status: `washing`, ...l });
  }
  return { n: c.length };
}
function dM(e, t, { load: n }) {
  const r = e.all(`item`).filter(e => e.status === `washing` && (e.load ?? String(e.washAt)) === n);
  if (!r.length) {
    throw cM();
  }
  const i = e.now();
  for (const n of r) {
    rC(n, i, e.settings()).k === `washing` &&
      t.save({ ...n, washMin: Math.floor((i - n.washAt) / oM) });
  }
  const a = (e.kv(`emptied`) ?? []).filter(e => e !== n);
  e.setKv(`emptied`, [...a, n].slice(-20));
}
function fM(e, t, { ids: n }) {
  for (const r of n) {
    const n = e.need(`item`, r);
    t.isWornSince(n) || t.save({ ...n, status: `ready`, wears: 0, ...sM });
  }
}
function pM(e, t) {
  const n = [...new Set(t)];
  for (const t of n) {
    e.need(`item`, t);
  }
  return n;
}
var mM = (e, { name: t, ids: n }) =>
  e.put(`outfit`, { id: e.newId(`f`), name: t, ids: pM(e, n), created: e.now() });
var hM = (e, t) => Object.fromEntries(Object.entries({ ...e, ...t }).filter(([, e]) => e != null));
function gM(e, t, n, r) {
  const i = e.need(`trip`, n);
  const a = hM(i, r);
  const o = r.state === `away` && i.state !== `away`;
  const s = r.state === `done` && i.state === `away`;
  if ((o && (t.endHome(), _M(e, t, a.packed)), s)) {
    for (const n of vM(e, a.packed)) {
      t.save(yM(n, e.now()));
    }
  }
  const c = e.put(`trip`, a);
  return (
    s &&
      (function (e) {
        e.current(e.today()) || e.home();
      })(t),
    c
  );
}
function _M(e, t, n) {
  for (const r of n) {
    const n = e.get(`item`, r);
    n && t.save({ ...t.settle(n), status: `packed` });
  }
}
function* vM(e, t) {
  for (const n of t) {
    const t = e.get(`item`, n);
    t?.status === `packed` && (yield t);
  }
}
function yM(e, t) {
  const n = t7(e);
  return {
    ...e,
    status: n === `laundry` ? `basket` : `ready`,
    wears: n === `wardrobe` ? 0 : e.wears + 1,
    total: e.total + 1,
    last: t,
  };
}
function bM(e, { ids: t, occ: n, planId: r, change: i }) {
  (i && e.change(t)) || e.wear(t, n, r);
}
function xM(e, t, { on: n = !0, ids: r, set: i, add: a } = {}) {
  a ? t.addHome(a) : n ? t.home(r, i?.filter(t => e.get(`item`, t)) ?? r) : t.endHome();
}
var SM = (e, t, n) => e + t + (n ? `-${n}` : ``);
var CM = { item: `items`, plan: `plans`, trip: `trips`, outfit: `outfits` };
var wM = { day: [], again: [], emptied: [], skips: {}, homeAt: null };
var TM = class {
  state;
  #e;
  #t;
  #n = 0;
  constructor(e, { key: t, at: n }) {
    (this.state = { ...e }), (this.#e = t), (this.#t = n);
  }
  now() {
    return this.#t;
  }
  newId(e) {
    return SM(e, this.#e, this.#n++);
  }
  change(e) {
    e();
  }
  all(e) {
    return this.state[CM[e]];
  }
  #r(e, t) {
    this.state = { ...this.state, [CM[e]]: t };
  }
  get(e, t) {
    return this.all(e).find(e => e.id === t);
  }
  need(e, t) {
    const n = this.get(e, t);
    if (!n) {
      throw new c5(404, `not_found`, `That is not here any more.`);
    }
    return n;
  }
  put(e, t) {
    const n = this.all(e);
    const r = n.some(({ id: e }) => e === t.id);
    return (this.#r(e, r ? n.map(e => (e.id === t.id ? t : e)) : [t, ...n]), t);
  }
  del(e, t) {
    this.#r(
      e,
      this.all(e).filter(e => e.id !== t),
    );
  }
  kv(e) {
    const t = this.state[e];
    return t === void 0 ? null : structuredClone(t);
  }
  setKv(e, t) {
    (this.state = { ...this.state, [e]: t ?? wM[e] }),
      e === `day` && (this.state.wearing = tE(this.state.day));
  }
  settings() {
    return this.state.settings;
  }
  setSettings(e) {
    this.state = { ...this.state, settings: { ...this.state.settings, ...e } };
  }
  log(e) {
    return this.state.log.filter(t => t.at >= e);
  }
  addLog(e) {
    const t = this.state.log.filter(({ id: t }) => t !== e.id);
    this.state = { ...this.state, log: [e, ...t].sort((e, t) => t.at - e.at) };
  }
};
var EM = {
  'POST /api/wear': ({ day: e }, t) => bM(e, { occ: `casual`, ...t }),
  'POST /api/wear/cancel': ({ day: e }) => e.cancel(),
  'POST /api/piece': ({ day: e }, { id: t, to: n, outing: r }) => e.piece(t, n, r),
  'POST /api/return': ({ store: e, day: t }, n) => dj(e, t, n ?? {}),
  'POST /api/home': ({ store: e, day: t }, n) => xM(e, t, n),
  'POST /api/laundry/basket': ({ store: e, day: t }, n) => lM(e, t, n),
  'POST /api/laundry/start': ({ store: e, day: t }, n) => uM(e, t, n),
  'POST /api/laundry/empty': ({ store: e, day: t }, n) => dM(e, t, n),
  'POST /api/laundry/dry': ({ store: e, day: t }, n) => fM(e, t, n),
  'PATCH /api/trips/:id': ({ store: e, day: t, id: n }, r) => gM(e, t, n, r),
  'POST /api/plans': ({ store: e }, t) =>
    e.put(`plan`, hM({ ...t, id: e.newId(`p`), source: `you` }, {})),
  'PATCH /api/plans/:id': ({ store: e, id: t }, n) => e.put(`plan`, hM(e.need(`plan`, t), n)),
  'POST /api/outfits': ({ store: e }, t) => mM(e, t),
  'PATCH /api/outfits/:id': ({ store: e, id: t }, n) =>
    (function (e, t, n) {
      const r = e.need(`outfit`, t);
      const i = n.ids ? pM(e, n.ids) : r.ids;
      return e.put(`outfit`, { ...r, name: n.name ?? r.name, ids: i });
    })(e, t, n),
  'DELETE /api/outfits/:id': ({ store: e, id: t }) => e.del(`outfit`, t),
};
function eN(e, t) {
  const n = EM[`${e} ${t}`];
  if (n) {
    return { work: n, id: `` };
  }
  const [, r, i] = /^(.+)\/([^/]+)$/.exec(t) ?? [];
  const a = EM[`${e} ${r}/:id`];
  return a && { work: a, id: decodeURIComponent(i) };
}
var tN = (e, t) => !!eN(e, t);
function nN(e, t) {
  const { work: n, id: r } = eN(t.method, t.url);
  const i = new TM(e, t);
  const a = n({ store: i, day: iM(i), id: r }, t.body);
  return { state: { ...i.state, now: Math.max(e.now, t.at) }, data: a };
}
function rN(e, t) {
  let n = e;
  for (const e of t.filter(({ method: e, url: t }) => tN(e, t))) {
    try {
      n = nN(n, e).state;
    } catch {}
  }
  return n;
}
var iN = {
  black: `#1c1d21`,
  white: `#f5f4f0`,
  navy: `#26304f`,
  grey: `#8a8d94`,
  gray: `#8a8d94`,
  red: `#b5382c`,
  blue: `#3f5f95`,
  green: `#3f5f45`,
  brown: `#5a3521`,
  beige: `#cdbfa4`,
  cream: `#ece5d3`,
  pink: `#d9a3a8`,
  yellow: `#d9b44a`,
  orange: `#c96f2e`,
  purple: `#5b4470`,
};
var aN = `#8a8d94`;
var oN = e =>
  Math.max(0, Math.min(255, Math.round(e)))
    .toString(16)
    .padStart(2, `0`);
var sN = e => `#${e.map(oN).join(``)}`;
var cN = e => [...e].map(e => e + e).join(``);
function lN(e, t = aN) {
  const n = String(e ?? ``)
    .trim()
    .toLowerCase();
  if (iN[n]) {
    return iN[n];
  }
  const r = /^#?([0-9a-f]{3,8})$/.exec(n)?.[1];
  if (r && (r.length === 6 || r.length === 8)) {
    return `#${r.slice(0, 6)}`;
  }
  if (r && (r.length === 3 || r.length === 4)) {
    return `#${cN(r.slice(0, 3))}`;
  }
  const i = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(n);
  return i ? sN(i.slice(1, 4).map(Number)) : t;
}
function uN(e) {
  const t = parseInt(lN(e).slice(1), 16);
  return [t >> 16, (t >> 8) & 255, t & 255];
}
var dN = (e, t) => sN(uN(e).map(e => (t < 0 ? e * (1 + t) : e + (255 - e) * t)));
function fN(e) {
  const [t, n, r] = uN(e);
  return (0.3 * t + 0.59 * n + 0.11 * r) / 255;
}
function pN(e, t) {
  return t >= 1 ? e : (e.length === 4 ? `#${cN(e.slice(1))}` : e) + oN(t * 255);
}
var mN = e => Math.round(e * 10) / 10;
var X = e => String(mN(e));
var hN = (e, t) => Array.from({ length: e }, (e, n) => t(n)).join(``);
var gN = (e, t) => e.replace(/(-?[\d.]+) (-?[\d.]+)/g, (e, n, r) => t(n, r));
var _N = e => gN(e, (e, t) => `${mN(400 - e)} ${t}`);
var Z = e => e + _N(e);
var vN = (e, t, n) => gN(e, (e, r) => `${mN(+e + t)} ${mN(+r + n)}`);
var yN = e =>
  [...e.matchAll(/([MLCQ])([^MLCQ]*)/g)].map(([, e, t]) => {
    const n = (t.match(/-?[\d.]+/g) ?? []).map(Number);
    return { command: e, points: n.flatMap((e, t) => (t % 2 ? [] : [[e, n[t + 1]]])) };
  });
function bN(e) {
  const t = yN(e);
  let n = e;
  for (let e = t.length - 1; e > 0; e--) {
    const { command: r, points: i } = t[e];
    const a = t[e - 1].points.at(-1);
    const o = [...i.slice(0, -1).reverse(), a];
    n += r + o.map(([e, t]) => `${mN(400 - e)} ${t}`).join(` `);
  }
  return `${n}Z`;
}
var xN = `stroke-linecap='round'`;
var Q = (e, t, n, r = 1, i = ``) =>
  `<path d='${e}' fill='none' stroke='${pN(t, r)}' stroke-width='${X(n)}'${i && ` ${i}`}/>`;
var $ = (e, t, n = 1, r = ``) => `<path d='${e}' fill='${pN(t, n)}'${r && ` ${r}`}/>`;
var SN = (e, t = 0.5) => `stroke='${pN(e.ink, t)}'`;
var CN = (e, t, n = 0.03, r = 0.5) => $(t, e.tone(n)) + $(t, `url(#${e.id}t)`, 1, SN(e, r));
function wN(e, t, n, r = -0.05, i = 4.4) {
  const a = `stroke-dasharray='1.4 ${X(i - 1.4)}'`;
  const o = `stroke-dasharray='1.3 ${X(i - 1.3)}' stroke-dashoffset='-2'`;
  return (
    Q(t, e.tone(r), n) + Q(t, e.ink, n, e.shadow * 0.5, a) + Q(t, `#fff`, n, e.highlight * 0.3, o)
  );
}
function TN(e, t, n, r) {
  const i = `${e.id}B${Math.round(n * 10)}`;
  const [[a, o], ...s] = t;
  const c = fN(r) > 0.4 ? `#000000` : `#ffffff`;
  return `<g id='${i}'><circle cx='${X(a + 0.6)}' cy='${X(o + 1.2)}' r='${n}' fill='#00000047'/><circle cx='${a}' cy='${o}' r='${n}' fill='${r}' stroke='#00000066' stroke-width='.7'/><circle cx='${a}' cy='${o}' r='${X(n * 0.6)}' fill='none' stroke='${c}38' stroke-width='.8'/></g>${s
    .map(([e, t]) => {
      const n = e === a ? `` : ` x='${X(e - a)}'`;
      return `<use href='#${i}'${n} y='${X(t - o)}'/>`;
    })
    .join(``)}`;
}
var EN = (e, t, n = 17, r = 9) =>
  `<path d='M${X(e - n / 2)} ${t}h${n}v${r}h${-n}z' fill='#f1eee6'/><path d='M${X(e - n * 0.28)} ${X(t + r * 0.5)}h${X(n * 0.56)}' stroke='#55534e' stroke-width='1.3'/>`;
function eP(e, t, n, r, i, a = `#b4b2ab`) {
  const o = `M${t} ${n}L${t} ${r}`;
  const s =
    Q(o, e.tone(e.lightness < 0.3 ? -0.45 : -0.3), 7) +
    Q(o, a, 3, 0.9, `stroke-dasharray='1.3 1.2'`);
  return i === void 0
    ? s
    : `${s}<path d='M${t - 2.5} ${i}h5v7h-5zM${X(t - 1.8)} ${i + 7}h3.6v13q-1.8 2 -3.6 0z' fill='${a}' stroke='#00000073' stroke-width='.7'/>`;
}
function tP(e, t, n, r, i, a) {
  const o = (n.match(/-?[\d.]+/g) ?? []).map(Number);
  const s = o.filter((e, t) => t % 2 == 0);
  const c = o.filter((e, t) => t % 2 == 1);
  const l = Math.floor(Math.min(...s) - i);
  const u = Math.floor(Math.min(...c) - i);
  const d = Math.ceil(Math.max(...s) + i);
  const f = Math.ceil(Math.max(...c) + i);
  return `<g filter='url(#${e.id}${t})'><path d='M${l} ${u}H${d}V${f}H${l}z' fill='none'/>${Q(n, r, i, a, xN)}</g>`;
}
var nP = (e, t, n, r) => tP(e, `f`, t, `#fff`, n, Math.min(0.8, e.highlight * r));
var rP = [
  [132, 150, 118, 210, 120, 270, 14],
  [268, 130, 286, 200, 280, 270, 14],
  [150, 116, 200, 104, 250, 116, 12],
  [96, 262, 200, 244, 304, 262, 8],
];
var iP = [
  [90, 288, 200, 266, 310, 288, 7],
  [96, 352, 200, 374, 304, 352, 7],
];
var aP = hN(15, e => {
  const t = e - 7;
  return `M${X(200 + t * 14.6)} 290C${200 + t * 15} 200 ${200 + t * 9} 124 ${X(200 + t * 2.5)} 96`;
});
var oP = [
  [140, 150, 120, 210, 126, 262, 16],
  [258, 130, 280, 196, 276, 256, 15],
  [186, 116, 178, 180, 188, 240, 13],
];
var sP = [
  [96, 286, 200, 236, 304, 286, 14],
  [90, 336, 200, 292, 310, 336, 8],
  [82, 300, 80, 318, 84, 334, 7],
];
var cP = [
  [262, 74, 254, 220, 268, 392, 17],
  [234, 176, 262, 194, 292, 190, 5],
  [232, 296, 260, 314, 294, 306, 5],
];
var lP = [
  [132, 70, 124, 200, 138, 376, 18],
  [190, 64, 202, 210, 186, 376, 18],
  [108, 78, 150, 62, 222, 70, 8],
  [106, 158, 140, 180, 176, 184, 5],
  [226, 244, 190, 268, 150, 270, 5],
];
var uP = (e, t, n, r, i) =>
  hN(13, a => {
    const o = t + ((n - t) * (a + 0.5)) / 13;
    const s = (e.random() - 0.5) * 5;
    return `M${Math.round(o)} ${r}Q${Math.round(o + s)} ${r + i * 0.5} ${X(o + s * 0.6)} ${Math.round(r + i - e.random() * 4)}`;
  });
var dP = [
  [40, 176, 46, 206, 50, 232, 5],
  [68, 120, 70, 156, 74, 204, 5],
  [100, 106, 102, 150, 102, 200, 5],
  [138, 124, 134, 156, 130, 204, 5],
  [64, 250, 64, 310, 72, 400, 13],
  [120, 240, 122, 300, 116, 400, 12],
  [178, 212, 162, 236, 148, 268, 5],
  [134, 324, 110, 338, 84, 336, 4],
  [56, 330, 72, 346, 96, 350, 4],
];
var fP = [
  [70, 276, 130, 340, 210, 342, 14],
  [340, 284, 300, 334, 244, 346, 11],
];
var pP = [
  [104, 230, 92, 310, 100, 416, 18],
  [300, 230, 306, 320, 296, 416, 18],
  [200, 220, 190, 300, 204, 416, 16],
  [146, 240, 170, 262, 176, 310, 6],
  [254, 240, 230, 264, 226, 304, 6],
  [70, 350, 90, 370, 94, 416, 5],
  [330, 346, 312, 370, 308, 416, 5],
];
var mP = [
  [126, 84, 120, 154, 118, 230, 10],
  [204, 84, 202, 130, 218, 158, 6],
  [218, 158, 238, 182, 236, 220, 5],
  [232, 170, 256, 190, 260, 220, 4],
  [144, 184, 152, 210, 148, 238, 5],
];
var hP = [74, 80, 86, 92, 98]
  .map(e => `M${e} 41C${e} 80 ${e + 2} 110 ${e + 8} ${138 - Math.abs(e - 86) * 0.3}`)
  .join(``);
var gP = [
  [40, 70, 38, 90, 44, 112, 6],
  [110, 118, 150, 146, 196, 190, 7],
  [232, 142, 226, 166, 210, 190, 6],
];
var _P = {
  neckHalf: 40,
  neckY: 62,
  frontY: 100,
  shoulderX: 102,
  shoulderY: 85,
  armpitX: 87,
  armpitY: 184,
  hemX: 88,
  hemY: 420,
  hemMiddleY: 427,
};
var vP = {
  neckHalf: 40,
  neckY: 56,
  frontY: 96,
  shoulderX: 107,
  shoulderY: 79,
  armpitX: 95,
  armpitY: 180,
  hemX: 95,
  hemY: 418,
  hemMiddleY: 426,
};
function yP(e, t = bP(e), n = xP(e)) {
  const {
    neckHalf: r,
    neckY: i,
    shoulderX: a,
    shoulderY: o,
    armpitX: s,
    armpitY: c,
    hemX: l,
    hemY: u,
  } = e;
  const d = u - c;
  const f = `Q${(200 - r + a) / 2} ${(i + o) / 2 - 1.5} ${a} ${o}`;
  const p = `C${a + 6} ${o + 34} ${s + 13} ${c - 44} ${s} ${c}`;
  const m = `C${s + 5} ${X(c + d * 0.3)} ${l + 4} ${X(c + d * 0.62)} ${l} ${u}`;
  return bN(t + f + p + m + n);
}
var bP = ({ neckHalf: e, neckY: t, frontY: n }) =>
  `M200 ${n}C${200 - e * 0.55} ${n} ${200 - e} ${t + (n - t) * 0.6} ${200 - e} ${t}`;
var xP = ({ hemX: e, hemMiddleY: t }) => `Q${(e + 200) / 2} ${t} 200 ${t}`;
var SP = ({ armpitX: e, armpitY: t, shoulderX: n, shoulderY: r }) =>
  `C${e + 13} ${t - 44} ${n + 6} ${r + 34} ${n + 1} ${r - 0.5}Z`;
function CP(e, t = {}) {
  const { shoulderX: n, shoulderY: r, armpitX: i, armpitY: a } = e;
  const { outer: o = [26, 398], inner: s = [68, 408], fullness: c = 0 } = t;
  const [l, u] = o;
  const [d, f] = s;
  const p = `C${n - 19} ${r + 10} ${i - 32 - c} ${a - 62} ${i - 44 - c} ${a + 16}`;
  const m = `C${i - 55 - c} ${a + 88} ${l + 6 - c} ${u - 78} ${l} ${u}`;
  const h = `Q${(l + d) / 2 - 1} ${u + 9} ${d} ${f}`;
  const g = `C${d + 8} ${f - 84} ${i - 3} ${a + 74} ${i} ${a}`;
  return `M${n + 1} ${r - 0.5}${p}${m}${h}${g}${SP(e)}`;
}
function wP(e, t = {}) {
  const { shoulderX: n, shoulderY: r, armpitX: i, armpitY: a } = e;
  const { outer: o = [27, 182], inner: s = [76, 214] } = t;
  const [c, l] = o;
  const [u, d] = s;
  const f = `C${n - 20} ${r + 10} ${c + 26} ${l - 50} ${c} ${l}`;
  const p = `Q${(c + u) / 2 - 3} ${(l + d) / 2 + 6} ${u} ${d}`;
  const m = `Q${i - 4} ${d - 14} ${i} ${a}`;
  return `M${n + 1} ${r - 0.5}${f}${p}${m}${SP(e)}`;
}
var TP = (e, t, n = 11) => [
  { path: e, middle: 200 },
  { path: t, turn: n, middle: 58 },
  { path: _N(t), turn: -n, middle: 342 },
];
var EP = ([e, ...t], n) => [{ ...e, under: n }, ...t];
var eF = [
  [146, 120, 136, 250, 158, 410, 22],
  [262, 140, 250, 280, 264, 420, 20],
  [206, 210, 196, 320, 214, 424, 15],
  [98, 194, 122, 224, 132, 292, 5],
  [302, 190, 282, 214, 262, 264, 5],
  [303, 212, 292, 246, 288, 316, 4],
  [150, 356, 145, 392, 152, 424, 4],
];
var tF = [
  [88, 112, 60, 190, 54, 300, 13],
  [312, 112, 336, 200, 344, 310, 13],
  [80, 236, 66, 262, 44, 270, 4],
  [76, 264, 60, 278, 40, 306, 4.5],
  [320, 226, 334, 254, 357, 262, 4],
  [323, 258, 340, 276, 358, 298, 4.5],
  [92, 200, 80, 224, 70, 262, 4],
  [308, 198, 320, 220, 328, 252, 4],
];
var nF = [...eF, ...tF];
var rF = {
  straight: { waistHalf: 80, top: 36, hipHalf: 99, crotch: 162, outer: 104, inner: 180, hem: 446 },
  slim: { waistHalf: 77, top: 36, hipHalf: 92, crotch: 158, outer: 121, inner: 178, hem: 448 },
  wide: { waistHalf: 78, top: 36, hipHalf: 105, crotch: 170, outer: 74, inner: 183, hem: 446 },
};
var iF = e => rF[e.art.cut ?? `straight`] ?? rF.straight;
var aF = ({ outer: e, inner: t }) => (e + t) / 2;
var oF = 8;
function sF(e, t) {
  const { waistHalf: n, top: r, crotch: i, outer: a, inner: o, hem: s } = e;
  const c = 200 - n;
  const l = 200 - e.hipHalf;
  const u = s - i;
  const d = ((l - a) / u) * 0.55;
  return `M200 ${r + t}Q${200 - n * 0.5} ${r + t} ${c} ${r}C${c - 5} ${r + 34} ${X(l + 52 * d)} ${i - 62} ${l} ${i - 10}C${X(l - u * 0.2 * d)} ${X(i + u * 0.17)} ${X(a + (l - a) * 0.3)} ${X(i + u * 0.57)} ${a} ${s}Q${(a + o) / 2} ${s + 8} ${o} ${s + 1}C${o + 5} ${X(i + u * 0.64)} 191 ${X(i + u * 0.3)} 197 ${i + 8}Q198 ${i} 200 ${i - 1}Z`;
}
function cF(e, t = oF) {
  const n = sF(e, t);
  const r = aF(e);
  return [
    { path: n, turn: 2, middle: r },
    { path: _N(n), turn: -2, middle: 400 - r },
  ];
}
function lF(e) {
  const t = aF(e);
  const n = 200 - e.hipHalf;
  const r = fF(e);
  const { crotch: i, hem: a } = e;
  return [
    [n + 36, i + 14, t - 4, r, t - 6, a - 12, 16],
    [364 - n, i + 14, 402 - t, r, 404 - t, a - 12, 16],
  ];
}
var uF = ({ crotch: e }) => [
  [196, e - 4, 172, e - 12, 142, e - 36, 5],
  [204, e - 2, 230, e - 6, 262, e - 26, 5],
  [194, e + 12, 176, e + 26, 154, e + 62, 5],
  [207, e + 14, 222, e + 34, 240, e + 58, 4],
];
function dF(e) {
  const t = aF(e);
  const n = fF(e);
  const { outer: r, inner: i, hem: a } = e;
  return [
    [i - 1, n - 16, t + 4, n + 4, r + 12, n + 8, 4],
    [r + 8, n + 28, t - 6, n + 32, i - 20, n + 16, 3],
    [401 - i, n - 6, 398 - t, n + 10, 392 - r, n + 6, 4],
    [392 - r, n + 34, 404 - t, n + 34, 418 - i, n + 22, 3],
    [r + 8, a - 36, t, a - 18, i - 10, a - 24, 3.5],
    [390 - r, a - 24, 400 - t, a - 18, 408 - i, a - 34, 3.5],
  ];
}
var fF = ({ crotch: e, hem: t }) => e + (t - e) * 0.52;
var pF = e => [...lF(e), ...uF(e), ...dF(e)];
function mF(e, { waistHalf: t, top: n }, r, i = oF) {
  const a = 200 - t;
  const o = 400 - a;
  const s = t * 0.5;
  const c = r * 0.12;
  const l = n + r;
  const u = l + i;
  const d = `M${a} ${n}Q${200 - s} ${n + i} 200 ${n + i}Q${200 + s} ${n + i} ${o} ${n}`;
  const f = `${X(a - c)} ${l}`;
  const p = `${X(o + c)} ${l}`;
  return {
    behind: $(
      `${d}Q200 ${n - 11} ${a} ${n}Z`,
      e.tone(e.lightness < 0.2 ? -0.35 : -0.3),
      1,
      SN(e, 0.7),
    ),
    outline: `${d}L${p}Q${200 + s} ${u} 200 ${u}Q${200 - s} ${u} ${f}Z`,
    middle: vN(d, 0, r / 2),
    lowerEdge: `M${f}Q${200 - s} ${u} 200 ${u}Q${200 + s} ${u} ${p}`,
  };
}
var hF = ({ waistHalf: e }) => [212 - e, 200 - e * 0.42, 200 + e * 0.42, 188 + e];
var gF = (e, { waistHalf: t, top: n }, r, i) =>
  i
    .map(i => {
      const a = (i - 200) / t;
      const o = n + 5 - 8 * a * a;
      return `<path d='M${X(i - 3.5)} ${X(o)}h7v${r + 7}h-7z' fill='${e.tone(0.07)}' ${SN(e, 0.6)}/>`;
    })
    .join(``);
var _F = (e, t) => {
  const n = e.hem - t;
  return Z(`M${e.outer - 4} ${n}Q${aF(e)} ${n + 8} ${e.inner + 3} ${n + 1}`);
};
var vF = (e, t) => `M214 ${e}C215 ${e + t * 0.55} 212 ${e + t * 0.82} 201 ${e + t}`;
function yF(e, t, n = 44, r = bF(e)) {
  const i = `M193 ${t}C188 ${t + 16} 191 ${t + 30} 185 ${t + n}M207 ${t}C213 ${t + 14} 208 ${t + 26} 214 ${t + n - 6}`;
  const a = e => `<circle cx='${e}' cy='${t}' r='3' fill='#8d8a84' stroke='#00000066'/>`;
  return (
    Q(i, `#000`, 4, 0.25, `transform='translate(1.5 2)' ${xN}`) +
    Q(i, r, 3.2, 1, xN) +
    a(193) +
    a(207)
  );
}
var bF = e => (e.lightness > 0.7 ? e.tone(-0.16) : e.tone(0.6));
function xF(e, t, n, r) {
  const i = mF(e, t, n);
  return {
    behind: i.behind,
    layer: {
      flush: !0,
      panels: [{ path: i.outline, turn: !1 }],
      bands: wN(e, i.middle, n + 12, 0.02, 5) + Q(i.middle, e.ink, 1, 0.35),
      over: r,
    },
  };
}
var SF = ({ waistHalf: e, top: t }, n) =>
  [0, 1, 2, 3, 4, 5].map(r => {
    const i = 214 - e + (r * (e * 2 - 28)) / 5;
    const a = t + n;
    return [i, a + 6, i + 1, a + 22, i + (r - 2.5) * 3, a + 44, 3.5];
  });
function CF(e, { front: t, left: n, neckY: r, width: i, tone: a, pitch: o }) {
  const s = 400 - n;
  const c = X(r + 3);
  const l = `C${s - 12} ${X(r)} 220 ${c} 200 ${c}C180 ${c} ${n + 12} ${X(r)} ${n} ${r}`;
  const u = `${t}${l}Z`;
  const d = mN(r - i * 0.34);
  const f = `M${n} ${d}L${t.slice(1)}L${s} ${d}`;
  return {
    behind:
      $(u, e.tone(e.lightness < 0.2 ? -0.5 : -0.27)) +
      Q(u, e.ink, i + 2, 0.75, xN) +
      Q(u, e.tone(-0.1), i, 1, xN) +
      wN(e, `M${s} ${r}${l}`, i, -0.14, o) +
      EN(200, r + 3 + i / 2 + 2.5),
    trim: Q(f, e.ink, i + 1.8, 0.55) + wN(e, f, i, a, o),
  };
}
function wF(e, t, n, r = -0.03, i = 4) {
  const a = t.neckHalf - n * 0.3;
  const o = t.neckY + n * 0.42;
  const { frontY: s } = t;
  const c = X(o + (s - o) * 0.6);
  const l = X(200 - a);
  const u = X(200 + a);
  return CF(e, {
    front: `M${l} ${X(o)}C${l} ${c} ${X(200 - a * 0.55)} ${s} 200 ${s}C${X(200 + a * 0.55)} ${s} ${u} ${c} ${u} ${X(o)}`,
    left: mN(200 - a),
    neckY: mN(o),
    width: n,
    tone: r,
    pitch: i,
  });
}
function TF({ hemX: e, hemY: t, hemMiddleY: n }, r, i = 0) {
  const a = n - r;
  return `M${e - i} ${t - r}Q${(e + 200) / 2} ${a} 200 ${a}Q${(600 - e) / 2} ${a} ${400 - e} ${t - r}`;
}
function EF(e, t, n) {
  const r = `M22 386Q46 395 76 397`;
  return {
    bands: wN(e, TF(t, n / 2 - 3, 6), n + 6) + wN(e, Z(r), 26),
    seams: TF(t, n) + Z(vN(r, 2, -13)),
  };
}
var eI = { top: 41, neckHalf: 28, tipX: 150, tipY: 112, meetY: 86 };
function tI(e, t = {}) {
  const { top: n, neckHalf: r, tipX: i, tipY: a, meetY: o } = { ...eI, ...t };
  const s = 200 - r;
  const c = 400 - s;
  const l = (i + 200) / 2 + 3;
  const u = `M${s} ${n}C${s - 9} ${n} ${s - 14} ${n + 6} ${s - 16} ${n + 14}C${s - 21} ${n + 32} ${i - 2} ${a - 24} ${i} ${a}Q${l} ${a - 7} 199.5 ${o}C${s + 14} ${o - 7} ${s + 2} ${o - 24} ${s - 2} ${n + 10}Q${s - 3} ${n + 3} ${s} ${n}Z`;
  const d = `L${c + 8} ${o + 6}L200 ${o + 14}L${s - 8} ${o + 6}Z`;
  const f = `M${s - 2} ${n + 1}Q200 ${n - 5} ${c + 2} ${n + 1}${d}`;
  const p = `M${s - 4} ${n + 14}Q200 ${n + 26} ${c + 4} ${n + 14}${d}`;
  const m = [
    { path: u, turn: -16, tone: 0.05, flat: !0 },
    { path: _N(u), turn: 16, tone: 0.05, flat: !0 },
  ];
  return {
    behind:
      $(f, e.tone(-0.12), 1, SN(e, 0.6)) +
      $(p, e.tone(e.lightness < 0.2 ? -0.5 : -0.27), 1, SN(e, 0.4)) +
      EN(200, n + 24),
    leaves: m,
    stitches: Z(
      `M${i + 4} ${a - 5}Q${l} ${a - 11} 197 ${o + 1}M${i + 4} ${a - 5}C${i + 2} ${a - 28} ${s - 17} ${n + 32} ${s - 11} ${n + 14}`,
    ),
  };
}
var nI = e => CN(e, Z(`M22 376Q48 388 78 388L74 412L20 404Z`));
var rI = Z(`M24 381Q49 392 76 392`);
var iI = (e, t, n, r) =>
  r.map(([r, i]) => {
    const a = (r - 200) / 100;
    return [
      200 + a * 48,
      e + (Math.abs(r - 190) % 13),
      200 + a * 70,
      (e + t) / 2,
      200 + a * (200 - n) * 0.92,
      t,
      i,
    ];
  });
var aI = [
  [118, 14],
  [160, 13],
  [206, 14],
  [250, 13],
  [290, 13],
  [138, 6],
  [183, 5],
  [230, 6],
  [270, 5],
];
var oI = [
  [130, 110, 124, 240, 134, 410, 16],
  [262, 110, 268, 240, 260, 410, 16],
  [116, 150, 150, 168, 176, 196, 5],
  [284, 154, 254, 172, 230, 200, 5],
];
var sI = ({ art: e }, t) => (e.cut === `slim` || e.cut === `wide` ? t[e.cut] : t.straight);
var cI = [
  [124, 138, 146, 156, 160, 188, 5],
  [276, 138, 254, 158, 238, 188, 5],
  [150, 76, 146, 120, 160, 180, 12],
  [254, 76, 250, 120, 240, 180, 12],
  [94, 78, 84, 100, 88, 130, 6],
  [306, 78, 318, 102, 314, 130, 6],
];
var lI = [
  [140, 270, 144, 350, 148, 438, 15],
  [262, 270, 260, 350, 254, 438, 15],
  [196, 260, 174, 254, 146, 236, 5],
  [204, 260, 228, 256, 254, 238, 5],
  [193, 274, 176, 296, 160, 330, 4],
  [208, 276, 224, 300, 238, 326, 4],
  [184, 336, 158, 350, 124, 352, 4],
  [217, 342, 246, 354, 278, 350, 4],
];
var uI = [
  [124, 124, 146, 146, 152, 190, 6],
  [276, 122, 256, 148, 246, 190, 6],
  [96, 80, 90, 100, 96, 128, 5],
  [304, 80, 312, 100, 306, 128, 5],
];
var dI = e => {
  const t = `<path d='M187 191h26v22h-26z' fill='none'`;
  return `${t} stroke='#00000066' stroke-width='4.5'/>${t} stroke='${e.tone(e.lightness < 0.3 ? 0.4 : -0.45)}' stroke-width='3'/>`;
};
var fI = {
  ...vP,
  neckHalf: 30,
  neckY: 34,
  frontY: 68,
  shoulderX: 127,
  shoulderY: 48,
  armpitX: 121,
  armpitY: 116,
  hemX: 128,
  hemY: 202,
  hemMiddleY: 208,
};
var pI = [
  [200, 76],
  [200, 100],
  [200, 124],
  [200, 148],
  [200, 172],
];
var mI = `M144 80C132 40 154 13 200 13C246 13 268 40 256 80C248 102 226 114 200 124C174 114 152 102 144 80Z`;
var hI = `M200 122C174 106 158 82 161 50C165 32 182 27 200 27C218 27 235 32 239 50C242 82 226 106 200 122Z`;
var gI = (e, t) =>
  $(hI, e.tone(t), 1, SN(e, 0.7)) +
  $(`M168 56Q200 42 232 56Q228 80 200 92Q172 80 168 56Z`, e.tone(t * 0.55), 0.8) +
  EN(200, 60);
var _I = {
  ...vP,
  neckHalf: 37,
  frontY: 88,
  neckY: 53,
  hemX: 101,
  hemY: 404,
  hemMiddleY: 410,
  armpitX: 93,
};
var vI = [
  [200, 97],
  [200, 150],
  [200, 205],
  [200, 260],
  [200, 315],
  [200, 366],
  [200, 396],
  [148, 183],
  [252, 183],
  [62, 397],
  [338, 397],
];
function yI(e) {
  const t = tI(e, { tipY: 118, tipX: 147 });
  const n = TF(_I, 13);
  const r =
    CN(e, `M190 84L210 84L210 410L190 410Z`, 0.04) +
    Q(n, e.ink, 27.5, 0.5) +
    Q(n, e.tone(0.03), 26) +
    Q(n, `url(#${e.id}t)`, 26) +
    CN(e, Z(`M124 164L172 164L172 178L148 192L124 178Z`), 0.06, 0.7);
  const i = [
    ...TP(yP(_I), CP(_I, { outer: [25, 396], inner: [69, 407], fullness: 4 })),
    ...EP(t.leaves, r),
  ];
  return {
    behind: t.behind,
    panels: i,
    folds: nF,
    thread: `#c88c4e`,
    bands: nI(e),
    seams: Z(`M116 160L190 160M128 184L150 384M166 184L178 384`),
    stitches:
      t.stitches +
      Z(
        `M116 163L190 163M131 184L153 384M163 184L175 384M127 167L127 177L148 188L169 177L169 167M193 102L193 384`,
      ) +
      rI +
      TF(_I, 23) +
      TF(_I, 4),
    over: TN(e, vI, 4.2, `#b98a52`),
  };
}
var bI = [
  [154, 40, 146, 66, 168, 100, 7],
  [248, 40, 254, 68, 232, 102, 7],
  [170, 22, 200, 12, 232, 24, 6],
];
var xI = [
  [158, 60, 176, 80, 196, 84, 7],
  [242, 60, 224, 80, 204, 84, 7],
  [160, 40, 180, 48, 197, 48, 6],
  [204, 48, 222, 48, 242, 40, 6],
];
var SI = [150, 196, 242, 288, 334, 380, 424];
var CI = SI.slice(0, -1);
var wI = [
  [82, 92],
  [80, 91],
  [80, 91],
  [80, 91],
  [81, 92],
  [84, 96],
];
var TI = (e, t) => [
  [t, e, 146, e + 8, 194, e + 4, 9],
  [206, e + 4, 254, e + 8, 400 - t, e, 9],
];
var EI = (e, t) => [e, t + 3, e + 2, t + 9, e + 1, t + 17, 2.5];
var eL = () => [
  ...TI(112, 126),
  ...CI.flatMap((e, t) => [
    ...TI(e + 21, 90),
    EI(118 + ((t * 13) % 50), e),
    EI(168 - ((t * 7) % 30), e),
    EI(232 + ((t * 11) % 40), e),
    EI(290 - ((t * 5) % 20), e),
  ]),
];
var tL = (e, t) => {
  const [n, r] = t === 0 ? [104, 296] : [91, 309];
  return `M${n} ${e}Q150 ${e + 7} 194 ${e + 6}M206 ${e + 6}Q250 ${e + 7} ${r} ${e}`;
};
var nL = [
  [142, 350, 146, 400, 150, 446, 14],
  [256, 350, 256, 400, 252, 446, 14],
  [122, 410, 150, 424, 180, 418, 4],
  [280, 418, 252, 426, 222, 408, 4],
];
var rL = [
  [146, 130, 138, 220, 150, 330, 18],
  [262, 140, 254, 230, 258, 330, 16],
  [102, 158, 126, 180, 138, 236, 5],
  [298, 156, 276, 178, 262, 226, 5],
  [90, 90, 64, 160, 58, 240, 13],
  [310, 90, 336, 164, 342, 244, 13],
  [82, 200, 68, 220, 48, 228, 4],
  [318, 194, 334, 214, 352, 220, 4],
  [320, 222, 336, 238, 352, 256, 4],
];
var iL = e =>
  $(`M168 27Q200 21 232 27L238 80L200 156L162 80Z`, e.tone(-0.12), 1, SN(e, 0.6)) +
  $(`M166 42Q200 54 234 42L238 80L200 156L162 80Z`, e.tone(-0.32), 1, SN(e, 0.4)) +
  EN(200, 56);
var aL = { waistHalf: 68, top: 250, hipHalf: 80, crotch: 330, outer: 113, inner: 187, hem: 450 };
var oL = {
  ...vP,
  neckHalf: 34,
  neckY: 40,
  shoulderX: 110,
  shoulderY: 61,
  armpitX: 97,
  armpitY: 150,
  hemX: 98,
  hemY: 336,
  hemMiddleY: 342,
};
var sL = [
  [200, 164],
  [200, 207],
  [200, 250],
  [200, 293],
];
var cL = `M122 66C82 66 55 108 52 164C50 214 66 252 67 300C67 346 64 392 82 410C96 423 134 423 148 408C164 390 161 346 163 300C165 252 181 220 180 172C178 112 162 66 122 66Z`;
var lL = (e = 1, t = 1, n = 0) =>
  gN(cL, (r, i) => `${mN(116 + (r - 116) * e)} ${mN(242 + n + (i - 242) * t)}`);
var uL = [
  [74, 136, 82, 100, 112, 84, 9],
  [158, 150, 164, 190, 152, 230, 8],
  [74, 200, 74, 240, 80, 280, 7],
  [154, 300, 156, 340, 152, 376, 7],
];
var dL = [
  [118, 98],
  [106, 104],
  [130, 104],
  [96, 113],
  [118, 111],
  [140, 113],
  [106, 118],
  [130, 118],
  [118, 125],
]
  .map(([e, t]) => `M${e} ${t}h.1`)
  .join(``);
var fL = e =>
  `<path d='${dL}' stroke='#000000${e.lightness < 0.3 ? 99 : `4d`}' stroke-width='3.4' stroke-linecap='round'/>`;
var pL = [172, 190, 208, 226, 244, 260]
  .map((e, t) => `M${X(93 - t * 0.8)} ${e + 3}Q118 ${e - 5} ${X(143 + t * 0.6)} ${e + 3}`)
  .join(``);
var mL = `M112 258C96 250 84 262 90 278M120 258C138 248 152 260 146 276M110 260C104 282 100 296 104 312M124 260C130 280 134 292 130 308`;
var hL = e =>
  Q(pL, `#000`, 7.5, 0.2, `transform='translate(1 2.5)' ${xN}`) +
  Q(pL, e, 6.4, 1, xN) +
  Q(mL, `#000`, 4.4, 0.22, `transform='translate(1 2)' ${xN}`) +
  Q(mL, e, 3.6, 1, xN);
var gL = (e, t) =>
  $(
    `M78 392C82 372 92 384 115 387C138 384 148 372 152 392C150 408 136 413 115 413C96 413 82 408 78 392Z`,
    t,
    1,
    SN(e, 0.3),
  ) +
  CN(
    e,
    `M88 168C94 156 104 151 118 151C132 151 142 156 147 168C152 210 152 250 150 286L138 276C130 268 100 268 92 276L80 286C80 250 82 210 88 168Z`,
    0.03,
    0.6,
  ) +
  $(`M103 164Q118 158 133 164L136 296Q115 308 96 296Z`, e.tone(-0.08), 1, SN(e, 0.45)) +
  $(
    `M114 268C92 268 84 296 85 330C86 366 94 386 115 386C136 386 144 366 145 330C146 296 137 268 114 268Z`,
    e.tone(-0.55),
    1,
    SN(e, 0.8),
  ) +
  $(
    `M114 282C98 282 93 304 94 332C95 360 100 376 115 376C130 376 135 360 136 332C137 304 131 282 114 282Z`,
    dN(t, -0.1),
    0.9,
  ) +
  $(`M94 268Q116 258 137 268L136 302Q115 312 96 302Z`, e.tone(0.05), 1, SN(e, 0.5)) +
  $(`M104 274h23v16h-23z`, t, 0.9);
var _L = [
  [72, 130, 82, 102, 112, 86, 9],
  [162, 140, 168, 170, 160, 196, 7],
  [76, 250, 78, 300, 80, 360, 6],
  [156, 250, 154, 300, 154, 360, 6],
];
var vL = e =>
  $(
    `M115 238C94 238 86 262 84 300C82 350 88 392 115 392C142 392 148 350 147 300C145 262 137 238 115 238Z`,
    e.tone(-0.6),
    1,
    SN(e, 0.9),
  ) +
  $(
    `M115 252C100 252 95 276 93 304C91 346 96 382 115 382C134 382 139 346 138 304C136 276 130 252 115 252Z`,
    `#a9825a`,
  ) +
  Q(`M97 296C96 340 100 376 115 378`, `#000`, 5, 0.14) +
  $(`M108 346h15v9h-15z`, `#fff`, 0.35) +
  CN(
    e,
    `M88 222Q117 208 146 222C150 246 146 262 138 272Q116 262 93 272C86 262 84 246 88 222Z`,
    0.02,
    0.8,
  ) +
  CN(e, `M62 196Q116 172 172 196L170 232Q116 208 64 232Z`, 0.06, 0.9) +
  $(
    `M100 194Q117 190 134 194L130 200Q134 206 130 212Q117 208 104 212Q100 206 104 200Z`,
    e.tone(-0.6),
  );
var yL = [[90, 280, 88, 330, 96, 396, 12]];
var bL = [
  [68, 156, 116, 136, 166, 154, 5],
  [74, 230, 116, 212, 160, 228, 5],
];
var xL = [84, 94, 104]
  .map(e => {
    const t = (e - 82) * 0.3;
    return `M${e} ${X(166.5 - t)}h.1M${e + 6} ${X(238.5 - t)}h.1`;
  })
  .join(``);
var SL = [
  [122, 200, 116, 270, 128, 320, 16],
  [280, 200, 280, 270, 270, 320, 16],
  [196, 240, 170, 234, 140, 214, 5],
  [204, 241, 232, 236, 262, 218, 5],
  [193, 256, 176, 270, 152, 300, 5],
  [208, 258, 226, 278, 248, 296, 4],
];
var CL = [
  [140, 180, 152, 236, 142, 306, 15],
  [256, 180, 246, 236, 258, 306, 15],
  [200, 180, 192, 270, 204, 390, 14],
  [128, 236, 156, 246, 182, 232, 4],
  [272, 238, 246, 250, 220, 238, 4],
  [118, 162, 142, 180, 156, 206, 5],
  [282, 162, 260, 182, 246, 204, 5],
];
var wL = e => e.neckY + 46;
var TL = e => e.tone(e.lightness < 0.25 ? -0.5 : -0.55);
function EL({ cut: e, meetY: t, opening: n }) {
  const {
    neckY: r,
    shoulderX: i,
    shoulderY: a,
    armpitX: o,
    armpitY: s,
    hemX: c,
    hemY: l,
    hemMiddleY: u,
  } = e;
  const d = 200 - e.neckHalf;
  return `M${d} ${r}Q${(d + i) / 2} ${(r + a) / 2 - 1.5} ${i} ${a}C${i + 6} ${a + 34} ${o + 13} ${s - 44} ${o} ${s}C${o + 6} ${s + 80} ${c + 6} ${l - 110} ${c} ${l}Q${c + 40} ${u} ${n ? 158 : 198} ${u}${n ? `C184 ${u} 196 ${u - n} 201 ${t + 60}` : `L201 ${u}`}L201 ${t}C190 ${t - 70} 176 ${r + 60} ${d} ${r}Z`;
}
function eR(e) {
  const { neckY: t } = e;
  const n = 200 - e.neckHalf;
  const r = wL(e);
  const i = `C${n - 7} ${t - 11} ${n - 10} ${t - 3} ${n - 13} ${t + 4}C${n - 20} ${t + 17} ${n - 25} ${r - 10} ${n - 29} ${r + 8}`;
  const a = `C${n + 5} ${r - 20} ${n + 1} ${t + 8} ${n + 1} ${t - 11}`;
  return `M${n + 1} ${t - 11}${i}L${n - 15} ${r + 21}L${n + 10} ${r - 2}${a}Z`;
}
function tR({ cut: e, meetY: t }) {
  const n = 200 - e.neckHalf;
  const r = wL(e);
  const i = `C${n - 30} ${r + 74} ${n - 4} ${t - 44} 199 ${t + 3}`;
  const a = `C189 ${t - 60} 180 ${r + 60} ${n + 10} ${r - 2}`;
  return `M${n + 10} ${r - 2}L${n - 15} ${r + 21}L${n - 42} ${r + 26}${i}${a}Z`;
}
function nR(e, { cut: t, meetY: n, opening: r }) {
  const { neckY: i, hemMiddleY: a } = t;
  const o = 200 - t.neckHalf;
  const s = 400 - o;
  const c = wL(t);
  const l = `M${o} ${i - 11}Q200 ${i - 17} ${s} ${i - 11}`;
  const u = $(
    `M150 ${n}L250 ${n}L256 ${a - 5}Q200 ${a - 1} 144 ${a - 5}Z`,
    e.tone(e.lightness < 0.2 ? -0.35 : -0.42),
    1,
    SN(e),
  );
  const d = $(
    `${l}L${s + 6} ${c}L200 ${n + 8}L${o - 6} ${c}Z`,
    e.tone(e.lightness < 0.1 ? 0.09 : -0.3),
    1,
    SN(e, 0.6),
  );
  const f = $(
    `${l}L${s + 2} ${i + 4}Q200 ${i + 16} ${o - 2} ${i + 4}Z`,
    e.tone(-0.12),
    1,
    SN(e, 0.5),
  );
  return (r ? u : ``) + d + f + EN(200, i + 21, 24, 12);
}
function rR(e, { cut: t, flapY: n }) {
  const { hemX: r } = t;
  const i = wL(t);
  const a = `M241 ${i + 78}L284 ${i + 70}L285 ${i + 79}L242 ${i + 87}Z`;
  const o = `M${r + 24} ${n}L${r + 80} ${n + 3}L${r + 80} ${n + 19}Q${r + 52} ${n + 21} ${r + 23} ${n + 17}Z`;
  return CN(e, a) + CN(e, Z(o), 0.02, 0.7);
}
function iR({ cut: e, meetY: t }) {
  const { neckHalf: n, shoulderY: r, armpitY: i, hemMiddleY: a } = e;
  const o = wL(e);
  const s = 206 - n;
  const c = 194 + n;
  const l = e => e * (r / 200 + 0.6);
  const u = tF.map(([e, t, n, r, i, a, o]) => [e, l(t), n, l(r), i, l(a), o]);
  return [
    [142, 230, 134, 320, 146, a - 10, 18],
    [264, 230, 256, 330, 262, a - 10, 18],
    [178, t + 10, 184, t + 44, 176, t + 90, 6],
    [226, t + 16, 218, t + 44, 224, t + 84, 5],
    ...u,
    [s, o + 34, s + 12, o + 80, 194, t - 10, 5],
    [c, o + 34, c - 12, o + 80, 206, t - 10, 5],
    [100, i + 8, 124, i + 34, 136, i + 90, 5],
    [300, i + 8, 280, i + 30, 266, i + 76, 5],
  ];
}
function aR(e, t) {
  const { cut: n, sleeve: r, buttonRows: i, opening: a, flapY: o } = t;
  const s = EL(t);
  const c = tR(t);
  const l = eR(n);
  const u = [
    { path: c, turn: 14, tone: 0.04, flat: !0 },
    { path: _N(c), turn: -14, tone: 0.04, flat: !0 },
  ];
  const d = n.hemX + 52;
  const f = `M${d - 2} ${n.armpitY + 16}C${d + 2} ${o - 60} ${d} ${o - 20} ${d} ${o}`;
  const p = a ? 202 : 206;
  return {
    behind: nR(e, t),
    panels: [
      { path: s, middle: 150 },
      { path: _N(s), middle: 250 },
      { path: r, turn: 11 },
      { path: _N(r), turn: -11 },
      ...EP(u, rR(e, t)),
      { path: l, turn: 30, flat: !0 },
      { path: _N(l), turn: -30, flat: !0 },
    ],
    folds: iR(t),
    seams: Z(f),
    over: TN(
      e,
      i.map(e => [p, e]),
      a ? 5 : 6,
      TL(e),
    ),
  };
}
var oR = e =>
  [392, 381, 370]
    .flatMap(t => {
      const n = (392 - t) * 0.08;
      return [60 + n, 340 - n].map(
        n =>
          `<circle cx='${X(n)}' cy='${t}' r='2.7' fill='${TL(e)}' stroke='#00000080' stroke-width='.7'/>`,
      );
    })
    .join(``);
var sR = [
  ...eF,
  [76, 112, 62, 146, 60, 188, 8],
  [324, 112, 340, 150, 342, 188, 8],
  [94, 178, 78, 186, 66, 204, 4],
  [306, 176, 322, 182, 336, 198, 4],
];
var cR = (e, t, n) => e.tone(e.lightness < 0.2 ? t : -n);
var lR = [
  [170, 32, 164, 50, 174, 74, 6],
  [226, 30, 232, 52, 222, 78, 6],
  [164, 62, 200, 86, 236, 62, 4],
];
var uR = [
  [152, 312, 160, 340, 156, 378, 5],
  [250, 312, 242, 340, 248, 376, 5],
];
var dR = [
  [154, 40, 146, 66, 168, 100, 6],
  [248, 40, 254, 68, 232, 102, 6],
];
var fR = `#b98a52`;
var pR = e => e.tone(e.lightness < 0.25 ? 0.25 : -0.45);
var mR = ({ hipHalf: e, crotch: t }) => {
  const n = 200 - e;
  return [
    [n + 8, t - 44, n + 34, t - 30, n + 74, t - 26, 3],
    [392 - n, t - 40, 364 - n, t - 28, 328 - n, t - 28, 3],
    [n + 6, t - 22, n + 36, t - 10, n + 70, t - 10, 3],
  ];
};
function hR([e, t, n, r], i) {
  const a = (i, a, o, s) =>
    `<path d='${[
      [e, i],
      [t, a],
      [n, a],
      [r, i],
    ]
      .map(([e, t]) => `M${X(e)} ${t}h.1`)
      .join(``)}' stroke='${o}' stroke-width='${s}' stroke-linecap='round'/>`;
  return a(i + 28, i + 50, `#7d5a30`, 4.4) + a(i + 27.6, i + 49.6, `#c79a60`, 3);
}
var gR = [
  [146, 176, 158, 250, 160, 430, 12],
  [256, 176, 243, 250, 241, 430, 12],
  [180, 306, 166, 320, 150, 318, 3],
  [221, 312, 236, 322, 250, 316, 3],
  [152, 418, 164, 430, 177, 424, 3],
  [248, 424, 238, 430, 224, 416, 3],
];
var _R = [
  [120, 190, 116, 270, 128, 334, 17],
  [282, 190, 280, 270, 272, 334, 17],
  [196, 232, 170, 226, 138, 204, 5],
  [204, 233, 232, 228, 264, 210, 5],
  [193, 248, 174, 264, 148, 296, 5],
  [208, 250, 226, 272, 250, 292, 4],
  [92, 250, 112, 272, 118, 306, 4],
  [310, 256, 294, 274, 288, 300, 4],
];
var vR = [`twill`, `denim`, `linen`, `cord`, `oxford`, `check`, `stripe`, `melange`];
var yR = {
  tee: function (e) {
    const t = _P;
    return {
      ...wF(e, t, 10, 0.02, 2.8),
      panels: TP(yP(t), wP(t), 28),
      folds: sR,
      stitches: Z(`M27 173Q50 193 82 205`) + TF(t, 9) + TF(t, 6.5),
    };
  },
  shirt: function (e) {
    const t = { ...vP, neckHalf: 37, frontY: 88, neckY: 53, hemY: 398, hemMiddleY: 438 };
    const n = tI(e);
    const r = CN(
      e,
      `M191.5 84L208.5 84L208.5 438L191.5 438ZM240 176L282 176L282 217L261 226L240 217Z`,
    );
    const i = [
      ...TP(yP(t, void 0, `C100 404 112 414 134 426Q160 438 200 438`), CP(t)),
      ...EP(n.leaves, r),
    ];
    return {
      behind: n.behind,
      panels: i,
      folds: nF,
      bands: nI(e),
      seams: Z(`M113 98Q140 94 158 84`),
      stitches:
        n.stitches +
        `M194.5 100L194.5 438M205.5 100L205.5 438M240 182L282 182` +
        rI +
        `M99 394C116 412 148 432 200 432C252 432 284 412 301 394`,
      over: TN(
        e,
        [
          [200, 95],
          ...[126, 170, 214, 258, 302, 346, 390].map(e => [200, e]),
          [62, 398],
          [338, 398],
        ],
        3.2,
        e.lightness > 0.45 ? `#f6f3ec` : e.lightness < 0.15 ? e.tone(0.2) : `#e4dfd4`,
      ),
    };
  },
  polo: function (e) {
    const t = { ..._P, neckHalf: 38, frontY: 92, neckY: 58 };
    const n = tI(e, { top: 46, neckHalf: 30, tipY: 106, tipX: 151, meetY: 90 });
    const r = CN(e, `M191 92L209 92L209 170L191 170Z`);
    const i = n.leaves.map(e => ({ ...e, turn: !1 }));
    return {
      behind: n.behind,
      panels: [...TP(yP(t), wP(t), 28), ...EP(i, r)],
      folds: sR,
      bands: wN(e, Z(`M22 177Q50 199 84 208`), 13),
      seams: Z(`M26 168Q54 190 86 200M91 394L88 420`),
      stitches: `M193 165L207 165` + TF(t, 8),
      over: TN(
        e,
        [
          [200, 108],
          [200, 132],
          [200, 156],
        ],
        3.1,
        e.lightness > 0.6 ? `#f4f1ea` : cR(e, 0.35, 0.35),
      ),
    };
  },
  roll: function (e) {
    const t = { ...vP, hemX: 101, neckHalf: 38, frontY: 84 };
    return [
      {
        ...EF(e, t, 24),
        panels: TP(yP(t), CP(t, { outer: [28, 398], inner: [69, 409] })),
        folds: nF,
      },
      {
        panels: [
          {
            path: `M160 66C157 48 158 34 163 25Q200 17 237 25C242 34 243 48 240 66Q222 88 200 88Q178 88 160 66Z`,
            turn: !1,
          },
        ],
        bands:
          wN(e, `M150 46Q200 62 250 46`, 92, 0.02, 5) +
          $(`M166 25Q200 33 234 25Q200 18 166 25Z`, e.ink, 0.6),
        folds: lR,
      },
    ];
  },
  knit: function (e) {
    const t = { ...vP, hemX: 102, armpitX: 94 };
    const n = wF(e, t, 14);
    const r = EF(e, t, 25);
    return {
      ...n,
      ...r,
      panels: TP(yP(t), CP(t, { outer: [28, 398], inner: [69, 409], fullness: 2 })),
      folds: nF,
    };
  },
  cardigan: function (e) {
    const t = { ...vP, hemX: 100 };
    const n = EF(e, t, 24);
    const r = `M160 58C163 110 184 164 194 206L194 425.5`;
    const i = CF(e, {
      front: `M160 61C163 110 184 164 200 210C216 164 237 110 240 61`,
      left: 160,
      neckY: 61,
      width: 14,
      tone: -0.03,
      pitch: 4,
    });
    return {
      ...n,
      behind: i.behind,
      panels: TP(
        yP(t, `M200 206C188 166 164 116 160 56`),
        CP(t, { outer: [28, 398], inner: [69, 409], fullness: 2 }),
      ),
      folds: nF,
      trim:
        CN(e, Z(`M112 322Q140 327 166 326L166 394L112 390Z`)) +
        [_N(r), r].map(t => Q(t, e.ink, 16.5, 0.55) + wN(e, t, 15, -0.02, 4)).join(``),
      seams: n.seams + Z(`M112 332Q140 337 166 336`),
      over: TN(
        e,
        [222, 262, 302, 342, 382, 414].map(e => [195, e]),
        4.6,
        e.lightness > 0.5 ? e.tone(-0.5) : cR(e, 0.22, 0.4),
      ),
    };
  },
  hoodie: function (e) {
    const t = { ...vP, neckHalf: 46, neckY: 64, frontY: 118, shoulderY: 85 };
    const n = EF(e, t, 26);
    const r = `M185 112C181 138 187 158 182 188M215 112C220 136 213 154 218 178`;
    const i = e => `<circle cx='${e}' cy='111' r='3.4' fill='#8d8a84' stroke='#00000066'/>`;
    return [
      {
        ...n,
        panels: TP(yP(t), CP(t, { outer: [26, 398], inner: [70, 409], fullness: 4 })),
        folds: [...nF, ...uR],
        trim: CN(
          e,
          `M150 304Q200 299 250 304L280 372Q279 388 264 392L136 392Q121 388 120 372Z`,
          0.02,
        ),
        stitches: `M155 308L126 372M245 308L274 372M152 309Q200 304 248 309` + TF(t, 29),
      },
      {
        panels: [{ path: mI, turn: 4 }],
        trim: gI(e, e.lightness < 0.2 ? -0.5 : -0.38),
        folds: dR,
        stitches: `M197 114C170 98 151 76 155 46M203 114C230 98 249 76 245 46`,
        over:
          Q(r, `#000`, 4, 0.22, `transform='translate(1.5 2)' ${xN}`) +
          Q(r, e.lightness > 0.7 ? e.tone(-0.12) : e.tone(0.55), 3.4, 1, xN) +
          Q(`M182.5 180L181.8 189M217.5 170L218.2 179`, e.tone(-0.4), 4) +
          i(185) +
          i(215),
      },
    ];
  },
  overshirt: function (e) {
    const t = {
      ...vP,
      neckHalf: 37,
      frontY: 88,
      neckY: 53,
      hemX: 92,
      hemY: 420,
      hemMiddleY: 427,
      shoulderX: 108,
    };
    const n = tI(e, { tipY: 120, tipX: 146 });
    const r =
      CN(e, `M190 84L210 84L210 427L190 427Z${Z(`M122 176L170 176L170 228L146 237L122 228Z`)}`) +
      CN(e, Z(`M120 168L172 168L172 186L146 197L120 186Z`), 0.06, 0.65);
    const i = [
      ...TP(yP(t), CP(t, { outer: [25, 398], inner: [69, 409], fullness: 3 })),
      ...EP(n.leaves, r),
    ];
    return {
      behind: n.behind,
      panels: i,
      folds: nF,
      bands: nI(e),
      stitches:
        n.stitches +
        Z(`M123 171L123 184L146 193.5L169 184L169 171M193.5 100L193.5 427`) +
        rI +
        TF(t, 9),
      over: TN(
        e,
        [
          [200, 97],
          ...[138, 187, 236, 285, 334, 383].map(e => [200, e]),
          [146, 188],
          [254, 188],
          [62, 398],
          [338, 398],
        ],
        4.4,
        e.tone(e.lightness < 0.25 ? -0.55 : -0.62),
      ),
    };
  },
  blazer: function (e) {
    const t = {
      ...vP,
      neckHalf: 34,
      neckY: 54,
      shoulderX: 107,
      shoulderY: 78,
      armpitX: 92,
      armpitY: 178,
      hemX: 88,
      hemY: 416,
      hemMiddleY: 430,
    };
    const n = aR(e, {
      cut: t,
      sleeve: CP(t, { outer: [25, 394], inner: [69, 406], fullness: 2 }),
      meetY: 252,
      buttonRows: [268, 318],
      opening: 40,
      flapY: 326,
    });
    return { ...n, over: n.over + oR(e) };
  },
  coat: function (e) {
    const t = {
      ...vP,
      neckHalf: 33,
      neckY: 40,
      shoulderX: 107,
      shoulderY: 63,
      armpitX: 92,
      armpitY: 164,
      hemX: 80,
      hemY: 446,
      hemMiddleY: 453,
    };
    return aR(e, {
      cut: t,
      sleeve: CP(t, { outer: [26, 350], inner: [72, 362], fullness: 3 }),
      meetY: 212,
      buttonRows: [230, 284, 338],
      opening: 0,
      flapY: 300,
    });
  },
  jacket: function (e) {
    if (e.weave === `denim`) {
      return yI(e);
    }
    const t = {
      ...vP,
      neckHalf: 41,
      neckY: 56,
      frontY: 101,
      hemX: 105,
      hemY: 402,
      hemMiddleY: 408,
      armpitX: 93,
    };
    const n = EF(e, t, 28);
    const r = wF(e, t, 18, 0.02);
    return {
      ...r,
      ...n,
      panels: TP(yP(t), CP(t, { outer: [26, 398], inner: [70, 409], fullness: 5 })),
      folds: nF,
      trim: CN(e, Z(`M128 338L160 288L168 293L137 343Z`), 0.05, 0.7) + r.trim,
      seams: n.seams + `M193 104L193 380M207 104L207 380`,
      stitches: Z(`M171 290L140 341`),
      over: eP(e, 200, 93, 408, 114),
    };
  },
  shell: function (e) {
    const t = {
      ...vP,
      neckHalf: 44,
      neckY: 63,
      frontY: 110,
      shoulderX: 107,
      shoulderY: 83,
      hemX: 88,
      hemY: 436,
      hemMiddleY: 443,
    };
    const n = e.lightness < 0.25 ? 0.1 : -0.14;
    const r = e => `<circle cx='${e}' cy='106' r='3' fill='#8d8a84' stroke='#00000066'/>`;
    return [
      {
        panels: TP(yP(t), CP(t, { outer: [24, 400], inner: [71, 412], fullness: 5 })),
        folds: nF,
        trim:
          CN(e, `M190 106L210 106L210 443L190 443Z`, 0.04) +
          CN(e, Z(`M122 352L154 296L163 301L132 357Z`), n, 0.7),
        bands: CN(e, Z(`M42 388L76 395L75 407L41 402Z`), -n * 0.7, 0.7),
        seams: Z(`M22 384Q50 394 78 396M113 130Q156 144 190 142`),
        stitches: TF(t, 12),
        over: eP(e, 200, 112, 442, 136, e.tone(e.lightness < 0.4 ? 0.3 : -0.35)),
      },
      {
        panels: [{ path: mI, turn: !1 }],
        trim: gI(e, e.lightness < 0.2 ? 0.1 : -0.42),
        folds: bI,
        seams: Z(`M196 118C168 102 148 78 152 44`),
        over:
          Q(
            `M168 106C166 122 170 134 168 150M232 106C234 120 229 132 232 146`,
            e.tone(e.lightness < 0.4 ? 0.35 : -0.45),
            2.6,
          ) +
          `<path d='M165 146h6v9h-6zM229 142h6v9h-6z' fill='#24252a'/>` +
          r(168) +
          r(232),
      },
    ];
  },
  gilet: function (e) {
    return [
      {
        panels: [
          {
            path: bN(
              `M200 100C180 96 160 80 156 60Q136 68 120 76C128 110 122 134 104 150${SI.slice(1)
                .map((e, t) => `Q${wI[t][0]} ${e - 24} ${wI[t][1]} ${e}`)
                .join(``)}Q148 431 200 431`,
            ),
          },
        ],
        folds: eL(),
        seams: CI.map(tL).join(``) + Z(`M124 78C132 110 127 136 109 152`),
        over: eP(e, 200, 100, 430),
      },
      {
        panels: [
          {
            path: `M156 68C153 50 155 38 162 31Q200 22 238 31C245 38 247 50 244 68C236 90 218 102 200 104C182 102 164 90 156 68Z`,
          },
        ],
        bands: $(`M165 33Q200 41 235 33Q200 24 165 33Z`, e.ink, 0.75),
        folds: xI,
        seams: `M156 58Q176 74 196 76M244 58Q224 74 204 76`,
        over: eP(e, 200, 38, 103, 46),
      },
    ];
  },
  jeans: function (e) {
    const t = iF(e);
    const n = mF(e, t, 19);
    const r = t.top;
    const i = 200 - t.waistHalf;
    const a = 200 - t.hipHalf;
    const o = aF(t);
    const s = e.lightness < 0.14;
    const c = s ? `#8d7a62` : `#c88c4e`;
    const l = t.crotch;
    const u = `M${i + 14} ${r + 23}C${i + 16} ${r + 48} ${i + 34} ${r + 56} ${i + 58} ${r + 52}`;
    const d = `${u}L${i + 62} ${r + 24}L${i + 14} ${r + 23}Z`;
    const f = Z(`M${a + 44} ${l - 20}C${o + 2} 220 ${o - 2} 270 ${o} 340`);
    return [
      {
        behind: n.behind + EN(200, r - 4, 22, 9),
        panels: cF(t),
        thread: c,
        trim: tP(e, `b`, f, e.glow, 34, s ? 0.1 : 0.26) + CN(e, Z(d), -0.08, 0.4),
        folds: [...pF(t), ...mR(t)],
        seams:
          `M200 ${r + 26}L200 ${l}` +
          Z(`${u}L${i + 62} ${r + 26}`) +
          `M${352 - i} ${r + 38}L${376 - i} ${r + 35}`,
        stitches:
          Z(vN(u, 1.5, 3.5) + vN(u, 1, 6)) +
          vF(r + 27, 80) +
          vN(vF(r + 27, 84), 3, 0) +
          `M203 ${r + 27}L203 ${l - 2}` +
          _F(t, 9),
        over: hR([i + 15, i + 57, 343 - i, 385 - i], r),
      },
      {
        flush: !0,
        panels: [{ path: n.outline, tone: 0.03 }],
        thread: c,
        stitches: vN(n.lowerEdge, 0, -2.5) + vN(n.lowerEdge, 0, -16),
        over: gF(e, t, 19, hF(t)) + TN(e, [[200, r + 17.5]], 5, fR),
      },
    ];
  },
  chinos: function (e) {
    const t = iF(e);
    const n = mF(e, t, 18);
    const r = `M${200 - t.waistHalf + 28} ${t.top + 24}L${210 - t.hipHalf} ${t.top + 84}`;
    return [
      {
        behind: n.behind + EN(200, t.top - 4, 22, 9),
        panels: cF(t),
        folds: pF(t),
        seams: `M200 ${t.top + 26}L200 ${t.crotch}` + Z(r),
        stitches: Z(vN(r, 4, 1.5)) + vF(t.top + 27, 80) + _F(t, 11),
      },
      {
        flush: !0,
        panels: [{ path: n.outline, tone: 0.03 }],
        over: gF(e, t, 18, hF(t)) + TN(e, [[200, t.top + 17]], 4.4, pR(e)),
      },
    ];
  },
  trousers: function (e) {
    const t = { ...iF(e), crotch: iF(e).crotch + 4 };
    const n = mF(e, t, 20);
    const r = 200 - t.waistHalf;
    const i = aF(t);
    const a = (r + 200) / 2;
    const o = `M${a + 2} ${t.top + 30}C${i + 10} ${t.crotch} ${i + 3} 290 ${i} ${t.hem + 3}`;
    const s = `M${r + 24} ${t.top + 26}L${210 - t.hipHalf} ${t.top + 92}`;
    return [
      {
        behind: n.behind + EN(200, t.top - 4, 24, 9),
        panels: cF(t),
        folds: [
          ...uF(t),
          [a + 8, t.top + 40, i + 16, t.crotch, i + 8, t.hem, 15],
          [392 - a, t.top + 40, 384 - i, t.crotch, 392 - i, t.hem, 15],
        ],
        bands: Q(Z(vN(o, -1.4, 0)), e.glow, 1.8, e.highlight * 1.1) + Q(Z(o), e.ink, 1.4, e.shadow),
        seams:
          `M200 ${t.top + 28}L200 ${t.crotch}` +
          Z(s + `M${r + 48} ${t.top + 27}L${r + 46} ${t.top + 58}`),
      },
      {
        flush: !0,
        panels: [{ path: n.outline, tone: 0.03 }],
        over:
          gF(e, t, 20, [r + 12, 388 - r]) +
          Q(`M214 ${t.top + 8}L214 ${t.top + 27}`, e.ink, 1.2, 0.55) +
          `<path d='M203 ${t.top + 16}h7v4h-7z' fill='#a9a69d' stroke='#00000066' stroke-width='.7'/>`,
      },
    ];
  },
  sweats: function (e) {
    const t = iF(e);
    const n = { ...t, outer: t.outer + 5, inner: t.inner - 6 };
    const r = xF(e, n, 24, yF(e, n.top + 21));
    const i = 200 - n.waistHalf;
    const a = `M${n.outer - 7} ${n.hem - 12}Q${aF(n)} ${n.hem - 3} ${n.inner + 7} ${n.hem - 11}`;
    const o = `M${i + 18} ${n.top + 32}C${i + 14} ${n.top + 56} ${216 - n.hipHalf} ${n.top + 84} ${204 - n.hipHalf} ${n.top + 96}`;
    return [
      {
        behind: r.behind,
        panels: cF(n),
        bands: wN(e, Z(a), 25),
        seams: `M200 ${n.top + 33}L200 ${n.crotch}` + Z(o + vN(a, 0, -12)),
        stitches: Z(vN(o, 4.5, 1)),
        folds: [...pF(n), ...SF(n, 26)],
      },
      r.layer,
    ];
  },
  leggings: function (e) {
    const t = {
      waistHalf: 62,
      top: 38,
      hipHalf: 82,
      crotch: 164,
      outer: 143,
      inner: 181,
      hem: 448,
    };
    const n = mF(e, t, 40, 6);
    return [
      {
        behind: n.behind,
        panels: cF(t, 6),
        seams: `M200 ${t.top + 46}L200 ${t.crotch}`,
        stitches: Z(`M129 112C126 190 147 300 156 452`) + _F(t, 8),
        folds: [...uF(t), ...gR],
      },
      {
        flush: !0,
        panels: [{ path: n.outline, tone: 0.02 }],
        stitches: vN(n.lowerEdge, 0, -3) + vN(n.lowerEdge, 0, -5.5),
      },
    ];
  },
  shorts: function (e) {
    const t = vR.includes(e.weave);
    const n = {
      waistHalf: 86,
      top: 98,
      hipHalf: 107,
      crotch: 236,
      outer: 80,
      inner: 190,
      hem: 340,
    };
    const r = 200 - n.waistHalf;
    const i = mF(e, n, 20);
    const a = `M${r + 24} ${n.top + 30}L${209 - n.hipHalf} ${n.top + 96}`;
    return [
      {
        behind: i.behind + (t ? EN(200, n.top - 4, 22, 9) : ``),
        panels: cF(n),
        folds: [..._R, ...(t ? [] : SF(n, 28))],
        seams: `M200 ${n.top + 28}L200 ${n.crotch}` + Z(a),
        stitches: Z(vN(a, 4, 1.5)) + _F(n, 10) + (t ? vF(n.top + 29, 84) : ``),
      },
      t
        ? (function (e, t, n) {
            const r = e.weave === `denim` ? fR : pR(e);
            const i = [212 - t.waistHalf, 164, 236, 188 + t.waistHalf];
            return {
              flush: !0,
              panels: [{ path: n, tone: 0.03 }],
              over: gF(e, t, 20, i) + TN(e, [[200, t.top + 18]], 4.6, r),
            };
          })(e, n, i.outline)
        : xF(e, n, 26, yF(e, n.top + 21)).layer,
    ];
  },
  skirt: function (e) {
    const t = e.art.cut === `slim`;
    const n = sI(e, { slim: 108, straight: 78, wide: 54 });
    const r = mF(e, { waistHalf: 66, top: 66 }, 18);
    const i = t ? 0 : 7;
    const a = e =>
      `M${n} ${412 - e}Q${n + 26} ${420 + i - e} ${n + 48} ${422 - e}Q${n + 74} ${416 + i * 2 - e} 200 ${428 - e}`;
    return [
      {
        behind: r.behind + EN(200, 62, 22, 9),
        panels: [
          {
            path: bN(
              `M200 74Q167 74 134 66C126 106 112 136 108 172C${n + 20} 256 ${n + 8} 346 ${a(0).slice(1)}`,
            ),
            middle: 200,
          },
        ],
        seams: `M263 92L269 146`,
        stitches: Z(a(12)),
        folds: t ? oI : iI(94, 416, n, aI),
      },
      { flush: !0, panels: [{ path: r.outline, tone: 0.03 }] },
    ];
  },
  dress: function (e) {
    const t = sI(e, { slim: 114, straight: 82, wide: 64 });
    const n = e =>
      `M${t} ${434 - e}Q${t + 26} ${446 - e} ${t + 50} ${442 - e}Q${t + 78} ${450 - e} 200 ${448 - e}`;
    const r = `M123 48C104 56 84 80 68 118Q86 134 108 140Q113 135 117 128C127 100 127 78 123 48Z`;
    const i = bN(
      `M200 100C190 82 170 60 163 36Q142 40 122 48C127 80 128 100 116 128C120 154 129 170 134 188C122 224 ${t + 14} 344 ${n(0).slice(1)}`,
    );
    return {
      ...CF(e, {
        front: `M163 38C170 60 190 82 200 100C210 82 230 60 237 38`,
        left: 163,
        neckY: 38,
        width: 7,
        tone: 0.02,
        pitch: 2.8,
      }),
      panels: [
        { path: i, middle: 200 },
        { path: r, turn: 26 },
        { path: _N(r), turn: -26 },
      ],
      seams: `M132 188Q200 200 268 188` + Z(`M150 190L152 152`),
      stitches: Z(`M68 111Q88 127 112 133` + n(8)),
      folds: [...iI(200, 436, t, aI), ...cI],
    };
  },
  jumpsuit: function (e) {
    const t = {
      waistHalf: 72,
      top: 192,
      hipHalf: 83,
      crotch: 262,
      outer: e.art.cut === `slim` ? 130 : 108,
      inner: 185,
      hem: 448,
    };
    const n = wP(fI, { outer: [74, 116], inner: [108, 138] });
    const r = tI(e, { top: 24, neckHalf: 22, tipY: 80, tipX: 158, meetY: 66 });
    const i = `M136 214L123 252`;
    const a = CN(
      e,
      `M193 64L207 64L207 208L193 208Z${Z(`M142 100L176 100L176 128L159 134L142 128Z`)}`,
    );
    const o = [
      ...TP(yP(fI), n, 24),
      ...EP(r.leaves, a),
      { path: `M126 188Q200 199 274 188L275 207Q200 218 125 207Z`, turn: 90, tone: 0.06, flat: !0 },
    ];
    return [
      {
        panels: cF(t, 6),
        seams: `M200 214L200 262` + Z(i),
        stitches: Z(vN(i, 4, 1)) + _F(t, 9),
        folds: [...lI, ...SF({ ...t, top: 186 }, 24).slice(2, 4)],
      },
      {
        behind: r.behind,
        panels: o,
        folds: uI,
        seams: Z(`M78 108Q94 122 113 130`),
        stitches: r.stitches + Z(`M142 107L176 107`),
        over: dI(e) + TN(e, pI, 3, e.tone(e.lightness < 0.25 ? 0.3 : -0.5)),
      },
    ];
  },
  sneaker: function (e) {
    const t = lN(e.art.sole, `#f3f1ec`);
    const n = lN(e.art.accent, e.tone(e.lightness < 0.3 ? 0.16 : -0.14));
    const r = lN(e.art.lace, e.lightness < 0.3 ? `#ece9e2` : `#fbfaf7`);
    return {
      twin: !0,
      ground: lL(),
      behind: $(lL(), t, 1, `stroke='#00000066'`) + Q(lL(0.94, 0.972, 1), `#000`, 1, 0.16),
      panels: [{ path: lL(0.86, 0.935, 2) }],
      trim: gL(e, n),
      folds: uL,
      seams: `M60 180C78 160 92 142 118 142C146 142 158 156 174 182`,
      stitches: `M92 172C98 160 106 156 118 156C130 156 139 160 143 172M64 184C82 163 94 146 118 146C143 146 155 160 170 185`,
      over: fL(e) + hL(r) + nP(e, `M78 128C86 104 100 92 116 88`, 7, 1.2),
    };
  },
  boot: function (e) {
    const t = e => vN(e, 78, 24);
    const n = `M26 222L268 220C275 226 275 234 268 239L116 240L112 254L30 254C24 246 22 234 26 222Z`;
    return {
      again: [-66, 176],
      ground: t(n),
      behind:
        $(t(n), lN(e.art.sole, `#211d1a`), 1, `stroke='#00000080'`) +
        Q(t(`M28 227L270 225`), `#fff`, 1.2, 0.18) +
        $(t(`M38 44C34 20 40 8 47 11Q52 14 56 44Z`), e.tone(-0.12), 1, SN(e, 0.8)),
      panels: [
        {
          path: t(
            `M36 36C62 27 98 27 124 36C122 76 124 104 138 124C160 144 210 146 244 172C264 188 272 204 270 222L27 224C22 200 33 162 35 122C38 90 38 62 36 36Z`,
          ),
        },
      ],
      trim:
        $(t(`M39 36C62 43 98 43 121 36C98 29 62 29 39 36Z`), e.tone(-0.62)) +
        $(
          t(`M68 40L104 40C104 80 106 112 114 134Q96 146 80 136C70 108 68 74 68 40Z`),
          e.tone(e.lightness < 0.2 ? -0.35 : -0.45),
          1,
          SN(e, 0.8),
        ) +
        Q(t(hP), e.lightness < 0.2 ? `#fff` : `#000`, 1.8, e.lightness < 0.2 ? 0.14 : 0.35),
      seams: t(`M96 142C92 170 91 198 93 226`),
      stitches: t(`M64 38C64 76 66 110 77 140Q96 151 118 137C109 112 108 80 108 38`),
      folds: mP,
      shine:
        nP(e, t(`M176 154C212 162 242 178 256 202`), 6, 1.7) +
        nP(e, t(`M47 56C48 112 38 166 36 206`), 4.5, 1.1),
    };
  },
  loafer: function (e) {
    const t = `M76 188C74 146 88 113 118 112C148 113 160 146 157 188`;
    return {
      twin: !0,
      ground: lL(0.95, 0.985),
      behind: $(lL(0.95, 0.985), lN(e.art.sole, `#1c1917`), 1, `stroke='#00000080'`),
      panels: [{ path: lL(0.9, 0.955, 1) }],
      trim: vL(e),
      folds: _L,
      seams: t,
      stitches: `M80 188C78 150 91 118 118 117C145 118 156 150 152 188M66 201Q116 178 168 201M67 226Q116 203 167 226`,
      over:
        Q(vN(t, 0, -1.6), `#fff`, 1.4, e.highlight * 0.6) +
        nP(e, `M74 130C82 106 98 92 116 88`, 6, 1.8) +
        nP(e, `M100 136Q116 127 132 136`, 8, 1.1) +
        nP(e, `M72 280C73 310 74 340 76 366`, 3.5, 1.2),
    };
  },
  sandal: function (e) {
    const t = (e, t) =>
      `M${50 + t} ${e + 16}Q116 ${e - 26} ${183 - t} ${e + 10}Q${185 - t} ${e + 30} ${182 - t} ${e + 50}Q116 ${e + 14} ${52 + t} ${e + 56}Q${48 + t} ${e + 36} ${50 + t} ${e + 16}Z`;
    const n = (e, t) =>
      `<path d='M${e} ${t}h15v19h-15z' fill='none' stroke='#8f8468' stroke-width='4.2'/><path d='M${e} ${t}h15v19h-15zM${e + 1} ${t + 9.5}h17' fill='none' stroke='#cfc4a4' stroke-width='2.6'/>`;
    return [
      {
        twin: !0,
        panels: [
          { path: lL(), fill: `#7d6040`, turn: !1, flat: !0 },
          { path: lL(0.93, 0.965), fill: `#b79468`, turn: !1 },
        ],
        trim:
          Q(`M66 236C70 300 70 360 84 392M88 112C104 100 128 98 144 112`, `#6d5030`, 7, 0.18, xN) +
          Q(`M84 124Q116 104 150 124`, `#6d5030`, 6, 0.16, xN) +
          Q(
            `M66 146Q116 114 168 140M72 218Q116 188 160 208M72 270Q116 240 160 260`,
            `#000`,
            9,
            0.14,
            xN,
          ),
        folds: yL,
      },
      {
        twin: !0,
        panels: [{ path: t(142, 0) }, { path: t(214, 7) }],
        folds: bL,
        stitches: `M52 155Q116 121 181 148M53 193Q116 155 181 187M60 227Q116 194 175 220M60 265Q116 228 174 259`,
        over:
          n(60, 158) +
          n(66, 230) +
          `<path d='${xL}' stroke='#00000099' stroke-width='3.4' stroke-linecap='round'/><path d='M102 352h28v14h-28z' fill='none' stroke='#6d503099' stroke-width='1.2'/>`,
      },
    ];
  },
  heel: function (e) {
    const t = e => vN(e, 58, 40);
    const n = lN(e.art.sole, dN(e.colour, -0.55));
    const r = `M29 106C33 146 42 186 46 212L54 212C56 180 66 152 101 134L108 112Z`;
    const i = `M94 124C128 140 160 180 204 204C238 215 290 215 322 207L322 212C290 220 238 220 202 210C156 188 128 150 94 132Z`;
    return {
      again: [-46, 186],
      ground: t(r) + t(i),
      behind:
        $(t(r), e.tone(-0.1), 1, SN(e, 0.8)) +
        Q(t(`M38 122C41 150 46 186 50 210`), `#fff`, 3, e.highlight * 0.8) +
        $(t(`M45 209L56 209L55 215L46 215Z`), `#1c1917`) +
        $(t(i), n) +
        $(
          t(`M42 46C60 48 88 62 122 80C162 100 206 114 232 134L200 150L60 90Z`),
          e.tone(-0.45),
          1,
          SN(e, 0.8),
        ) +
        $(t(`M50 54C70 60 96 74 124 88C160 106 196 118 218 132L190 140L70 90Z`), `#c9a27c`),
      panels: [
        {
          path: t(
            `M42 46C36 44 32 48 31 56C28 76 24 94 29 114C46 126 70 122 96 126C130 140 160 180 204 204C238 214 290 214 320 208C327 205 322 197 310 188C284 168 256 150 232 134C200 134 164 128 130 108C98 90 74 60 42 46Z`,
          ),
        },
      ],
      folds: gP,
      stitches: t(`M43 51C74 66 98 95 129 113C164 133 198 139 230 139`),
      shine:
        nP(e, t(`M240 152C268 166 292 182 308 198`), 5, 1.8) +
        nP(e, t(`M39 62C38 80 36 94 40 108`), 4, 1.2),
    };
  },
  beanie: function (e) {
    return [
      {
        panels: [{ path: `M94 292C88 170 130 92 200 92C270 92 312 170 306 292Z`, turn: !1 }],
        bands: [`rib`, `jersey`, `knit`].includes(e.weave)
          ? Q(aP, e.ink, 4.6, e.shadow * 0.7) + Q(vN(aP, -3.6, 0), `#fff`, 3.2, e.highlight * 0.36)
          : ``,
        folds: rP,
      },
      {
        panels: [
          {
            path: `M84 276Q200 254 316 276C322 280 326 320 321 362Q200 386 79 362C74 320 78 280 84 276Z`,
            turn: !1,
          },
        ],
        bands: wN(e, `M66 320Q200 311 334 320`, 116, 0.03, 8.8),
        folds: iP,
      },
    ];
  },
  cap: function (e) {
    const t = (e, t, n) => `M${200 - t} ${e}Q200 ${e - n} ${200 + t} ${e}`;
    return [
      {
        panels: [
          { path: `M88 280C78 176 124 100 200 100C276 100 322 176 312 280Q200 236 88 280Z` },
        ],
        seams: `M200 102L200 246M196 101C146 122 124 182 122 262M204 101C254 122 276 182 278 262`,
        stitches: `M194 102L194 246M206 102L206 246`,
        folds: oP,
        over: `<ellipse cx='200' cy='100' rx='9' ry='4.5' fill='${e.tone(0.06)}' ${SN(e, 0.7)}/><path d='M158 154h.1M242 154h.1M126 204h.1M274 204h.1' stroke='${e.tone(0.14)}' stroke-width='8' stroke-linecap='round'/><path d='M158 154h.1M242 154h.1M126 204h.1M274 204h.1' stroke='${e.tone(-0.6)}' stroke-width='4.6' stroke-linecap='round'/>`,
      },
      {
        panels: [
          {
            path: `M84 272Q200 218 316 272C342 300 342 330 326 346Q200 302 74 346C58 330 58 300 84 272Z`,
          },
        ],
        stitches: [282, 294, 306, 318, 330].map((e, n) => t(e, 150, 58 - n * 3)).join(``),
        folds: sP,
      },
    ];
  },
  scarf: function (e) {
    const t = t =>
      Q(vN(t, 2, 4), `#000`, 5, 0.16) +
      Q(t, e.tone(-0.3), 5.6, 1, xN) +
      Q(t, e.tone(0.05), 3.6, 1, xN) +
      (e.art.color2 ? Q(t, e.secondColour, 3.6, 0.35, xN) : ``);
    return [
      {
        behind: t(uP(e, 196, 296, 398, 34)),
        panels: [
          {
            path: `M170 58Q236 42 282 54Q292 60 291 76C297 180 290 290 298 400Q246 408 194 402C188 290 186 170 170 58Z`,
            turn: 2,
            middle: 240,
          },
        ],
        folds: cP,
      },
      {
        behind: t(uP(e, 110, 224, 379, 36)),
        panels: [
          {
            path: `M103 76Q104 60 116 56Q170 42 214 50Q226 52 227 66C234 170 222 280 226 380Q166 390 108 382C112 270 98 170 103 76Z`,
            turn: -1,
            middle: 166,
          },
        ],
        stitches: `M106 375Q166 383 230 373`,
        folds: lP,
      },
    ];
  },
  gloves: function (e) {
    const t = ![`leather`, `satin`].includes(e.weave);
    return {
      twin: !0,
      panels: [
        {
          path: `M56 420C57 384 56 352 52 324C44 292 38 262 36 236C34 202 30 180 27 160C26 142 47 138 52 154C56 174 60 192 64 210C63 174 60 144 59 120C59 100 84 98 86 118C88 142 89 170 90 204C91 164 91 132 92 104C93 84 117 84 118 104C118 132 118 168 117 206C120 174 124 146 128 124C131 106 153 109 152 128C150 158 147 200 145 238C151 226 160 210 170 202C184 193 197 206 188 221C173 245 161 284 142 314C135 334 131 380 131 420Q94 428 56 420Z`,
        },
      ],
      bands: t ? wN(e, `M50 392Q94 401 138 392`, 60) : ``,
      seams:
        `M64 210Q68 220 66 230M90 204Q91 216 90 226M117 206Q115 218 116 228` +
        (t ? `M46 362Q94 371 142 362` : ``),
      stitches: t ? `` : `M50 408Q94 416 138 408M72 244L76 300M91 240L92 300M111 244L108 300`,
      folds: dP,
      shine:
        e.weave === `leather`
          ? nP(e, `M50 240C54 280 62 310 66 340M74 124L78 190M104 110L105 180`, 4, 1.2)
          : ``,
    };
  },
  belt: function (e) {
    const t = `M169 306h60q5 0 5 5v52q0 5 -5 5h-60q-5 0 -5 -5v-52q0 -5 5 -5z`;
    return {
      ground: `M46 232C50 106 350 106 354 232L354 262C346 150 54 150 46 262Z`,
      behind:
        $(
          `M46 232C50 106 350 106 354 232L354 262C346 150 54 150 46 262Z`,
          e.tone(e.lightness < 0.2 ? 0.12 : -0.36),
          1,
          SN(e, 0.8),
        ) + Q(`M52 222C70 118 330 118 348 222`, `#000`, 6, 0.16),
      panels: [
        {
          path: `M46 230C46 342 354 342 354 230C357 240 357 260 354 274C350 386 50 386 46 274C43 260 43 240 46 230Z`,
        },
      ],
      trim: CN(e, `M262 310Q258 332 262 356L250 358Q246 334 250 312Z`, -0.1, 0.9),
      folds: fP,
      stitches: `M46 240C54 348 346 348 354 240M46 268C56 372 344 372 354 268`,
      shine: nP(e, `M62 276C82 318 120 334 160 342`, 8, 1.3),
      over:
        `<g fill='none'><path d='${t}M167 337h64' stroke='#00000059' stroke-width='9' transform='translate(1.5 3)'/><path d='${t}M167 337h64' stroke='#8f8976' stroke-width='8.5'/><path d='${t}M167 336h64' stroke='#c9c2ae' stroke-width='5.5'/></g><path d='M168 305h62' stroke='#ffffffcc' stroke-width='1.6'/>` +
        [
          [280, 330],
          [298, 322],
          [315, 311],
        ]
          .map(([e, t]) => `<ellipse cx='${e}' cy='${t}' rx='2.6' ry='3.2' fill='#000000b2'/>`)
          .join(``),
    };
  },
  bag: function (e) {
    const t = `M138 196C136 60 264 60 262 196`;
    const n = (t, n) =>
      Q(t, e.ink, 12.5, 0.7) +
      Q(t, e.tone(n), 11) +
      Q(vN(t, -1.5, -1.5), `#fff`, 2.5, e.highlight * 0.5);
    return {
      behind:
        tP(e, `s`, vN(t, 5, 2), `#000`, 11, 0.3) +
        n(vN(t, 0, -13), -0.22) +
        $(`M82 190Q200 168 318 190L318 200L82 200Z`, e.tone(-0.5), 1, SN(e)),
      panels: [
        {
          path: `M80 190Q78 184 86 184Q200 178 314 184Q322 184 320 190C327 262 334 338 338 412Q338 428 324 428L76 428Q62 428 62 412C66 338 73 262 80 190Z`,
        },
      ],
      seams: `M60 356Q200 364 340 356M60 212Q200 204 340 212`,
      stitches: `M60 361Q200 369 340 361M60 191Q200 184 340 191M60 208Q200 200 340 208`,
      folds: pP,
      over:
        CN(e, Z(`M122 188L154 186L154 238L122 238Z`), 0.04, 0.7) +
        n(t, 0.04) +
        Q(
          Z(`M126 198L126 234L150 234L150 197`),
          e.lightness < 0.3 ? e.tone(0.4) : e.ink,
          1.1,
          0.5,
          `stroke-dasharray='3 2'`,
        ) +
        `<path d='M138 202h.1M138 226h.1M262 202h.1M262 226h.1' stroke='#6f6650' stroke-width='8' stroke-linecap='round'/><path d='M138 201.5h.1M138 225.5h.1M262 201.5h.1M262 225.5h.1' stroke='#cdbf98' stroke-width='6' stroke-linecap='round'/>`,
    };
  },
  sleepwear: function (e) {
    const t = e.lightness > 0.55 ? e.tone(-0.5) : e.tone(0.75);
    const n = `M170 27C162 27 158 33 155 40C148 54 142 66 139 80L158 88L149 99C162 122 182 140 199.5 152C190 120 177 78 170 27Z`;
    const r = [
      { path: n, turn: 12, tone: 0.04, flat: !0 },
      { path: _N(n), turn: -12, tone: 0.04, flat: !0 },
    ];
    const i = CN(e, `M193.5 146L206.5 146L206.5 342L193.5 342ZM232 168L274 168L274 210L232 210Z`);
    const a = [
      ...TP(
        yP(oL, `M200 150C188 116 176 76 166 40`),
        CP(oL, { outer: [33, 314], inner: [71, 324] }),
      ),
      ...EP(r, i),
    ];
    return [
      { panels: cF(aL, 0), folds: nL, bands: Q(_F(aL, 13), t, 1.8) },
      {
        behind: iL(e),
        panels: a,
        folds: rL,
        over:
          Q(
            Z(
              `M155 40C148 54 142 66 139 80L158 88L149 99C162 122 182 140 199.5 152M33 300Q52 308 72 311`,
            ) + `M232 177L274 177M206.5 150L206.5 341`,
            t,
            1.8,
            1,
            xN,
          ) + TN(e, sL, 3.8, e.lightness > 0.4 ? `#f3efe6` : e.tone(0.5)),
      },
    ];
  },
  swimwear: function (e) {
    if (e.art.cut === `slim`) {
      return {
        behind: $(`M148 60C166 110 234 110 252 60L262 176L138 176Z`, e.tone(-0.4), 1, SN(e)),
        panels: [
          {
            path: bN(
              `M200 164C174 160 154 124 149 60Q140 57 132 60C132 106 126 132 110 158C116 196 128 222 126 248C122 282 108 306 98 326C134 336 168 366 184 404Q192 410 200 410`,
            ),
            middle: 200,
          },
        ],
        stitches: Z(
          `M145 60C150 134 174 164 200 169M136 60C136 110 130 136 115 160M100 330C138 340 172 370 188 408`,
        ),
        folds: CL,
      };
    }
    const t = {
      waistHalf: 84,
      top: 118,
      hipHalf: 102,
      crotch: 244,
      outer: 84,
      inner: 190,
      hem: 326,
    };
    const n = xF(
      e,
      t,
      24,
      yF(e, t.top + 20, 52, `#f3f0e8`) +
        `<path d='M183 ${t.top + 66}h4.5v8h-4.5zM212 ${t.top + 60}h4.5v8h-4.5z' fill='#b4b2ab' stroke='#00000066' stroke-width='.7'/>`,
    );
    const r = `M${200 - t.waistHalf + 22} ${t.top + 28}L${209 - t.hipHalf} ${t.top + 86}`;
    return [
      {
        behind: n.behind,
        panels: cF(t),
        seams: `M200 ${t.top + 33}L200 ${t.crotch}` + Z(r),
        stitches: Z(vN(r, 4, 1.5) + `M${t.outer + 12} 296L${t.outer + 8} 326`) + _F(t, 9),
        folds: [...SL, ...SF(t, 26)],
      },
      n.layer,
    ];
  },
};
function bR(e) {
  let t = e;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let e = Math.imul(t ^ (t >>> 15), 1 | t);
    return (((e = (e + Math.imul(e ^ (e >>> 7), 61 | e)) ^ e) ^ (e >>> 14)) >>> 0) / 4294967296;
  };
}
function xR(e) {
  let t = 0x811c9dc5;
  for (let n = 0; n < e.length; n++) {
    t = Math.imul(t ^ e.charCodeAt(n), 16777619);
  }
  return t >>> 0;
}
var SR = [
  [/swim|bikini/, `swimwear`],
  [/pyjama|pajama|sleep|night/, `sleepwear`],
  [/boot(?!.?(cut|leg))/, `boot`],
  [/heel|pump|stiletto/, `heel`],
  [/sandal|slide|flip/, `sandal`],
  [/loafer|derby|brogue|mocc|oxford shoe/, `loafer`],
  [/shoe|trainer|sneak/, `sneaker`],
  [/polo/, `polo`],
  [/cardi/, `cardigan`],
  [/hood|sweatshirt/, `hoodie`],
  [/turtle|roll/, `roll`],
  [/jumper|sweater|knit|pullover/, `knit`],
  [/t-?shirt|\btop\b/, `tee`],
  [/blouse|shirt/, `shirt`],
  [/vest|gilet|waistcoat|warmer/, `gilet`],
  [/rain|anorak|parka|shell/, `shell`],
  [/\bsuit|blazer/, `blazer`],
  [/coat|trench/, `coat`],
  [/jacket|bomber/, `jacket`],
  [/jean|denim/, `jeans`],
  [/jogger|sweat|track/, `sweats`],
  [/legging|tight/, `leggings`],
  [/short/, `shorts`],
  [/chino/, `chinos`],
  [/trouser|pant|slack/, `trousers`],
  [/skirt/, `skirt`],
  [/dress|gown/, `dress`],
  [/overall|playsuit|dungaree/, `jumpsuit`],
  [/glove|mitten/, `gloves`],
  [/scar[fv]|shawl/, `scarf`],
  [/belt/, `belt`],
  [/beanie/, `beanie`],
  [/hat|cap/, `cap`],
  [/bag|pack|tote/, `bag`],
];
var CR = (e, t, n, r, i, a) => `<path d='M${e} ${t}h${n}v${r}h${-n}z' fill='${pN(i, a)}'/>`;
function wR({
  size: e,
  gap: t,
  colour: n,
  width: r,
  opacity: i,
  dashes: a,
  isDown: o,
  from: s = 0,
}) {
  const [c, l] = o ? [`v`, `h`] : [`h`, `v`];
  const u = Math.floor((e - s) / t);
  return Q(
    `M${o ? `${s} 0` : `0 ${s}`}` + hN(u, n => `${c}${n % 2 ? -e : e}${l}${t}`),
    n,
    r,
    i,
    `stroke-dasharray='${a}'`,
  );
}
var TR = new Set([
  `shirt`,
  `blazer`,
  `trousers`,
  `chinos`,
  `sleepwear`,
  `shorts`,
  `jeans`,
  `jumpsuit`,
]);
var ER = {
  jeans: 270,
  chinos: 270,
  trousers: 270,
  sweats: 270,
  leggings: 270,
  shorts: 160,
  swimwear: 190,
  scarf: 240,
  beanie: 200,
  sneaker: 200,
  loafer: 200,
  boot: 300,
  belt: 250,
  bag: 300,
  cap: 200,
  skirt: 220,
  gloves: 240,
};
var ez = {
  jersey: ({ shadow: e, ink: t }) => ({ width: 3, height: 3, markup: CR(0, 0, 1, 3, t, e * 0.1) }),
  rib: ({ highlight: e, shadow: t, ink: n }) => ({
    width: 6.5,
    height: 13,
    markup: CR(0, 0, 2.2, 13, n, t * 0.45) + CR(3.5, 0, 1.8, 13, `#fff`, e * 0.45),
  }),
  cable: function ({ ink: e, shadow: t, highlight: n, tone: r }) {
    const i = i =>
      Q(i, e, 11, t * 0.8) + Q(i, r(0.07), 8.6) + Q(vN(i, -1.6, 0), `#fff`, 2.4, n * 0.55);
    const a = n => CR(n, 0, 4, 30, r(0.07), 1) + CR(n + 4, 0, 1.6, 30, e, t * 0.45);
    return {
      width: 42,
      height: 30,
      middle: 14,
      markup:
        CR(0, 0, 42, 30, e, t * 0.16) +
        i(`M20 0C20 12 8 18 8 30`) +
        i(`M8 0C8 12 20 18 20 30`) +
        a(29) +
        a(35.5),
    };
  },
  waffle: ({ highlight: e, shadow: t, ink: n }) => ({
    width: 10,
    height: 10,
    markup:
      CR(2, 2, 7, 7, n, t * 0.28) +
      Q(`M2 9L2 2L9 2`, n, 1.3, t * 0.5) +
      Q(`M0 9.6L9.6 9.6L9.6 0`, `#fff`, 1.4, e * 0.55),
  }),
  cord: ({ highlight: e, shadow: t, ink: n }) => ({
    width: 6,
    height: 12,
    markup: CR(0, 0, 1.5, 12, n, t * 0.62) + CR(2.6, 0, 2, 12, `#fff`, e * 0.5),
  }),
  twill: ({ highlight: e, shadow: t, ink: n }) => ({
    width: 4,
    height: 4,
    markup:
      Q(`M-1 5L5 -1M-1 1L1 -1M3 5L5 3`, n, 1, t * 0.2) +
      Q(`M1 5L5 1M-1 3L3 -1`, `#fff`, 0.8, e * 0.2),
  }),
  denim: function ({ highlight: e, shadow: t, ink: n }) {
    const r = hN(27, e =>
      e < 14 ? `M0 ${e * 4 + 4}L${e * 4 + 4} 0` : `M${e * 4 - 52} 56L56 ${e * 4 - 52}`,
    );
    const i = { colour: `#fff`, width: 0.8, opacity: e * 0.55 };
    const a = { colour: n, width: 0.9, opacity: t * 0.42 };
    return {
      width: 56,
      height: 56,
      markup:
        Q(r, n, 1.1, t * 0.3) +
        wR({ size: 56, gap: 3.5, ...i, dashes: `3 21 4.5 13 2 30 5 17`, isDown: !0 }) +
        wR({ size: 56, gap: 4.3, ...a, dashes: `4 16 2 25 6 19 3 33`, isDown: !0 }),
    };
  },
  oxford: ({ highlight: e, shadow: t, ink: n }) => ({
    width: 4,
    height: 4,
    markup:
      CR(0, 0, 2, 2, n, t * 0.15) + CR(2, 2, 2, 2, n, t * 0.15) + CR(0, 2, 2, 2, `#fff`, e * 0.25),
  }),
  knit: ({ highlight: e, shadow: t, ink: n }) => ({
    width: 7,
    height: 5.5,
    markup:
      CR(6.4, 0, 0.6, 5.5, n, t * 0.3) +
      CR(0, 0, 0.6, 5.5, n, t * 0.3) +
      Q(`M1 0L3.5 3.6L6 0`, `#fff`, 1.4, e * 0.42) +
      Q(`M1 2.6L3.5 6.2L6 2.6M1 -2.9L3.5 .7L6 -2.9`, n, 1, t * 0.34),
  }),
  melange: function ({ highlight: e, shadow: t, ink: n }) {
    const r = { size: 58, gap: 2.3, width: 0.9, isDown: !0 };
    const i = { colour: n, opacity: t * 0.5, dashes: `1.6 5.3 .9 8.1 2.2 4.7 1.3 11.9` };
    const a = {
      colour: `#fff`,
      opacity: e * 0.6,
      dashes: `1.2 7.7 2.1 5.9 .8 10.3 1.7 4.1`,
      from: 1.1,
    };
    return { width: 58, height: 58, markup: wR({ ...r, ...i }) + wR({ ...r, ...a }) };
  },
  fleece: function ({ highlight: e, shadow: t, ink: n }) {
    const r = e =>
      hN(
        8,
        t => `M${(t % 2) * -3} ${X(e + t * 5.25)}q2 -4 4 0t4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0`,
      );
    return {
      width: 40,
      height: 42,
      markup:
        Q(r(2.6), n, 2, t * 0.4, `stroke-dasharray='5 2 8 3 3 2.5'`) +
        Q(r(1), `#fff`, 2, e * 0.6, `stroke-dasharray='4 3 7 2 6 3.5'`),
    };
  },
  leather: function ({ highlight: e, shadow: t, ink: n }) {
    const r = bR(8);
    const i = e =>
      hN(
        e,
        () =>
          `M${Math.round(r() * 48)} ${Math.round(r() * 52)}q${X(r() * 4)} ${X(r() * 4 - 2)} ${X(2 + r() * 4)} ${X(r() * 6 - 3)}`,
      );
    return {
      width: 56,
      height: 56,
      markup: Q(i(22), n, 0.8, t * 0.22) + Q(i(10), `#fff`, 0.7, e * 0.18),
    };
  },
  satin: ({ highlight: e }) => ({ width: 3, height: 3, markup: CR(0, 0, 1, 3, `#fff`, e * 0.1) }),
  linen: function ({ highlight: e, shadow: t, ink: n }) {
    const r = { size: 64, colour: n, width: 0.8, opacity: t * 0.3 };
    const i = { size: 64, colour: `#fff`, width: 0.9, opacity: e * 0.42 };
    const a = { gap: 2.9, isDown: !0 };
    const o = { gap: 3.1, isDown: !1 };
    return {
      width: 64,
      height: 64,
      markup:
        wR({ ...r, ...a, dashes: `14 9 5 17 22 6 9 13` }) +
        wR({ ...r, ...o, dashes: `11 14 19 7 6 21` }) +
        wR({ ...i, ...a, dashes: `9 15 17 8 5 23`, from: 1.3 }) +
        wR({ ...i, ...o, dashes: `16 11 7 19 12 8`, from: 1.4 }),
    };
  },
  stripe: ({ art: e, secondColour: t }) =>
    TR.has(e.type)
      ? { width: 12, height: 12, markup: CR(0, 0, 3.6, 12, t, 0.85) }
      : { width: 17, height: 17, markup: CR(0, 10, 17, 6, t, 1) },
  check: function ({ lightness: e, secondColour: t, ink: n }) {
    const r = e > 0.6 ? t : `#fff`;
    return {
      width: 46,
      height: 46,
      middle: 8,
      markup:
        CR(0, 0, 16, 46, t, 0.5) +
        CR(0, 0, 46, 16, t, 0.5) +
        CR(30, 0, 1.6, 46, r, 0.5) +
        CR(0, 30, 46, 1.6, r, 0.5) +
        CR(7, 0, 1.6, 46, n, 0.3) +
        CR(0, 7, 46, 1.6, n, 0.3),
    };
  },
  print: function ({ lightness: e, secondColour: t }) {
    const n = dN(t, e > 0.5 ? 0.35 : -0.3);
    const r = (e, t, n) =>
      hN(5, r => {
        const i = n + r * Math.PI * 0.4;
        return `M${X(e + 5.6 * Math.cos(i))} ${X(t + 5.6 * Math.sin(i))}h.1`;
      });
    const i = (e, t, n) => Q(e, t, n, 1, xN);
    return {
      width: 60,
      height: 60,
      markup:
        $(
          `M27 15Q34 5 42 9Q37 18 27 15ZM8 29Q0 36 5 43Q13 38 8 29ZM56 33Q49 24 52 17Q60 23 56 33ZM33 52Q25 59 19 55Q23 47 33 52Z`,
          n,
        ) +
        i(r(16, 17, 0.3), t, 8.4) +
        i(r(44, 46, 1), t, 8.4) +
        i(`M16 17h.1M44 46h.1`, n, 5) +
        i(`M46 4h.1M4 52h.1M30 32h.1`, t, 3.4),
    };
  },
  colourblock: ({ art: e, secondColour: t, ink: n }) => {
    const r = ER[e.type] ?? 190;
    return { width: 400, height: 480, markup: CR(0, 0, 400, r, t, 1) + CR(0, r, 400, 1.4, n, 0.5) };
  },
};
var tz = (e, t, n = ``) =>
  `<pattern id='${e}' width='${t.width}' height='${t.height}' patternUnits='userSpaceOnUse'${n && ` patternTransform='${n}'`}>${t.markup}</pattern>`;
var nz = {
  satin: 1.6,
  leather: 1.4,
  linen: 1.2,
  fleece: 0.7,
  cable: 0.8,
  knit: 0.85,
  waffle: 0.85,
  denim: 1.1,
};
var rz = new Set([`stripe`, `check`, `print`, `colourblock`]);
var iz = new Set([`sneaker`, `boot`, `loafer`, `sandal`, `heel`, `belt`, `bag`]);
function az(e) {
  const t = (function (e) {
    const t = String(e ?? ``).toLowerCase();
    return Object.hasOwn(l5, t) ? t : (SR.find(([e]) => e.test(t))?.[1] ?? `tee`);
  })(e?.type);
  const n = xR(JSON.stringify([e]));
  const r = (function (e) {
    const t = fN(e);
    return t < 0.09 ? dN(e, 0.1 - t * 0.5) : t > 0.97 ? dN(e, -0.03) : e;
  })(lN(e?.color));
  const i = fN(r);
  const a = (function (e, t) {
    const n = String(e ?? ``).toLowerCase();
    return Object.hasOwn(ez, n) ? n : iz.has(t) ? `leather` : `jersey`;
  })(e?.tex, t);
  const o = lN(e?.color2, dN(r, i > 0.5 ? -0.62 : 0.72));
  const s = rz.has(a) ? 1 - 0.75 * Math.max(0, i - fN(o)) : 1;
  return {
    art: { ...e, type: t, color: r },
    id: `r${(n % 60466176).toString(36)}`,
    colour: r,
    secondColour: o,
    lightness: i,
    highlight: Math.max(0.17 - 0.3 * i, 0.1 + 0.62 * i * i + 0.1 * i) * s,
    shadow: 0.62 - 0.4 * i,
    ink: dN(r, i < 0.15 ? -0.8 : -0.7),
    glow: (function (e) {
      const t = uN(e);
      const n = Math.min(2.2, 255 / Math.max(...t, 1));
      return sN(t.map(e => e * n * 0.62 + 96.9));
    })(r),
    weave: a,
    sheen: nz[a] ?? 1,
    tone: e => dN(r, e),
    random: bR(n),
    weaveTurns: new Map(),
  };
}
var oz = `matrix(-1 0 0 1 400 0)`;
var sz = 12;
var cz = 0.8;
var lz = 0.6;
function uz([e, t, n, r, i, a, o], s) {
  const c = t - a;
  const l = i - e;
  const u = Math.hypot(c, l) || 1;
  const d = ((c * cz + l * lz >= 0 === s ? -1 : 1) * 2 * o) / u;
  const f = Math.round(n + c * d);
  const p = Math.round(r + l * d);
  const m = `${Math.round(e)} ${Math.round(t)}`;
  const h = `${Math.round(i)} ${Math.round(a)}`;
  return `M${m}Q${Math.round(n)} ${Math.round(r)} ${h}Q${f} ${p} ${m}`;
}
function dz(e, { kit: t, isMirrored: n }) {
  return e.map((e, r) => {
    if (r === 6) {
      return e;
    }
    const i = e + (t.random() - 0.5) * 7;
    const a = r % 2 == 0;
    return n && a ? 400 - i : i;
  });
}
function fz(e, t, n, r) {
  if (!t.length) {
    return ``;
  }
  const i = t.map(e => uz(e, !1)).join(``);
  const a = t.map(e => uz(e, !0)).join(``);
  const o = Math.min(0.8, e.shadow * n * e.sheen * 0.82);
  const s = Math.min(0.85, e.highlight * r * e.sheen);
  return $(i, `#000`, o) + $(a, e.glow, s);
}
var pz = e => String(Math.round(Math.max(0, Math.min(1, e)) * 100) / 100).replace(`0.`, `.`);
function mz({ kit: e, layer: t, use: n, isMirrored: r }) {
  const i = t.panels.some(e => e.flat);
  const a = (e, t, a, o) =>
    n(
      i ? `r` : `u`,
      `fill='none' stroke='${e}' stroke-width='${t}' opacity='${pz(a)}' transform='${o}${r ? oz : ``}'`,
    );
  return (
    a(`#fff`, 6, e.highlight * 0.5 * e.sheen, `translate(2 3)`) +
    a(`#000`, 9, e.shadow * 0.42, `translate(-2 -3)`)
  );
}
function hz(e) {
  const { kit: t, layer: n, id: r, use: i, isMirrored: a } = e;
  const o = a ? ` transform='${oz}'` : ``;
  const s = (n.folds ?? []).map(t => dz(t, e));
  const c = fz(
    t,
    s.filter(e => e[6] >= sz),
    0.62,
    0.8,
  );
  const l = fz(
    t,
    s.filter(e => !(e[6] >= sz)),
    0.85,
    0.62,
  );
  const u = i(`u`, `fill='none'${o}`);
  const d = n.flush || n.panels.some(e => e.flat);
  const f = (e, n) => `<g filter='url(#${t.id}${e})'>${n}</g>`;
  const p = (d ? u : ``) + (n.flush ? `` : mz(e)) + l;
  return (
    i(`u`, `fill='url(#${t.id}${a ? `h` : `g`})'${o}`) +
    `<g clip-path='url(#${r}${a ? `z` : `y`})'>${c && f(`b`, u + c)}${f(`f`, p)}</g>`
  );
}
var gz = (e, t) => {
  const [n, r] = t === `g` ? [0, 1] : [1, 0];
  return `<linearGradient id='${e.id}${t}' x1='${n}' x2='${r}' y2='.4'><stop stop-color='${pN(e.glow, e.highlight * 0.4)}'/><stop offset='.28' stop-color='${pN(e.glow, e.highlight * 0.6)}'/><stop offset='.5' stop-color='${e.glow}00'/><stop offset='.56' stop-color='${e.ink}00'/><stop offset='1' stop-color='${pN(e.ink, e.shadow * 0.5)}'/></linearGradient>`;
};
var _z = `<path d='M0 0h400v480H0z' fill='none'/>`;
var vz = `transform='${oz}'`;
var yz = e => e.toString(36);
function bz(e, t, n) {
  const r = e.id + n;
  const i = (e, t = ``) => `<use href='#${r}${e}'${t && ` ${t}`}/>`;
  const a = { kit: e, layer: t, id: r, use: i };
  const o = e => hz({ ...a, isMirrored: e });
  const s = [
    Sz(a),
    t.flush
      ? ``
      : (function (e) {
          const { kit: t, layer: n, use: r } = e;
          const i =
            xz(e, `w`, (n.ground ? `<path d='${n.ground}'/>` : ``) + r(`u`)) +
            (n.twin ? r(`w`, vz) : ``);
          const a = i.replace(/ id='\w+'/, ``);
          return `<g filter='url(#${t.id}s)' fill='#00000057' transform='translate(4 8)'>${i}</g><g fill='#00000029' transform='translate(1 2)'>${a}</g>`;
        })(a),
    (function (e) {
      const { layer: t, id: n } = e;
      const r = t.panels.map((t, n) => Cz(e, t, yz(n)));
      const i = t.bands ? `<g clip-path='url(#${n}y)'>${_z}${t.bands}</g>` : ``;
      return xz(e, `m`, (t.behind ?? ``) + r.join(``) + i + (t.trim ?? ``));
    })(a),
    o(!1),
    t.twin ? i(`m`, vz) + o(!0) : ``,
    (function (e) {
      const { kit: t, layer: n, id: r } = e;
      const i = (n.seams ? Tz(e, n.seams) : ``) + (n.stitches ? Ez(t, n.stitches, n.thread) : ``);
      return xz(
        e,
        `v`,
        (i && `<g clip-path='url(#${r}y)'>${_z}${i}</g>`) + (n.shine ?? ``) + (n.over ?? ``),
      );
    })(a),
    t.twin ? i(`v`, vz) : ``,
  ].join(``);
  if (!t.again) {
    return s;
  }
  const [c, l] = t.again;
  return `<g id='${r}q'>${s}</g><use href='#${r}q' x='${c}' y='${l}'/>`;
}
var xz = ({ layer: e, id: t }, n, r) => (e.twin ? `<g id='${t}${n}'>${r}</g>` : r);
function Sz({ layer: e, id: t, use: n }) {
  const r = n =>
    e.panels.map((e, r) => (n(e) ? `<path id='${t}${yz(r)}' d='${e.path}'/>` : ``)).join(``);
  const i = r(e => !e.flat);
  const a = r(e => !!e.flat);
  const o = t => e.panels.map((e, r) => n(yz(r), t)).join(``);
  const s = a ? `<g id='${t}r'>${i}</g>${a}` : i;
  const c = e.twin ? `<clipPath id='${t}z'>${o(vz)}</clipPath>` : ``;
  return `<defs><g id='${t}u'>${s}</g><clipPath id='${t}y'>${o()}</clipPath>${c}</defs>`;
}
function Cz({ kit: e, use: t }, n, r) {
  const i = wz(e, n);
  const a = n.fill ?? (n.tone ? e.tone(n.tone) : e.colour);
  const o = (e, n) => t(r, `fill='#00000021' transform='translate(${e} ${n})'`);
  return [
    n.under ?? ``,
    n.flat ? o(1, 1.5) + o(2, 4) : ``,
    t(r, `fill='${a}' stroke='${pN(e.ink, 0.55)}'`),
    n.turn === !1 ? `` : t(r, `fill='url(#${i})'`),
  ].join(``);
}
function wz(e, t) {
  const n = `${e.id}t`;
  if (!t.turn && t.middle === void 0) {
    return n;
  }
  const r = `${t.turn || 0}|${t.middle ?? ``}`;
  return (
    e.weaveTurns.has(r) || e.weaveTurns.set(r, e.weaveTurns.size.toString(36)),
    n + e.weaveTurns.get(r)
  );
}
function Tz({ kit: e, id: t, use: n }, r) {
  return `<g fill='none'><g stroke='${pN(`#fff`, e.highlight * 0.45)}' transform='translate(.9 1.2)'><path id='${t}l' d='${r}'/></g>${n(`l`, `stroke='${pN(e.ink, e.lightness < 0.15 ? 0.9 : 0.55)}' stroke-width='1.2'`)}</g>`;
}
function Ez(e, t, n) {
  const r = `stroke-dasharray='3 2'`;
  if (n) {
    return Q(t, n, 1.1, 0.9, r);
  }
  const i = e.lightness < 0.3;
  return Q(t, i ? e.tone(0.3) : e.ink, 1.1, i ? 0.5 : 0.42, r);
}
var eB = new Map();
function tB(e) {
  const t = JSON.stringify(e ?? {});
  const n = eB.get(t);
  if (n) {
    return n;
  }
  const r = `data:image/svg+xml,${nB(az(e ?? {})).replace(/[%#<>"]/g, encodeURIComponent)}`;
  return (eB.set(t, r), r);
}
function nB(e) {
  const t = [yR[e.art.type](e)]
    .flat()
    .map((t, n) => bz(e, t, n))
    .join(``);
  const n = ez[e.weave](e);
  const r = t.includes(`${e.id}h)`);
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 480' width='600' height='720' stroke-linejoin='round' color-interpolation-filters='sRGB'><defs>${[tz(`${e.id}t`, n), iB(e, n), rB(e, `s`, 6), rB(e, `b`, 9), rB(e, `f`, 2.4), gz(e, `g`), r ? gz(e, `h`) : ``].join(``)}</defs>${t}</svg>`;
}
var rB = (e, t, n) =>
  `<filter id='${e.id}${t}' x='0' y='0' width='400' height='480' filterUnits='userSpaceOnUse'><feGaussianBlur stdDeviation='${n}'/></filter>`;
function iB(e, t) {
  const n = ([n, r]) => {
    const [i, a] = n.split(`|`);
    const o = a
      ? (function (e, t, n) {
          const r = (e * Math.PI) / 180;
          return (t * Math.cos(r) + 250 * Math.sin(r) - (n.middle ?? n.width / 2)) % n.width;
        })(+i, +a, t)
      : 0;
    const s =
      e.weave === `colourblock` ? `` : ` patternTransform='rotate(${+i}) translate(${X(o)} 0)'`;
    return `<pattern id='${e.id}t${r}' href='#${e.id}t'${s}/>`;
  };
  return [...e.weaveTurns].map(n).join(``);
}
function aB(e, t) {
  const n = az(e ?? {});
  return tz(t, ez[n.weave](n), n.weave === `colourblock` ? `` : `scale(.5)`);
}
var oB = [`shirt`, `chinos`, `trousers`, `skirt`, `dress`, `jumpsuit`, `overshirt`];
function sB(e) {
  const t = e.filter(e => oB.includes(e.type) && !g9(e));
  return [2, 1, 0]
    .map(e => ({ heat: e, items: t.filter(t => o9(t).iron === e) }))
    .filter(e => e.items.length);
}
var cB = { 0: `Do not iron`, 1: `Cool · 110°`, 2: `Medium · 150°` };
var lB = [1, 2 / 3, 1 / 3];
var uB = {
  cotton: [`cotton`, `mixed`, `synthetic`, `delicate`],
  synthetic: [`synthetic`, `mixed`, `delicate`],
  delicate: [`delicate`, `silk`],
  silk: [`silk`],
  wool: [`wool`],
  outdoor: [`outdoor`],
  down: [`down`],
};
var dB = [`cotton`, `synthetic`, `mixed`, `delicate`, `wool`, `silk`];
var fB = {
  spins: [],
  programmes: [
    [`cotton`, `normal`, 7, [`cotton`, `mixed`]],
    [`synthetic`, `mild`, 3.5, [`synthetic`, `mixed`, `outdoor`]],
    [`delicate`, `mild`, 2, [`delicate`, `down`]],
    [`wool`, `verymild`, 2, [`wool`, `silk`]],
  ].map(([e, t, n, r]) => ({
    id: e,
    name: e,
    use: `wash`,
    fabrics: [...r],
    action: t,
    temps: [0, 20, 30, 40, 60],
    kg: n,
    unsure: [],
    by: `you`,
  })),
};
function pB(e) {
  const t = e.some(e => ![`cotton`, `synthetic`].includes(_9(e)) || S9(e));
  return Math.min(...e.map(C9), t ? 30 : 40);
}
function mB(e, t) {
  const n = _9(e);
  return (n === `wool` || n === `silk`) && t.fabrics.includes(n) ? +!!e.care?.mild : p9(y9(e));
}
function hB({ special: e, fabrics: t }) {
  return e ? [e] : t.some(e => dB.includes(e)) ? null : t.filter(e => e !== `hand`);
}
function gB(e, t) {
  const n = hB(t);
  if (n) {
    return e.every(e => n.some(t => eS(t, e))) ? [0] : null;
  }
  const r = n => {
    const r = uB[n].findIndex(e => t.fabrics.includes(e));
    const i =
      n === `outdoor` && t.fabrics.includes(`synthetic`) && e.filter(e => _9(e) === n).every(w9);
    return r < 0 && i ? 2 : r;
  };
  const i = [...new Set(e.map(_9))].map(r);
  return i.includes(-1) ? null : i;
}
function _B({ temps: e }, t, n) {
  const r = e.filter(e => e <= t);
  const i = r.filter(e => e <= n);
  return i.length ? Math.max(...i) : r.length ? Math.min(...r) : null;
}
function vB(e, t, n) {
  const r = Math.min(e.spin ?? 1 / 0, b9(n));
  const i = t.spins.filter(e => e <= r);
  return i.length
    ? Math.max(...i)
    : (e.spin === void 0 && !t.spins.length) || !Number.isFinite(r)
      ? void 0
      : r;
}
function yB(e, t) {
  const n = [e.kg, t.kg && t.kg * lB[p9(e.action)]].filter(e => !!e);
  return n.length ? Math.round(Math.min(...n) * 10) / 10 : void 0;
}
function bB(e, t, n = !1, r = `wash`) {
  const i = Math.min(...t.map(C9));
  const a = pB(t);
  const o = aS(t);
  const s = [];
  for (const c of e.programmes) {
    const l = Math.max(...t.map(e => mB(e, c)));
    const u = p9(c.action) - l;
    if (c.use !== r || !c.temps.length || u < 0 || (n && !c.fabrics.includes(`hand`))) {
      continue;
    }
    const d = gB(t, c);
    const f = _B(c, i, a);
    if (!d || f === null) {
      continue;
    }
    const p = vB(c, e, t);
    const m = yB(c, e);
    const h =
      (hB(c) ? 1.5 : 0) -
      (d.reduce((e, t) => e + t, 0) / d.length) * 2 -
      u * 1.2 -
      Math.abs(f - a) / 10 -
      (c.quick ? 3 : 0) -
      (m && o > m ? 2 : 0) -
      c.unsure.length * 0.5;
    const g = { programme: c, temp: f, ...(p !== void 0 && { spin: p }), ...(m && { max: m }) };
    s.push({ setting: g, score: h });
  }
  return s.sort((e, t) => t.score - e.score).map(({ setting: e }) => e);
}
var xB = e => (e ? `${e}°` : `Cold`);
var SB = e => {
  if (e < 60) {
    return `${e} min`;
  }
  const t = e % 60;
  return `${Math.floor(e / 60)} h${t ? ` ${t}` : ``}`;
};
function CB({ programme: e, temp: t, spin: n }) {
  const r = [e.name, xB(t)];
  return (
    n !== void 0 && r.push(n ? `${n} rpm` : `No spin`),
    e.minutes && r.push(SB(e.minutes)),
    r.filter(Boolean)
  );
}
function wB({ k: e, cls: t, action: n }) {
  return e === `wool`
    ? `Wool cycle`
    : t === `delicate` || t === `silk`
      ? `Delicate cycle`
      : n === `normal`
        ? `Cotton cycle`
        : `Gentle cycle`;
}
function TB(e) {
  return e.set
    ? CB(e.set)
    : e.k === `clean` || e.k === `wipe`
      ? [xS[e.k].how]
      : e.k === `hand` || e.none
        ? [`By hand`, `up to ${e.temp ?? 30}°`]
        : [wB(e), xB(e.temp ?? 30), `up to ${e.spin} rpm`];
}
var EB = e => TB(e).join(` · `);
function eV({ programme: e, heat: t }, n = 1) {
  if (!e) {
    return t > 1 ? `Tumble dry` : `Tumble dry low`;
  }
  const r = e.minutes && SB(e.minutes);
  return [e.name, r && (n > 1 ? `${n} × ${r}` : r)].filter(Boolean).join(` · `);
}
var tV = e => e[0].toLowerCase() + e.slice(1);
function nV(e, t = !1) {
  const { k: n, tumble: r, hang: i, flat: a, items: o } = e;
  if (n === `clean` || n === `wipe`) {
    return [];
  }
  const s = [...Map.groupBy(r, ({ programme: e }) => e?.id ?? ``).values()];
  const c = s.map((e, n) => {
    const r = eV(e[0], e.length);
    return n || t ? r : `Then ${e[0].programme ? r : tV(r)}`;
  });
  return (
    i.length && c.push(s.length || a.length ? `Hang ${i.length}` : `Hang dry`),
    a.length && c.push(s.length || i.length ? `Dry flat ${a.length}` : `Dry flat`),
    [...c, ...rV(o)]
  );
}
var rV = e =>
  [`dry-inside-out`, `shade`, `reshape`].flatMap(t => {
    const n = e.filter(e => l9(e, t)).length;
    return n ? [c9[t] + (n < e.length ? ` ${n}` : ``)] : [];
  });
var iV = [`jeans`, `hoodie`, `overshirt`, `jacket`, `sweats`];
function aV(e, t) {
  const n = cV(oV(e)).filter(e => e.items.length);
  for (; uV(n, e, t); ) {}
  const r = t => e.indexOf(t.items[0]);
  return n.sort((e, t) => r(e) - r(t));
}
function oV(e) {
  const t = [];
  for (const n of e) {
    const e = _9(n);
    const r = e === `cotton` && y9(n) !== `normal` ? `synthetic` : e;
    const i = S9(n) ? `dark` : `light`;
    d9(n) ? t.push({ cls: r, shade: i, items: [n], alone: n.id }) : sV(t, r, i, [n]);
  }
  return t;
}
function sV(e, t, n, r) {
  const i = e.find(e => !e.alone && e.cls === t && e.shade === n);
  i ? i.items.push(...r) : e.push({ cls: t, shade: n, items: r });
}
function cV(e) {
  const t = t =>
    t.items.some(tS) ||
    (t.cls !== `wool` &&
      e.some(e => !e.alone && e.shade === t.shade && e.cls !== `wool` && e.items.some(tS)));
  for (const n of e.filter(e => !e.alone && e.shade === `dark`)) {
    const r = t(n) ? n.items.filter(nS) : [];
    r.length && ((n.items = n.items.filter(e => !r.includes(e))), sV(e, n.cls, `light`, r));
  }
  return e;
}
function lV(e, t) {
  const n = [e.cls, t.cls];
  return e.alone ||
    t.alone ||
    e.shade !== t.shade ||
    n.includes(`outdoor`) ||
    n.includes(`down`) ||
    (n.includes(`wool`) && !n.every(e => e === `wool` || e === `silk`))
    ? !1
    : !(
        (n.includes(`delicate`) || n.includes(`silk`)) &&
        [...e.items, ...t.items].some(e => iV.includes(e.type))
      ) && Math.abs(pB(e.items) - pB(t.items)) < 20;
}
function uV(e, t, n) {
  const r = e => aS(e.items);
  const i = e
    .flatMap((t, n) =>
      e
        .slice(n + 1)
        .filter(e => lV(t, e))
        .map(e => ({ one: t, other: e })),
    )
    .sort((e, t) => r(e.one) + r(e.other) - r(t.one) - r(t.other));
  for (const { one: a, other: o } of i) {
    const i = t.filter(e => a.items.includes(e) || o.items.includes(e));
    const s = bB(n, i)[0];
    if (!s || (s.max && aS(i) > s.max)) {
      continue;
    }
    const [c, l] = r(a) >= r(o) ? [a, o] : [o, a];
    return ((c.items = i), e.splice(e.indexOf(l), 1), !0);
  }
  return !1;
}
function dV({ cls: e, shade: t, items: n }) {
  return e === `wool`
    ? `wool`
    : n.every(e => [`delicate`, `silk`].includes(_9(e)))
      ? `delicate`
      : t;
}
function fV(e, t) {
  if (e.alone) {
    return `Wash separately`;
  }
  const n = dV(e);
  const r = t.filter(t => t !== e && !t.alone && dV(t) === n);
  if (n === `wool` || n === `delicate`) {
    const t = e.items.every(e => _9(e) === `silk`) ? `Silk` : xS[n].name;
    return r.some(t => t.shade !== e.shade)
      ? `${e.shade === `dark` ? `Dark` : `Light`} ${t.toLowerCase()}`
      : t;
  }
  const i = new Set(e.items.map(_9));
  return i.size === 1 && i.has(`down`)
    ? `Down`
    : i.size === 1 && i.has(`outdoor`)
      ? `Outdoor`
      : r.some(t => t.shade === e.shade && ![`outdoor`, `down`].includes(t.cls)) &&
          e.cls !== `cotton`
        ? `${i.has(`delicate`) || i.has(`silk`) ? `Delicate` : `Gentle`} ${xS[n].name.toLowerCase()}`
        : e.items.length > 1 && e.items.every(g9)
          ? `Jeans`
          : xS[n].name;
}
var pV = [
  `jeans`,
  `chinos`,
  `trousers`,
  `shorts`,
  `hoodie`,
  `jacket`,
  `shell`,
  `gilet`,
  `overshirt`,
  `skirt`,
];
var mV = e => [`delicate`, `silk`].includes(_9(e));
var hV = [
  [`Treat stain`, e => e.tags.some(e => /\bstain/i.test(e))],
  [
    `Inside out`,
    e => l9(e, `inside-out`) || g9(e) || e.pattern === `print` || x9(e) < 0.35 || _9(e) === `wool`,
  ],
  [`Zips closed`, e => l9(e, `fasten`) || pV.includes(e.type)],
  [`Mesh bag`, e => l9(e, `wash-bag`) || mV(e) || e.type === `swimwear`],
];
function gV(e, t) {
  const n = hV
    .map(([t, n]) => ({ text: t, ids: e.filter(n).map(e => e.id) }))
    .filter(e => e.ids.length);
  return (
    (e.some(e => e.sport || [`outdoor`, `down`].includes(_9(e)) || l9(e, `no-softener`)) ||
      t?.programme.softener === !1) &&
      n.push({ text: `No softener` }),
    n
  );
}
function _V(e) {
  const t = new Set(e.map(_9));
  return t.has(`wool`) || t.has(`silk`)
    ? `Wool and silk detergent`
    : t.has(`delicate`)
      ? `Gentle detergent`
      : t.has(`outdoor`) || t.has(`down`)
        ? `Liquid detergent`
        : e.every(e => x9(e) > 0.88 && o7(e.hex).s < 0.3 && e.pattern === `plain`) &&
            e.every(e => e.care?.bleach)
          ? `White detergent`
          : `Colour detergent`;
}
function vV(e, t) {
  const n = !!e?.programmes.some(e => e.use === `wash`);
  return { washer: n ? e : fB, isOnFile: n, dryer: t };
}
var yV = [`hand`, `clean`, `wipe`];
var bV = e => yV.includes(e);
var xV = 4;
function SV(e, t, n) {
  const r = vV(t, n);
  const { washer: i } = r;
  const a = e.filter(e => !bV(SS(e)));
  const o = aV(a, i);
  const s = o.flatMap(e => {
    const t = fV(e, o);
    const n = bS(
      a.filter(t => e.items.includes(t)),
      bB(i, e.items)[0]?.max,
    );
    return n.map((i, a) => {
      const o = n.length > 1 ? `${t} ${a + 1}` : t;
      return TV(e, i, r, o, a);
    });
  });
  CV(s);
  const c = yV.map(t =>
    wV(
      t,
      e.filter(e => SS(e) === t),
      r,
    ),
  );
  return [...s, ...c.filter(e => e.items.length)];
}
function CV(e) {
  for (const { name: t } of e) {
    const n = e.filter(e => e.name === t);
    n.length > 1 &&
      n.forEach((e, n) => {
        e.name = `${t} ${n + 1}`;
      });
  }
}
function wV(e, t, { washer: n, isOnFile: r, dryer: i }) {
  const a = {
    id: e,
    k: e,
    name: xS[e].name,
    items: t,
    kg: aS(t),
    fill: null,
    tips: [],
    tumble: [],
    hang: [],
    flat: [],
    blind: t.filter(v9),
    dye: [],
  };
  if (e !== `hand`) {
    return a;
  }
  const o = r && t.length ? bB(n, t, !0)[0] : void 0;
  return {
    ...a,
    ..._S(t, i),
    temp: Math.min(30, ...t.map(C9)),
    detergent: `Gentle detergent`,
    ...(o && { also: o }),
  };
}
function TV(e, t, n, r, i) {
  const { cls: a, shade: o, alone: s } = e;
  const { washer: c, isOnFile: l, dryer: u } = n;
  const d = bB(c, t).at(0);
  const f = aS(t);
  const p = d?.temp ?? pB(t);
  const m = [...t].sort((e, t) => C9(e) - C9(t))[0];
  const h = p <= C9(m) && t.some(e => C9(e) > C9(m));
  const g = _S(t, u);
  const _ = !!u?.dryer && !g.hang.length && !g.flat.length;
  const v =
    l && _
      ? (function (e, t, n) {
          const r = e.every(e => uS(e) === 2);
          return bB(n, e, !1, `washdry`).find(
            ({ programme: e, max: n }) => (e.action !== `normal` || r) && (!n || t <= n),
          );
        })(t, f, c)
      : void 0;
  return {
    id: `${a}-${o}${s ? `-${s}` : ``}${i ? `-${i + 1}` : ``}`,
    cls: a,
    shade: o,
    k: dV({ ...e, items: t }),
    name: r,
    items: t,
    kg: f,
    fill: f / (d?.max || xV),
    temp: p,
    spin: b9(t),
    action: f9[Math.max(...t.map(e => p9(y9(e))))],
    ...(l && d && { set: d, check: EV(d) }),
    ...(l &&
      !d && {
        none: (function (e) {
          const t = new Set(e.map(_9));
          return t.has(`wool`)
            ? `No wool programme on this machine`
            : t.has(`silk`)
              ? `No silk programme on this machine`
              : t.has(`down`)
                ? `No programme for down on this machine`
                : t.has(`outdoor`)
                  ? `No programme for rainwear on this machine`
                  : `No programme this gentle at ${Math.min(...e.map(C9))}° or cooler`;
        })(t),
      }),
    ...(h && { because: m }),
    detergent: _V(t),
    tips: gV(t, d),
    ...g,
    ...(v && { both: v }),
    blind: t.filter(v9),
    dye: (function (e) {
      const t = e.filter(tS);
      const n = e.filter(nS);
      return !t.length || !n.length ? [] : t.length > n.length ? n : t;
    })(t),
  };
}
var EV = ({ programme: e }) => e.unsure.some(e => e !== `name`);
function eH(e, t, n, r) {
  return !t.length || !e.cls
    ? { ...e, items: t, kg: aS(t), ...(e.k === `hand` && _S(t, r)), blind: t.filter(v9), dye: [] }
    : { ...TV({ cls: e.cls, shade: e.shade, items: t }, t, vV(n, r), e.name, 0), id: e.id };
}
var tH = 864e5;
var nH = e => new Date(e).setHours(0, 0, 0, 0);
var rH = e => Math.round((nH(e) - nH(Date.now())) / tH);
var iH = (e, t) => new Date(e).toLocaleString(`en-GB`, t);
var aH = e => iH(e, { hour: `2-digit`, minute: `2-digit` });
var oH = e => {
  const t = rH(e);
  return t === 0
    ? `today`
    : t === 1
      ? `tomorrow`
      : t === -1
        ? `yesterday`
        : t > 1 && t < 7
          ? iH(e, { weekday: `long` })
          : iH(e, { weekday: `short`, day: `numeric`, month: `short` });
};
var sH = e => `${oH(e)} at ${aH(e)}`;
var cH = (e, t, n = t + `s`) => `${e} ${e === 1 ? t : n}`;
var lH = e => (e.length < 2 ? e.join(``) : e.slice(0, -1).join(`, `) + ` and ` + e.at(-1));
var uH = (e, t = `GBP`) =>
  e === void 0
    ? ``
    : new Intl.NumberFormat(`en-GB`, {
        style: `currency`,
        currency: t,
        minimumFractionDigits: e % 1 ? 2 : 0,
      }).format(e);
function dH(e) {
  const t = o9(e);
  const n = [];
  return (
    n.push(
      t.wash === `dryclean`
        ? `Dry clean only`
        : t.wash === `wipe`
          ? `Wipe clean, do not wash`
          : t.wash === `wool`
            ? `Wool wash at ${t.temp ?? 30}°`
            : t.wash === `hand`
              ? `Hand wash`
              : `Machine wash at ${t.temp ?? 30}°${t.mild ? `, gentle` : ``}`,
    ),
    t.wash !== `wipe` &&
      t.wash !== `dryclean` &&
      n.push(
        uS(e)
          ? t.heat === 2
            ? `Tumble dry`
            : `Tumble dry low`
          : e.careRules?.some(e => e === `dry-flat` || e === `line-dry`)
            ? ``
            : t.wash === `wool`
              ? `Dry flat`
              : `Line dry`,
      ),
    t.iron && n.push(t.iron > 1 ? `Iron on medium` : `Iron cool`),
    !t.bleach && t.wash !== `wipe` && n.push(`Do not bleach`),
    n.filter(Boolean)
  );
}
var fH = e =>
  rH(e) <= 0
    ? aH(e)
    : rH(e) < 7
      ? iH(e, { weekday: `short`, hour: `2-digit`, minute: `2-digit` }).replace(`,`, ``)
      : oH(e);
var pH = e => {
  const t = rH(e);
  return t === 0
    ? `Today`
    : t === 1
      ? `Tomorrow`
      : iH(e, { weekday: `short`, day: `numeric`, month: `short` }).replace(`,`, ``);
};
function mH(e, t) {
  const n = rC(e, Date.now(), t);
  return n.k === `washing` || n.k === `drying`
    ? s9(e)
      ? `Cleaner, b` + oC([e], Date.now(), t).slice(1)
      : oC([e], Date.now(), t)
    : n.k === `basket`
      ? `Laundry`
      : n.k === `away`
        ? e.status === `packed`
          ? `Packed`
          : e.status === `repair`
            ? `Repair`
            : `Away`
        : t7(e) === `wardrobe`
          ? ``
          : sC(e, Date.now(), t)
            ? `Worn`
            : `Clean`;
}
var hH = (e, t) => (sC(e, t.now, t.settings) ? `Worn ${e.wears}×` : ``);
var gH = e => (e.price === void 0 ? void 0 : e.price / Math.max(1, e.total));
var _H = (e, t) => !!e.can?.[t];
function vH(e) {
  const t = o9(e);
  return t.wash === `dryclean`
    ? `Dry clean`
    : t.wash === `wipe`
      ? `Wipe clean`
      : `${t.wash === `hand` ? `Hand wash` : `${t.temp ?? 30}°${t.wash === `wool` ? ` wool` : t.mild ? ` gentle` : ``}`}, ${t.tumble ? `tumble dry` : t.wash === `wool` ? `dry flat` : `line dry`}`;
}
var yH = `#8a8d94`;
var bH = new Map();
function xH(e) {
  const t = e.art ?? {
    type: e.type,
    color: /^#[0-9a-f]{6}$/i.test(e.hex) ? e.hex : yH,
    tex: e.pattern && e.pattern !== `plain` ? e.pattern : e.texture,
    cut: `straight`,
  };
  const n = JSON.stringify(t);
  const r = bH.get(n);
  if (r !== void 0) {
    return r;
  }
  const i = tB(t);
  return (bH.set(n, i), i);
}
function SH({ photos: e = {} }) {
  const t = e.shown === `cut` ? void 0 : e.shown;
  const n = e.worn ? [`flat`, `front`, `back`, `shop`] : [`flat`, `shop`, `front`, `back`];
  for (const r of [t, ...n]) {
    const t = r && e[r];
    if (t) {
      return { id: t, kind: r };
    }
  }
  return null;
}
var CH = (e, t) => `/media/${encodeURIComponent(e)}${t ? `?w=${t}` : ``}`;
var wH = (e, t) => `/media/${encodeURIComponent(e)}/tile?w=${t}`;
var TH = ({ kind: e }) => e !== `flat`;
var EH = e => `/looks/${encodeURIComponent(e)}`;
var eU = e => `#item-${encodeURIComponent(e.id)}`;
function tU(e, t) {
  const n = rC(e, t.now, t.settings).k === `ready`;
  return t.again.includes(e.id) && n ? `Wear again` : mH(e, t.settings);
}
var nU = `dresser-media`;
var rU = 480;
var iU = 960;
var aU = 2e3;
var oU = 12;
var sU = 2;
var cU = 3e3;
var lU = e => typeof e == `string` && e.length > 0;
function uU({ photos: e }) {
  const { flat: t, front: n, back: r, texture: i, shop: a, more: o = [] } = e;
  return [t, n, r, i, a, ...o].filter(lU);
}
function dU({ items: e, tryons: t }) {
  const n = e.flatMap(e => SH(e) ?? []);
  const r = e.map(e => e.photos.label).filter(lU);
  const i = t.map(e => e.media).filter(lU);
  const a = [
    ...n.map(e => (TH(e) ? wH(e.id, rU) : CH(e.id, rU))),
    ...n.map(({ id: e }) => CH(e, rU)),
    ...r.map(e => CH(e, iU)),
    ...e.flatMap(uU).map(e => CH(e, rU)),
    ...i.slice(0, oU).map(e => CH(e, rU)),
  ];
  return [...new Set(a)].slice(0, aU);
}
async function fU(e) {
  const t = await caches.open(nU);
  const n = new Set((await t.keys()).map(({ url: e }) => e.slice(location.origin.length)));
  return e.filter(e => !n.has(e));
}
async function pU(e) {
  const t = [...e];
  await Promise.all(
    Array.from({ length: sU }, async () => {
      for (let e = t.shift(); e; e = t.shift()) {
        await (await fetch(e, { priority: `low` })).blob();
      }
    }),
  );
}
var mU = () => !!navigator.connection?.saveData;
var hU = 0;
var gU = !1;
var _U = ``;
function vU(e) {
  navigator.serviceWorker?.controller &&
    !mU() &&
    (clearTimeout(hU),
    (hU = window.setTimeout(async () => {
      const t = dU(e);
      const n = t.join();
      if (!(gU || n === _U)) {
        gU = !0;
        try {
          await pU(await fU(t)), (_U = n);
        } catch {}
        gU = !1;
      }
    }, cU)));
}
var yU = `dresser-data`;
async function bU(e) {
  try {
    if (!(await caches.has(yU))) {
      return null;
    }
    const t = await (await caches.open(yU)).match(e);
    return t ? await t.json() : null;
  } catch {
    return null;
  }
}
var xU = `dresser.outbox`;
var SU = `dresser-outbox`;
var CU = 12e3;
var wU = 4e3;
var TU = [408, 429];
var EU = 8e3;
var eW = 10;
var tW = iW();
var nW = new Set();
var rW = new Map();
function iW() {
  try {
    return JSON.parse(localStorage.getItem(xU) ?? `[]`);
  } catch {
    return [];
  }
}
function aW() {
  for (const e of nW) {
    e(tW);
  }
}
function oW(e) {
  tW = e;
  try {
    tW.length ? localStorage.setItem(xU, JSON.stringify(tW)) : localStorage.removeItem(xU);
  } catch {}
  aW();
}
addEventListener(`storage`, ({ key: e }) => {
  (e === xU || e === null) && ((tW = iW()), aW());
});
var sW = () => tW;
var cW = () => tW.some(e => !e.isSent);
var lW = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12))))
    .replaceAll(`+`, `-`)
    .replaceAll(`/`, `_`);
var uW = ({ url: e, body: t }) => e === `/api/wear` && !t.change;
var dW = ({ url: e }) => e === `/api/wear`;
function fW(e) {
  e.length && oW(tW.filter(({ key: t }) => !e.includes(t)));
}
var pW = () => tW.filter(e => e.isSent).map(({ key: e }) => e);
var mW = e => e instanceof r5 && (e.code === `offline` || e.code === `away`);
var hW = e => mW(e) || (e instanceof r5 && TU.includes(e.status));
var gW = e => e instanceof r5 && [`signed_out`, `other_person`].includes(e.code);
var _W = ({ method: e, url: t, body: n, key: r, at: i }, a = CU) =>
  s5(e, t, n, AbortSignal.timeout(a), {
    'x-dresser-change': r,
    'x-dresser-ago': String(Math.max(0, Date.now() - i)),
  });
var vW = (e, t) => oW(tW.map(n => (n.key === e ? { ...n, ...t } : n)));
function yW({ key: e, failures: t = 0 }, n) {
  return !(n instanceof r5) || n.status < 500 || t + 1 >= eW
    ? !1
    : (vW(e, { failures: t + 1 }), !0);
}
async function bW(e, t) {
  try {
    const { undo: t } = await _W(e);
    return (t && rW.set(e.key, t), vW(e.key, { isSent: !0 }), !0);
  } catch (n) {
    return (
      mW(n) && vW(e.key, { isMaybeSent: !0 }),
      hW(n) || gW(n) || yW(e, n) ? !1 : (fW([e.key]), t(e), !0)
    );
  }
}
async function xW(e) {
  for (;;) {
    const t = tW.find(e => !e.isSent);
    if (!t || !(await bW(t, e))) {
      return;
    }
  }
}
var SW = null;
function CW(e) {
  const t = () => xW(e);
  return (SW ??= Promise.resolve(navigator.locks ? navigator.locks.request(SU, t) : t())
    .catch(() => {})
    .finally(() => {
      SW = null;
    }));
}
function wW(e, t) {
  let n;
  let r = !1;
  const i = async () => {
    await CW(e), await t(), !r && cW() && (n = setTimeout(i, EU));
  };
  return (
    i(),
    () => {
      (r = !0), clearTimeout(n);
    }
  );
}
var TW = ({ key: e }) => ({
  key: lW(),
  at: Date.now(),
  method: `POST`,
  url: `/api/undo/change/${e}`,
  isUndo: !0,
});
async function EW(e) {
  await SW;
  const t = tW.find(t => t.key === e && !t.isSent);
  if (!t) {
    return rW.get(e);
  }
  t.isMaybeSent ? oW(tW.map(e => (e === t ? TW(t) : e))) : fW([e]);
}
var eG = 6e4;
var tG = 4e3;
var nG = 8e3;
var rG = 4e3;
var iG = `local:`;
var aG = d.createContext(null);
function oG() {
  const e = d.useContext(aG);
  if (!e) {
    throw Error(`useApp outside AppProvider`);
  }
  return e;
}
function sG(e) {
  return !!e.who && !!o5() && e.who !== o5();
}
function cG() {
  const [e, t] = d.useState(null);
  const [n, r] = d.useState(!1);
  const [i, a] = d.useState(``);
  const o = d.useRef(-1);
  const s = d.useRef(!1);
  const c = async () => {
    const e = await bU(`/api/state`);
    e &&
      !sG(e) &&
      o.current < 0 &&
      t(t => t ?? { ...e, outfits: e.outfits ?? [], now: Date.now() });
  };
  const l = async () => {
    const e = pW();
    try {
      const n = await s5(`GET`, `/api/state`);
      if (sG(n)) {
        return (dispatchEvent(new CustomEvent(`dresser:who`, { detail: n })), !1);
      }
      (o.current = n.rev),
        t({ ...n, outfits: n.outfits ?? [] }),
        (s.current = !!n.stale),
        r(s.current),
        a(``),
        n.stale || fW(e);
    } catch (e) {
      const { code: t, message: n } = e;
      t !== `signed_out` && ((s.current = !0), r(!0), a(n));
    }
    return !0;
  };
  const u = d.useRef(null);
  const f = d.useRef(!1);
  const p = d.useCallback(async () => {
    if (u.current) {
      return ((f.current = !0), u.current);
    }
    (u.current = (async () => {
      let e = !0;
      do {
        (f.current = !1), (e = await l());
      } while (e && f.current);
    })()),
      await u.current,
      (u.current = null);
  }, []);
  return (
    d.useEffect(() => {
      c();
    }, []),
    { state: e, isOffline: n, setIsOffline: r, isAway: s, problem: i, revision: o, refresh: p }
  );
}
function lG(e, t, n) {
  const [r, i] = d.useState(sW);
  d.useEffect(
    () =>
      (function (e) {
        return (
          nW.add(e),
          () => {
            nW.delete(e);
          }
        );
      })(i),
    [],
  );
  const a = r.filter(e => !e.isSent).length;
  const o = !e && a > 0;
  return (
    d.useEffect(
      () =>
        o
          ? wW(({ text: e, isUndo: t }) => {
              const r = e ? `Not saved: ${e}` : `Not saved`;
              n(t ? `Could not undo` : r, { bad: !0 });
            }, t)
          : void 0,
      [o, a, t, n],
    ),
    { waiting: r, unsentCount: a }
  );
}
function uG({ refresh: e, revision: t, setIsOffline: n }) {
  let r = null;
  let i = 0;
  let a = !1;
  const o = () => {
    (r = new EventSource(`/api/events`)),
      (r.onmessage = ({ data: r }) => {
        (a = !0), n(!1), Number(r) !== t.current && e();
      }),
      (r.onerror = () => {
        (a = !1),
          n(!0),
          r?.readyState === EventSource.CLOSED && (r.close(), e(), (i = window.setTimeout(o, tG)));
      });
  };
  const s = () => {
    r?.close(), clearTimeout(i);
  };
  return (
    o(),
    {
      stop: s,
      lose: () => {
        a = !1;
      },
      resume: () => {
        a || (s(), o());
      },
    }
  );
}
function dG({ refresh: e, revision: t, setIsOffline: n }, r) {
  const i = d.useRef(null);
  const a = d.useRef(!1);
  const o = d.useCallback(() => {
    document.hidden || e();
  }, [e]);
  d.useEffect(
    () => (
      e(),
      (i.current = uG({ refresh: e, revision: t, setIsOffline: n })),
      document.addEventListener(`visibilitychange`, o),
      window.addEventListener(`online`, o),
      window.addEventListener(`dresser:fresh`, e),
      () => {
        i.current?.stop(),
          document.removeEventListener(`visibilitychange`, o),
          window.removeEventListener(`online`, o),
          window.removeEventListener(`dresser:fresh`, e);
      }
    ),
    [e],
  ),
    d.useEffect(() => {
      r ? i.current?.lose() : a.current && i.current?.resume(), (a.current = r);
      const e = setInterval(o, r ? nG : eG);
      return () => clearInterval(e);
    }, [r, o]);
}
function fG({ undo: e, bad: t }) {
  return e ? 6e3 : t ? 7e3 : 4e3;
}
function pG() {
  const [e, t] = d.useState(null);
  return (
    d.useEffect(() => {
      if (!e) {
        return;
      }
      const n = setTimeout(() => t(null), fG(e));
      return () => clearTimeout(n);
    }, [e]),
    {
      toast: e,
      say: d.useCallback((e, n) => t({ text: e, ...n, n: Date.now() }), []),
      dismiss: d.useCallback(() => t(null), []),
    }
  );
}
function mG({ children: e, loading: t }) {
  const {
    state: n,
    isOffline: r,
    setIsOffline: i,
    isAway: a,
    problem: o,
    revision: s,
    refresh: c,
  } = cG();
  const { toast: l, say: u, dismiss: f } = pG();
  dG({ refresh: c, revision: s, setIsOffline: i }, r);
  const { waiting: p, unsentCount: m } = lG(r, c, u);
  const h = d.useMemo(() => n && rN(n, p), [n, p]);
  const g = d.useRef({ shown: h, isOffline: r });
  g.current = { shown: h, isOffline: r };
  const _ = d.useCallback(
    async (e, t) => {
      const n = await e();
      return (await c(), t && u(t, { undo: n?.undo }), n);
    },
    [c, u],
  );
  const v = d.useCallback(
    async (e, t, n) => {
      const r = new AbortController();
      const i = setTimeout(async () => {
        await c(), a.current && r.abort(new DOMException(`No answer`, `TimeoutError`));
      }, rG);
      try {
        return await s5(e, t, n, r.signal);
      } finally {
        clearTimeout(i);
      }
    },
    [c, a],
  );
  const y = d.useCallback(
    (e, t) => {
      const { data: n } = nN(g.current.shown, e);
      return (
        (function (e) {
          oW(
            (e.url === `/api/wear/cancel`
              ? (function (e) {
                  const t = e.findLastIndex(uW);
                  const n = e.slice(t);
                  return t >= 0 && n.every(e => dW(e) && !e.isSent && !e.isMaybeSent)
                    ? e.slice(0, t)
                    : null;
                })(tW)
              : null) ?? [...tW, e],
          );
        })({ ...e, text: t }),
        t && u(t, { undo: iG + e.key }),
        { ok: !0, rev: s.current, data: n }
      );
    },
    [s, u],
  );
  const b = d.useCallback(
    async (...[e, t, n, r]) => {
      r && f();
      try {
        if (!tN(e, t)) {
          return await _(() => v(e, t, n), r);
        }
        const a = { key: lW(), at: Date.now(), method: e, url: t, body: n };
        if (g.current.isOffline || cW()) {
          return y(a, r);
        }
        try {
          return await _(() => _W(a, wU), r);
        } catch (e) {
          if (!mW(e)) {
            throw e;
          }
          return (i(!0), y({ ...a, isMaybeSent: !0 }, r));
        }
      } catch (e) {
        u(e.message, { bad: !0 });
      }
    },
    [_, v, y, u, f, i],
  );
  const x = d.useCallback(async () => {
    const e = l?.undo?.startsWith(iG);
    f();
    const t = e ? await EW(l.undo.slice(6)) : l?.undo;
    t && (await b(`POST`, `/api/undo/${t}`, void 0, `Undone`));
  }, [l, b]);
  const S = d.useMemo(() => new Map(h?.items.map(e => [e.id, e])), [h]);
  if (
    (d.useEffect(() => {
      n && !r && vU(n);
    }, [n, r]),
    !h)
  ) {
    return F.jsx(F.Fragment, { children: o ? F.jsx(n5, { onRetry: c }) : t });
  }
  const C = {
    s: h,
    byId: e => S.get(e),
    offline: r,
    waiting: m,
    act: b,
    say: u,
    toast: l,
    dismiss: f,
    undo: x,
    refresh: c,
  };
  return F.jsx(aG.Provider, { value: C, children: e });
}
var hG = `modulepreload`;
var gG = function (e) {
  return `/` + e;
};
var _G = {};
var vG = {};
var yG = function (e) {
  return e.pathname.endsWith(`.css`);
};
var bG = function (e, t, n) {
  if (t in e) {
    return e[t];
  }
  const r = n();
  if (!r) {
    e[t] = void 0;
    return;
  }
  const i = r.then(
    () => {
      e[t] = void 0;
    },
    n => {
      throw (delete e[t], n);
    },
  );
  return ((e[t] = i), i);
};
var xG = function (e, t, n) {
  let r = Promise.resolve();
  if (t && t.length > 0) {
    let e;
    const i = document.querySelector(`meta[property=csp-nonce]`);
    const a = i?.nonce || i?.getAttribute(`nonce`);
    r = (function (e) {
      return Promise.all(
        e.map(e =>
          Promise.resolve(e).then(
            e => ({ status: `fulfilled`, value: e }),
            e => ({ status: `rejected`, reason: e }),
          ),
        ),
      );
    })(
      t
        .map(t => {
          var r;
          t = gG(t, n);
          const i =
            ((r = t),
            import.meta.resolve ? new URL(import.meta.resolve(r)) : new URL(r, import.meta.url));
          const o = yG(i);
          return bG(_G, i.href, () => {
            if (e === void 0) {
              e = { all: new Set(), styles: new Set() };
              const t = document.getElementsByTagName(`link`);
              for (let n = t.length - 1; n >= 0; n--) {
                const r = t[n];
                e.all.add(r.href), r.rel === `stylesheet` && e.styles.add(r.href);
              }
            }
            const t = o ? e.styles : e.all;
            const n = o ? vG[i.href] : void 0;
            if (!n && t.has(i.href)) {
              return;
            }
            const r = document.createElement(`link`);
            if (
              ((r.rel = o ? `stylesheet` : hG),
              o || (r.as = `script`),
              (r.crossOrigin = ``),
              (r.href = i.href),
              a && r.setAttribute(`nonce`, a),
              n && delete vG[i.href],
              n?.isConnected ? n.replaceWith(r) : document.head.appendChild(r),
              o)
            ) {
              return new Promise((e, t) => {
                const n = a => {
                  r.removeEventListener(`load`, n),
                    r.removeEventListener(`error`, n),
                    a.type === `error`
                      ? ((vG[i.href] = r), t(Error(`Unable to preload CSS for ${i}`)))
                      : e(a);
                };
                r.addEventListener(`load`, n), r.addEventListener(`error`, n);
              });
            }
          });
        })
        .filter(e => e !== void 0),
    );
  }
  function i(e) {
    const t = new Event(`vite:preloadError`, { cancelable: !0 });
    if (((t.payload = e), window.dispatchEvent(t), !t.defaultPrevented)) {
      throw e;
    }
  }
  return r.then(t => {
    for (const e of t || []) {
      e.status === `rejected` && i(e.reason);
    }
    return e().catch(i);
  });
};
var SG = { isOpen: !1, text: ``, isLoaded: !1, step: ``, voice: `off`, voiceProblem: `` };
var CG = new Set();
var wG = () => SG;
function TG(e) {
  Object.keys(e).every(t => SG[t] === e[t]) || ((SG = { ...SG, ...e }), CG.forEach(e => e()));
}
var EG = e => (
  CG.add(e),
  () => {
    CG.delete(e);
  }
);
var eK = () => d.useSyncExternalStore(EG, wG);
var tK = `(min-width: 1024px)`;
var nK = () => matchMedia(tK).matches;
var rK = null;
var iK = e => {
  rK = e;
};
function aK(e = {}) {
  Tn.flushSync(() =>
    TG({
      voiceProblem: ``,
      ...(`about` in e && { about: e.about }),
      ...(e.text !== void 0 && { text: e.text }),
      isOpen: !0,
    }),
  ),
    !nK() &&
      !history.state?.assistant &&
      history.pushState({ ...history.state, assistant: !0 }, ``),
    e.talk
      ? xG(
          () =>
            Promise.resolve()
              .then(() => cq)
              .then(e => e.startListening()),
          void 0,
        )
      : rK?.focus({ preventScroll: !0 }),
    e.send && e.text && sK();
}
function oK() {
  history.state?.assistant ? history.back() : TG({ isOpen: !1 });
}
async function sK() {
  const e = SG.text.trim();
  if (!e) {
    return;
  }
  const { say: t } = await xG(
    async () => {
      const { say: e } = await import(`./conversation-9LZsbBlc.js`).then(e => e.n);
      return { say: e };
    },
    __vite__mapDeps([0, 1]),
  );
  (await t(e)) && TG({ text: `` });
}
var cK = `Nothing heard`;
var lK = `Microphone is blocked. Allow it in the settings of the browser.`;
var uK = `No microphone found`;
function dK() {
  const { SpeechRecognition: e, webkitSpeechRecognition: t } = window;
  return e ?? t;
}
var fK = `Speaking does not work right now`;
var pK = { aborted: ``, 'not-allowed': lK, 'no-speech': cK, 'audio-capture': uK };
var mK = [`service-not-allowed`, `language-not-supported`];
var hK = 0.6;
function gK(e) {
  const t = new (dK())();
  (t.lang = navigator.language || `en-GB`),
    (t.interimResults = !0),
    (t.continuous = !1),
    (t.maxAlternatives = 1);
  const n = wG().text;
  let r = ``;
  let i = !1;
  (t.onresult = ({ results: t }) => {
    (r = Array.from(t, e => e[0].transcript).join(` `)),
      e.onLevel(hK),
      TG({ text: [n.trim(), r.trim()].filter(Boolean).join(` `) });
  }),
    (t.onerror = ({ error: t }) => {
      (i = !0), TG({ text: n }), mK.includes(t) ? e.onUnsupported() : e.onProblem(pK[t] ?? fK);
    }),
    (t.onend = () => {
      i || (TG({ text: n }), e.onHeard(r));
    }),
    e.onStart(e => {
      e ? ((i = !0), TG({ text: n, voice: `off` }), t.abort()) : t.stop();
    });
  try {
    t.start(), TG({ voice: `on` });
  } catch {
    e.onProblem(fK);
  }
}
var _K = -55;
var vK = 12;
var yK = 0.02;
var bK = 4;
var xK = 45e3;
var SK = 1600;
var CK = 7e3;
var wK = class {
  #e = 1 / 0;
  #t = 0;
  #n = 0;
  #r = -1;
  hear(e, t) {
    this.#r < 0 && ((this.#r = t), (this.#n = t)),
      (this.#e = Math.min(e, this.#e === 1 / 0 ? e : this.#e + yK));
    const n = e > Math.max(_K, this.#e + vK);
    n && ((this.#t += 1), (this.#n = t));
    const r = t - this.#r;
    return r > xK
      ? this.spoke
        ? `end`
        : `nothing`
      : this.spoke && t - this.#n > SK
        ? `end`
        : !this.spoke && r > CK
          ? `nothing`
          : n
            ? `speech`
            : `wait`;
  }
  get spoke() {
    return this.#t > bK;
  }
};
var TK = [`audio/webm;codecs=opus`, `audio/mp4`, `audio/ogg;codecs=opus`, `audio/webm`];
var EK = 32e3;
var eq = 50;
var tq = 1024;
var nq = () =>
  navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: !0, noiseSuppression: !0, autoGainControl: !0 },
  });
function rq(e, t) {
  const n = e.createAnalyser();
  n.fftSize = tq;
  const r = new Float32Array(tq);
  return (
    e.createMediaStreamSource(t).connect(n),
    () => {
      n.getFloatTimeDomainData(r);
      const e = r.reduce((e, t) => e + t * t, 0) / r.length;
      return 20 * Math.log10(Math.sqrt(e) || 1e-5);
    }
  );
}
var iq = e => Math.max(0, Math.min(1, (e + 60) / 50));
async function aq(e, t, n) {
  const r = t.split(`;`)[0];
  const i = r === `audio/mp4` ? `m4a` : r.split(`/`)[1];
  const a = new FormData();
  a.append(`seconds`, String(n)), a.append(`sound`, new Blob(e, { type: r }), `speech.${i}`);
  const { data: o } = await s5(`POST`, `/api/voice`, a);
  return o.text;
}
async function oq(e) {
  const t = new AudioContext();
  let n;
  t.resume();
  try {
    n = await nq();
  } catch (n) {
    t.close();
    const r = /NotAllowed|Security/.test(n.name);
    e.onProblem(r ? lK : uK);
    return;
  }
  sq(t, n, e);
}
function sq(e, t, n) {
  const r = TK.find(e => MediaRecorder.isTypeSupported(e));
  const i = new MediaRecorder(t, { ...(r && { mimeType: r }), audioBitsPerSecond: EK });
  const a = [];
  const o = new wK();
  const s = rq(e, t);
  const c = performance.now();
  let l = !1;
  const u = () => {
    clearInterval(d),
      i.state !== `inactive` && i.stop(),
      t.getTracks().forEach(e => e.stop()),
      e.close().catch(() => {});
  };
  const d = setInterval(() => {
    const t = s();
    if ((n.onLevel(iq(t)), e.state !== `running`)) {
      return;
    }
    const r = o.hear(t, performance.now());
    r === `end` ? u() : r === `nothing` && ((l = !0), u(), n.onProblem(cK));
  }, eq);
  t.getAudioTracks()[0].addEventListener(`ended`, u),
    (i.ondataavailable = ({ data: e }) => {
      e.size && a.push(e);
    }),
    (i.onstop = async () => {
      if (l) {
        return;
      }
      if (!a.length) {
        n.onProblem(cK);
        return;
      }
      TG({ voice: `reading` }), n.onLevel(0);
      const e = i.mimeType || r || `audio/webm`;
      const t = Math.round((performance.now() - c) / 1e3);
      try {
        n.onHeard(await aq(a, e, t));
      } catch (e) {
        n.onProblem(e.message);
      }
    }),
    n.onStart(e => {
      e && ((l = !0), TG({ voice: `off` })), u();
    }),
    i.start(),
    TG({ voice: `on` });
}
var cq = e({ startListening: () => bq });
var lq = 700;
var uq = null;
var dq = !1;
var fq = null;
function pq(e) {
  if (dq || !window.isSecureContext) {
    return null;
  }
  const t = !!navigator.mediaDevices?.getUserMedia && `MediaRecorder` in window;
  return e.can?.hear && t ? `server` : dK() ? `browser` : null;
}
function mq(e) {
  return (uq = pq(e));
}
var hq = e => {};
function gq(e) {
  return (
    (hq = e),
    () => {
      hq = () => {};
    }
  );
}
function _q() {
  (fq = null), hq(0);
}
function vq(e) {
  _q(), TG({ voice: `off`, voiceProblem: e });
}
var yq = {
  onStart: e => {
    fq = e;
  },
  onLevel: e => hq(e),
  onHeard: function (e) {
    _q();
    const t = e.trim();
    t
      ? (TG({ voice: `off`, text: [wG().text.trim(), t].filter(Boolean).join(` `) }),
        setTimeout(() => {
          wG().text.endsWith(t) && sK();
        }, lq))
      : vq(cK);
  },
  onProblem: vq,
  onUnsupported: () => {
    (dq = !0), (uq = null), vq(`Speaking does not work in this browser`);
  },
};
async function bq() {
  if (wG().voice === `off` && uq) {
    return (TG({ voice: `asking`, voiceProblem: `` }), uq === `server` ? oq(yq) : gK(yq));
  }
}
var xq = () => fq?.(!0);
var Sq = () => (wG().voice === `off` ? bq() : fq?.());
var Cq = 1500;
var wq = () =>
  xG(
    () => import(`./AssistantSidebar-Cf4Bk6HE.js`),
    __vite__mapDeps([2, 1, 3, 4, 0, 5, 6, 7, 8, 9, 10, 11, 12]),
  );
var Tq = d.lazy(async () => ({ default: (await wq()).AssistantSidebar }));
function Eq() {
  const { isOpen: e } = eK();
  return (
    d.useEffect(() => {
      const e = setTimeout(wq, Cq);
      const t = (function () {
        const e = () => {
          nK() || TG({ isOpen: !!history.state?.assistant });
        };
        return (e(), addEventListener(`popstate`, e), () => removeEventListener(`popstate`, e));
      })();
      return () => {
        clearTimeout(e), t();
      };
    }, []),
    e ? F.jsx(d.Suspense, { children: F.jsx(Tq, {}) }) : null
  );
}
function eJ() {
  const { name: e, id: t } = Cx();
  return e === `item` || e === `trip` ? t : void 0;
}
function tJ() {
  const { isOpen: e } = eK();
  const t = eJ();
  return F.jsxs(hy, {
    type: `button`,
    variant: `outline`,
    'aria-expanded': e,
    className: `mr-1 h-10! gap-1.5 px-3 max-sm:hidden pointer-coarse:h-11!`,
    onClick: () => (e ? oK() : aK({ about: t })),
    children: [F.jsx(E3, { size: 18, strokeWidth: 1.5 }), `Assistant`],
  });
}
function nJ() {
  const { s: e } = oG();
  const { isOpen: t } = eK();
  const n = eJ();
  const r = !!mq(e);
  return F.jsx(`button`, {
    type: `button`,
    'aria-expanded': t,
    onClick: () => aK({ about: n, talk: r }),
    'aria-label': `Assistant`,
    className: `group hit-x grid flex-1 place-items-center [-webkit-tap-highlight-color:transparent] sm:hidden`,
    children: F.jsx(`span`, {
      className: `grid size-12 place-items-center rounded-full border bg-secondary transition-[scale] duration-(--snap-time) ease-(--snap) group-active:scale-90 group-active:duration-75`,
      children: F.jsx(r ? t6 : E3, { size: 22, strokeWidth: 1.5, 'aria-hidden': `true` }),
    }),
  });
}
function rJ({ className: e, type: t, ...n }) {
  return F.jsx(`input`, {
    type: t,
    'data-slot': `input`,
    className: gn(
      `h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30`,
      `focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50`,
      `aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40`,
      e,
    ),
    ...n,
  });
}
async function iJ(e, t) {
  const { data: n } = await s5(`GET`, `/api/places?q=${encodeURIComponent(e.trim())}`, void 0, t);
  return n;
}
var aJ = 6;
var oJ = 2;
var sJ = 220;
function cJ(e) {
  const [t, n] = d.useState(null);
  return (
    d.useEffect(() => {
      const t =
        e &&
        (function () {
          const e = Intl.DateTimeFormat().resolvedOptions().timeZone;
          return /^(Etc|UTC|GMT)/.test(e ?? `UTC`) ? `` : e.split(`/`).at(-1).replaceAll(`_`, ` `);
        })();
      t &&
        iJ(t).then(
          e => n(e[0] ?? null),
          () => {},
        );
    }, [e]),
    t
  );
}
function lJ(e) {
  const [t, n] = d.useState(``);
  const [r, i] = d.useState(null);
  const [a, o] = d.useState(0);
  const [s, c] = d.useState(``);
  const [l, u] = d.useState(!1);
  const f = d.useRef(!0);
  const p = d.useRef(!1);
  d.useEffect(() => {
    if (f.current) {
      f.current = !1;
      return;
    }
    const n = t.trim();
    if (((p.current = !1), c(``), n.length < oJ)) {
      i(null), u(!1);
      return;
    }
    const r = new AbortController();
    const a = t => {
      i(t.slice(0, aJ)), o(0), u(!1), p.current && t[0] && e(t[0]);
    };
    const s = e => {
      e.name !== `AbortError` && (i(null), c(e.message), u(!1));
    };
    u(!0);
    const l = setTimeout(() => iJ(n, r.signal).then(a, s), sJ);
    return () => {
      clearTimeout(l), r.abort();
    };
  }, [t]);
  const m = () => {
    l ? (p.current = !0) : r?.length && e(r[a]);
  };
  return {
    query: t,
    setQuery: n,
    places: r,
    selected: a,
    setSelected: o,
    error: s,
    isBusy: l,
    pickSelected: m,
    handleKey: e => {
      if (e.key === `Enter`) {
        e.preventDefault(), m();
        return;
      }
      if (!r?.length || (e.key !== `ArrowDown` && e.key !== `ArrowUp`)) {
        return;
      }
      e.preventDefault();
      const t = e.key === `ArrowDown` ? 1 : r.length - 1;
      o(e => (e + t) % r.length);
    },
  };
}
function uJ({ name: e, region: t, country: n }) {
  return [t !== e && t, n].filter(Boolean).join(`, `);
}
function dJ({ onPick: e, hasSuggestion: t, hasAutoFocus: n }) {
  const r = d.useId();
  const i = cJ(t);
  const a = lJ(e);
  const { query: o, places: s, selected: c, error: l, isBusy: u } = a;
  const f = !!s?.length;
  return F.jsxs(`div`, {
    className: `grid justify-items-start gap-3`,
    children: [
      F.jsxs(`div`, {
        className: `flex w-full items-center gap-2`,
        children: [
          F.jsx(rJ, {
            value: o,
            onChange: e => a.setQuery(e.target.value),
            onKeyDown: a.handleKey,
            'aria-label': `Town`,
            placeholder: `Town`,
            className: `h-11`,
            autoComplete: `off`,
            autoCorrect: `off`,
            spellCheck: !1,
            enterKeyHint: `search`,
            autoFocus: n,
            role: `combobox`,
            'aria-expanded': f,
            'aria-controls': r,
            'aria-autocomplete': `list`,
            'aria-activedescendant': f ? `${r}-${c}` : void 0,
          }),
          o.trim().length > 1 &&
            F.jsx(hy, {
              type: `button`,
              variant: `outline`,
              disabled: !u && !f,
              onClick: a.pickSelected,
              children: `Save`,
            }),
        ],
      }),
      f &&
        F.jsx(`ul`, {
          id: r,
          role: `listbox`,
          'aria-label': `Places`,
          className: `w-full divide-y border-y`,
          children: s.map((t, n) =>
            F.jsxs(
              `li`,
              {
                id: `${r}-${n}`,
                role: `option`,
                'aria-selected': n === c,
                onClick: () => e(t),
                onPointerMove: () => a.setSelected(n),
                className: `flex min-h-11 cursor-pointer items-center justify-between gap-4 px-3 py-2 text-sm aria-selected:bg-muted`,
                children: [
                  F.jsx(`span`, { children: t.name }),
                  F.jsx(`span`, {
                    className: `text-right text-[13px] text-muted-foreground`,
                    children: uJ(t),
                  }),
                ],
              },
              `${t.lat},${t.lon}`,
            ),
          ),
        }),
      s &&
        !f &&
        !u &&
        F.jsx(`p`, {
          className: `text-sm text-muted-foreground`,
          role: `status`,
          children: `No town found`,
        }),
      l && F.jsx(`p`, { className: `text-sm text-destructive`, role: `alert`, children: l }),
      i && !o && F.jsx(fJ, { town: i, onPick: e }),
    ],
  });
}
function fJ({ town: e, onPick: t }) {
  const n = uJ(e);
  return F.jsx(hy, {
    type: `button`,
    variant: `outline`,
    size: `sm`,
    className: `max-w-full`,
    onClick: () => t(e),
    children: F.jsxs(`span`, { className: `truncate`, children: [e.name, n && `, ${n}`] }),
  });
}
var pJ = (e, { opacity: t }) => ox(e, [{ opacity: t }, { opacity: 0 }], x8.move, { stays: !0 });
function mJ(e, { transform: t, opacity: n, speed: r }) {
  if (rx()) {
    return pJ(e, { opacity: n });
  }
  const i = e.offsetHeight - new DOMMatrixReadOnly(t).m42;
  return ox(e, [{ transform: t }, { transform: `translateY(100%)` }], x8.sheet, {
    speed: i > 0 ? r / i : 0,
    stays: !0,
  });
}
var hJ = !1;
function gJ(e) {
  hJ = !0;
  try {
    e();
  } finally {
    hJ = !1;
  }
}
var _J = () => !hJ && !document.hidden;
var vJ = new WeakMap();
var yJ = (e, t) => vJ.set(e, t);
function bJ(e) {
  (e.inert = !0),
    (e.dataset.leaving = ``),
    e.setAttribute(`aria-hidden`, `true`),
    e.removeAttribute(`role`),
    e.removeAttribute(`id`);
}
var xJ = (e, t) => {
  const n = () => e.remove();
  t.finished.then(n, n);
};
function SJ(e) {
  const t = [e, ...e.querySelectorAll(`*`)]
    .filter(({ scrollTop: e, scrollLeft: t }) => e || t)
    .map(({ scrollTop: e, scrollLeft: t }, n, r) => ({ element: r[n], top: e, left: t }));
  return () => {
    for (const { element: e, top: n, left: r } of t) {
      e.scrollTo({ top: n, left: r, behavior: `instant` });
    }
  };
}
function CJ(e, t) {
  d.useLayoutEffect(() => {
    const n = e.current;
    if (n) {
      return () => {
        if (!_J()) {
          return;
        }
        const { transform: e, opacity: r } = getComputedStyle(n);
        const i = SJ(n);
        queueMicrotask(() => {
          if (n.isConnected) {
            return;
          }
          bJ(n), document.body.append(n), i();
          const a = t(n, { transform: e, opacity: r, speed: vJ.get(n) ?? 0 });
          a ? xJ(n, a) : n.remove();
        });
      };
    }
  }, []);
}
var wJ = 0.18;
var TJ = 0.5;
var EJ = 80;
var eY = 0.12;
var tY = 150;
var nY = e => !!e.closest(`input[type=range], [role=slider]`);
function rY(e, t) {
  let n = e;
  for (; n; ) {
    if (n.scrollTop > 0) {
      return !0;
    }
    n = n === t ? null : n.parentElement;
  }
  return !1;
}
var iY = e => new DOMMatrixReadOnly(getComputedStyle(e).transform).m42;
function aY(e, t) {
  const n = t().toward === `down` ? 1 : -1;
  let r = null;
  const i = r => {
    (e.style.transform = `translateY(${r}px)`),
      t().onMove?.(1 - Math.min(1, Math.max(0, (r * n) / e.offsetHeight)));
  };
  const a = (n, r) => {
    (e.style.transform = ``),
      t().onMove?.(1),
      n &&
        !rx() &&
        ox(e, [{ transform: `translateY(${n}px)` }, { transform: `none` }], x8.sheet, {
          speed: -r / n,
        });
  };
  const o = ({ touches: n, target: i }) => {
    const a = n.length === 1;
    if (r?.isFollowing) {
      return;
    }
    if (!(a && t().isOn() && !nY(i)) || rY(i, e)) {
      r = null;
      return;
    }
    const [{ clientX: o, clientY: s }] = n;
    r = { x: o, y: s, start: 0, offset: 0, isFollowing: !1, trace: [] };
  };
  const s = t => {
    if (!r) {
      return;
    }
    const [{ clientX: a, clientY: o }] = t.touches;
    const s = o - r.y;
    if (!r.isFollowing) {
      if (!(s * n > 0 && Math.abs(s) > Math.abs(a - r.x)) || !t.cancelable) {
        r = null;
        return;
      }
      (r.isFollowing = !0), (r.start = iY(e)), (r.y = o), (e.style.animation = `none`);
      for (const t of e.getAnimations()) {
        t.cancel();
      }
    }
    t.preventDefault();
    const c = r.start + o - r.y;
    (r.offset = c * n > 0 ? c : c * eY),
      (r.trace = [...r.trace.slice(-8), { at: t.timeStamp, y: o }]),
      i(r.offset);
  };
  const c = i => {
    if (!r?.isFollowing) {
      r = null;
      return;
    }
    const { offset: o, trace: s } = r;
    r = null;
    const c =
      i.timeStamp - (s.at(-1)?.at ?? 0) > EJ
        ? 0
        : (function (e) {
            const t = e.at(-1);
            const n = e.find(({ at: e }) => t && t.at - e < EJ);
            return n && t && t.at > n.at ? ((t.y - n.y) / (t.at - n.at)) * 1e3 : 0;
          })(s);
    const l = (o + c * wJ) * n;
    i.type === `touchcancel` || l < e.offsetHeight * TJ
      ? a(o, c)
      : (yJ(e, c),
        t().onAway(),
        setTimeout(() => {
          e.isConnected && !(`leaving` in e.dataset) && a(o, 0);
        }, tY));
  };
  return (
    e.addEventListener(`touchstart`, o, { passive: !0 }),
    e.addEventListener(`touchmove`, s, { passive: !1 }),
    e.addEventListener(`touchend`, c),
    e.addEventListener(`touchcancel`, c),
    () => {
      e.removeEventListener(`touchstart`, o),
        e.removeEventListener(`touchmove`, s),
        e.removeEventListener(`touchend`, c),
        e.removeEventListener(`touchcancel`, c);
    }
  );
}
function oY(e, t) {
  const n = d.useRef(t);
  (n.current = t), d.useEffect(() => (e.current ? aY(e.current, () => n.current) : void 0), []);
}
function sY({ ...e }) {
  return F.jsx(xf, { 'data-slot': `dialog`, ...e });
}
function cY({ ...e }) {
  return F.jsx(Tf, { 'data-slot': `dialog-portal`, ...e });
}
var lY = `(min-width: 640px)`;
var uY = () => !matchMedia(lY).matches;
function dY(e, t) {
  if (uY() || rx()) {
    return mJ(e, t);
  }
  const { opacity: n, transform: r } = t;
  return ox(
    e,
    [
      { opacity: n, transform: r },
      { opacity: 0, transform: `scale(.96)` },
    ],
    x8.move,
    { stays: !0 },
  );
}
function fY(e, t) {
  const n = e.previousElementSibling;
  return (n?.matches(`[data-slot=dialog-content][data-leaving]`) && n.before(e), pJ(e, t));
}
function pY({ className: e, ref: t, ...n }) {
  return (
    CJ(t, fY),
    F.jsx(ep, {
      ref: t,
      'data-slot': `dialog-overlay`,
      className: gn(`fixed inset-0 z-50 animate-fade bg-black/50`, e),
      ...n,
    })
  );
}
var mY = e => {
  const t = d.useRef(null);
  return (d.useImperativeHandle(e, () => t.current), t);
};
function hY({ children: e, ...t }) {
  return F.jsx(cY, { 'data-slot': `dialog-portal`, children: F.jsx(gY, { ...t, children: e }) });
}
function gY({ className: e, children: t, showCloseButton: n = !0, onPullDown: r, ref: i, ...a }) {
  const o = mY(i);
  const s = d.useRef(null);
  return (
    CJ(o, dY),
    oY(o, {
      toward: `down`,
      isOn: () => !!r && uY(),
      onMove: e => {
        s.current?.style.setProperty(`opacity`, String(e));
      },
      onAway: () => r?.(),
    }),
    F.jsxs(F.Fragment, {
      children: [
        F.jsx(pY, { ref: s }),
        F.jsxs(ip, {
          ref: o,
          'data-slot': `dialog-content`,
          className: gn(
            `fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 outline-none max-sm:animate-sheet sm:max-w-lg sm:animate-pop`,
            e,
          ),
          ...a,
          children: [
            r &&
              F.jsx(`span`, {
                'aria-hidden': `true`,
                className: `absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-input sm:hidden`,
              }),
            t,
            n &&
              F.jsxs(up, {
                'data-slot': `dialog-close`,
                className: `absolute top-2 right-2 grid size-11 press place-items-center rounded-md text-muted-foreground hover:text-foreground [&_svg]:size-5`,
                children: [
                  F.jsx(v8, {}),
                  F.jsx(`span`, { className: `sr-only`, children: `Close` }),
                ],
              }),
          ],
        }),
      ],
    })
  );
}
function _Y({ className: e, ...t }) {
  return F.jsx(`div`, {
    'data-slot': `dialog-header`,
    className: gn(`flex flex-col gap-2 text-center sm:text-left`, e),
    ...t,
  });
}
function vY({ className: e, ...t }) {
  return F.jsx(cp, {
    'data-slot': `dialog-title`,
    className: gn(`text-lg leading-none font-semibold`, e),
    ...t,
  });
}
var yY = d.createContext(!1);
function bY(e) {
  return d.useContext(yY) ? F.jsx(SY, { ...e }) : F.jsx(wY, { ...e });
}
function xY() {
  const e = d.useRef(document.activeElement);
  return () => {
    e.current?.isConnected && e.current.focus({ preventScroll: !0 });
  };
}
function SY({ title: e, close: t, children: n }) {
  const r = d.useRef(null);
  const i = xY();
  return (
    d.useEffect(() => (r.current?.focus({ preventScroll: !0 }), i), []),
    F.jsxs(`section`, {
      ref: r,
      role: `dialog`,
      'aria-label': e,
      tabIndex: -1,
      onKeyDown: e => {
        e.key === `Escape` && t();
      },
      className: `grid animate-fade gap-4 outline-none`,
      children: [
        F.jsxs(`div`, {
          className: `flex min-h-11 items-center justify-between gap-3`,
          children: [
            F.jsx(`h2`, { className: `text-base font-medium`, children: e }),
            F.jsx(hy, {
              type: `button`,
              variant: `ghost`,
              size: `icon`,
              className: `-mr-2.5`,
              'aria-label': `Close`,
              title: `Close`,
              onClick: t,
              children: F.jsx(b8, { name: `close` }),
            }),
          ],
        }),
        n,
      ],
    })
  );
}
var CY = e => !!e?.closest(`#toast`);
function wY({ title: e, close: t, children: n, isWide: r }) {
  const i = d.useRef(null);
  const a = xY();
  return F.jsx(sY, {
    open: !0,
    onOpenChange: e => !e && t(),
    children: F.jsxs(hY, {
      ref: i,
      tabIndex: -1,
      'aria-describedby': void 0,
      onPullDown: t,
      onInteractOutside: e => {
        CY(e.detail.originalEvent.target) && e.preventDefault();
      },
      onOpenAutoFocus: e => {
        i.current?.querySelector(`[autofocus]`) ||
          (e.preventDefault(), i.current?.focus({ preventScroll: !0 }));
      },
      onCloseAutoFocus: e => {
        e.preventDefault(), a();
      },
      className: gn(
        `max-h-[92dvh] max-sm:max-h-[min(92dvh,calc(100dvh-3.75rem-env(safe-area-inset-top,0px)))] gap-5 overflow-y-auto overscroll-contain rounded-lg p-5 outline-none max-sm:top-auto max-sm:bottom-0 max-sm:max-w-none max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]`,
        r ? `sm:max-w-4xl` : `sm:max-w-lg`,
      ),
      children: [
        F.jsx(_Y, {
          className: `text-left`,
          children: F.jsx(vY, { className: `pr-8 text-base font-medium`, children: e }),
        }),
        n,
      ],
    }),
  });
}
var TY = `AE:AED AL:ALL AM:AMD AR:ARS AT:EUR AU:AUD AZ:AZN BA:BAM BE:EUR BG:EUR BH:BHD
  BO:BOB BR:BRL CA:CAD CH:CHF CL:CLP CN:CNY CO:COP CR:CRC CY:EUR CZ:CZK DE:EUR
  DK:DKK DO:DOP DZ:DZD EC:USD EE:EUR EG:EGP ES:EUR FI:EUR FR:EUR GB:GBP GE:GEL
  GH:GHS GR:EUR GT:GTQ HK:HKD HR:EUR HU:HUF ID:IDR IE:EUR IL:ILS IN:INR IS:ISK
  IT:EUR JM:JMD JO:JOD JP:JPY KE:KES KR:KRW KW:KWD KZ:KZT LB:LBP LI:CHF LK:LKR
  LT:EUR LU:EUR LV:EUR MA:MAD MC:EUR MD:MDL ME:EUR MK:MKD MT:EUR MU:MUR MX:MXN
  MY:MYR NG:NGN NL:EUR NO:NOK NZ:NZD OM:OMR PA:USD PE:PEN PH:PHP PK:PKR PL:PLN
  PR:USD PT:EUR PY:PYG QA:QAR RO:RON RS:RSD SA:SAR SE:SEK SG:SGD SI:EUR SK:EUR
  SM:EUR SN:XOF TH:THB TN:TND TR:TRY TT:TTD TW:TWD TZ:TZS UA:UAH UG:UGX US:USD
  UY:UYU UZ:UZS VN:VND ZA:ZAR ZM:ZMW`
  .split(/\s+/)
  .map(e => e.split(`:`));
var EY = new Map(TY);
var eX = new Intl.DisplayNames(`en-GB`, { type: `region` });
var tX = new Intl.DisplayNames(`en-GB`, { type: `currency` });
var nX = e => EY.get(e);
function rX(e, t) {
  try {
    return e.of(t) ?? t;
  } catch {
    return t;
  }
}
var iX = e => rX(eX, e);
var aX = e => rX(tX, e);
function oX(e, t, n) {
  return [...new Set(n ? [...e, n] : e)]
    .map(e => [e, t(e)])
    .sort(([, e], [, t]) => e.localeCompare(t));
}
var sX = e =>
  oX(
    TY.map(([e]) => e),
    iX,
    e,
  );
var cX = e =>
  oX(
    TY.map(([, e]) => e),
    aX,
    e,
  );
function lX({ ...e }) {
  return F.jsx(i0, { 'data-slot': `select`, ...e });
}
function uX({ ...e }) {
  return F.jsx(nv, { 'data-slot': `select-group`, ...e });
}
function dX({ ...e }) {
  return F.jsx(c0, { 'data-slot': `select-value`, ...e });
}
function fX({ className: e, size: t = `default`, children: n, ...r }) {
  return F.jsxs(o0, {
    'data-slot': `select-trigger`,
    'data-size': t,
    className: gn(
      `flex w-fit items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 dark:border-input dark:bg-input/30 text-sm whitespace-nowrap transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2  dark:hover:bg-input/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground`,
      e,
    ),
    ...r,
    children: [n, F.jsx(l0, { asChild: !0, children: F.jsx(v2, { className: `size-4` }) })],
  });
}
function pX({
  className: e,
  children: t,
  position: n = `item-aligned`,
  align: r = `center`,
  ...i
}) {
  return F.jsx(f0, {
    children: F.jsxs(m0, {
      'data-slot': `select-content`,
      className: gn(
        `relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95`,
        n === `popper` &&
          `data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1`,
        e,
      ),
      position: n,
      align: r,
      ...i,
      children: [
        F.jsx(gX, {}),
        F.jsx(E0, {
          className: gn(
            `p-1`,
            n === `popper` &&
              `h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1`,
          ),
          children: t,
        }),
        F.jsx(_X, {}),
      ],
    }),
  });
}
function mX({ className: e, ...t }) {
  return F.jsx(U, {
    'data-slot': `select-label`,
    className: gn(`px-2 py-1.5 text-xs text-muted-foreground`, e),
    ...t,
  });
}
function hX({ className: e, children: t, ...n }) {
  return F.jsxs(sv, {
    'data-slot': `select-item`,
    className: gn(
      `relative flex min-h-11 w-full cursor-default items-center pointer-fine:min-h-8 gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2`,
      e,
    ),
    ...n,
    children: [
      F.jsx(`span`, {
        'data-slot': `select-item-indicator`,
        className: `absolute right-2 flex size-3.5 items-center justify-center`,
        children: F.jsx(dv, { children: F.jsx(g2, { className: `size-4` }) }),
      }),
      F.jsx(lv, { children: t }),
    ],
  });
}
function gX({ className: e, ...t }) {
  return F.jsx(pv, {
    'data-slot': `select-scroll-up-button`,
    className: gn(`flex cursor-default items-center justify-center py-1`, e),
    ...t,
    children: F.jsx(S2, { className: `size-4` }),
  });
}
function _X({ className: e, ...t }) {
  return F.jsx(hv, {
    'data-slot': `select-scroll-down-button`,
    className: gn(`flex cursor-default items-center justify-center py-1`, e),
    ...t,
    children: F.jsx(v2, { className: `size-4` }),
  });
}
function vX({ className: e, size: t = `default`, ...n }) {
  return F.jsx(sy, {
    'data-slot': `switch`,
    'data-size': t,
    className: gn(
      `peer group/switch inline-flex shrink-0 items-center rounded-full border border-transparent transition-[background-color,box-shadow] duration-200 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-6 data-[size=default]:w-10 data-[size=sm]:h-3.5 data-[size=sm]:w-6 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input dark:data-[state=unchecked]:bg-input/80`,
      e,
    ),
    ...n,
    children: F.jsx(ly, {
      'data-slot': `switch-thumb`,
      className: gn(
        `pointer-events-none block rounded-full bg-background ring-0 transition-[translate,width] duration-(--snap-time) ease-(--snap) group-data-[size=default]/switch:h-5 group-data-[size=default]/switch:w-5 group-data-[size=default]/switch:group-active/switch:w-6 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-[state=checked]:translate-x-[calc(38px-100%)] group-data-[size=sm]/switch:data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0 dark:data-[state=checked]:bg-primary-foreground dark:data-[state=unchecked]:bg-foreground`,
      ),
    }),
  });
}
var yX = `h-11 pointer-fine:h-9`;
var bX = ({ label: e, ...t }) =>
  F.jsx(hy, { type: `button`, variant: `outline`, size: `sm`, 'aria-label': e, ...t });
var xX = ({ label: e, isOn: t, onChange: n }) =>
  F.jsxs(`label`, {
    className: gn(`-my-1 flex cursor-pointer items-center pl-4`, yX),
    children: [
      F.jsx(`span`, { className: `sr-only`, children: e }),
      F.jsx(vX, { checked: t, onCheckedChange: n }),
    ],
  });
var SX = ({ label: e, value: t, onChange: n, options: r }) =>
  F.jsxs(lX, {
    value: t,
    onValueChange: n,
    children: [
      F.jsx(fX, {
        'aria-label': e,
        className: `h-11! pointer-fine:h-9! max-w-[11.5rem] sm:max-w-64`,
        children: F.jsx(dX, {}),
      }),
      F.jsx(pX, {
        position: `popper`,
        align: `end`,
        className: `max-h-80`,
        children: r.map(([e, t]) =>
          F.jsx(hX, { value: e, className: `min-h-11 pointer-fine:min-h-8`, children: t }, e),
        ),
      }),
    ],
  });
function CX({ label: e, value: t, onSave: n, ...r }) {
  const [i, a] = d.useState(t);
  d.useEffect(() => a(t), [t]);
  const o = () => {
    const e = i.trim();
    e !== t && n(e);
  };
  const s = e => {
    e.key === `Enter` && e.currentTarget.blur(), e.key === `Escape` && a(t);
  };
  return F.jsx(rJ, {
    ...r,
    'aria-label': e,
    className: gn(`w-44 sm:w-56`, yX),
    value: i,
    onChange: e => a(e.target.value),
    onBlur: o,
    onKeyDown: s,
  });
}
var wX = ({ icon: e, title: t, note: n, children: r }) =>
  F.jsxs(`div`, {
    className: `flex min-h-15 items-center gap-4 py-2`,
    children: [
      e && F.jsx(`span`, { className: `grid w-6 shrink-0 place-items-center`, children: e }),
      F.jsxs(`div`, {
        className: `min-w-0 flex-1`,
        children: [
          F.jsx(`h3`, { className: `text-sm font-normal`, children: t }),
          n &&
            F.jsx(`p`, {
              className: `text-[13px] text-muted-foreground [overflow-wrap:anywhere]`,
              children: n,
            }),
        ],
      }),
      r && F.jsx(`div`, { className: `flex shrink-0 items-center gap-2`, children: r }),
    ],
  });
var TX = ({ children: e }) =>
  F.jsx(`div`, { className: `divide-y border-y empty:hidden`, children: e });
var EX = [`general`, `connections`, `alerts`, `tablet`, `data`, `account`];
var eZ = (e, t) => e.find(e => e.id === t);
function tZ() {
  const { act: e } = oG();
  return (t, n = `Saved`) => e(`PATCH`, `/api/settings`, t, n);
}
function nZ({ name: e, lat: t, lon: n, code: r }, i) {
  const a = { name: e, lat: t, lon: n };
  const o = r && nX(r);
  return o && r !== i ? { place: a, country: r, currency: o } : { place: a };
}
function rZ({ close: e }) {
  const { s: t } = oG();
  const n = tZ();
  const { place: r, country: i } = t.settings;
  const a = eZ(t.integrations, `weather`);
  return F.jsxs(bY, {
    title: `Your town`,
    close: e,
    children: [
      r &&
        F.jsx(TX, {
          children: F.jsx(wX, {
            title: r.name,
            note: a?.state === `error` ? a.detail : void 0,
            children: F.jsx(bX, {
              label: `Remove ${r.name}`,
              onClick: async () => {
                (await n({ place: null }, `Removed`)) && e();
              },
              children: `Remove`,
            }),
          }),
        }),
      F.jsx(dJ, {
        onPick: async t => {
          (await n(nZ(t, i))) && e();
        },
        hasSuggestion: !r,
        hasAutoFocus: !r,
      }),
    ],
  });
}
var iZ = { codes: /^3$/, word: `Cloudy`, icon: h4 };
var aZ = [
  { codes: /^0$/, word: `Clear`, icon: pb, nightIcon: a6 },
  { codes: /^[12]$/, word: `Partly cloudy`, icon: p4, nightIcon: s4 },
  iZ,
  { codes: /^4[58]$/, word: `Fog`, icon: t4 },
  { codes: /^5\d$/, word: `Drizzle`, icon: E2 },
  { codes: /^(6[67])$/, word: `Freezing rain`, icon: r4 },
  { codes: /^(6[1-5]|8[0-2])$/, word: `Rain`, icon: l4 },
  { codes: /^(7\d|8[56])$/, word: `Snow`, icon: d4 },
  { codes: /^9\d$/, word: `Thunderstorm`, icon: a4 },
];
var oZ = 61;
var sZ = 3;
function cZ(e) {
  const t = String(e.code ?? (e.rain ? oZ : sZ));
  return aZ.find(e => e.codes.test(t)) ?? iZ;
}
var lZ = e => cZ(e).word;
var uZ = e => /^(7\d|8[56])$/.test(String(e.code));
var dZ = 0.2;
var fZ = 40;
var pZ = e => `${Math.round(e)}°`;
var mZ = e => new Date(e).getHours().toString().padStart(2, `0`);
var hZ = e => new Date(e).toLocaleDateString(`sv`);
var gZ = e => e.rain >= dZ && (e.chance ?? 100) >= fZ;
function _Z(e, t) {
  const n = new Date(t).setHours(24, 0, 0, 0);
  const r = e.hours.filter(e => e.at + 36e5 > t && e.at < n && gZ(e));
  if (!r.length) {
    return ``;
  }
  const i = r.some(uZ) ? `Snow` : `Rain`;
  const a = r[0].at;
  const o = r.findIndex((e, t) => t > 0 && e.at - r[t - 1].at > 54e5);
  const s = (o < 0 ? r.at(-1) : r[o - 1]).at + S7;
  const c = s >= n;
  return a <= t
    ? c
      ? `${i} for the rest of the day`
      : `${i} until ${mZ(s)}:00`
    : c
      ? `${i} from ${mZ(a)}:00`
      : `${i} ${mZ(a)}:00 to ${mZ(s)}:00`;
}
function vZ(e, t, n) {
  const r = e.hours.filter(e => e.at + S7 > t).slice(0, n);
  const i = Math.abs(t - e.fetched) < 2 * S7;
  if (!r.length || !i || !e.now) {
    return r;
  }
  const [a, ...o] = r;
  return [{ ...a, ...e.now, rain: a.rain, at: a.at }, ...o];
}
function yZ(e, t) {
  const n = vZ(e, t, 1)[0] ?? e.now;
  const r = e.days.find(e => e.date === hZ(t)) ?? e.days[0];
  return {
    sky: n,
    temperature: pZ(n.temp),
    word: _Z(e, t) || lZ(n),
    range: r && { low: pZ(r.min), high: pZ(r.max) },
  };
}
function bZ({ sky: e, size: t = 20 }) {
  const { icon: n, nightIcon: r } = cZ(e);
  const i = e.night && r ? r : n;
  return F.jsx(i, { size: t, strokeWidth: 1.5, 'aria-hidden': `true`, className: `shrink-0` });
}
var xZ = 36;
var SZ = 10;
var CZ = 20;
var wZ = ({ chance: e }) => (e ?? 0) >= CZ;
function TZ({ forecast: e, now: t, close: n }) {
  const r = hZ(t);
  const i = e.days.filter(e => e.date >= r).slice(0, SZ);
  const a = { low: Math.min(...i.map(e => e.min)), high: Math.max(...i.map(e => e.max)) };
  return F.jsxs(bY, {
    title: e.place,
    close: n,
    isWide: !0,
    children: [
      F.jsx(EZ, { current: e.now, today: i[0] }),
      F.jsx(eQ, { hours: vZ(e, t, xZ), now: t }),
      F.jsx(`ul`, {
        className: `divide-y`,
        'aria-label': `Next days`,
        children: i.map(e => F.jsx(nQ, { day: e, isToday: e.date === r, scale: a }, e.date)),
      }),
    ],
  });
}
function EZ({ current: e, today: t }) {
  const n = [
    [`Feels like`, pZ(e.feels)],
    [`Wind`, e.wind === void 0 ? void 0 : `${e.wind} km/h`],
    [`Humidity`, e.humidity === void 0 ? void 0 : `${e.humidity}%`],
    [`Sunrise`, t?.sunrise ? aH(t.sunrise) : void 0],
    [`Sunset`, t?.sunset ? aH(t.sunset) : void 0],
  ];
  return F.jsx(`dl`, {
    className: `grid grid-cols-3 gap-x-6 gap-y-3 sm:grid-cols-5`,
    children: n
      .filter(([, e]) => e)
      .map(([e, t]) =>
        F.jsxs(
          `div`,
          {
            children: [
              F.jsx(`dt`, { className: `text-[13px] text-muted-foreground`, children: e }),
              F.jsx(`dd`, { className: `text-sm tabular-nums`, children: t }),
            ],
          },
          e,
        ),
      ),
  });
}
function eQ({ hours: e, now: t }) {
  const n = e.some(wZ);
  return F.jsx(`ul`, {
    className: `-mx-5 flex gap-1 overflow-x-auto border-y px-5 py-3 [scrollbar-width:thin]`,
    'aria-label': `Next hours`,
    tabIndex: 0,
    children: e.map(e =>
      F.jsxs(
        `li`,
        {
          className: `grid shrink-0 content-start justify-items-center gap-1.5 text-[13px] leading-none whitespace-nowrap tabular-nums w-13`,
          children: [
            F.jsx(`span`, {
              className: `text-muted-foreground`,
              children: e.at <= t ? `Now` : mZ(e.at),
            }),
            F.jsx(bZ, { sky: e, size: 24 }),
            F.jsx(`span`, { className: `text-[15px]`, children: pZ(e.temp) }),
            n && F.jsx(`span`, { className: `h-[1em]`, children: wZ(e) && `${e.chance}%` }),
          ],
        },
        e.at,
      ),
    ),
  });
}
var tQ = e => new Date(`${e}T12:00`).toLocaleDateString(`en-GB`, { weekday: `long` }).slice(0, 3);
function nQ({ day: e, isToday: t, scale: n }) {
  return F.jsxs(`li`, {
    className: `flex min-h-12 items-center gap-3 text-sm`,
    children: [
      F.jsxs(`span`, {
        className: `w-20 shrink-0`,
        children: [
          t ? `Today` : tQ(e.date),
          !t &&
            F.jsxs(`span`, {
              className: `text-muted-foreground`,
              children: [` `, +e.date.slice(8)],
            }),
        ],
      }),
      F.jsxs(`span`, {
        className: `flex w-16 shrink-0 items-center gap-1.5`,
        title: lZ(e),
        children: [
          F.jsx(bZ, { sky: e }),
          wZ(e) &&
            F.jsxs(`span`, {
              className: `text-[13px] text-muted-foreground tabular-nums`,
              children: [e.chance, `%`],
            }),
          F.jsx(`span`, { className: `sr-only`, children: lZ(e) }),
        ],
      }),
      F.jsx(`span`, {
        className: `w-9 shrink-0 text-right text-muted-foreground tabular-nums`,
        children: pZ(e.min),
      }),
      F.jsx(rQ, { day: e, scale: n }),
      F.jsx(`span`, { className: `w-9 shrink-0 tabular-nums`, children: pZ(e.max) }),
      F.jsx(`span`, {
        className: `w-18 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums max-sm:hidden`,
        children: e.wind !== void 0 && `${e.wind} km/h`,
      }),
    ],
  });
}
function rQ({ day: e, scale: { low: t, high: n } }) {
  const r = Math.max(1, n - t);
  return F.jsx(`span`, {
    className: `relative h-1 min-w-10 flex-1 rounded-full bg-muted`,
    'aria-hidden': `true`,
    children: F.jsx(`span`, {
      className: `absolute inset-y-0 rounded-full bg-foreground`,
      style: { left: `${((e.min - t) / r) * 100}%`, right: `${((n - e.max) / r) * 100}%` },
    }),
  });
}
function iQ({ forecast: e, now: t, isInBar: n }) {
  const [r, i] = d.useState(!1);
  const { sky: a, temperature: o, word: s, range: c } = yZ(e, t);
  return F.jsxs(F.Fragment, {
    children: [
      F.jsxs(`button`, {
        type: `button`,
        'aria-haspopup': `dialog`,
        'aria-label': `Weather in ${e.place}, ${o}, ${s}`,
        onClick: () => i(!0),
        className: gn(
          `flex items-center text-left text-sm`,
          n ? `min-h-11 min-w-0 gap-2 px-1` : `min-h-12 w-full gap-2.5 border-b hover:bg-muted/50`,
        ),
        children: [
          F.jsx(bZ, { sky: a }),
          F.jsx(`span`, { className: `text-base font-medium tabular-nums`, children: o }),
          F.jsx(`span`, { className: `min-w-0 flex-1 truncate`, children: s }),
          c &&
            !n &&
            F.jsxs(`span`, {
              className: `shrink-0 text-muted-foreground tabular-nums`,
              children: [c.low, ` to `, c.high],
            }),
          !n && F.jsx(b8, { name: `next`, size: 18 }),
        ],
      }),
      r && F.jsx(TZ, { forecast: e, now: t, close: () => i(!1) }),
    ],
  });
}
function aQ() {
  const [e, t] = d.useState(!1);
  return F.jsxs(F.Fragment, {
    children: [
      F.jsxs(`button`, {
        type: `button`,
        'aria-haspopup': `dialog`,
        onClick: () => t(!0),
        className: `flex min-h-12 w-full items-center gap-3 border-b text-left text-sm hover:bg-muted/50`,
        children: [F.jsx(b8, { name: `sun` }), `Choose your town for the weather`],
      }),
      e && F.jsx(rZ, { close: () => t(!1) }),
    ],
  });
}
var oQ = 1024;
var sQ = 1480;
function cQ() {
  const { isOpen: e } = eK();
  const [t, n] = d.useState(innerWidth);
  return (
    d.useEffect(() => {
      const e = () => n(innerWidth);
      return (addEventListener(`resize`, e), () => removeEventListener(`resize`, e));
    }, []),
    t >= (e ? sQ : oQ)
  );
}
var lQ = [
  { name: `today`, title: `Today`, icon: `today` },
  { name: `wardrobe`, title: `Wardrobe`, icon: `wardrobe` },
  { name: `laundry`, title: `Laundry`, icon: `laundry` },
  { name: `plan`, title: `Plan`, icon: `plan` },
];
var uQ = { item: `wardrobe`, add: `wardrobe`, trip: `plan` };
var dQ = (e, t) => (uQ[t] ?? t) === e.name;
var fQ = 1296e5;
function pQ(e, t) {
  if (e.name === `laundry`) {
    const e = sj(t).filter(e => e.by < t.now + fQ).length;
    return e > 0 ? `${e} due` : void 0;
  }
  if (e.name === `wardrobe`) {
    const e = t.drafts.filter(e => e.state !== `working`).length;
    return e > 0 ? `${e} to review` : void 0;
  }
}
var mQ = sr(
  `hit-x flex items-center text-sm no-underline text-muted-foreground transition-colors duration-200 [-webkit-tap-highlight-color:transparent] hover:text-foreground aria-[current]:text-foreground`,
  {
    variants: {
      place: {
        top: `h-16`,
        bottom: `flex-1 flex-col justify-center gap-0.5 pt-2 pb-1.5 text-[11px] [&_svg]:transition-[scale] [&_svg]:duration-(--snap-time) [&_svg]:ease-(--snap) active:[&_svg]:scale-85 active:[&_svg]:duration-75`,
      },
    },
  },
);
var hQ = sr(`absolute size-1.5 animate-tick rounded-full bg-destructive`, {
  variants: {
    place: {
      top: `top-1/2 left-full ml-1 -translate-y-1/2`,
      bottom: `top-2 left-[calc(50%+12px)]`,
    },
  },
});
function gQ({ tab: e, screen: t, place: n }) {
  const { s: r } = oG();
  const i = pQ(e, r);
  return F.jsxs(`a`, {
    href: `#${e.name}`,
    'aria-current': dQ(e, t) ? `page` : void 0,
    className: mQ({ place: n }),
    children: [
      n === `bottom` && F.jsx(b8, { name: e.icon, size: 22 }),
      e.title,
      i &&
        F.jsx(`span`, {
          className: hQ({ place: n }),
          children: F.jsx(`span`, { className: `sr-only`, children: i }),
        }),
    ],
  });
}
function _Q({ screen: e }) {
  const { s: t } = oG();
  const n = cQ();
  return F.jsx(`header`, {
    id: `bar`,
    className: gn(
      ir,
      `sticky top-0 z-20 mr-[calc(-1*env(safe-area-inset-right,0px))] ml-[calc(-1*env(safe-area-inset-left,0px))] border-b bg-background pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)]`,
    ),
    children: F.jsxs(`div`, {
      className: `mx-auto flex h-14 max-w-[1440px] items-center gap-2 px-4 lg:h-16 lg:gap-8 lg:px-8`,
      children: [
        F.jsx(`a`, {
          'data-logo': ``,
          className: `hit-x -ml-1 flex py-2 no-underline`,
          href: `#today`,
          'aria-label': `Komoda, today`,
          children: F.jsx(wn, { size: 30 }),
        }),
        F.jsx(rr, {}),
        F.jsxs(`nav`, {
          className: `relative isolate hidden gap-7 lg:flex`,
          'aria-label': `Main`,
          children: [
            lQ.map(t => F.jsx(gQ, { tab: t, screen: e, place: `top` }, t.name)),
            F.jsx(lx, { chosen: `[aria-current]`, className: `border-b border-foreground` }),
          ],
        }),
        F.jsxs(`div`, {
          className: `-mr-2.5 ml-auto flex min-w-0 items-center`,
          children: [
            !n &&
              e === `today` &&
              t.forecast &&
              F.jsx(iQ, { isInBar: !0, forecast: t.forecast, now: t.now }),
            F.jsx(tJ, {}),
            F.jsx(hy, {
              asChild: !0,
              variant: `ghost`,
              size: `icon`,
              title: `You`,
              'data-you': ``,
              children: F.jsx(`a`, {
                href: `#you`,
                'aria-label': `You`,
                'aria-current': e === `you` ? `page` : void 0,
                children: F.jsx(b8, { name: `person` }),
              }),
            }),
          ],
        }),
      ],
    }),
  });
}
var vQ = ({ screen: e }) =>
  F.jsxs(`nav`, {
    'data-tabs': ``,
    className: `fixed inset-x-0 bottom-0 z-20 flex border-t bg-background pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] lg:hidden`,
    'aria-label': `Main`,
    children: [
      lQ.slice(0, 2).map(t => F.jsx(gQ, { tab: t, screen: e, place: `bottom` }, t.name)),
      F.jsx(nJ, {}),
      lQ.slice(2).map(t => F.jsx(gQ, { tab: t, screen: e, place: `bottom` }, t.name)),
    ],
  });
function yQ(e, t) {
  let n;
  const r = async () => {
    const r = await e();
    return r ? ((n = r[t]), { default: n }) : new Promise(() => {});
  };
  const i = d.lazy(r);
  return Object.assign(
    e => {
      const [t] = d.useState(() => n ?? i);
      return d.createElement(t, e);
    },
    { load: r, isLoaded: () => !!n },
  );
}
var bQ = {
  today: yQ(
    () =>
      xG(
        () => import(`./TodayScreen-C5YWBkna.js`),
        __vite__mapDeps([
          13, 1, 14, 15, 16, 3, 4, 17, 18, 19, 20, 21, 22, 23, 6, 24, 11, 12, 25, 26, 27,
        ]),
      ),
    `TodayScreen`,
  ),
  wall: yQ(
    () =>
      xG(
        () => import(`./WallScreen-C74q2El7.js`),
        __vite__mapDeps([28, 1, 14, 15, 16, 3, 4, 17, 18, 19, 23, 6, 27, 29, 5, 9, 12, 30]),
      ),
    `WallScreen`,
  ),
  wardrobe: yQ(
    () =>
      xG(
        () => import(`./WardrobeScreen-CucQ0178.js`),
        __vite__mapDeps([
          31, 1, 24, 32, 11, 16, 20, 33, 34, 3, 4, 35, 36, 37, 38, 39, 17, 40, 25, 18, 26, 19, 41,
          42, 43, 44, 45, 27, 46, 47, 48, 49, 50,
        ]),
      ),
    `WardrobeScreen`,
  ),
  item: yQ(
    () =>
      xG(
        () => import(`./GarmentScreen-DVNjGbCe.js`),
        __vite__mapDeps([
          51, 1, 24, 32, 16, 40, 17, 3, 4, 25, 18, 36, 37, 38, 39, 34, 26, 19, 41, 52, 50, 27, 53,
          44, 29, 54, 47, 55, 21, 11, 42,
        ]),
      ),
    `GarmentScreen`,
  ),
  add: yQ(
    () =>
      xG(
        () => import(`./AddScreen-DbR43aDx.js`),
        __vite__mapDeps([56, 1, 24, 52, 37, 50, 27, 53, 44, 16, 45, 57, 35, 20, 34, 3, 4, 58, 32]),
      ),
    `AddScreen`,
  ),
  laundry: yQ(
    () =>
      xG(
        () => import(`./LaundryScreen-BgdLvRtO.js`),
        __vite__mapDeps([
          59, 1, 24, 32, 16, 60, 12, 61, 3, 4, 48, 18, 20, 23, 6, 19, 10, 22, 11, 57, 42, 49, 27,
          44, 55, 62, 26,
        ]),
      ),
    `LaundryScreen`,
  ),
  plan: yQ(
    () =>
      xG(
        () => import(`./PlanScreen-Ck03H9Ov.js`),
        __vite__mapDeps([
          63, 1, 24, 32, 64, 16, 40, 17, 3, 4, 25, 18, 65, 12, 5, 6, 61, 48, 20, 15, 66, 8, 62,
        ]),
      ),
    `PlanScreen`,
  ),
  trip: yQ(
    () =>
      xG(
        () => import(`./TripScreen-B7tIQRaX.js`),
        __vite__mapDeps([
          67, 1, 24, 32, 16, 30, 20, 12, 3, 4, 6, 66, 8, 7, 11, 60, 61, 48, 18, 65, 5, 46, 62,
        ]),
      ),
    `TripScreen`,
  ),
  tryon: yQ(
    () =>
      xG(
        () => import(`./TryOnScreen-CocgL8zP.js`),
        __vite__mapDeps([
          68, 1, 24, 32, 16, 17, 65, 12, 5, 3, 4, 6, 61, 48, 18, 69, 11, 57, 34, 38, 39, 70, 27, 47,
        ]),
      ),
    `TryOnScreen`,
  ),
  you: yQ(
    () =>
      xG(
        () => import(`./YouScreen-Chvg6JeS.js`),
        __vite__mapDeps([
          71, 1, 24, 45, 44, 33, 16, 34, 3, 4, 43, 27, 72, 11, 57, 12, 41, 39, 42, 69, 53, 70, 37,
          38, 54, 58, 20, 55, 46,
        ]),
      ),
    `YouScreen`,
  ),
  welcome: yQ(
    () =>
      xG(
        () => import(`./WelcomeScreen-cxvHGwnu.js`),
        __vite__mapDeps([73, 1, 64, 69, 11, 57, 34, 72, 45, 27, 44, 12, 41, 39, 42, 43, 4, 37]),
      ),
    `WelcomeScreen`,
  ),
};
var xQ = sr(
  `pointer-events-auto max-sm:in-[body:has([data-slot=dialog-content])]:top-[calc(2px+env(safe-area-inset-top,0px))]! animate-toast [--from:-150%] fixed left-1/2 z-[60] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-4 rounded-md max-sm:w-[calc(100vw-1rem)] max-sm:max-w-none max-sm:justify-between py-1 pr-1 pl-4 text-sm`,
  {
    variants: {
      place: {
        wall: `top-[calc(.75rem+env(safe-area-inset-top,0px))] max-sm:right-2 max-sm:left-auto max-sm:w-auto max-sm:max-w-[calc(100vw-11rem)] max-sm:translate-x-0 sm:gap-6 sm:pl-6 sm:text-xl sm:[&_button]:h-14 sm:[&_button]:px-5 sm:landscape:top-[30%] sm:landscape:right-6 sm:landscape:left-auto sm:landscape:translate-x-0`,
        bar: `lg:[--from:50%] max-lg:top-[calc(2px+env(safe-area-inset-top,0px))] lg:bottom-[calc(1.5rem+var(--dock,0px))]`,
        underBar: `lg:[--from:50%] max-lg:top-[calc(3.75rem+env(safe-area-inset-top,0px))] lg:bottom-[calc(1.5rem+var(--dock,0px))]`,
      },
      isBad: {
        true: `bg-destructive text-white dark:text-black`,
        false: `bg-foreground text-background`,
      },
    },
  },
);
var SQ = [`welcome`, `item`, `add`, `laundry`, `plan`, `trip`, `tryon`, `you`];
var CQ = e => e.getBoundingClientRect().top < innerHeight / 2;
function wQ(e, { transform: t, opacity: n, speed: r }) {
  if (rx()) {
    return pJ(e, { opacity: n });
  }
  const i = CQ(e) ? -e.offsetHeight * 1.5 : e.offsetHeight / 2;
  const a = { opacity: 0, transform: `translateY(${i}px)` };
  return ox(e, [{ transform: t, opacity: n }, a], x8.move, {
    speed: Math.max(0, r / i),
    stays: !0,
  });
}
function TQ({ screen: e }) {
  const { toast: t } = oG();
  return t && F.jsx(EQ, { toast: t, screen: e }, t.n);
}
function EQ({ toast: e, screen: t }) {
  const { undo: n, dismiss: r } = oG();
  const i = d.useRef(null);
  CJ(i, wQ), oY(i, { toward: `up`, isOn: () => !!i.current && CQ(i.current), onAway: r });
  const a = !!e.undo;
  return F.jsxs(`div`, {
    ref: i,
    id: `toast`,
    className: xQ({
      place: t === `wall` ? `wall` : SQ.includes(t) ? `underBar` : `bar`,
      isBad: !!e.bad,
    }),
    role: e.bad ? `alert` : `status`,
    children: [
      e.text,
      F.jsx(`button`, {
        className: `h-11 press px-3 font-medium underline-offset-4 hover:underline lg:pointer-fine:h-9`,
        onClick: a ? n : r,
        'aria-label': a ? void 0 : `Dismiss`,
        children: a ? `Undo` : F.jsx(b8, { name: `close`, size: 16 }),
      }),
    ],
  });
}
var e$ = 1e3;
var t$ = 60 * e$;
var n$ = null;
var r$ = !1;
var i$ = Date.now();
var a$ = new Set();
function o$(e) {
  return (
    a$.add(e),
    () => {
      a$.delete(e);
    }
  );
}
var s$ = () => d.useSyncExternalStore(o$, () => !!n$);
function c$() {
  (r$ = !0), n$ ? n$.postMessage(`apply`) : location.reload();
}
var l$ = () => matchMedia(`(display-mode: standalone)`).matches || navigator.standalone === !0;
var u$ = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === `MacIntel` && navigator.maxTouchPoints > 1);
var d$ = `dresser:healed`;
var f$ = () =>
  fetch(`/healthz`, { cache: `no-store` }).then(
    e => e.ok,
    () => !1,
  );
async function p$() {
  for (; !(await f$()); ) {
    await new Promise(e => setTimeout(e, 3 * e$));
  }
}
async function m$() {
  if ((await p$(), sessionStorage.setItem(d$, String(Date.now())), n$)) {
    c$();
  } else {
    if (`caches` in window) {
      for (const e of await caches.keys()) {
        e.startsWith(`dresser-shell-`) && (await caches.delete(e));
      }
    }
    location.reload();
  }
}
function h$() {
  let e = !1;
  addEventListener(`vite:preloadError`, t => {
    const n = Number(sessionStorage.getItem(d$) ?? 0);
    Date.now() - n < t$ || (t.preventDefault(), e || ((e = !0), setTimeout(m$, 500)));
  });
}
function g$(e) {
  let t = !!e.controller;
  e.addEventListener(`controllerchange`, () => {
    t
      ? location.reload()
      : ((t = !0),
        fetch(`/api/session`).catch(() => {}),
        dispatchEvent(new Event(`dresser:fresh`)));
  }),
    e.addEventListener(`message`, ({ data: e }) => {
      e?.type === `go` && typeof e.hash == `string` && (location.hash = e.hash || `#today`),
        e?.type === `fresh` && dispatchEvent(new Event(`dresser:fresh`));
    });
}
function _$() {
  const e = () => {
    i$ = Date.now();
  };
  for (const t of [`pointerdown`, `keydown`]) {
    addEventListener(t, e, { passive: !0, capture: !0 });
  }
}
function v$(e, t) {
  const n = () => {
    const n = t.waiting;
    n &&
      t.active &&
      e.controller &&
      (function (e) {
        n$ = e;
        for (const e of a$) {
          e();
        }
      })(n);
  };
  n(),
    t.addEventListener(`updatefound`, () => {
      const e = t.installing;
      e?.addEventListener(`statechange`, () => {
        e.state === `installed` && n();
      });
    });
}
var y$ = e =>
  Promise.race([
    new Promise(t => {
      const n = new MessageChannel();
      (n.port1.onmessage = t), e.postMessage(`forget`, [n.port2]);
    }),
    new Promise(e => setTimeout(e, 1.5 * e$)),
  ]);
async function b$() {
  if (!(`caches` in window)) {
    return;
  }
  const e = navigator.serviceWorker?.controller;
  e && (await y$(e)),
    await Promise.all(
      [`dresser-data`, `dresser-media`, `dresser-shared`].map(e => caches.delete(e)),
    ).catch(() => {});
}
var x$ = 88;
function S$() {
  for (const e of [!1, !0]) {
    const t = new Image();
    (t.onload = () => {
      C$(t, e, `portrait`), C$(t, e, `landscape`);
    }),
      (t.src = Cn(e ? `#fafafa` : `#111`, x$ * devicePixelRatio));
  }
}
function C$(e, t, n) {
  const r = Math.min(screen.width, screen.height);
  const i = Math.max(screen.width, screen.height);
  const [a, o] = n === `portrait` ? [r, i] : [i, r];
  const s = w$(e, t, a, o);
  if (!s) {
    return;
  }
  const c = document.createElement(`link`);
  (c.rel = `apple-touch-startup-image`),
    (c.media = [
      `(prefers-color-scheme: ${t ? `dark` : `light`})`,
      `(device-width: ${r}px)`,
      `(device-height: ${i}px)`,
      `(-webkit-device-pixel-ratio: ${devicePixelRatio})`,
      `(orientation: ${n})`,
    ].join(` and `)),
    (c.href = s),
    document.head.append(c);
}
function w$(e, t, n, r) {
  const i = document.createElement(`canvas`);
  const a = i.getContext(`2d`);
  if (!a) {
    return;
  }
  (i.width = n * devicePixelRatio),
    (i.height = r * devicePixelRatio),
    (a.fillStyle = t ? `#0a0a0a` : `#ffffff`),
    a.fillRect(0, 0, i.width, i.height);
  const o = x$ * devicePixelRatio;
  const s = (i.width - o) / 2;
  const c = (i.height - o) / 2;
  return (a.drawImage(e, s, c, o, o), i.toDataURL(`image/png`));
}
function T$() {
  return s$()
    ? F.jsxs(`div`, {
        className: `fixed bottom-[calc(5rem+var(--dock,0px)+env(safe-area-inset-bottom,0px))] left-1/2 z-[55] flex w-max -translate-x-1/2 items-center gap-3 rounded-md border bg-background py-1 pr-1 pl-4 text-sm lg:bottom-[calc(1.5rem+var(--dock,0px))]`,
        role: `status`,
        children: [
          `Update ready`,
          F.jsx(hy, {
            type: `button`,
            variant: `ghost`,
            size: `sm`,
            onClick: c$,
            children: `Reload`,
          }),
        ],
      })
    : null;
}
var E$ = `dresser.who`;
var De = `dresser.left`;
var Oe = `-`;
var ke = `owner`;
var Ae = [`dresser.theme`, `dresser.unit`, `dresser.install`];
var je = `dresser-queue`;
function Me(e) {
  try {
    e();
  } catch {}
}
function Ne(e, t) {
  const n = () => {
    e.close(), t();
  };
  const r = [...e.objectStoreNames];
  if (!r.length) {
    n();
    return;
  }
  const i = e.transaction(r, `readwrite`);
  for (const e of r) {
    i.objectStore(e).clear();
  }
  (i.oncomplete = n), (i.onerror = n), (i.onabort = n);
}
var Pe = e =>
  new Promise(t => {
    try {
      const n = indexedDB.open(e);
      (n.onupgradeneeded = () => n.transaction.abort()),
        (n.onerror = () => t()),
        (n.onblocked = () => t()),
        (n.onsuccess = () => Ne(n.result, t));
    } catch {
      t();
    }
  });
async function Fe() {
  try {
    return (await indexedDB.databases?.())?.map(e => e.name ?? ``) ?? [];
  } catch {
    return [];
  }
}
async function Ie() {
  const e = new Set([je, ...(await Fe())]);
  await Promise.all([...e].filter(e => e.startsWith(`dresser`)).map(Pe));
}
function Le() {
  for (const e of Object.keys(localStorage)) {
    e.startsWith(`dresser`) && !Ae.includes(e) && localStorage.removeItem(e);
  }
  sessionStorage.clear();
}
async function Re() {
  await (
    await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription()
  )?.unsubscribe();
}
async function ze() {
  Me(Le), await Ie(), await Re().catch(() => {}), await b$();
}
function Be() {
  return (Me(() => localStorage.setItem(De, `1`)), () => Me(() => localStorage.removeItem(De)));
}
async function Ve() {
  try {
    if (!localStorage.getItem(De)) {
      return;
    }
    await ze(), localStorage.setItem(E$, Oe);
  } catch {}
}
function He(e) {
  try {
    if (localStorage.getItem(E$) !== e || localStorage.getItem(De)) {
      return !1;
    }
  } catch {
    return !1;
  }
  return (a5(e), !0);
}
async function Ue(e) {
  const t = (function (e) {
    try {
      return localStorage.getItem(E$) ?? ke;
    } catch {
      return e;
    }
  })(e);
  const n = t === e || t === Oe;
  n || (await ze()), a5(e);
  try {
    localStorage.setItem(E$, e);
  } catch {
    return !0;
  }
  return n;
}
async function We(e) {
  Me(() => localStorage.setItem(E$, e)), a5(e), await b$();
}
function Ge() {
  const [e, t] = d.useState(null);
  const [n, r] = d.useState(``);
  const [i, a] = d.useState(0);
  const o = async () => {
    const e = await bU(`/api/session`);
    e?.role && e.who && He(e.who) && t(t => t ?? e);
  };
  const s = async () => {
    let e;
    try {
      e = await s5(`GET`, `/api/session`);
    } catch (e) {
      r(e.message);
      return;
    }
    if (!e.role) {
      await Ve();
    } else if (e.who && !(await Ue(e.who))) {
      location.reload();
      return;
    }
    t(e), r(``);
  };
  return (
    d.useEffect(() => {
      o(), s();
      const e = () => location.reload();
      const t = async t => {
        const { role: n, who: r } = t.detail;
        n === `tablet` ? (await We(r), a(e => e + 1)) : e();
      };
      return (
        addEventListener(`dresser:signed-out`, e),
        addEventListener(`dresser:who`, t),
        () => {
          removeEventListener(`dresser:signed-out`, e), removeEventListener(`dresser:who`, t);
        }
      );
    }, []),
    { session: e, error: n, visit: i, check: s }
  );
}
function Ke({ className: e, ...t }) {
  return F.jsx(`div`, {
    'data-slot': `skeleton`,
    className: gn(`animate-pulse rounded-md bg-accent`, e),
    ...t,
  });
}
var qe = ({ className: e }) => F.jsx(Ke, { className: gn(`rounded-none`, e) });
var Je = [1, 2, 3, 4, 5];
var Ye = 4;
var Xe = () =>
  F.jsxs(`div`, {
    role: `status`,
    'aria-label': `Loading`,
    children: [
      F.jsx(`div`, {
        className: `border-b`,
        children: F.jsx(`div`, {
          className: `mx-auto flex h-14 max-w-[1440px] items-center px-4 lg:h-16 lg:px-8`,
          children: F.jsx(wn, { size: 30 }),
        }),
      }),
      F.jsxs(`div`, {
        className: `mx-auto grid max-w-[1440px] gap-10 px-4 pt-3 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-8 lg:pt-5`,
        children: [
          F.jsxs(`div`, {
            children: [
              F.jsx(qe, { className: `h-15 lg:h-11` }),
              F.jsx(`div`, {
                className: `mt-3 grid grid-cols-2 gap-2 lg:mt-4 lg:grid-cols-3 lg:gap-y-14`,
                children: Je.map(e =>
                  F.jsx(qe, { className: gn(`aspect-square`, e > Ye && `max-lg:hidden`) }, e),
                ),
              }),
            ],
          }),
          F.jsxs(`div`, {
            className: `grid content-start gap-4 max-lg:hidden`,
            children: [
              F.jsx(qe, { className: `h-11` }),
              F.jsx(qe, { className: `h-5 w-3/5` }),
              F.jsx(qe, { className: `h-30` }),
              F.jsx(qe, { className: `h-30` }),
            ],
          }),
        ],
      }),
    ],
  });
var Ze = ({ label: e }) =>
  F.jsxs(`span`, {
    className: `inline-flex items-center gap-2 text-sm text-muted-foreground`,
    role: `status`,
    children: [F.jsx(v3, { size: 16, className: `animate-spin`, 'aria-hidden': `true` }), e],
  });
var Qe = 6;
var $e = [`1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9`];
var Dt = `h-16 text-2xl font-normal sm:h-22 sm:text-[32px] pointer-fine:h-16 sm:pointer-fine:h-22`;
var Ot = e => e.replace(/\D/g, ``).slice(0, Qe);
function kt({ start: e = ``, onSubmit: t }) {
  const [n, r] = d.useState(Ot(e));
  const [i, a] = d.useState(``);
  const [o, s] = d.useState(!1);
  return {
    code: n,
    problem: i,
    isBusy: o,
    change: e => {
      r(Ot(e)), a(``);
    },
    submit: async e => {
      e.preventDefault(), s(!0);
      const i = await t(n);
      s(!1), i && (a(i), r(``));
    },
  };
}
function At(e) {
  const { code: t, problem: n, isBusy: r, change: i, submit: a } = kt(e);
  const o = t.length === Qe;
  return F.jsxs(`form`, {
    onSubmit: a,
    className: `grid w-full max-w-[400px] gap-6`,
    children: [
      F.jsxs(`div`, {
        className: `grid justify-items-center gap-2 text-center`,
        children: [
          F.jsx(`h2`, {
            className: `text-xl font-medium sm:text-[28px]`,
            children: `Code from your phone`,
          }),
          F.jsx(`p`, {
            className: `text-base text-muted-foreground sm:text-2xl`,
            children: `You, Tablet, Another device`,
          }),
        ],
      }),
      F.jsx(Mt, { code: t, hasProblem: !!n, onChange: i }),
      n &&
        F.jsx(`p`, {
          className: `text-center text-base text-destructive sm:text-xl`,
          role: `alert`,
          children: n,
        }),
      F.jsxs(`div`, {
        className: `grid grid-cols-3 gap-2`,
        children: [
          $e.map(e => F.jsx(jt, { digit: e, onPress: () => i(t + e) }, e)),
          F.jsx(hy, {
            type: `button`,
            variant: `outline`,
            className: `${Dt} [&_svg]:size-7!`,
            'aria-label': `Delete`,
            title: `Delete`,
            onClick: () => i(t.slice(0, -1)),
            children: F.jsx(b8, { name: `erase` }),
          }),
          F.jsx(jt, { digit: `0`, onPress: () => i(`${t}0`) }),
          F.jsx(hy, {
            variant: o ? `default` : `outline`,
            className: Dt,
            disabled: r || !o,
            children: `OK`,
          }),
        ],
      }),
      e.children,
    ],
  });
}
var jt = ({ digit: e, onPress: t }) =>
  F.jsx(hy, { type: `button`, variant: `outline`, className: Dt, onClick: t, children: e });
var Mt = ({ code: e, hasProblem: t, onChange: n }) =>
  F.jsxs(`div`, {
    className: `relative mx-auto`,
    children: [
      F.jsx(`input`, {
        'aria-label': `Code`,
        'aria-invalid': t || void 0,
        autoFocus: !0,
        autoComplete: `one-time-code`,
        inputMode: `none`,
        maxLength: 7,
        value: e,
        onChange: e => n(e.target.value),
        className: `absolute inset-0 size-full cursor-default opacity-0`,
      }),
      F.jsx(`p`, {
        'aria-hidden': `true`,
        className: `flex gap-1.5 text-4xl leading-none font-medium tabular-nums sm:text-5xl`,
        children: Array.from({ length: Qe }, (t, n) =>
          F.jsx(
            `span`,
            {
              className: h(
                `grid h-14 w-9 place-items-center border-b-4`,
                (function (e, t) {
                  return e[t]
                    ? `border-transparent`
                    : t === e.length
                      ? `border-foreground`
                      : `border-muted-foreground/60`;
                })(e, n),
                n === Qe / 2 && `ml-6`,
              ),
              children: e[n],
            },
            n,
          ),
        ),
      }),
    ],
  });
var Nt = () =>
  F.jsxs(`svg`, {
    viewBox: `0 0 48 48`,
    className: `size-5!`,
    'aria-hidden': `true`,
    children: [
      F.jsx(`path`, {
        fill: `#EA4335`,
        d: `M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z`,
      }),
      F.jsx(`path`, {
        fill: `#4285F4`,
        d: `M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z`,
      }),
      F.jsx(`path`, {
        fill: `#FBBC05`,
        d: `M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z`,
      }),
      F.jsx(`path`, {
        fill: `#34A853`,
        d: `M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z`,
      }),
    ],
  });
var Pt = {
  not_allowed: `This address is not on the list`,
  access_denied: ``,
  INVALID_TOKEN: `This link no longer works`,
};
function Ft() {
  const e = new URLSearchParams(location.search).get(`error`);
  return e ? (Pt[e] ?? `Sign-in did not work. Try again`) : ``;
}
var It = () => /^#tablet-(\d{6})$/.exec(location.hash)?.[1] ?? ``;
function Lt(e) {
  const [t, n] = d.useState(!1);
  return {
    isBusy: t,
    signIn: async () => {
      n(!0), e(``);
      try {
        const e = await s5(`POST`, `/api/auth/sign-in/social`, {
          provider: `google`,
          callbackURL: `/`,
          errorCallbackURL: `/`,
        });
        location.href = e.url;
      } catch (t) {
        e(t.message), n(!1);
      }
    },
  };
}
function Rt({ hasGoogle: e, hasOwner: t, onSignedIn: n }) {
  const r = (function () {
    const e = d.useRef(It()).current;
    return (
      d.useEffect(() => {
        (location.search || e) &&
          history.replaceState(null, ``, location.pathname + (e ? `#wall` : location.hash));
      }, []),
      e
    );
  })();
  const [i, a] = d.useState(() => /^#(wall|tablet)/.test(location.hash));
  const [o, s] = d.useState(Ft);
  const c = Lt(s);
  const l = async e => {
    try {
      await s5(`POST`, `/api/tablets/pair`, { code: e }), n();
    } catch (e) {
      return e.message;
    }
  };
  const u = F.jsx(hy, {
    type: `button`,
    variant: `ghost`,
    className: `justify-self-center text-[15px] font-normal text-muted-foreground`,
    onClick: () => {
      a(!i), s(``);
    },
    children: i ? `Back` : `Use as tablet`,
  });
  return i
    ? F.jsxs(`main`, {
        className: `grid min-h-dvh place-items-center px-4 py-8`,
        children: [
          F.jsx(`h1`, { className: `sr-only`, children: `Komoda` }),
          F.jsx(At, { start: r, onSubmit: l, children: u }),
        ],
      })
    : F.jsxs(`main`, {
        className: `mx-auto w-full max-w-[372px] px-4 pt-[8vh] pb-10`,
        children: [
          F.jsx(e5, { name: `full`, className: `mx-auto mb-8 w-64` }),
          F.jsxs(`h1`, {
            className: `mb-7 flex items-center gap-3 text-xl font-medium`,
            children: [F.jsx(wn, { size: 32 }), `Komoda`],
          }),
          F.jsxs(`div`, {
            className: `grid gap-4`,
            children: [
              e && t
                ? F.jsxs(hy, {
                    type: `button`,
                    size: `lg`,
                    className: `h-12! gap-3`,
                    disabled: c.isBusy,
                    onClick: c.signIn,
                    children: [F.jsx(Nt, {}), `Continue with Google`],
                  })
                : F.jsx(zt, { hasOwner: t }),
              o &&
                F.jsx(`p`, { className: `text-sm text-destructive`, role: `alert`, children: o }),
              u,
            ],
          }),
        ],
      });
}
function zt({ hasOwner: e }) {
  return e
    ? F.jsxs(`div`, {
        className: `grid gap-2 text-sm`,
        children: [
          F.jsx(`p`, { children: `Google sign-in is not set up` }),
          F.jsxs(`p`, {
            className: `text-muted-foreground`,
            children: [
              `For a sign-in link, on the server:`,
              F.jsx(`code`, {
                className: `mt-1 block [overflow-wrap:anywhere] text-foreground`,
                children: `docker compose exec dresser node server/sign-in.ts`,
              }),
            ],
          }),
        ],
      })
    : F.jsx(`div`, {
        className: `grid gap-2 text-sm`,
        children: F.jsx(`p`, { children: `OWNER_EMAIL is not set` }),
      });
}
var Bt = null;
var Vt = !1;
var Ht = new Set();
function Ut() {
  for (const e of Ht) {
    e();
  }
}
function Wt(e) {
  return (
    Ht.add(e),
    () => {
      Ht.delete(e);
    }
  );
}
var Gt = () => Number(/Version\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0);
var Kt = () => /Android/.test(navigator.userAgent);
var qt = () => Number(/Firefox\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0);
function Jt() {
  return Vt || l$()
    ? null
    : isSecureContext
      ? Bt
        ? `ask`
        : u$()
          ? `ios`
          : Kt()
            ? `android`
            : (function () {
                  const { userAgent: e } = navigator;
                  return (
                    /Macintosh/.test(e) &&
                    !/Chrom|Edg|Firefox|OPR/.test(e) &&
                    /Version\/\d+.*Safari/.test(e) &&
                    Gt() >= 17
                  );
                })()
              ? `mac`
              : /Windows/.test(navigator.userAgent) && qt() >= 143
                ? `windows`
                : null
      : `https`;
}
var Yt = () => d.useSyncExternalStore(Wt, Jt);
async function Xt() {
  const e = Bt;
  if (!e) {
    return;
  }
  (Bt = null), await e.prompt();
  const { outcome: t } = await e.userChoice;
  t === `accepted` && (Vt = !0), Ut();
}
var Zt = `dresser.install`;
function Qt() {
  try {
    return localStorage.getItem(Zt);
  } catch {
    return `done`;
  }
}
function $t(e) {
  try {
    localStorage.setItem(Zt, e);
  } catch {}
  Ut();
}
var Dn = () => $t(`done`);
var On = () => Qt() === `offer`;
var kn = () =>
  matchMedia(`(pointer: coarse)`).matches && Math.min(screen.width, screen.height) < 600;
var An = [
  [`share`, `Share`],
  [`dock`, `Add to Dock`],
];
var jn = [[`apps`, `Web apps button in the address bar`]];
var Mn = () => [
  [`menu`, `Menu`],
  [`addhome`, qt() ? `Install` : `Add to Home screen`],
];
function Nn(e) {
  if (e === `mac`) {
    return An;
  }
  if (e === `windows`) {
    return jn;
  }
  if (e === `android`) {
    return Mn();
  }
  const t = Gt();
  const n = t < 26 ? [] : [[`chevron`, `View More`]];
  return [
    ...(!/iPhone|iPod/.test(navigator.userAgent) || t < 26
      ? []
      : t === 26
        ? [[`more`, `More`]]
        : [[`pagemenu`, `Page menu`]]),
    [`share`, `Share`],
    ...n,
    [`addhome`, `Add to Home Screen`],
  ];
}
var Pn = ({ how: e, close: t }) =>
  F.jsx(bY, {
    title: `Install app`,
    close: t,
    children: F.jsx(`ol`, {
      className: `divide-y border-y`,
      children: Nn(e).map(([e, t]) =>
        F.jsxs(
          `li`,
          {
            className: `flex min-h-14 items-center gap-4 text-sm`,
            children: [F.jsx(b8, { name: e, size: 24 }), t],
          },
          t,
        ),
      ),
    }),
  });
function Fn() {
  const e = Yt();
  const [t, n] = d.useState(!1);
  const r = e === `ask` || e === `https` ? null : e;
  return {
    how: e,
    press: () => {
      e === `ask` ? Xt() : r && n(!0);
    },
    sheet: t && r ? F.jsx(Pn, { how: r, close: () => n(!1) }) : null,
  };
}
function In() {
  const e = d.useSyncExternalStore(Wt, On);
  const t = s$();
  const { how: n, press: r, sheet: i } = Fn();
  const a = e && !t && (n === `ask` || n === `ios` || n === `android`);
  return F.jsxs(F.Fragment, {
    children: [
      a &&
        F.jsxs(`div`, {
          className: `fixed bottom-[calc(5rem+var(--dock,0px)+env(safe-area-inset-bottom,0px))] left-1/2 z-40 flex w-max -translate-x-1/2 items-center rounded-md border bg-background p-1 text-sm lg:bottom-[calc(1.5rem+var(--dock,0px))]`,
          role: `region`,
          'aria-label': `Install app`,
          children: [
            F.jsxs(hy, {
              type: `button`,
              variant: `ghost`,
              size: `sm`,
              onClick: () => {
                r(), Dn();
              },
              children: [F.jsx(b8, { name: `addhome`, size: 18 }), `Install app`],
            }),
            F.jsx(hy, {
              type: `button`,
              variant: `ghost`,
              size: `icon`,
              'aria-label': `Dismiss`,
              title: `Dismiss`,
              onClick: Dn,
              children: F.jsx(b8, { name: `close`, size: 16 }),
            }),
          ],
        }),
      i,
    ],
  });
}
var Ln = 24;
var Rn = [`pointerdown`, `click`, `keydown`];
function zn(e) {
  const t = new Map();
  for (const n of e.children) {
    if (n instanceof HTMLElement && !(`leaving` in n.dataset)) {
      const r = n.offsetParent === e;
      t.set(n, {
        x: n.offsetLeft - (r ? 0 : e.offsetLeft),
        y: n.offsetTop - (r ? 0 : e.offsetTop),
        width: n.offsetWidth,
        height: n.offsetHeight,
      });
    }
  }
  return { width: e.offsetWidth, places: t };
}
var Bn = (e, t) => Math.abs(e.x - t.x) < 2 && Math.abs(e.y - t.y) < 2;
function Vn(e, t, { x: n, y: r, width: i, height: a }) {
  bJ(t),
    getComputedStyle(e).position === `static` && (e.style.position = `relative`),
    Object.assign(t.style, {
      position: `absolute`,
      margin: `0`,
      left: `${n}px`,
      top: `${r}px`,
      width: `${i}px`,
      height: `${a}px`,
      pointerEvents: `none`,
    }),
    e.prepend(t),
    xJ(t, ox(t, [{ opacity: 1 }, { opacity: 0 }], x8.move, { stays: !0 }));
}
function Hn(e, t, n) {
  const { top: r } = e.getBoundingClientRect();
  const i = ({ y: e, height: t }) => r + e < innerHeight && r + e + t > 0;
  const a = [...t.places].filter(([e, t]) => !n.places.has(e) && !e.isConnected && i(t));
  const o = [...n.places].flatMap(([e, n]) => {
    const r = t.places.get(e);
    return r && !Bn(r, n) && (i(r) || i(n)) ? [{ child: e, x: r.x - n.x, y: r.y - n.y }] : [];
  });
  for (const [e, r] of n.places) {
    const n = a.some(([, e]) => Bn(e, r));
    !t.places.has(e) && !n && i(r) && ox(e, [{ opacity: 0 }, {}], x8.move);
  }
  for (const [t, n] of a.slice(0, Ln)) {
    Vn(e, t, n);
  }
  if (!(rx() || o.length > Ln)) {
    for (const { child: e, x: t, y: n } of o) {
      ox(e, [{ transform: `translate(${t}px, ${n}px)` }, { transform: `none` }], x8.move, {
        isAdded: !0,
      });
    }
  }
}
function Un() {
  const e = d.useRef(null);
  const t = d.useRef(null);
  return (
    d.useLayoutEffect(() => {
      const n = e.current;
      const r = t.current;
      if (!n) {
        t.current = null;
        return;
      }
      const i = zn(n);
      t.current = { list: n, layout: i };
      const a = r?.layout.width !== i.width;
      r?.list === n &&
        !a &&
        !(function (e, t) {
          const n = [...e.places.keys()];
          const r = [...t.places.keys()];
          return n.length === r.length && n.every((e, t) => e === r[t]);
        })(r.layout, i) &&
        _J() &&
        Hn(n, r.layout, i);
    }),
    d.useEffect(() => {
      const n = () => {
        const n = e.current;
        n && (t.current = { list: n, layout: zn(n) });
      };
      for (const e of Rn) {
        addEventListener(e, n, { capture: !0, passive: !0 });
      }
      return () => {
        for (const e of Rn) {
          removeEventListener(e, n, { capture: !0 });
        }
      };
    }, []),
    e
  );
}
function Wn({ children: e, className: t }) {
  const n = Un();
  const r = d.useRef(null);
  const i = d.useRef(null);
  return (
    d.useLayoutEffect(() => {
      const e = n.current;
      if (!e) {
        return;
      }
      const t = r.current;
      i.current?.cancel();
      const a = e.offsetHeight;
      if (((r.current = a), t === null || Math.abs(t - a) < 1 || rx() || !_J())) {
        return;
      }
      const o = [t, a].map(e => ({ height: `${e}px`, overflow: `clip` }));
      i.current = ox(e, o, x8.move);
    }),
    d.useEffect(() => {
      const e = n.current;
      if (!e) {
        return;
      }
      const t = new ResizeObserver(([{ borderBoxSize: e }]) => {
        r.current = e[0].blockSize;
      });
      return (t.observe(e), () => t.disconnect());
    }, []),
    F.jsx(`div`, { ref: n, className: t, children: e })
  );
}
function Gn() {
  const { offline: e, waiting: t } = oG();
  const n = [e && `Offline`, t > 0 && `${t} to send`].filter(Boolean);
  return F.jsx(Wn, {
    children:
      n.length > 0 &&
      F.jsx(`div`, {
        id: `offline`,
        className: `border-b px-4 py-1.5 text-center text-[13px] text-muted-foreground`,
        role: `status`,
        children: n.join(` · `),
      }),
  });
}
var Kn = [`plan`, `wardrobe`, `you`, `add`];
function qn(e, t) {
  const n = cQ();
  const r = e === `plan` || (e === `add` && n) ? e : e + t;
  d.useLayoutEffect(() => {
    scrollTo(0, 0),
      (document.title = (function (e) {
        const t = lQ.find(({ name: t }) => t === e);
        const n = e === `you` ? `You` : (t?.title ?? `Komoda`);
        return e === `wall` ? n : `${n} · Komoda`;
      })(e));
  }, [r]);
}
function Jn() {
  const { s: e, toast: t } = oG();
  const n = Cx();
  const r = e.role === `tablet`;
  const i = (function (e, t) {
    return t.role === `tablet`
      ? `wall`
      : Object.hasOwn(bQ, e)
        ? !t.settings.onboarded && !t.items.length && e === `today`
          ? `welcome`
          : e
        : `today`;
  })(n.name, e);
  const a = bQ[i];
  const o = i === `wall`;
  const s = !o && i !== `welcome`;
  return (
    qn(i, n.id),
    d.useEffect(() => {
      const e = location.hash.slice(1);
      const t = dx(e);
      t !== e && history.replaceState(history.state, ``, `#${t}`);
    }),
    d.useEffect(() => {
      r || (!Qt() && kn() && !l$() && $t(`offer`));
    }, [r]),
    F.jsxs(F.Fragment, {
      children: [
        s && F.jsx(_Q, { screen: i }),
        !o && F.jsx(Gn, {}),
        F.jsx(`main`, {
          id: `view`,
          className: gn(`v-${i}`, s && `max-lg:pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))]`),
          children: F.jsx(d.Suspense, {
            fallback: F.jsx(Yn, {}),
            children: F.jsx(a, { id: n.id, part: n.part }, Kn.includes(i) ? i : n.name + n.id),
          }),
        }),
        s && F.jsx(vQ, { screen: i }),
        F.jsx(TQ, { screen: i }),
        s && F.jsx(Eq, {}),
        !t && !o && F.jsx(T$, {}),
        s && F.jsx(In, {}),
      ],
    })
  );
}
var Yn = () =>
  F.jsx(`div`, { className: `grid min-h-[60vh] place-content-center`, children: F.jsx(Ze, {}) });
var Xn = 100;
var Zn = -1 / 0;
var Qn = () => performance.now() - Zn < Xn;
var $n = e => ({ 'data-picture': e });
var Dr = null;
var Or = e => {
  const { top: t, bottom: n, width: r } = e.getBoundingClientRect();
  return r > 0 && n > 0 && t < innerHeight;
};
var kr = e => {
  const { width: t, height: n } = e.getBoundingClientRect();
  return t * n;
};
function Ar(e) {
  const t = [...document.querySelectorAll(`[data-picture="${CSS.escape(e)}"]`)]
    .filter(e => Or(e) && !e.closest(`[data-leaving]`))
    .sort((e, t) => kr(t) - kr(e));
  return (
    t.find(e => !!Dr && (e.contains(Dr) || !!Dr.closest(`a, button`)?.contains(e))) ??
    t.find(e => e.closest(`[role=dialog]`)) ??
    t[0]
  );
}
function jr(e) {
  let t = e;
  for (; t && getComputedStyle(t).contentVisibility !== `auto`; ) {
    t = t.parentElement;
  }
  return t;
}
function Mr(e) {
  const t = jr(e);
  return (
    t?.style.setProperty(`content-visibility`, `visible`),
    e.style.setProperty(`view-transition-name`, `picture`),
    () => {
      t?.style.removeProperty(`content-visibility`), e.style.removeProperty(`view-transition-name`);
    }
  );
}
var Nr = [`today`, `wardrobe`, `laundry`, `plan`];
var Pr = [`settings`, `machine`, `dryer`];
var Fr = { item: `wardrobe`, add: `wardrobe`, trip: `plan`, laundry: `laundry`, you: `today` };
var Ir = [`wall`, `welcome`, `tablet`];
function Lr({ name: e, id: t, part: n }) {
  switch (e) {
    case `laundry`:
      return +!!Pr.includes(t);
    case `you`:
    case `add`:
      return t ? 2 : 1;
    case `item`:
      return n === `edit` ? 2 : 1;
    default:
      return +!Nr.includes(e);
  }
}
var Rr = (e, t) => e.name === t.name && e.id === t.id && e.part === t.part;
function zr(e, t, n) {
  if (Rr(e, t) || [e.name, t.name].some(e => Ir.includes(e))) {
    return !0;
  }
  if (e.name !== t.name) {
    return !1;
  }
  const r = Lr(t) === 0 || (n && e.id === t.id);
  return (n && [`you`, `add`].includes(t.name)) || (r && Lr(e) === Lr(t));
}
function Br({ from: e, to: t, before: n, isWide: r }) {
  const [i, a] = [Sx(e), Sx(t)];
  if (zr(i, a, r)) {
    return;
  }
  const [o, s] = [Lr(i), Lr(a)];
  if (r || (o === 0 && s === 0)) {
    return `fade`;
  }
  const c = n !== void 0 && Rr(Sx(n), a);
  return s >= o
    ? c && s === o
      ? `pop`
      : `push`
    : c || s > 0 || Fr[i.name] === a.name
      ? `pop`
      : `fade`;
}
var Vr = `(min-width: 1024px)`;
var Hr = 250;
var Ur = null;
var Wr = [location.hash.slice(1)];
var Gr = (e, t) => {
  const n = [t, e].map(Sx).filter(({ name: e }) => e === `item`);
  return n.length === 1 ? n[0].id : void 0;
};
function Kr(e, t, n) {
  const r = document.documentElement;
  const i = (function () {
    const e = [...document.querySelectorAll(`[data-slot=dialog-content]`)].at(-1);
    const t = [...document.querySelectorAll(`[data-slot=dialog-overlay]`)].at(-1);
    return (
      e?.style.setProperty(`view-transition-name`, `sheet`),
      t?.style.setProperty(`view-transition-name`, `veil`),
      !!e
    );
  })();
  const a = t && !rx() ? Ar(t) : void 0;
  const o = a && Mr(a);
  let s;
  r.dataset.turn = rx() || i || a ? `fade` : e;
  const c = document.startViewTransition(() => {
    gJ(() => Tn.flushSync(n)), o?.();
    const e = a && t && Ar(t);
    s = e ? Mr(e) : void 0;
  });
  (Ur = c), c.ready.catch(() => {});
  const l = () => {
    s?.(), Ur === c && ((Ur = null), delete r.dataset.turn);
  };
  c.finished.then(l, l);
}
var qr = e => Promise.race([e.catch(() => {}), new Promise(e => setTimeout(e, Hr))]);
function Jr(e, t, n) {
  const r = Wr.at(-2);
  {
    const e = t;
    Wr = Wr.at(-2) === e ? Wr.slice(0, -1) : [...Wr, e].slice(-50);
  }
  const i = Qn();
  Ur?.skipTransition();
  const a = Br({ from: e, to: t, before: r, isWide: matchMedia(Vr).matches });
  const o = `startViewTransition` in document && !document.hidden && !i;
  a && o ? Kr(a, Gr(e, t), n) : i ? gJ(() => Tn.flushSync(n)) : n();
}
var Yr = 0;
addEventListener(`beforeinstallprompt`, e => {
  e.preventDefault(), (Bt = e), Ut();
}),
  addEventListener(`appinstalled`, () => {
    (Vt = !0), (Bt = null), Dn();
  }),
  addEventListener(
    `click`,
    ({ target: e }) => {
      Dr = e instanceof Element ? e : null;
    },
    { capture: !0, passive: !0 },
  ),
  addEventListener(`popstate`, e => {
    Zn = e.hasUAVisualTransition ? performance.now() : -1 / 0;
  }),
  mx(function (e, t, n) {
    Yr += 1;
    const r = Yr;
    const i = bQ[Sx(t).name] ?? bQ.today;
    i.isLoaded()
      ? Jr(e, t, n)
      : qr(i.load()).then(() => {
          r === Yr && Jr(e, t, n);
        });
  }),
  p.createRoot(document.getElementById(`root`)).render(
    F.jsx(function () {
      const { session: e, error: t, visit: n, check: r } = Ge();
      const i = Cx();
      if (t && !e) {
        return F.jsx(n5, { onRetry: r });
      }
      const a = i.name === `today` ? F.jsx(Xe, {}) : F.jsx(Yn, {});
      return e
        ? e.role
          ? F.jsx(mG, { loading: a, children: F.jsx(Jn, {}) }, n)
          : F.jsx(Rt, { hasGoogle: e.google, hasOwner: e.owner, onSignedIn: r })
        : a;
    }, {}),
  ),
  (function () {
    h$(), u$() && !l$() && S$();
    const e = navigator.serviceWorker;
    e &&
      (g$(e),
      _$(),
      l$() && navigator.storage?.persist?.().catch(() => {}),
      e
        .register(`/sw.js`, { updateViaCache: `none` })
        .then(t => {
          v$(e, t),
            (function (e) {
              let t = Date.now();
              const n = () => {
                document.hidden ||
                  Date.now() - t < 15 * t$ ||
                  ((t = Date.now()), e.update().catch(() => {}));
              };
              document.addEventListener(`visibilitychange`, n), setInterval(n, 30 * t$);
            })(t),
            setInterval(() => {
              const e = Date.now() - i$ > 3 * t$;
              n$ && !r$ && e && location.hash.startsWith(`#wall`) && c$();
            }, t$);
        })
        .catch(() => {}));
  })();
export {
  _D as mn,
  _H as bt,
  _S as Vn,
  _T as Sn,
  $n as t,
  At as o,
  aB as Kt,
  aC as In,
  aD as hn,
  aH as Mt,
  aj as Xt,
  aK as it,
  aQ as p,
  Be as c,
  b$ as l,
  b7 as Yn,
  b8 as wr,
  bC as jn,
  bD as dn,
  bs as Wr,
  bX as w,
  bY as B,
  bZ as h,
  C5 as ir,
  C7 as Gn,
  CB as Vt,
  CH as gt,
  CJ as G,
  CO as an,
  Cs as qr,
  CW as dt,
  CX as T,
  Cx as vr,
  c as hi,
  c9 as Hn,
  cB as Wt,
  cC as Pn,
  cH as kt,
  cO as cn,
  cQ as f,
  cX as R,
  d5 as sr,
  d7 as Zn,
  df as Rr,
  dH as St,
  dJ as J,
  dN as Jt,
  dO as on,
  dX as I,
  E7 as qn,
  E8 as Cr,
  Ea as Qr,
  EB as Ht,
  Ec as Br,
  EH as ht,
  ET as vn,
  Ew as wn,
  EX as b,
  e5 as hr,
  e7 as ar,
  e9 as Jn,
  eH as Ft,
  eK as ct,
  eU as yt,
  eV as Ut,
  ew as kn,
  eZ as x,
  Fn as a,
  f5 as ur,
  fC as Nn,
  fc as Vr,
  fH as At,
  fN as qt,
  fr as ci,
  fX as F,
  g2 as kr,
  g7 as Qn,
  gD as pn,
  gH as Ct,
  gi as ri,
  gn as pi,
  gq as Q,
  h as mi,
  h7 as er,
  hc as Ur,
  hH as Pt,
  hX as N,
  hY as U,
  hy as jr,
  ij as Zt,
  iK as ot,
  ik as nn,
  iO as un,
  iQ as m,
  is as Jr,
  K as Ar,
  l$ as d,
  l5 as cr,
  lH as Dt,
  li as ai,
  lX as A,
  lx as yr,
  lZ as _,
  m5 as lr,
  m7 as tr,
  mc as Hr,
  mH as jt,
  mi as ii,
  mJ as q,
  mq as X,
  mX as P,
  nC as zn,
  nE as bn,
  nj as Qt,
  nK as rt,
  nr as ui,
  nV as Rt,
  nX as z,
  o as gi,
  o5 as mr,
  o7 as nr,
  o9 as Un,
  oC as Fn,
  oG as ut,
  oH as Tt,
  oK as tt,
  ox as xr,
  p7 as $n,
  pC as An,
  pH as wt,
  pJ as K,
  pk as en,
  po as Zr,
  pX as j,
  Qn as n,
  r1 as Nr,
  r5 as fr,
  rC as Rn,
  rE as _n,
  rH as Et,
  rJ as Y,
  rj as $t,
  rT as Cn,
  rw as On,
  rx as br,
  rZ as v,
  S7 as Kn,
  SB as zt,
  SD as fn,
  SH as mt,
  So as Yr,
  Sq as $,
  SS as Bn,
  Ss as Gr,
  ST as yn,
  SV as It,
  SX as E,
  s1 as Pr,
  s5 as pr,
  s9 as Wn,
  sa as ei,
  sB as Gt,
  sC as Ln,
  sH as Nt,
  sj as Yt,
  sK as at,
  sO as ln,
  sr as li,
  sX as L,
  sY as H,
  T_ as Fr,
  TB as Bt,
  TG as st,
  TH as vt,
  Ti as ni,
  TT as gn,
  Tw as Tn,
  TX as C,
  Tx as gr,
  t1 as Mr,
  t6 as Tr,
  t7 as rr,
  td as zr,
  tK as et,
  tU as ft,
  tZ as y,
  Un as i,
  u$ as u,
  u3 as Dr,
  u5 as or,
  uH as Ot,
  ui as oi,
  uk as tn,
  uO as sn,
  uw as Dn,
  uX as M,
  v2 as Or,
  v3 as Er,
  vH as xt,
  vo as Xr,
  vX as k,
  vY as W,
  Wn as r,
  wG as nt,
  wH as _t,
  wn as di,
  wO as in,
  wr as si,
  ws as Kr,
  wT as xn,
  ww as En,
  wX as S,
  wx as _r,
  x7 as Xn,
  x8 as Sr,
  xB as Lt,
  xG as lt,
  xH as pt,
  xO as rn,
  xp as Ir,
  xq as Z,
  xX as D,
  Y as dr,
  ya as $r,
  yC as Mn,
  yi as ti,
  yn as fi,
  yp as Lr,
  yX as O,
  yY as V,
  yZ as g,
  Ze as s,
};
