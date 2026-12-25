import {
  mi as a,
  vt as c,
  gt as i,
  fi as n,
  mt as o,
  gi as r,
  pt as s,
  _t as t,
} from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as l } from './use-soft-arrival-CJhy6wF_.js';

var u = e(r(), 1);
var d = 1.2;
var f = 100;
var p = new Map();
var m = new Map();
var h = Promise.resolve();
var g = (e, t) => t + e;
function _(e, t) {
  const [n, r] = u.useState(() => {
    const n = e && p.get(g(e, t));
    return n ? { drawing: e, url: n } : null;
  });
  return (
    u.useEffect(() => {
      if (e) {
        return v(e, t, t => r({ drawing: e, url: t }));
      }
    }, [e, t]),
    n?.drawing === e ? n.url : void 0
  );
}
function v(e, t, n) {
  const r = g(e, t);
  const i = p.get(r);
  if (i) {
    return (n(i), () => {});
  }
  const a = m.get(r);
  return (
    a ? a.add(n) : (m.set(r, new Set([n])), (h = h.then(() => b(r, e, t)).then(y))),
    () => {
      m.get(r)?.delete(n);
    }
  );
}
var y = () => new Promise(e => setTimeout(e, f));
async function b(e, t, n) {
  try {
    const r = await x(t, n);
    if (r) {
      const t = URL.createObjectURL(r);
      p.set(e, t),
        m.get(e)?.forEach(e => {
          e(t);
        });
    }
  } catch {}
  m.delete(e);
}
async function x(e, t) {
  const n = new Image();
  (n.src = e), await n.decode();
  const r = document.createElement(`canvas`);
  return (
    (r.width = t),
    (r.height = Math.round(t * d)),
    r.getContext(`2d`).drawImage(n, 0, 0, r.width, r.height),
    new Promise(e => r.toBlob(e))
  );
}
var S = n();
var C = `absolute inset-0 size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0 [&.photo]:mix-blend-multiply`;
function w({ item: e, width: n = 480, alt: r, isTile: u, className: d, isEager: f }) {
  const p = o(e);
  const m = p ? `` : s(e);
  const h = _(m, n <= 200 ? 240 : n <= 480 ? 560 : 1100);
  const g = !!p && c(p);
  const v = u && g ? t : i;
  const y = l();
  return S.jsx(`img`, {
    onLoad: y,
    className: a(u && C, d, g && `photo`),
    src: p ? v(p.id, n) : (h ?? m),
    alt: r ?? e.name,
    loading: f ? `eager` : `lazy`,
    decoding: `async`,
    draggable: !1,
  });
}

export { w as t };
