import { n as ct, r as lt, i as st, t as ut } from './accordion-CwMtDQt4.js';
import { n as at } from './colour-D8ukEE10.js';
import { n as de, t as fe, i as ue } from './DeletePhotoButton-B_rNSXYY.js';
import { t as rt } from './drop-full-stop-BkCNr7D3.js';
import { t as pe } from './EmptyState-BZ37cTmB.js';
import {
  i as _e,
  n as et,
  c as ge,
  a as he,
  s as nt,
  r as tt,
  t as x,
} from './FileButton-D-Nm4ZwU.js';
import { t as dt } from './GarmentPicture-DW-3Njxq.js';
import { n as ft, r as pt } from './GoogleMarks-DbvUzesx.js';
import {
  pr as _,
  Y as a,
  tr as ae,
  wr as b,
  dr as c,
  yt as ce,
  fr as d,
  kt as ee,
  gi as f,
  pi as g,
  jr as h,
  St as i,
  pt as ie,
  f as l,
  gt as m,
  Dt as n,
  mt as ne,
  Zn as o,
  ui as oe,
  gr as p,
  Ot as r,
  nr as re,
  cn as s,
  wt as se,
  B as t,
  lr as te,
  fi as u,
  s as v,
  ut as y,
} from './index-BPINVgin.js';
import { t as it } from './MovingList-Cq7RDGtd.js';
import { i as ot } from './NumberInput-BH412Y7j.js';
import { t as le } from './Page-DWNbRQQS.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as me } from './SectionHeading-ObEs29aV.js';
import { t as mt } from './SegmentedControl-9NDyjg3V.js';
import { t as gt, r as ht } from './SidePanel-DtH3FYyM.js';
import { t as S } from './StateIcon-C67k4Bhm.js';

var _t = (e, t) => {
  const n = e.words?.[t];
  return n && n.to === e[t] ? n : void 0;
};
var en = (e, t) => _t(e, t)?.from ?? e[t];
var C = e(f(), 1);
var tn = [
  { id: `photos`, icon: `camera`, name: `Photos` },
  { id: `barcode`, icon: `code`, name: `Barcode` },
  { id: `link`, icon: `link`, name: `Shop link` },
  { id: `receipt`, icon: `receipt`, name: `Receipt` },
  { id: `email`, icon: `mail`, name: `Order emails` },
];
var nn = { code: `barcode`, orders: `email` };
var rn = e => tn.find(t => t.id === (nn[e] ?? e));
var an = `dresser.draft-edits`;
var w = (function () {
  try {
    const e = JSON.parse(localStorage.getItem(an) ?? `{}`);
    return Object.fromEntries(Object.entries(e).map(([e, t]) => [e, cn(t)]));
  } catch {
    return {};
  }
})();
var on = new Set();
var sn = new Map();
var cn = e => Object.fromEntries(Object.entries(e).map(([e, t]) => [e, t ?? void 0]));
function ln() {
  try {
    if (Object.keys(w).length) {
      const e = JSON.stringify(w, (e, t) => (t === void 0 ? null : t));
      localStorage.setItem(an, e);
    } else {
      localStorage.removeItem(an);
    }
  } catch {}
}
function un(e) {
  (w = e), ln(), on.forEach(e => e());
}
var dn = e => (on.add(e), () => on.delete(e));
var fn = () => w;
var pn = e => clearTimeout(sn.get(e));
function mn(e) {
  pn(e);
  const { [e]: t, ...n } = w;
  un(n);
}
function hn(e) {
  const t = Object.entries(w).filter(([t]) => e.includes(t));
  t.length < Object.keys(w).length && un(Object.fromEntries(t));
}
var gn = (e, t) => ({
  ...e,
  ...t,
  ...((e.src || t.src) && { src: { ...e.src, ...t.src } }),
  ...((e.photos || t.photos) && { photos: { ...e.photos, ...t.photos } }),
});
var _n = 900;
function er(e, t, n) {
  un({ ...w, [e]: gn(w[e] ?? {}, t) }),
    pn(e),
    sn.set(
      e,
      window.setTimeout(() => n(e), _n),
    );
}
function tr(e) {
  const { name: t, type: n, src: r, ...i } = e;
  if (!r) {
    return i;
  }
  const { name: a, type: o, ...s } = r;
  return { ...i, src: s };
}
function nr({ into: e, isQuiet: t }) {
  if (!t) {
    return e ? `Merged` : `Saved`;
  }
}
function rr() {
  const { refresh: e } = y();
  const t = C.useRef(e);
  return (
    (t.current = e),
    C.useCallback(async e => {
      const n = fn()[e];
      if (n) {
        try {
          await _(`PATCH`, `/api/drafts/${e}`, { item: ue(n) }), await t.current();
        } catch {
          return;
        }
        fn()[e] === n && mn(e);
      }
    }, [])
  );
}
function ir() {
  const { act: e, say: t } = y();
  const n = async (t, n = {}) => {
    const { into: r, extra: i } = n;
    const a = gn(fn()[t.id] ?? {}, i ?? {});
    const o = r ? tr(a) : a;
    pn(t.id);
    const s = await e(
      `POST`,
      `/api/drafts/${t.id}/accept`,
      { ...(Object.keys(o).length && { item: ue(o) }), ...(r && { into: r }) },
      nr(n),
    );
    return (s && mn(t.id), s?.data ?? null);
  };
  return {
    accept: n,
    acceptAll: async (e, r) => {
      const i = [];
      for (const t of e) {
        r(e.length - i.length);
        const a = await n(t, { isQuiet: !0 });
        if (!a) {
          break;
        }
        i.push(a);
      }
      return (r(0), i.length === e.length && t(`${i.length} saved`), i);
    },
    remove: async (t, n = `Deleted`) => {
      const r = await e(`DELETE`, `/api/drafts/${t.id}`, void 0, n);
      return (r && mn(t.id), !!r);
    },
  };
}
function ar() {
  const { s: e, act: t, say: n } = y();
  const r = C.useSyncExternalStore(dn, fn);
  const i = rr();
  return (
    C.useEffect(() => hn(e.drafts.map(e => e.id)), [e.drafts]),
    {
      state: e,
      act: t,
      say: n,
      getItem: e => {
        const t = r[e.id];
        return t ? gn(e.item, t) : e.item;
      },
      edit: (e, t) => er(e, t, i),
      ...ir(),
    }
  );
}
var or = { photos: `camera`, code: `code`, link: `link`, mail: `mail`, receipt: `receipt` };
var sr = {
  photos: `Photo`,
  code: `Barcode`,
  link: `Shop link`,
  mail: `Order email`,
  receipt: `Receipt`,
};
var cr = e => (e.type ? o(ae(e)) : ``);
function lr(e, t) {
  if (e.from === `photos`) {
    const {
      front: e,
      back: n,
      texture: r,
      label: i,
      labelMore: a = [],
      more: o = [],
      worn: s,
    } = t.photos ?? {};
    const c = [e, n, r, i, ...(s ? a : [...a, ...o])].filter(Boolean).length;
    return c > 1 ? `${c} photos` : `Photo`;
  }
  const n = t.store ?? t.brand;
  const r = e.orderedAt && se(e.orderedAt);
  return [sr[e.from], n, r].filter(Boolean).join(`, `);
}
var T = e => `#add-review-${encodeURIComponent(e)}`;
var ur = e =>
  e
    .filter(e => e.state !== `working`)
    .sort((e, t) => e.created - t.created || e.id.localeCompare(t.id));
var E = u();
var dr = { hex: `#8d9096`, pattern: `plain`, texture: `jersey`, name: ``, photos: {} };
var fr = e => ne(e)?.id ?? e.photos?.texture ?? e.photos?.label;
var pr = ({ photos: e }, t) => t === e?.flat;
function mr({ item: e, width: t = 480, icon: n, isSmall: r }) {
  const i = fr(e);
  if (!i && !e.type) {
    return E.jsx(`span`, {
      className: `grid size-full place-items-center text-neutral-400`,
      children: E.jsx(b, { name: n, size: r ? 20 : 28 }),
    });
  }
  const a = !i || pr(e, i);
  return E.jsx(`img`, {
    src: i ? m(i, t) : ie({ ...dr, ...e }),
    alt: ``,
    loading: `lazy`,
    draggable: !1,
    className: g(
      `size-full`,
      (function (e, t) {
        return e ? (t ? `object-contain p-0.5` : `object-contain p-[7%]`) : `object-cover`;
      })(a, r),
    ),
  });
}
var D = [`front`, `texture`, `label`, `back`];
var O = e => e.split(`-`)[0];
var k = e => Number(e.split(`-`)[1] ?? 1);
var hr = (e, t) => (t > 1 ? `${e}-${t}` : e);
var gr = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
var A = e => Object.values(e.shots).filter(e => !!e);
var j = ({ shots: e }, t = D) =>
  Object.keys(e)
    .filter(e => t.includes(O(e)))
    .sort((e, n) => t.indexOf(O(e)) - t.indexOf(O(n)) || k(e) - k(n));
function M(e, t) {
  const n = e ? j(e, [t]).length : 0;
  return n < 6 ? hr(t, n + 1) : void 0;
}
function _r({ shots: e }, t) {
  const n = O(t);
  const r = j({ shots: e }, [n]).filter(e => e !== t);
  const i = Object.entries(e).filter(([e]) => O(e) !== n);
  return Object.fromEntries([...i, ...r.map((t, r) => [hr(n, r + 1), e[t]])]);
}
var ei = ({ shots: e }, t) => Object.fromEntries(Object.keys(e).map(n => [n, t(e[n])]));
var ti = `dresser-queue`;
var ni = `g`;
var N = `p`;
var ri = gr();
var ii = !0;
var ai = () => ii;
var oi = null;
function si() {
  return (oi ??= new Promise(e => {
    const t = () => {
      (ii = !1), e(null);
    };
    try {
      const n = indexedDB.open(ti, 1);
      (n.onupgradeneeded = () => {
        n.result.createObjectStore(ni, { keyPath: `id` }), n.result.createObjectStore(N);
      }),
        (n.onsuccess = () => e(n.result)),
        (n.onerror = t),
        (n.onblocked = t);
    } catch {
      t();
    }
  }));
}
function ci(e, t, n, r) {
  return new Promise((i, a) => {
    const o = e.transaction(t, n);
    const s = r(o.objectStore(t));
    const c = () => a(o.error);
    (o.oncomplete = () => i(s.result)), (o.onerror = c), (o.onabort = c);
  });
}
async function P(e, t, n) {
  const r = await si();
  if (r) {
    try {
      return await ci(r, e, t, n);
    } catch {
      ii = !1;
    }
  }
}
function li(e) {
  const t = ei(e, e => ({ ...e, url: void 0, file: void 0, small: void 0 }));
  return P(ni, `readwrite`, n => n.put({ ...e, tab: ri, shots: t }));
}
var ui = e => P(ni, `readwrite`, t => t.delete(e));
var di = async () => (await P(ni, `readonly`, e => e.getAll())) ?? [];
var F = Promise.resolve();
function fi(e, t, n, r) {
  F = F.then(async () => {
    if (r()) {
      try {
        const r = await n.arrayBuffer();
        await P(N, `readwrite`, i => i.put({ bytes: r, type: n.type }, `${e}.${t}`));
      } catch {
        ii = !1;
      }
    }
  });
}
function pi(e) {
  F = F.then(async () => {
    for (const t of e) {
      await P(N, `readwrite`, e => e.delete(IDBKeyRange.bound(`${t}.`, `${t}.~`)));
    }
  });
}
function mi(e) {
  F = F.then(async () => {
    await P(N, `readwrite`, t => t.delete(`${e}.f`));
  });
}
async function hi(e, t) {
  const n = await P(N, `readonly`, n => n.get(`${e}.${t}`));
  return n?.bytes ? new Blob([n.bytes], { type: n.type }) : void 0;
}
async function gi() {
  const e = (await P(N, `readonly`, e => e.getAllKeys())) ?? [];
  return [...new Set(e.map(e => String(e).split(`.`)[0]))];
}
var _i = 3e4;
var I = [];
var ea = new Set();
var ta = e => (ea.add(e), () => ea.delete(e));
var L = () => I;
var na = () => C.useSyncExternalStore(ta, L);
var ra = () => ea.forEach(e => e());
function R(e) {
  I = e;
}
var z = e => I.find(t => t.id === e);
var B = (e = I) => e.find(e => !e.closed);
function V(e, t) {
  R(I.map(n => (n.id === e ? { ...n, ...t } : n)));
  const n = z(e);
  n && li(n), ra();
}
function ia(e, t) {
  const n = z(e);
  return n && A(n).find(({ id: e }) => e === t);
}
function H(e, t, n) {
  const r = z(e);
  const i = Object.keys(r?.shots ?? {}).find(e => r.shots[e]?.id === t);
  if (!r || !i) {
    return !1;
  }
  const a = { ...r.shots[i], ...n };
  return (V(e, { shots: { ...r.shots, [i]: a } }), !0);
}
var aa = new Set();
var oa = e => aa.has(e);
function U(e) {
  aa.add(e);
  const t = z(e);
  const n = t ? A(t) : [];
  R(I.filter(t => t.id !== e)),
    ui(e),
    pi(n.map(e => e.id)),
    ra(),
    setTimeout(() => n.forEach(({ url: e }) => e && URL.revokeObjectURL(e)), _i);
}
function sa(e, t, n) {
  fi(e, t, n, () => {
    const n = I.flatMap(A).find(({ id: t }) => t === e);
    return t === `f` ? !!n?.file : !!n;
  });
}
var ca = e =>
  /HEIC/.test(e.message) ? `HEIC not supported, use JPEG` : `Photo could not be opened`;
var la = 2;
var ua = 2e3;
var da = 6e4;
var fa = 15e3;
var pa = 12;
var ma = [401, 408, 429];
var ha = 0;
var ga = 0;
var _a = 0;
var W = new Set();
function eo() {
  ga = 0;
}
var to = e => e instanceof d && e.status >= 400 && e.status < 500 && !ma.includes(e.status);
function no(e, t) {
  V(e, { error: t.status === 0 ? `Offline, will retry` : `Server busy, will retry` }),
    clearTimeout(_a),
    (_a = window.setTimeout(G, Math.min(da, ua * 2 ** ga++)));
}
function ro(e) {
  ha++, W.add(e);
}
function io(e) {
  ha--, W.delete(e);
}
function G() {
  for (const e of L()) {
    if (ha >= la) {
      return;
    }
    if (!(e.draft || e.stuck)) {
      for (const t of j(e)) {
        const n = e.shots[t];
        const r = n?.state === `ready` && !W.has(n.id);
        ha < la && r && so(e.id, O(t), n);
      }
      ao(e) && fo(e);
    }
  }
}
function ao(e) {
  const t = A(e);
  const n = t.length > 0 && t.every(e => e.state === `sent`);
  return e.closed && n && !W.has(e.id);
}
async function oo(e, t) {
  const n = await nt(t.file);
  const r = new FormData();
  return (
    r.append(`kind`, e),
    r.append(`file`, n, `${e}.${n.type.split(`/`)[1] ?? `jpg`}`),
    (await _(`POST`, `/api/media`, r)).data.id
  );
}
async function so(e, t, n) {
  ro(n.id), H(e, n.id, { state: `sending` });
  try {
    const r = await oo(t, n);
    eo(),
      H(e, n.id, { state: `sent`, media: r, file: void 0, error: void 0 }),
      mi(n.id),
      z(e)?.error && V(e, { error: void 0 });
  } catch (t) {
    if (to(t) || t instanceof _e) {
      const r = t instanceof _e ? ca(t) : t.message;
      H(e, n.id, { state: `failed`, error: r });
    } else if (H(e, n.id, { state: `ready` })) {
      no(e, t), io(n.id);
      return;
    }
  }
  io(n.id), G();
}
function co(e) {
  const t = t =>
    j(e, t)
      .filter(e => e !== O(e))
      .map(t => e.shots[t].media);
  const n = D.filter(t => e.shots[t]);
  const r = t([`label`]);
  const i = t([`front`, `texture`, `back`]);
  return {
    ...Object.fromEntries(n.map(t => [t, e.shots[t].media])),
    ...(r.length && { labelMore: r }),
    ...(i.length && { more: i.slice(0, pa) }),
  };
}
async function lo(e) {
  const { drafts: t } = await _(`GET`, `/api/state`);
  return t.find(({ item: t }) => D.some(n => e[n] && t.photos?.[n] === e[n]));
}
async function uo(e) {
  return (await _(`POST`, `/api/drafts`, { photos: e })).data;
}
async function fo(e) {
  ro(e.id);
  const t = co(e);
  try {
    const n = (e.error ? await lo(t) : void 0) ?? (await uo(t));
    eo(), V(e.id, { draft: n.id, error: void 0 }), setTimeout(() => U(e.id), fa);
  } catch (t) {
    if (!to(t)) {
      io(e.id), no(e.id, t);
      return;
    }
    V(e.id, { error: t.message, stuck: !0 });
  }
  io(e.id), G();
}
var po = 2e3;
var mo = 0;
var ho = () => mo;
var go = e => ({ id: gr(), file: e, url: URL.createObjectURL(e), state: `checking` });
function K(e, t, n = B()?.id) {
  const r = O(e);
  const i =
    (n && z(n)) ||
    (function () {
      const e = { id: gr(), created: Date.now(), shots: {}, closed: !1 };
      return (R([...L(), e]), e);
    })();
  const a = go(t);
  const o = i.shots[e];
  return (
    sa(a.id, `f`, t),
    pi(o ? [o.id] : []),
    V(i.id, {
      shots: { ...i.shots, [e]: a },
      error: void 0,
      stuck: void 0,
      ...(r === `label` && { noLabel: void 0 }),
    }),
    ns(i.id, r, a.id),
    i.id
  );
}
function _o(e, t, n = B()?.id) {
  let r = n;
  const i = t.filter(t => {
    const n = M(r ? z(r) : void 0, e);
    return (n && (r = K(n, t, r)), n);
  });
  return t.length - i.length;
}
function es(e) {
  const t = e.slice(0, 40);
  for (const e of t) {
    const t = go(e);
    const n = { id: gr(), created: Date.now(), shots: { front: t }, closed: !0, bulk: !0 };
    R([...L(), n]), li(n), sa(t.id, `f`, e), ns(n.id, `front`, t.id);
  }
  return ((mo += t.length), ra(), e.length - t.length);
}
var ts = Promise.resolve();
function ns(e, t, n) {
  ts = ts.then(async () => {
    const r = ia(e, n);
    r?.file && (await rs(e, t, n, r.file)) && (G(), await new Promise(e => setTimeout(e, 0)));
  });
}
async function rs(e, t, n, r) {
  try {
    const { check: i, thumb: a } = await he(r, t);
    const o = ia(e, n);
    if (!o) {
      return !1;
    }
    sa(n, `s`, a),
      H(e, n, {
        check: i,
        small: a,
        url: URL.createObjectURL(a),
        state: i.ok || o.use ? `ready` : `ask`,
      });
    const s = o.url;
    s && setTimeout(() => URL.revokeObjectURL(s), po);
  } catch (t) {
    H(e, n, { state: `failed`, error: ca(t) });
  }
  return !0;
}
function is(e, t) {
  const n = z(e)?.shots[t];
  n && (H(e, n.id, { use: !0, ...(n.state === `ask` && { state: `ready` }) }), G());
}
function as(e, t) {
  const n = z(e);
  if (!n) {
    return;
  }
  const r = n.shots[t];
  const i = _r(n, t);
  pi(r ? [r.id] : []), Object.keys(i).length ? V(e, { shots: i }) : U(e), G();
}
var os = e => V(e, { noLabel: !0 });
function ss(e) {
  const t = z(e);
  t &&
    (A(t).length
      ? (mo++,
        V(e, {
          closed: !0,
          shots: ei(
            j(t)
              .filter(e => {
                const n = t.shots[e];
                return n.state === `failed` && !n.media;
              })
              .reverse()
              .reduce((e, t) => ({ ...e, shots: _r(e, t) }), t),
            e => ({ ...e, use: !0, state: e.state === `ask` ? `ready` : e.state }),
          ),
        }),
        G())
      : U(e));
}
function cs(e) {
  const t = z(e);
  t &&
    (V(e, {
      error: void 0,
      stuck: void 0,
      shots: ei(t, e =>
        e.state === `failed` && e.check ? { ...e, state: `ready`, error: void 0 } : e,
      ),
    }),
    eo(),
    G());
}
var ls = `dresser-queue`;
var us = e => `dresser-tab-${e}`;
var ds = !1;
var fs = !1;
async function q() {
  if (ds) {
    fs = !0;
  } else {
    ds = !0;
    try {
      await (navigator.locks ? navigator.locks.request(ls, gs) : gs());
    } finally {
      (ds = !1), fs && ((fs = !1), q());
    }
  }
}
var ps = new Set();
function ms(e) {
  ps.has(e) ||
    (ps.add(e),
    navigator.locks
      .request(us(e), () => {})
      .then(
        () => {
          ps.delete(e), q();
        },
        () => ps.delete(e),
      ));
}
async function hs() {
  const e = await navigator.locks?.query();
  return new Set((e?.held ?? []).map(e => e.name));
}
async function gs() {
  const e = await hs();
  const t = await di();
  const n = await gi();
  for (const n of t.sort((e, t) => e.created - t.created)) {
    const { id: t, tab: r } = n;
    z(t) || oa(t) || (r && r !== ri && e.has(us(r)) ? ms(r) : n.draft ? ui(t) : await _s(n));
  }
  (function (e, t) {
    const n = new Set([...L(), ...t].flatMap(A).map(({ id: e }) => e));
    pi(e.filter(e => !n.has(e)));
  })(n, t),
    ra(),
    G();
}
async function _s(e) {
  const t = await ec(e);
  if (!Object.keys(t).length) {
    ui(e.id);
    return;
  }
  const n = { ...e, shots: t, error: void 0 };
  const r = L().filter(t => t.id !== e.id);
  R([...r.filter(e => e.closed), n, ...r.filter(e => !e.closed)]), await li(n);
  for (const r of j(n)) {
    const n = t[r];
    n?.state === `checking` && ns(e.id, O(r), n.id);
  }
}
async function ec(e) {
  const t = {};
  for (const n of j(e)) {
    const r = await tc(e.shots[n]);
    const i = r && M({ shots: t }, O(n));
    i && (t[i] = r);
  }
  return t;
}
async function tc(e) {
  const [t, n] = await Promise.all([hi(e.id, `f`), hi(e.id, `s`)]);
  if (!t && !e.media) {
    return;
  }
  const r = n ?? t;
  return {
    ...e,
    file: t,
    small: n,
    url: r && URL.createObjectURL(r),
    state: e.state === `sending` ? `ready` : e.state,
  };
}
var nc = () => L().some(e => A(e).some(e => e.state !== `sent`));
navigator.locks?.request(us(ri), () => new Promise(() => {})).catch(() => {}),
  q(),
  setTimeout(q, 4e3),
  addEventListener(`online`, () => {
    eo(), G();
  }),
  document.addEventListener(`visibilitychange`, () => {
    document.hidden || (G(), q());
  }),
  addEventListener(`beforeunload`, e => {
    !ai() && nc() && e.preventDefault();
  });
var J = {
  front: { name: `Front`, tip: `Flat on a plain sheet, in daylight` },
  texture: { name: `Fabric`, tip: `One hand away, light from the side` },
  label: { name: `Label`, tip: `Every part of it, flat and sharp` },
  back: { name: `Back`, tip: `Optional` },
};
function Y(e) {
  const t = k(e);
  return J[O(e)].name + (t > 1 ? ` ${t}` : ``);
}
var rc = {
  light: function ({ state: e, label: t }) {
    return /bright/i.test(t)
      ? e === `bad`
        ? `Too bright`
        : `A bit bright`
      : /detail/i.test(t)
        ? `Needs more light`
        : e === `bad`
          ? `Too dark`
          : `A bit dark`;
  },
  sharp: ({ state: e }) => (e === `bad` ? `Blurred, hold still` : `Check the focus`),
  weave: () => `Move closer`,
  read: function ({ label: e }) {
    return /blurred/i.test(e)
      ? `Blurred, hold still`
      : /small/i.test(e)
        ? `Move closer`
        : `No text found`;
  },
  frame: function ({ label: e }) {
    return /small/i.test(e)
      ? `Move closer`
      : /find|background/i.test(e)
        ? `Use a plain background`
        : `Step back`;
  },
  cast: () => `Use daylight`,
  size: () => `Photo is small`,
};
var ic = e => (e ? rc[e.id](e) : ``);
var ac = e => (e.state === `failed` ? rt(e.error ?? `Photo could not be opened`) : ic(ge(e.check)));
var X = e => e?.state === `ask` || e?.state === `failed`;
var oc = e => j(e).find(t => X(e.shots[t]));
var sc = e =>
  j(e)
    .map(t => e.shots[t]?.url)
    .find(Boolean);
function cc(e) {
  const t = na();
  const n = t.filter(e => e.closed && !e.draft);
  const r = e => e.stuck || oc(e);
  const i = t => e.some(e => e.id === t);
  return {
    held: n.filter(r),
    going: n.filter(e => !r(e)),
    reading: e.filter(e => e.state === `working`),
    justSent: t.filter(({ draft: e }) => e && !i(e)),
    open: t.find(e => !e.closed && Object.keys(e.shots).length),
  };
}
var lc = e =>
  e.filter(e => {
    const t = oc(e);
    return !e.stuck && t && e.shots[t]?.state === `ask`;
  });
var uc = `h-14 w-11 shrink-0 overflow-hidden bg-tile`;
var dc = e => j(e).some(t => e.shots[t]?.state === `checking`);
function fc({ going: e, reading: t, justSent: n }) {
  const r = e.filter(dc).length;
  const i = e.length - r;
  const a = t.length + n.length;
  const o = [...new Set(t.flatMap(e => e.step || []))];
  const s = o.length === 1 ? o[0].toLowerCase() : `reading ${a}`;
  return [r && `checking ${r}`, i && `uploading ${i}`, a && s].filter(Boolean).join(`, `);
}
function pc({ progress: e }) {
  const { going: t, reading: n, justSent: r } = e;
  const i = t.length + n.length + r.length;
  if (!i) {
    return null;
  }
  const a = t.find(e => e.error)?.error;
  return E.jsxs(`section`, {
    'aria-label': `In progress`,
    children: [
      E.jsx(me, { title: `In progress`, note: i }),
      E.jsxs(`div`, {
        className: `grid gap-3`,
        children: [
          a
            ? E.jsxs(`p`, {
                className: `flex items-center gap-2 text-sm text-muted-foreground`,
                role: `status`,
                children: [E.jsx(b, { name: `warn`, size: 16 }), a],
              })
            : E.jsx(v, { label: o(fc(e)) }),
          E.jsxs(`div`, {
            className: `flex flex-wrap gap-1`,
            children: [
              [...t, ...r].map(e => E.jsx(mc, { garment: e }, e.id)),
              n.map(e => E.jsx(hc, { draft: e }, e.id)),
            ],
          }),
        ],
      }),
    ],
  });
}
function mc({ garment: e }) {
  const t = sc(e);
  return (
    t &&
    E.jsx(`span`, {
      className: uc,
      children: E.jsx(`img`, { src: t, alt: ``, className: `size-full object-cover opacity-60` }),
    })
  );
}
var hc = ({ draft: e }) =>
  E.jsx(`a`, {
    href: T(e.id),
    className: uc,
    title: e.step,
    'aria-label': e.step ?? `Reading`,
    children: E.jsx(mr, { item: e.item, icon: or[e.from], width: 160, isSmall: !0 }),
  });
var gc = [`type`, `name`, `colour`, `brand`, `size`];
var _c = { comp: `material`, fit: `measurements` };
function el(e, t) {
  const n = e[t];
  return Array.isArray(n) ? n.length > 0 : n != null && n !== ``;
}
var tl = (e, t) => e.src?.[t];
function nl(e, t) {
  const n = e.unsure.filter(e => tl(t, e) !== `you` || !el(t, e));
  for (const e of [`name`, `type`]) {
    !el(t, e) && !n.includes(e) && n.unshift(e);
  }
  const r = e => gc.indexOf(e) + 1 || 9;
  return [...new Set(n)].sort((e, t) => r(e) - r(t));
}
var rl = `#8a8d94`;
var il = 0.12;
var al = 0.5;
var ol = (e = ``) => e.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ``);
var sl = (e, t) => {
  const n = ol(e);
  return !!n && n === ol(t);
};
var cl = (e, t) => Math.abs(re(e.hex).l - re(t.hex).l) < il && at(e.hex) === at(t.hex);
function ll(e, t) {
  if (!e.type) {
    return null;
  }
  const n = { ...e, comp: e.comp ?? [], hex: e.hex ?? rl };
  const r = t.filter(e => !e.sample);
  const i =
    r.find(e => sl(n.code, e.code)) ??
    r.find(
      e =>
        (sl(n.name, e.name) || sl(en(n, `name`), en(e, `name`))) &&
        sl(n.brand, e.brand) &&
        cl(e, n),
    );
  if (i) {
    return { item: i, sure: !0 };
  }
  if (!e.hex || c(n) === `base`) {
    return null;
  }
  const a = r.find(e =>
    (function (e, t) {
      const n = t.brand && e.brand && ol(t.brand) !== ol(e.brand);
      return s(e, t) && cl(e, t) && Math.abs(te(e) - te(t)) < al && !n;
    })(e, n),
  );
  return a ? { item: a, sure: !1 } : null;
}
var ul = (e, t) => e.state === `ready` && !e.candidates?.length && !!t.type;
var dl = (e, t) => ul(e, t) && !!t.name && !nl(e, t).length;
function fl(e, t, n) {
  const r = (e.notes ?? []).join(` `);
  return /\b(return|returned|refund|refunded|sent back|cancelled)\b/i.test(r)
    ? /cancel/i.test(r)
      ? `Cancelled`
      : `Returned`
    : e.state === `failed`
      ? `Failed`
      : /not (be )?(clothing|clothes|something to wear)/i.test(r)
        ? `Not clothing`
        : t.type
          ? ll(t, n)?.sure
            ? `Duplicate`
            : null
          : `No type`;
}
var pl = e => e.from === `mail` || e.from === `receipt`;
var ml = (e, t, n) => ul(e, t) && !fl(e, t, n) && (pl(e) ? !!t.name : dl(e, t));
function hl({ garment: e }) {
  const t = Object.keys(e?.shots ?? {}).length;
  return E.jsxs(E.Fragment, { children: [t, ` `, t === 1 ? `photo` : `photos`] });
}
var gl = `flex items-center gap-3.5 py-2 pr-2`;
var _l = `grid h-17 w-14 shrink-0 place-items-center overflow-hidden bg-tile text-neutral-400`;
function eu({ garment: e }) {
  const t = oc(e) ?? `front`;
  const n = e.shots[t];
  const r = n.state === `failed` || !!e.stuck;
  return E.jsxs(`li`, {
    className: g(gl, `max-sm:flex-wrap`),
    children: [
      E.jsx(`span`, {
        className: g(_l, `lg:ml-2`),
        children: n.url
          ? E.jsx(`img`, { src: n.url, alt: ``, className: `size-full object-cover` })
          : E.jsx(b, { name: `camera` }),
      }),
      E.jsxs(`span`, {
        className: `min-w-0 flex-1 text-[15px] leading-snug`,
        children: [
          Y(t),
          ` photo`,
          E.jsx(`span`, {
            className: g(`block text-sm`, r ? `text-destructive` : `text-warn`),
            children: (function (e, t, n) {
              return n ? (t.error ?? e.error ?? `Not sent`) : ac(t) || `Check the photo`;
            })(e, n, r),
          }),
        ],
      }),
      E.jsxs(`span`, {
        className: `flex items-center gap-2 max-sm:order-last max-sm:w-full`,
        children: [
          r &&
            n.check &&
            E.jsxs(h, {
              type: `button`,
              variant: `outline`,
              className: `max-sm:flex-1`,
              onClick: () => cs(e.id),
              children: [E.jsx(b, { name: `refresh`, size: 18 }), `Try again`],
            }),
          !r &&
            E.jsx(h, {
              type: `button`,
              variant: `outline`,
              className: `max-sm:flex-1`,
              onClick: () => is(e.id, t),
              children: `Use anyway`,
            }),
          E.jsx(x, {
            variant: `outline`,
            className: `max-sm:flex-1`,
            onFiles: ([n]) => K(t, n, e.id),
            children: `Replace`,
          }),
        ],
      }),
      E.jsx(h, {
        type: `button`,
        variant: `ghost`,
        size: `icon`,
        'aria-label': `Delete photo`,
        title: `Delete photo`,
        onClick: () => U(e.id),
        children: E.jsx(b, { name: `close`, size: 18 }),
      }),
    ],
  });
}
var tu = ({ garment: e }) =>
  E.jsxs(`li`, {
    className: gl,
    children: [
      E.jsx(`span`, {
        className: g(_l, `lg:ml-2`),
        children: E.jsx(`img`, { src: sc(e), alt: ``, className: `size-full object-cover` }),
      }),
      E.jsxs(`span`, {
        className: `min-w-0 flex-1 text-[15px] leading-snug`,
        children: [
          `Unfinished item`,
          E.jsx(`span`, {
            className: `block text-sm text-muted-foreground`,
            children: E.jsx(hl, { garment: e }),
          }),
        ],
      }),
      E.jsx(h, {
        asChild: !0,
        variant: `outline`,
        children: E.jsx(`a`, { href: `#add-photos`, children: `Continue` }),
      }),
    ],
  });
function nu({ drafts: e, waiting: t, selectedId: n, progress: r, onSaved: i }) {
  const [a, o] = C.useState(0);
  const { held: s, open: c } = r;
  const l = t.length + s.length + +!!c;
  return l
    ? E.jsxs(`section`, {
        'aria-label': `To review`,
        children: [
          E.jsxs(me, {
            title: `To review`,
            note: l,
            children: [
              E.jsx(ru, { held: s }),
              !a && E.jsx(iu, { drafts: e, waiting: t }),
              E.jsx(au, {
                drafts: e,
                waiting: t,
                count: l,
                savesLeft: a,
                onProgress: o,
                onSaved: i,
              }),
            ],
          }),
          E.jsxs(it, {
            className: `divide-y border-y`,
            children: [
              c && E.jsx(tu, { garment: c }),
              s.map(e => E.jsx(eu, { garment: e }, e.id)),
              t.map(t =>
                E.jsx(ou, { draft: t, drafts: e, isSelected: t.id === n, isDisabled: a > 0 }, t.id),
              ),
            ],
          }),
        ],
      })
    : null;
}
function ru({ held: e }) {
  const t = lc(e).length;
  return (
    t > 1 &&
    E.jsxs(h, {
      variant: `outline`,
      onClick: () =>
        (function (e) {
          for (const t of lc(e)) {
            is(t.id, oc(t));
          }
        })(e),
      children: [`Use all `, t],
    })
  );
}
function iu({ drafts: e, waiting: t }) {
  const n = t.filter(t => pl(t) && fl(t, e.getItem(t), e.state.items));
  return n.length < 2
    ? null
    : E.jsxs(h, {
        variant: `ghost`,
        className: `text-muted-foreground`,
        onClick: async () => {
          for (const t of n) {
            if (!(await e.remove(t, `${n.length} deleted`))) {
              break;
            }
          }
        },
        children: [`Delete `, n.length],
      });
}
function au({ drafts: e, waiting: t, count: n, savesLeft: r, onProgress: i, onSaved: a }) {
  const o = t.filter(t => ml(t, e.getItem(t), e.state.items));
  return o.length < 2
    ? null
    : E.jsxs(h, {
        variant: `outline`,
        disabled: r > 0,
        onClick: async () => a(await e.acceptAll(o, i)),
        children: [
          E.jsx(b, { name: `ok`, size: 18 }),
          r ? `Saving ${r}` : o.length === n ? `Save all` : `Save ${o.length}`,
        ],
      });
}
function ou({ draft: e, drafts: t, isSelected: n, isDisabled: r }) {
  const [i, a] = C.useState(!1);
  const o = t.getItem(e);
  const s = o.name || cr(o) || o.code || `New item`;
  const c = T(e.id);
  return E.jsxs(`li`, {
    className: g(gl, n && `bg-accent`),
    children: [
      E.jsxs(`a`, {
        href: c,
        'aria-current': n ? `true` : void 0,
        className: `flex min-w-0 flex-1 items-center gap-3.5 pl-2 no-underline max-lg:pl-0`,
        children: [
          E.jsx(`span`, { className: _l, children: E.jsx(su, { draft: e, item: o }) }),
          E.jsxs(`span`, {
            className: `min-w-0 text-[15px] leading-snug`,
            children: [
              E.jsx(`span`, { className: `line-clamp-2`, children: s }),
              E.jsx(`span`, {
                className: `block truncate text-sm text-muted-foreground`,
                children: lr(e, o),
              }),
              E.jsx(lu, { draft: e, item: o, owned: t.state.items }),
            ],
          }),
        ],
      }),
      e.candidates?.length
        ? E.jsx(h, {
            asChild: !0,
            variant: `outline`,
            children: E.jsx(`a`, { href: c, 'aria-label': `Choose ${s}`, children: `Choose` }),
          })
        : ul(e, o) &&
          E.jsxs(h, {
            variant: `outline`,
            disabled: r || i,
            'aria-label': `Save ${s}`,
            onClick: async () => {
              a(!0), await t.accept(e, o.name ? {} : { extra: { name: s } }), a(!1);
            },
            children: [E.jsx(b, { name: `ok`, size: 18 }), `Save`],
          }),
    ],
  });
}
function su({ draft: e, item: t }) {
  const n = !t.type && e.candidates?.[0]?.image;
  return n
    ? E.jsx(`img`, { src: m(n, 160), alt: ``, className: `size-full object-cover` })
    : E.jsx(mr, { item: t, width: 160, icon: or[e.from], isSmall: !0 });
}
var cu = ({ tone: e, children: t }) =>
  E.jsx(`span`, { className: g(`block truncate text-sm`, e), children: t });
function lu({ draft: e, item: t, owned: n }) {
  const r = e.candidates?.length;
  if (r) {
    return E.jsx(cu, { children: ee(r, `match`, `matches`) });
  }
  const i = fl(e, t, n);
  if (i) {
    const t = e.state === `failed` ? `text-destructive` : `text-warn`;
    return E.jsx(cu, { tone: t, children: i });
  }
  const a = nl(e, t);
  return a.length
    ? E.jsx(cu, {
        tone: `text-warn`,
        children:
          a.length > 2
            ? `Check details`
            : a.length
              ? `Check ${a.map(e => _c[e] ?? e).join(`, `)}`
              : ``,
      })
    : t.photos?.worn === `busy`
      ? E.jsx(cu, { tone: `text-muted-foreground`, children: `Extracting` })
      : null;
}
function uu({ drafts: e, selectedId: t }) {
  const n = e.state.drafts;
  const r = cc(n);
  return E.jsxs(E.Fragment, {
    children: [
      E.jsx(pc, { progress: r }),
      E.jsx(nu, {
        drafts: e,
        waiting: ur(n),
        selectedId: t,
        progress: r,
        onSaved: e => {
          const t = e.length === n.length && !r.held.length && !r.going.length && !r.open;
          e.length && t && p(e.length > 1 ? `wardrobe` : `item-${encodeURIComponent(e[0].id)}`);
        },
      }),
    ],
  });
}
var du = ({ href: e, name: t }) =>
  E.jsx(h, {
    asChild: !0,
    variant: `ghost`,
    size: `icon`,
    className: `-ml-3 shrink-0`,
    children: E.jsx(`a`, {
      href: e,
      'aria-label': t,
      title: t,
      children: E.jsx(b, { name: `back` }),
    }),
  });
function fu(e) {
  try {
    return new URL(e).hostname.replace(/^www\./, ``);
  } catch {
    return ``;
  }
}
function pu({ draftId: e, matches: t, heading: n, onNone: r }) {
  const { act: i } = y();
  const [a, o] = C.useState(``);
  const s = !!a;
  const c = async ({ url: t }) => {
    o(t), await i(`POST`, `/api/lookup`, { text: t, draft: e }), o(``);
  };
  return E.jsxs(`section`, {
    children: [
      E.jsxs(`div`, {
        className: `mb-5 flex items-center justify-between gap-4`,
        children: [
          E.jsx(n, { className: `text-lg font-medium`, children: `Matches` }),
          E.jsx(h, {
            type: `button`,
            variant: `outline`,
            disabled: s,
            onClick: r,
            children: `None`,
          }),
        ],
      }),
      E.jsx(`div`, {
        className: g(`grid grid-cols-2 gap-x-2 gap-y-7`, n === `h1` && `sm:grid-cols-3`),
        children: t.map(e =>
          E.jsx(
            mu,
            { match: e, isDisabled: s, isLoading: a === e.url, onClick: () => c(e) },
            e.url,
          ),
        ),
      }),
    ],
  });
}
function mu({ match: e, isDisabled: t, isLoading: n, onClick: i }) {
  const a = e.image && /^[\w-]+$/.test(e.image) ? e.image : null;
  return E.jsxs(`button`, {
    type: `button`,
    disabled: t,
    onClick: i,
    className: `block self-start text-left disabled:opacity-60`,
    children: [
      E.jsxs(`span`, {
        className: `relative mb-2.5 grid aspect-[4/5] place-items-center overflow-hidden bg-tile text-neutral-400`,
        children: [
          a
            ? E.jsx(`img`, {
                src: m(a, 480),
                alt: ``,
                loading: `lazy`,
                className: `size-full object-cover`,
              })
            : E.jsx(b, { name: `tag`, size: 28 }),
          n &&
            E.jsx(`span`, {
              className: `absolute bottom-2 left-2 bg-background px-2 py-1`,
              children: E.jsx(v, { label: `Loading` }),
            }),
        ],
      }),
      E.jsx(`span`, { className: `line-clamp-2 text-sm`, children: e.name }),
      E.jsx(`span`, {
        className: `block truncate text-[13px] text-muted-foreground`,
        children: [e.brand, e.colour].filter(Boolean).join(` · `) || fu(e.url),
      }),
      e.price !== void 0 &&
        E.jsx(`span`, { className: `block text-[13px]`, children: r(e.price, e.currency) }),
    ],
  });
}
var hu = [
  [`label`, `From the label`],
  [`shop`, `From the shop page`],
  [`order`, `From the order`],
  [`receipt`, `From the receipt`],
  [`photo`, `From the photo`],
  [`you`, `From you`],
  [`guess`, `A guess`],
];
var gu = { stripe: `striped`, check: `checked`, print: `printed`, colourblock: `colour block` };
var _u = e =>
  n([...(e.comp ?? [])].sort((e, t) => t.pct - e.pct).map(({ pct: e, fibre: t }) => `${e}% ${t}`));
var ed = e => !!e.comp?.length && !!e.src?.comp && ![`photo`, `guess`].includes(e.src.comp);
function td(e) {
  const { pattern: t, care: n, fit: a } = e;
  const o = !!a && Object.keys(a).length > 0;
  return [
    { field: `brand`, text: e.brand, usualSource: `photo` },
    { field: `colour`, text: e.colour?.toLowerCase(), usualSource: `photo` },
    { field: `colour`, text: !!t && t !== `plain` && gu[t], usualSource: `photo` },
    { field: `comp`, text: ed(e) && _u(e), usualSource: `photo` },
    { field: `size`, text: e.size && `size ${e.size}`, usualSource: `label` },
    { field: `care`, text: n && i(e)[0]?.toLowerCase(), usualSource: `label` },
    { field: `price`, text: e.price !== void 0 && r(e.price, e.currency), usualSource: `order` },
    { field: `code`, text: e.code && `code ${e.code}`, usualSource: `label` },
    { field: `fit`, text: o && `its measurements`, usualSource: `shop` },
  ];
}
function nd(e, t) {
  const n = new Map();
  for (const { field: r, text: i, usualSource: a } of td(e)) {
    if (!i || t.includes(r)) {
      continue;
    }
    const o = e.src?.[r] ?? a;
    n.set(o, [...(n.get(o) ?? []), i]);
  }
  return hu.flatMap(([e, t]) => {
    const r = n.get(e);
    return r ? [{ from: t, what: r.join(`, `) }] : [];
  });
}
function rd(e) {
  const { photos: t = {} } = e;
  const n = [
    [t.shop, `Shop`],
    [t.flat, `AI image`],
    [t.front ?? t.back, `Photo`],
    [t.texture, `Fabric`],
    [t.label, `Label`],
    ...(t.labelMore ?? []).map((e, t) => [e, `Label ${t + 2}`]),
    [t.back, `Back`],
  ];
  const r = new Map();
  for (const [e, t] of n) {
    e && !r.has(e) && r.set(e, { id: e, name: t });
  }
  const i = fr(e);
  return [...r.values()].sort((e, t) => Number(t.id === i) - Number(e.id === i));
}
var id = ({ photos: e }, t) => e?.label === t || !!e?.labelMore?.includes(t);
function ad({ draft: e, item: n, children: r }) {
  const [i, a] = C.useState(null);
  const { act: o } = y();
  const [s, ...c] = rd(n);
  const l = t => {
    a(null), o(`DELETE`, `/api/drafts/${e.id}/label/${t}`, void 0, `Photo deleted`);
  };
  return E.jsxs(`div`, {
    className: `flex gap-4`,
    children: [
      s
        ? E.jsx(od, { item: n, picture: s, onClick: () => a(s) })
        : E.jsx(`div`, {
            className: `h-36 w-30 shrink-0 overflow-hidden bg-tile`,
            children: E.jsx(mr, { item: { ...n, photos: {} }, icon: or[e.from] }),
          }),
      E.jsxs(`div`, {
        className: `grid min-w-0 flex-1 content-start gap-2`,
        children: [
          r,
          c.length > 0 &&
            E.jsx(`div`, {
              className: `flex flex-wrap gap-1`,
              children: c.map(e => E.jsx(sd, { item: n, picture: e, onClick: () => a(e) }, e.id)),
            }),
          n.photos?.worn === `busy` && E.jsx(v, { label: `Extracting the clothing` }),
          E.jsx(cd, { draft: e, item: n }),
        ],
      }),
      i &&
        E.jsxs(t, {
          isWide: !0,
          title: i.name,
          close: () => a(null),
          children: [
            E.jsx(`img`, {
              className: `max-h-[75dvh] w-full bg-tile object-contain`,
              src: m(i.id, 1600),
              alt: i.name,
            }),
            e.state !== `working` &&
              id(n, i.id) &&
              E.jsxs(h, {
                type: `button`,
                variant: `outline`,
                onClick: () => l(i.id),
                children: [E.jsx(b, { name: `trash`, size: 18 }), `Delete`],
              }),
          ],
        }),
    ],
  });
}
var od = ({ item: e, picture: t, onClick: n }) =>
  E.jsxs(`button`, {
    type: `button`,
    className: `relative h-36 w-30 shrink-0 overflow-hidden bg-tile`,
    'aria-label': `${t.name}, larger`,
    onClick: n,
    children: [
      E.jsx(`img`, {
        src: m(t.id, 480),
        alt: ``,
        className: g(`size-full`, pr(e, t.id) ? `object-contain p-[7%]` : `object-cover`),
      }),
      E.jsx(`span`, {
        className: `absolute bottom-1.5 left-1.5 bg-white px-1.5 py-0.5 text-xs text-neutral-900`,
        children: t.name,
      }),
    ],
  });
var sd = ({ item: e, picture: t, onClick: n }) =>
  E.jsx(`button`, {
    type: `button`,
    className: `h-14 w-11 overflow-hidden bg-tile`,
    'aria-label': `${t.name}, larger`,
    title: t.name,
    onClick: n,
    children: E.jsx(`img`, {
      src: m(t.id, 160),
      alt: ``,
      className: g(`size-full`, pr(e, t.id) ? `object-contain p-0.5` : `object-cover`),
    }),
  });
function cd({ draft: e, item: t }) {
  const { act: n } = y();
  const { flat: r, shop: i, shown: a } = t.photos ?? {};
  if (!r || !i) {
    return null;
  }
  const o = a === `shop`;
  return E.jsx(h, {
    type: `button`,
    variant: `link`,
    size: `sm`,
    className: `justify-self-start px-0`,
    onClick: () =>
      n(`PATCH`, `/api/drafts/${e.id}`, { item: { photos: { shown: o ? `flat` : `shop` } } }),
    children: o ? `Use AI image` : `Use shop photo`,
  });
}
var ld = ({ photos: e, url: t, code: n }) => !!(e?.front || e?.back || e?.label || t || n);
function ud({ draft: e, item: t, onAgain: n, isBusy: r }) {
  const { act: i } = y();
  const [a, o] = C.useState(``);
  const s = e.from === `link` || e.from === `code`;
  const c = t.url && /^https?:\/\//i.test(t.url) ? t.url : null;
  return E.jsxs(`div`, {
    className: `grid gap-3 rounded-md border p-3 text-sm`,
    children: [
      E.jsxs(`p`, {
        className: `flex gap-2`,
        role: `alert`,
        children: [
          E.jsx(`span`, { className: `mt-0.5`, children: E.jsx(S, { state: `bad` }) }),
          e.error ?? `Could not be read`,
        ],
      }),
      s &&
        E.jsx(ot, {
          'aria-label': `Page text or link`,
          placeholder: `Paste page text or link`,
          rows: 3,
          className: `max-h-48 md:text-base md:pointer-fine:text-sm`,
          value: a,
          onChange: e => o(e.target.value),
        }),
      E.jsxs(`div`, {
        className: `flex flex-wrap gap-2`,
        children: [
          s &&
            E.jsx(h, {
              type: `button`,
              size: `sm`,
              variant: `outline`,
              disabled: !a.trim(),
              onClick: () => i(`POST`, `/api/lookup`, { text: a.trim(), draft: e.id }),
              children: `Read`,
            }),
          c &&
            E.jsx(h, {
              asChild: !0,
              size: `sm`,
              variant: `outline`,
              children: E.jsx(`a`, {
                href: c,
                target: `_blank`,
                rel: `noopener noreferrer`,
                children: `Open page`,
              }),
            }),
          ld(t) &&
            E.jsxs(h, {
              type: `button`,
              size: `sm`,
              variant: `outline`,
              disabled: r,
              onClick: n,
              children: [E.jsx(b, { name: `refresh` }), `Try again`],
            }),
        ],
      }),
    ],
  });
}
function dd({ facts: e }) {
  return e.length
    ? E.jsx(ut, {
        type: `single`,
        collapsible: !0,
        children: E.jsxs(lt, {
          value: `from`,
          className: `border-b!`,
          children: [
            E.jsx(st, {
              className: `items-center py-4 font-normal hover:no-underline`,
              children: `Sources`,
            }),
            E.jsx(ct, {
              className: `pb-6`,
              children: E.jsx(`dl`, {
                className: `grid grid-cols-[96px_minmax(0,1fr)] gap-y-2 text-sm [&_dt]:text-muted-foreground`,
                children: e.map(({ from: e, what: t }) =>
                  E.jsxs(
                    `div`,
                    {
                      className: `contents`,
                      children: [
                        E.jsx(`dt`, {
                          children: (function (e) {
                            const t = e.replace(/^(From the |From |A )/, ``);
                            return t[0].toUpperCase() + t.slice(1);
                          })(e),
                        }),
                        E.jsx(`dd`, { children: t }),
                      ],
                    },
                    e,
                  ),
                ),
              }),
            }),
          ],
        }),
      })
    : null;
}
var fd = {
  comp: `Which material?`,
  care: `Which wash?`,
  size: `Which size?`,
  code: `Which number?`,
  brand: `Which brand?`,
};
function pd(e, t) {
  return e === `comp`
    ? (t.comp ?? [])
        .map(({ pct: e, fibre: t }) => e + t)
        .sort()
        .join()
    : e === `care`
      ? `${t.care?.wash} ${t.care?.temp ?? ``}`
      : t[e];
}
function md({ choice: e, item: t, onPick: n }) {
  const { k: r, options: i } = e;
  const a = t.src?.[r] === `you`;
  const o = fd[r];
  return E.jsxs(`div`, {
    role: `group`,
    'aria-label': o,
    className: `grid gap-2 text-sm`,
    children: [
      E.jsxs(`p`, {
        className: `flex gap-2`,
        children: [
          E.jsx(`span`, { className: `mt-0.5`, children: E.jsx(S, { state: a ? `ok` : `warn` }) }),
          o,
        ],
      }),
      E.jsx(`div`, {
        className: `flex flex-wrap gap-2`,
        children: i.map(e => {
          const i = a && pd(r, e.item) === pd(r, t);
          return E.jsx(
            h,
            {
              type: `button`,
              size: `sm`,
              variant: i ? `default` : `outline`,
              'aria-pressed': i,
              className: `h-auto min-h-11 max-w-full shrink py-1.5 text-left font-normal whitespace-normal pointer-fine:min-h-9`,
              onClick: () => n({ ...e.item, src: { [r]: `you` } }),
              children: e.text,
            },
            e.text,
          );
        }),
      }),
    ],
  });
}
var hd = ({ item: { photos: e } }) => +!!e?.label + (e?.labelMore?.length ?? 0);
async function gd(e) {
  const t = new FormData();
  return (
    t.append(`kind`, `label`),
    t.append(`file`, await nt(e), `label.jpg`),
    (await _(`POST`, `/api/media`, t)).data.id
  );
}
function _d(e) {
  const { act: t, say: n } = y();
  const [r, i] = C.useState(null);
  const [a, o] = C.useState(``);
  C.useEffect(
    () => () => {
      r && URL.revokeObjectURL(r.url);
    },
    [r],
  );
  const s = (e, t, n) => {
    const r = e.length > 1 ? `${e.length} photos: ` : ``;
    i({ files: e, url: URL.createObjectURL(t), reason: r + n });
  };
  const c = async r => {
    o(`Uploading`);
    try {
      const [n, ...i] = await Promise.all(r.map(gd));
      const a = { label: n, ...(i.length && { labelMore: i }) };
      return !!(await t(`PATCH`, `/api/drafts/${e.id}`, { item: { photos: a } }));
    } catch (e) {
      return (n(e.message, { bad: !0 }), !1);
    }
  };
  return {
    held: r,
    progress: a,
    send: async e => {
      (await c(e)) ? i(null) : s(e, e[0], `Not sent`), o(``);
    },
    take: async t => {
      const r = 6 - hd(e);
      const a = t.slice(0, Math.max(0, r));
      a.length < t.length && n(`6 at most, ${t.length - a.length} left out`),
        o(`Checking`),
        i(null);
      const l = [];
      const u = [];
      for (const e of a) {
        try {
          const { check: t, thumb: n } = await he(e, `label`);
          const r = ge(t);
          r?.state === `bad` ? u.push({ file: e, thumb: n, reason: ic(r) }) : l.push(e);
        } catch (e) {
          n(ca(e), { bad: !0 });
        }
      }
      const d = !l.length || (await c(l));
      const f = [...(d ? [] : l), ...u.map(({ file: e }) => e)];
      f.length && s(f, d ? u[0].thumb : l[0], d ? u[0].reason : `Not sent`), o(``);
    },
  };
}
function ef({ draft: e, item: t }) {
  const n = _d(e);
  const { held: r } = n;
  const i = n.progress || e.step;
  if (i) {
    return E.jsx(v, { label: i });
  }
  if (!r) {
    const e = ed(t);
    return E.jsxs(`div`, {
      className: `flex flex-wrap items-center gap-3`,
      children: [
        E.jsxs(x, {
          isMultiple: !0,
          size: `sm`,
          variant: `outline`,
          onFiles: n.take,
          children: [
            E.jsx(b, { name: `camera`, size: 16 }),
            t.photos?.label ? `Add label` : `Scan label`,
          ],
        }),
        t.photos?.label &&
          !e &&
          E.jsx(`span`, { className: `text-[13px] text-warn`, children: `Label not readable` }),
      ],
    });
  }
  return E.jsxs(`div`, {
    className: `flex items-center gap-3`,
    children: [
      E.jsx(`img`, { src: r.url, alt: `Label photo`, className: `h-20 w-16 bg-tile object-cover` }),
      E.jsxs(`div`, {
        className: `grid gap-2 text-sm`,
        children: [
          E.jsxs(`p`, {
            className: `flex items-center gap-2`,
            role: `status`,
            children: [E.jsx(S, { state: `warn` }), r.reason],
          }),
          E.jsxs(`div`, {
            className: `flex flex-wrap gap-2`,
            children: [
              E.jsx(x, {
                isCamera: !0,
                size: `sm`,
                variant: `outline`,
                onFiles: n.take,
                children: `Retake`,
              }),
              E.jsx(h, {
                type: `button`,
                size: `sm`,
                variant: `outline`,
                onClick: () => n.send(r.files),
                children: `Use anyway`,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
var tf = ({ twin: e, isBusy: t, onMerge: n }) =>
  E.jsxs(`div`, {
    className: `flex items-center gap-3 rounded-md border p-3`,
    children: [
      E.jsx(`a`, {
        href: ce(e.item),
        className: `h-14 w-11 shrink-0 bg-tile`,
        'aria-label': `Open ${e.item.name}`,
        children: E.jsx(dt, {
          item: e.item,
          width: 160,
          alt: ``,
          className: `size-full object-contain p-0.5`,
        }),
      }),
      E.jsxs(`div`, {
        className: `flex-1 text-sm`,
        children: [
          E.jsx(`p`, { children: e.sure ? `Duplicate` : `Similar item` }),
          E.jsx(`p`, {
            className: `truncate text-[13px] text-muted-foreground`,
            children: [e.item.name, e.item.size].filter(Boolean).join(` · `),
          }),
        ],
      }),
      E.jsx(h, {
        type: `button`,
        variant: `outline`,
        size: `sm`,
        disabled: t,
        onClick: n,
        children: `Merge`,
      }),
    ],
  });
var nf = [`front`, `back`, `texture`, `label`];
function rf(e, t) {
  const n = !e.name || e.name === cr(e);
  if (!(t.type || t.colour) || `name` in t || !n) {
    return t;
  }
  const r = cr({ ...e, ...t });
  return r ? { ...t, name: r } : t;
}
var af = (e, t) => t.filter(t => t !== `comp` && el(e, t) && (e.src?.[t] ?? `guess`) === `guess`);
function of({ draft: e, drafts: t, goOnAfter: n }) {
  const r = t.getItem(e);
  const i = nl(e, r);
  const a = r.name || cr(r);
  const { items: o } = t.state;
  const s = C.useMemo(() => ll(r, o), [r, o]);
  const [c, l] = C.useState([]);
  const [u, d] = C.useState(!1);
  const f = C.useRef(null);
  return (
    C.useEffect(() => {
      c.length && f.current?.querySelector(`[aria-invalid=true]`)?.focus();
    }, [c]),
    {
      item: r,
      name: a,
      doubts: i,
      twin: s,
      missing: c,
      isBusy: u,
      formRef: f,
      change: n => {
        const i = rf(r, n);
        l(e => e.filter(e => !(e in i))), t.edit(e.id, i);
      },
      save: async () => {
        const o = [...(a ? [] : [`name`]), ...(r.type ? [] : [`type`])];
        if (o.length) {
          l(o);
          return;
        }
        d(!0);
        const s = af(r, i);
        const c = {
          ...(!r.name && a && { name: a }),
          ...(s.length && { src: Object.fromEntries(s.map(e => [e, `you`])) }),
        };
        await n(() => t.accept(e, { extra: c })), d(!1);
      },
      mergeInto: async r => {
        d(!0), await n(() => t.accept(e, { into: r })), d(!1);
      },
      readAgain: async () => {
        d(!0), await sf(e, r, t), d(!1);
      },
    }
  );
}
async function sf(e, t, { act: n, remove: r }) {
  const i = t.photos ?? {};
  const a = nf.filter(e => i[e]);
  if (!a.length) {
    await n(`POST`, `/api/lookup`, { text: t.url || t.code || t.name, draft: e.id });
    return;
  }
  const o = await n(`POST`, `/api/drafts`, {
    photos: {
      ...Object.fromEntries(a.map(e => [e, i[e]])),
      ...(i.labelMore && { labelMore: i.labelMore }),
      ...(i.more && !i.worn && { more: i.more }),
    },
  });
  o?.data && (await r(e, ``), location.replace(T(o.data.id)));
}
function cf({ draft: e, drafts: t, goOnAfter: n, heading: r }) {
  const i = of({ draft: e, drafts: t, goOnAfter: n });
  const { item: a, name: o, isBusy: s } = i;
  const c = e.state === `working`;
  return E.jsxs(`form`, {
    ref: i.formRef,
    noValidate: !0,
    className: `grid max-w-xl content-start gap-5`,
    onSubmit: e => {
      e.preventDefault(), !s && !c && i.save();
    },
    children: [
      E.jsx(ad, {
        draft: e,
        item: a,
        children: E.jsxs(`header`, {
          children: [
            E.jsx(r, {
              className: `text-base font-medium [overflow-wrap:anywhere]`,
              children: o || (c ? `Reading` : `New item`),
            }),
            E.jsx(`p`, { className: `text-sm text-muted-foreground`, children: lr(e, a) }),
            E.jsx(lf, { item: a }),
          ],
        }),
      }),
      c ? E.jsx(v, { label: e.step ?? `Reading` }) : E.jsx(pf, { draft: e, drafts: t, form: i }),
      E.jsx(mf, { isReading: c, isBusy: s, onDelete: () => n(() => t.remove(e)) }),
    ],
  });
}
function lf({ item: { url: e, store: t, brand: n } }) {
  return !e || !/^https?:\/\//i.test(e)
    ? null
    : E.jsxs(`a`, {
        href: e,
        target: `_blank`,
        rel: `noreferrer`,
        className: `inline-flex items-center gap-1.5 text-sm underline underline-offset-4`,
        children: [E.jsx(b, { name: `link`, size: 14 }), t ?? n ?? fu(e)],
      });
}
var uf = /^(Retake the label|The label could not be read)/;
var df = /^You may already have this/;
var ff = ({ notes: e = [] }, t) => e.filter(e => !uf.test(e) && !(t && df.test(e)));
function pf({ draft: e, drafts: t, form: n }) {
  const { item: r, doubts: i, twin: a, isBusy: o } = n;
  const s = !ed(r) || !!r.photos?.label || !!e.step;
  return E.jsxs(E.Fragment, {
    children: [
      e.state === `failed` && E.jsx(ud, { draft: e, item: r, onAgain: n.readAgain, isBusy: o }),
      a && E.jsx(tf, { twin: a, isBusy: o, onMerge: () => n.mergeInto(a.item.id) }),
      ff(e, a).map((e, t) =>
        E.jsxs(
          `p`,
          {
            className: `flex gap-2 text-sm`,
            children: [
              E.jsx(`span`, { className: `mt-0.5`, children: E.jsx(S, { state: `warn` }) }),
              e,
            ],
          },
          t,
        ),
      ),
      e.either?.map(n => E.jsx(md, { choice: n, item: r, onPick: n => t.edit(e.id, n) }, n.k)),
      E.jsxs(`div`, {
        children: [
          E.jsx(de, {
            value: ed(r) ? r : { ...r, comp: [] },
            onChange: n.change,
            unsure: i,
            missing: n.missing,
            sizes: e.sizes,
            extra: s ? E.jsx(ef, { draft: e, item: r }) : void 0,
          }),
          E.jsx(dd, { facts: nd(r, i) }),
        ],
      }),
    ],
  });
}
var mf = ({ isReading: e, isBusy: t, onDelete: n }) =>
  E.jsxs(`footer`, {
    id: `dock`,
    className: g(
      !e && `-mt-[21px]`,
      `sticky bottom-[calc(3.4rem+env(safe-area-inset-bottom,0px))] z-10 -mx-4 flex gap-2 border-t bg-background px-4 py-3 md:mx-0 md:px-0 lg:bottom-0`,
    ),
    children: [
      !e &&
        E.jsxs(h, {
          className: `flex-1`,
          disabled: t,
          children: [E.jsx(b, { name: `ok`, size: 18 }), `Save`],
        }),
      E.jsxs(h, {
        type: `button`,
        variant: `outline`,
        disabled: t,
        onClick: n,
        children: [E.jsx(b, { name: `trash`, size: 18 }), `Delete`],
      }),
    ],
  });
function hf({ draft: e, drafts: t, goOnAfter: n, isInPanel: r }) {
  const i = r ? `h2` : `h1`;
  return e.state !== `ready` || !e.candidates?.length
    ? E.jsx(cf, { draft: e, drafts: t, goOnAfter: n, heading: i }, e.id)
    : E.jsx(pu, {
        draftId: e.id,
        matches: e.candidates,
        heading: i,
        onNone: () =>
          e.from === `photos`
            ? t.act(`PATCH`, `/api/drafts/${e.id}`, { candidates: null })
            : n(() => t.remove(e)),
      });
}
var gf = e => location.replace(e ? T(e.id) : `#add`);
function _f(e, { state: t }) {
  const n = t.drafts.find(t => t.id === e);
  const r = C.useRef(n);
  const [i, a] = C.useState(!1);
  n && (r.current = n);
  const o = i && r.current?.id === e ? r.current : void 0;
  const s = ur(t.drafts);
  const c = s.findIndex(t => t.id === e);
  return {
    draft: n ?? o,
    index: c,
    count: s.length,
    step: e => gf(s[(c + e + s.length) % s.length]),
    goOnAfter: async e => {
      const t = s[c + 1] ?? s[c - 1];
      a(!0);
      const n = await e();
      a(!1), n && (t || n === !0 ? gf(t) : location.replace(`#item-${encodeURIComponent(n.id)}`));
    },
  };
}
var ep = `(max-width:700px)`;
function tp(e) {
  const t = matchMedia(ep);
  return (t.addEventListener(`change`, e), () => t.removeEventListener(`change`, e));
}
var np = () => C.useSyncExternalStore(tp, () => matchMedia(ep).matches);
function rp({ photo: e }) {
  if (e.state === `checking`) {
    return E.jsx(v, { label: `Checking` });
  }
  const t = ac(e);
  return E.jsxs(`p`, {
    className: `flex items-center gap-2 text-sm`,
    role: X(e) ? `alert` : `status`,
    children: [
      E.jsx(S, {
        state: (function (e, t) {
          return t ? (X(e) ? `bad` : `warn`) : `ok`;
        })(e, t),
      }),
      t || `Looks good`,
    ],
  });
}
var ip = `M43 24 25 32 10 54l15 10 8-9v49h54V55l8 9 15-10-15-22-18-8`;
var ap = [30, 45, 60, 75, 90]
  .map(e => `M22 ${e}l9.500-9 9.500 9 9.500-9 9.500 9 9.500-9 9.500 9 9.500-9 9.500 9`)
  .join(``);
var op = {
  front: E.jsxs(E.Fragment, {
    children: [E.jsx(`path`, { d: ip }), E.jsx(`path`, { d: `M43 24c3 14 31 14 34 0` })],
  }),
  back: E.jsxs(E.Fragment, {
    children: [E.jsx(`path`, { d: ip }), E.jsx(`path`, { d: `M43 24c6 5 28 5 34 0` })],
  }),
  texture: E.jsx(`path`, { d: ap }),
  label: E.jsxs(E.Fragment, {
    children: [
      E.jsx(`path`, { d: `M34 20h52v80H34z` }),
      E.jsx(`path`, { d: `M44 34h32M44 44h32M44 54h20` }),
      E.jsx(`path`, { d: `m45 71 3 13h16l3-13M45 73q5.500 4 11 0t11 0` }),
    ],
  }),
};
var sp = ({ kind: e, className: t }) =>
  E.jsx(`svg`, {
    viewBox: `0 0 120 120`,
    className: `text-neutral-400 ${t}`,
    fill: `none`,
    stroke: `currentColor`,
    strokeWidth: `2`,
    strokeLinejoin: `round`,
    strokeLinecap: `round`,
    'aria-hidden': `true`,
    children: op[e],
  });
function cp({ garment: e, take: t, isInPanel: n }) {
  const [r, i] = C.useState(null);
  const a = e?.shots ?? {};
  const o = !Object.keys(a).length;
  return E.jsx(`div`, {
    className: g(`grid grid-cols-2 gap-x-2 gap-y-7`, !n && `md:grid-cols-4`),
    children: D.map(n =>
      E.jsxs(
        `section`,
        {
          'aria-label': J[n].name,
          onDragOver: e => {
            e.preventDefault(), i(n);
          },
          onDragLeave: () => i(null),
          onDrop: e => {
            e.preventDefault(), e.stopPropagation(), i(null), t([...e.dataTransfer.files], n);
          },
          children: [
            E.jsx(lp, {
              kind: n,
              photo: a[n],
              isDraggedOver: r === n,
              canTakeSeveral: !a[n] && (n !== `front` || o),
              onFiles: e => (a[n] ? K(n, e[0]) : t(e, n)),
              onDelete: () => e && as(e.id, n),
            }),
            e && a[n] && E.jsx(up, { garment: e, kind: n, onFiles: e => _o(n, e) }),
            E.jsx(`h2`, { className: `text-sm font-normal`, children: J[n].name }),
            E.jsx(dp, { kind: n, garment: e }),
          ],
        },
        n,
      ),
    ),
  });
}
function lp({ kind: e, photo: t, isDraggedOver: n, canTakeSeveral: r, onFiles: i, onDelete: a }) {
  const o = J[e].name.toLowerCase();
  return E.jsxs(`div`, {
    className: `relative mb-2.5`,
    children: [
      E.jsxs(`label`, {
        className: g(
          `relative block aspect-[4/5] cursor-pointer overflow-hidden bg-tile has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring`,
          n && `outline-2 outline-foreground`,
        ),
        children: [
          t?.url
            ? E.jsx(`img`, {
                src: t.url,
                alt: ``,
                className: `absolute inset-0 size-full object-contain`,
              })
            : E.jsx(`span`, {
                className: `absolute inset-0 grid place-items-center`,
                children: E.jsx(sp, { kind: e, className: `size-32` }),
              }),
          !t &&
            E.jsxs(`span`, {
              className: `absolute bottom-2 left-2 flex items-center gap-1 bg-white px-2 py-1 text-xs font-normal text-neutral-900`,
              children: [E.jsx(b, { name: `plus`, size: 14 }), `Add`],
            }),
          E.jsx(et, { isMultiple: r, onFiles: i, label: `${t ? `Replace` : `Add`} ${o} photo` }),
        ],
      }),
      t && E.jsx(fe, { label: `Delete ${o} photo`, onClick: a }),
    ],
  });
}
function up({ garment: e, kind: t, onFiles: n }) {
  const r = J[t].name.toLowerCase();
  return E.jsxs(`div`, {
    className: `mb-2.5 flex flex-wrap gap-2`,
    children: [
      j(e, [t])
        .slice(1)
        .map(t =>
          E.jsxs(
            `span`,
            {
              className: `relative h-17 w-14 overflow-hidden bg-tile`,
              children: [
                E.jsx(`img`, {
                  src: e.shots[t]?.url,
                  alt: `${Y(t)} photo`,
                  className: `size-full object-cover`,
                }),
                E.jsx(fe, {
                  label: `Delete ${Y(t).toLowerCase()} photo`,
                  onClick: () => as(e.id, t),
                }),
              ],
            },
            t,
          ),
        ),
      M(e, t) &&
        E.jsxs(`label`, {
          title: `Add another`,
          className: `relative grid h-17 w-14 cursor-pointer place-items-center border border-dashed text-muted-foreground hover:border-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring`,
          children: [
            E.jsx(b, { name: `plus`, size: 18 }),
            E.jsx(et, { isMultiple: !0, onFiles: n, label: `Add another ${r} photo` }),
          ],
        }),
    ],
  });
}
function dp({ kind: e, garment: t }) {
  const n = t ? j(t, [e]) : [];
  if (!t || !n.length) {
    return E.jsx(`p`, { className: `text-[13px] text-muted-foreground`, children: J[e].tip });
  }
  const r = n.filter((e, n) => !n || ac(t.shots[e]));
  return E.jsx(`div`, {
    className: `mt-1 grid justify-items-start gap-2`,
    children: r.map(e => {
      const n = t.shots[e];
      return E.jsxs(
        `div`,
        {
          className: `grid justify-items-start gap-2`,
          children: [
            k(e) > 1 &&
              E.jsx(`span`, { className: `text-[13px] text-muted-foreground`, children: Y(e) }),
            E.jsx(rp, { photo: n }),
            n.state === `ask` &&
              E.jsx(h, {
                type: `button`,
                variant: `outline`,
                size: `sm`,
                onClick: () => is(t.id, e),
                children: `Use anyway`,
              }),
          ],
        },
        e,
      );
    }),
  });
}
var fp = ({ garment: e, selected: t, onSelect: n }) =>
  E.jsx(`div`, {
    className: `-m-1 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]`,
    role: `group`,
    'aria-label': `Angles`,
    children: D.flatMap(t => (e?.shots[t] ? j(e, [t]) : [t])).map(r =>
      E.jsx(
        pp,
        {
          slot: r,
          photo: e?.shots[r],
          isMissing: r === `label` && !!e?.noLabel,
          isSelected: r === t,
          onClick: () => n(r),
        },
        r,
      ),
    ),
  });
function pp({ slot: e, photo: t, isMissing: n, isSelected: r, onClick: i }) {
  const a = Y(e);
  return E.jsxs(`button`, {
    type: `button`,
    'aria-pressed': r,
    'aria-label':
      a +
      (function (e, t) {
        return e
          ? X(e)
            ? `, ${ac(e)}`
            : e.state === `checking`
              ? `, checking`
              : `, done`
          : t
            ? `, none`
            : ``;
      })(t, n),
    onClick: i,
    className: `group w-16 shrink-0 text-center text-xs text-muted-foreground aria-pressed:text-foreground`,
    children: [
      E.jsxs(`span`, {
        className: `relative mb-1 grid h-20 place-items-center overflow-hidden bg-tile group-aria-pressed:outline group-aria-pressed:outline-foreground`,
        children: [
          t?.url
            ? E.jsx(`img`, { src: t.url, alt: ``, className: `size-full object-cover` })
            : E.jsx(sp, { kind: O(e), className: g(`size-12`, n && `opacity-30`) }),
          t && t.state !== `checking` && E.jsx(mp, { isBad: X(t) }),
        ],
      }),
      a,
    ],
  });
}
var mp = ({ isBad: e }) =>
  E.jsx(`span`, {
    className: g(
      `absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-white`,
      e ? `text-amber-700` : `text-green-700`,
    ),
    children: E.jsx(b, { name: e ? `warn` : `ok`, size: 13 }),
  });
var hp = [`front`, `texture`, `label`];
function gp(e, t) {
  const [n, r] = C.useState(null);
  C.useEffect(() => r(null), [e?.id]);
  const i = e?.shots ?? {};
  const a = (e ? j(e) : []).find(e => X(i[e]) || i[e]?.state === `checking`);
  const o = hp.find(t => !i[t] && !(t === `label` && e?.noLabel));
  const s = n ?? a ?? o ?? `front`;
  const c = O(s);
  const l = !!i.label && !!M(e, `label`);
  const u = t => () => {
    e && t(e.id), r(null);
  };
  return {
    slot: s,
    kind: c,
    photo: i[s],
    canTakeMoreLabel: l,
    canTakeMore: !!i[s] && !!M(e, c),
    isDone: !o && !a && !n,
    hasSelected: !!n,
    select: r,
    shoot: e => {
      r(null), e.length > 1 ? t(e, c) : K(s, e[0]);
    },
    shootMore: (e, t) => {
      r(null), _o(e, t);
    },
    shootNextGarment: e => {
      u(ss)(), e.length > 1 ? t(e) : K(`front`, e[0]);
    },
    remove: u(e => as(e, s)),
    allow: u(e => is(e, s)),
    skipLabel: u(os),
  };
}
function _p({ garment: e, take: t }) {
  const n = gp(e, t);
  return E.jsxs(`div`, {
    className: `grid gap-4`,
    children: [
      E.jsx(em, { shot: n }),
      E.jsx(`div`, {
        className: `flex min-h-6 items-center`,
        children: E.jsx(tm, { garment: e, shot: n }),
      }),
      E.jsx(`div`, {
        className: `flex flex-wrap gap-2`,
        children: E.jsx(rm, { garment: e, shot: n }),
      }),
      E.jsx(fp, { garment: e, selected: n.isDone ? void 0 : n.slot, onSelect: n.select }),
    ],
  });
}
function em({ shot: e }) {
  const { slot: t, kind: n, photo: r } = e;
  const i = Y(t);
  return E.jsxs(`div`, {
    className: `relative h-[calc(100dvh-29rem)] max-h-[44dvh] min-h-48 overflow-hidden bg-tile`,
    children: [
      r?.url
        ? E.jsx(`img`, {
            src: r.url,
            alt: `${i} photo`,
            className: `absolute inset-0 size-full object-contain`,
          })
        : E.jsx(`span`, {
            className: `absolute inset-0 grid place-items-center`,
            children: E.jsx(sp, { kind: n, className: `size-36` }),
          }),
      r && !e.isDone && E.jsx(fe, { label: `Delete ${i.toLowerCase()} photo`, onClick: e.remove }),
    ],
  });
}
function tm({ garment: e, shot: t }) {
  if (t.isDone) {
    return E.jsxs(`p`, {
      className: `flex items-center gap-2 text-sm`,
      role: `status`,
      children: [E.jsx(S, { state: `ok` }), E.jsx(hl, { garment: e })],
    });
  }
  if (t.photo) {
    return E.jsx(rp, { photo: t.photo });
  }
  const { name: n, tip: r } = J[t.kind];
  return E.jsxs(`p`, {
    className: `text-sm`,
    children: [n, E.jsx(`span`, { className: `ml-2 text-muted-foreground`, children: r })],
  });
}
var Z = ({ children: e, ...t }) =>
  E.jsxs(x, { isCamera: !0, ...t, children: [E.jsx(b, { name: `camera`, size: 18 }), e] });
var nm = ({ onFiles: e, isMultiple: t }) =>
  E.jsx(x, { variant: `outline`, isMultiple: t, onFiles: e, children: `Library` });
function rm({ garment: e, shot: t }) {
  const { photo: n } = t;
  return t.isDone
    ? E.jsxs(E.Fragment, {
        children: [
          E.jsx(Z, { onFiles: t.shootNextGarment, children: `Next item` }),
          t.canTakeMoreLabel &&
            E.jsx(Z, {
              variant: `outline`,
              onFiles: e => t.shootMore(`label`, e),
              children: `Add label`,
            }),
          E.jsx(nm, { onFiles: t.shootNextGarment, isMultiple: !0 }),
        ],
      })
    : n
      ? X(n)
        ? E.jsxs(E.Fragment, {
            children: [
              E.jsx(Z, { onFiles: t.shoot, children: `Retake` }),
              n.state === `ask` &&
                E.jsx(h, {
                  type: `button`,
                  variant: `outline`,
                  onClick: t.allow,
                  children: `Use anyway`,
                }),
              E.jsx(nm, { onFiles: t.shoot }),
            ],
          })
        : E.jsxs(E.Fragment, {
            children: [
              E.jsx(Z, { variant: `outline`, onFiles: t.shoot, children: `Retake` }),
              t.canTakeMore &&
                E.jsxs(x, {
                  variant: `outline`,
                  isMultiple: !0,
                  onFiles: e => t.shootMore(t.kind, e),
                  children: [E.jsx(b, { name: `plus`, size: 18 }), `Add another`],
                }),
              E.jsx(nm, { onFiles: t.shoot }),
            ],
          })
      : E.jsxs(E.Fragment, {
          children: [
            E.jsx(Z, { onFiles: t.shoot, children: `Take photo` }),
            E.jsx(nm, { onFiles: t.shoot, isMultiple: !e || t.kind === `label` }),
            E.jsx(im, { garment: e, shot: t }),
          ],
        });
}
function im({ garment: e, shot: t }) {
  return t.kind === `label` && e && !e.noLabel
    ? E.jsx(h, { type: `button`, variant: `ghost`, onClick: t.skipLabel, children: `No label` })
    : e?.shots.front &&
        !t.hasSelected &&
        E.jsx(x, {
          isCamera: !0,
          variant: `ghost`,
          onFiles: t.shootNextGarment,
          children: `Next item`,
        });
}
var am = ({ files: e, onSameGarment: n, onOneEach: r, close: i }) =>
  E.jsxs(t, {
    title: `${e.length} photos`,
    close: i,
    children: [
      E.jsx(om, { files: e }),
      E.jsxs(`div`, {
        className: `flex flex-wrap justify-end gap-2`,
        children: [
          E.jsx(h, { type: `button`, variant: `outline`, onClick: n, children: `Same item` }),
          E.jsx(h, { type: `button`, onClick: r, children: `One item each` }),
        ],
      }),
    ],
  });
function om({ files: e }) {
  const [t, n] = C.useState([]);
  return (
    C.useEffect(() => {
      const t = e.map(e => URL.createObjectURL(e));
      return (n(t), () => t.forEach(e => URL.revokeObjectURL(e)));
    }, [e]),
    E.jsx(`div`, {
      className: `grid grid-cols-4 gap-2`,
      children: t.map(e =>
        E.jsx(`img`, { src: e, alt: ``, className: `aspect-[4/5] w-full bg-tile object-cover` }, e),
      ),
    })
  );
}
var sm = e => e.type.startsWith(`image/`) || /\.(jpe?g|png|webp|hei[cf])$/i.test(e.name);
var cm = [`front`, `label`, `texture`, `back`];
var lm = () => {
  const e = B();
  return cm.filter(t => !e?.shots[t]);
};
function um(e) {
  const [t, n] = C.useState(null);
  const r = t => {
    const n = es(t);
    n && e(`40 at once, ${n} left out`), p(`add`);
  };
  return {
    take: (t, i) => {
      const a = t.filter(sm);
      if (!a.length) {
        t.length && e(`Only photos work here`, { bad: !0 });
      } else if (i && i !== `front`) {
        const t = _o(i, a);
        t && e(`6 at most, ${t} left out`);
      } else {
        a.length === 1 ? K(i ?? lm()[0] ?? `front`, a[0]) : a.length > D.length ? r(a) : n(a);
      }
    },
    sheet:
      t &&
      E.jsx(am, {
        files: t,
        close: () => n(null),
        onSameGarment: () => {
          (function (e) {
            const t = lm();
            let n = B()?.id;
            e.slice(0, t.length).forEach((e, r) => {
              n = K(t[r], e, n);
            });
          })(t),
            n(null),
            location.hash.startsWith(`#add-photos`) || p(`add-photos`);
        },
        onOneEach: () => {
          r(t), n(null);
        },
      }),
  };
}
function dm({ say: e, isInPanel: t }) {
  const n = B(na());
  const r = np();
  const { take: i, sheet: a } = um(e);
  return E.jsxs(E.Fragment, {
    children: [
      E.jsx(fm, { garment: n, isInPanel: t, isPhone: r, take: i }),
      n?.error &&
        E.jsxs(`p`, {
          className: `mb-3 flex items-center gap-2 text-sm text-muted-foreground`,
          role: `status`,
          children: [E.jsx(b, { name: `warn`, size: 16 }), n.error],
        }),
      r ? E.jsx(_p, { garment: n, take: i }) : E.jsx(cp, { garment: n, take: i, isInPanel: t }),
      a,
    ],
  });
}
function fm({ garment: e, isInPanel: t, isPhone: n, take: r }) {
  const i = ho() + 1;
  const a = i > 1;
  const o = !!e && Object.keys(e.shots).length > 0;
  const s = () => {
    e && ss(e.id);
  };
  return n && !o && !a
    ? E.jsx(`h2`, { className: `sr-only`, children: `Photos` })
    : E.jsxs(`header`, {
        className: `mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3`,
        children: [
          E.jsx(`h2`, {
            className: g(`flex items-baseline gap-2 text-lg font-medium`, !t && !a && `sr-only`),
            children: a ? `Item ${i}` : `Photos`,
          }),
          E.jsxs(`div`, {
            className: `ml-auto flex gap-2`,
            children: [
              !n &&
                !o &&
                E.jsx(x, {
                  isMultiple: !0,
                  variant: `outline`,
                  onFiles: r,
                  children: `Several items`,
                }),
              (o || a) &&
                E.jsx(h, {
                  type: `button`,
                  variant: `outline`,
                  onClick: () => {
                    s(), p(`add`);
                  },
                  children: `Done`,
                }),
              !n &&
                o &&
                E.jsx(h, {
                  type: `button`,
                  onClick: () => {
                    s(), scrollTo({ top: 0 });
                  },
                  children: `Next item`,
                }),
            ],
          }),
        ],
      });
}
var pm = { barcode: ``, link: `` };
var mm = e => e?.constructor?.name === `BadPicture`;
async function hm(e) {
  const t = await tt(e).catch(e => {
    if (mm(e)) {
      throw e;
    }
    return null;
  });
  if (t) {
    return t.text;
  }
  const n = new FormData();
  return (
    n.append(`file`, await nt(e), `tag.jpg`), (await _(`POST`, `/api/capture/code`, n)).data?.text
  );
}
function gm(e) {
  const { act: t, say: n } = y();
  const [r, i] = C.useState(pm[e]);
  const [a, o] = C.useState(``);
  const [s, c] = C.useState(!1);
  const l = t => {
    (pm[e] = t), i(t);
  };
  const u = async (e = r) => {
    const n = e.trim();
    n && (c(!0), (await t(`POST`, `/api/lookup`, { text: n })) && l(``), c(!1));
  };
  return {
    text: r,
    setText: l,
    find: u,
    scan: async ([e]) => {
      o(`Reading barcode`);
      try {
        const t = await hm(e);
        t === void 0 ? n(`No barcode found, move closer`, { bad: !0 }) : (l(t), o(``), await u(t));
      } catch (e) {
        n(e.message, { bad: !0 });
      }
      o(``);
    },
    scanning: a,
    isBusy: s,
  };
}
function _m({ kind: e, drafts: t }) {
  const n = gm(e);
  const r = e === `link`;
  const i = t.filter(({ from: e, state: t }) => (e === `code` || e === `link`) && t === `working`);
  return E.jsxs(`div`, {
    className: `grid gap-10`,
    children: [
      E.jsxs(`form`, {
        className: `grid max-w-xl gap-4`,
        onSubmit: e => {
          e.preventDefault(), n.find();
        },
        children: [
          !r &&
            E.jsxs(x, {
              isCamera: !0,
              className: `justify-self-start`,
              onFiles: n.scan,
              children: [E.jsx(b, { name: `code`, size: 18 }), `Scan`],
            }),
          E.jsx(th, { search: n, isLink: r }),
          n.scanning && E.jsx(v, { label: n.scanning }),
        ],
      }),
      i.length > 0 &&
        E.jsx(`div`, {
          className: `grid gap-2`,
          children: i.map(e => E.jsx(v, { label: eh(e) }, e.id)),
        }),
    ],
  });
}
function eh({ step: e, item: t }) {
  const n = t.name ?? t.code ?? (t.url && fu(t.url));
  return [e ?? `Searching`, n].filter(Boolean).join(` · `);
}
function th({ search: e, isLink: t }) {
  return E.jsxs(`div`, {
    className: `grid gap-1.5`,
    children: [
      E.jsx(`label`, {
        htmlFor: `add-find`,
        className: `block text-sm`,
        children: t ? `Product page` : `Number or name`,
      }),
      E.jsxs(`div`, {
        className: `flex gap-2`,
        children: [
          E.jsx(a, {
            id: `add-find`,
            type: `text`,
            inputMode: t ? `url` : `text`,
            autoComplete: `off`,
            autoCapitalize: `none`,
            spellCheck: !1,
            enterKeyHint: `search`,
            className: `h-11 md:text-base pointer-fine:h-10 md:pointer-fine:text-sm`,
            value: e.text,
            onChange: t => e.setText(t.target.value),
            onPaste: t => {
              const n = t.clipboardData.getData(`text`).trim();
              /\n/.test(n) && (t.preventDefault(), e.find(n));
            },
            placeholder: t ? `https://` : `Uniqlo 450531`,
          }),
          E.jsx(h, {
            type: `submit`,
            variant: t ? `default` : `outline`,
            disabled: e.isBusy || !e.text.trim(),
            children: `Find`,
          }),
        ],
      }),
    ],
  });
}
var nh = [
  [`3`, `3 months`],
  [`12`, `1 year`],
  [`36`, `3 years`],
];
function rh({ drafts: e }) {
  const { s: t } = y();
  const n = t.integrations.find(({ id: e }) => e === `mail`);
  if (!n || n.state === `off`) {
    return E.jsx(ih, {});
  }
  const r = e.filter(e => e.from === `mail`);
  const i = r.filter(e => e.state === `working`);
  const a = i.length > 0 || /^(reading|looking)\b/i.test(n.detail ?? ``);
  return E.jsxs(`div`, {
    className: `grid gap-8`,
    children: [
      n.state === `error` && E.jsx(ah, { mailbox: n }),
      a && E.jsx(v, { label: i[0]?.step ?? n.detail ?? `Reading orders` }),
      E.jsx(oh, { mailbox: n, hasOrders: r.length > i.length, isHidden: a }),
    ],
  });
}
function ih() {
  const e = (function () {
    const [e, t] = C.useState(null);
    return (
      C.useEffect(() => {
        _(`GET`, `/api/secrets`).then(
          e => t(e.data.google.ready),
          () => t(!1),
        );
      }, []),
      e
    );
  })();
  return E.jsx(pe, {
    title: `Find clothes in your order emails`,
    drawing: `parcels`,
    children:
      e === !1
        ? E.jsx(`p`, {
            className: `text-sm text-muted-foreground`,
            children: `Gmail is not set up on this server`,
          })
        : E.jsxs(pt, {
            part: `mail`,
            isReady: !!e,
            variant: `outline`,
            size: `lg`,
            className: `h-12! gap-3`,
            children: [E.jsx(ft, {}), `Connect Gmail`],
          }),
  });
}
var ah = ({ mailbox: e }) =>
  E.jsxs(`div`, {
    className: `flex flex-wrap items-center gap-3 rounded-md border p-3 text-sm`,
    role: `alert`,
    children: [
      E.jsxs(`p`, {
        className: `flex flex-1 gap-2`,
        children: [
          E.jsx(b, { name: `warn`, size: 18, stroke: `var(--destructive)` }),
          e.detail ?? `Mailbox did not answer`,
        ],
      }),
      E.jsx(pt, { part: `mail`, isAgain: !0, variant: `outline` }),
    ],
  });
function oh({ mailbox: e, hasOrders: t, isHidden: n }) {
  const { act: r } = y();
  const [i, a] = C.useState(`12`);
  const [o, s] = C.useState(!1);
  if (n) {
    return null;
  }
  const c = async () => {
    (await r(`POST`, `/api/mail/scan`, { months: Number(i) })) && s(!0);
  };
  const l = e.detail && e.detail !== `Connected` ? e.detail : `No new orders`;
  return E.jsxs(`div`, {
    className: `grid justify-items-start gap-4`,
    children: [
      E.jsx(mt, { label: `Range`, value: i, onChange: a, options: nh }),
      E.jsx(h, {
        type: `button`,
        variant: t ? `outline` : `default`,
        onClick: c,
        children: `Find orders`,
      }),
      o &&
        !t &&
        E.jsx(`p`, { className: `text-sm text-muted-foreground`, role: `status`, children: rt(l) }),
    ],
  });
}
var sh = `dresser.receipt`;
var ch = 12;
var lh = `image/jpeg,image/png,image/webp,application/pdf,message/rfc822,.eml,.pdf`;
var Q = {
  files: [],
  text: (function () {
    try {
      return sessionStorage.getItem(sh) ?? ``;
    } catch {
      return ``;
    }
  })(),
};
var uh = new Set();
function dh(e) {
  (Q = { ...Q, ...e }),
    (function () {
      try {
        Q.text ? sessionStorage.setItem(sh, Q.text) : sessionStorage.removeItem(sh);
      } catch {}
    })(),
    uh.forEach(e => e());
}
var fh = e => (uh.add(e), () => uh.delete(e));
var ph = () => C.useSyncExternalStore(fh, () => Q);
var mh = e => /pdf|rfc822/.test(e.type) || /\.(pdf|eml)$/i.test(e.name);
var $ = e => dh({ files: [...Q.files, ...e].slice(0, ch) });
var hh = `2 Nov 2026
Merino crew neck, navy, M   39.90`;
function gh({ drafts: e }) {
  const t = e.find(e => pl(e) && e.state === `working`);
  return E.jsxs(`div`, {
    className: `grid gap-10`,
    children: [t && E.jsx(v, { label: t.step ?? `Reading receipt` }), E.jsx(_h, {})],
  });
}
function _h() {
  const { act: e } = y();
  const t = np();
  const { files: n, text: r } = ph();
  const [i, a] = C.useState(!1);
  const o = !n.length && !r.trim();
  return E.jsxs(`div`, {
    className: `grid max-w-xl gap-4`,
    children: [
      E.jsxs(`div`, {
        className: `flex flex-wrap gap-2`,
        children: [
          t &&
            E.jsxs(x, {
              isCamera: !0,
              variant: `outline`,
              onFiles: $,
              children: [E.jsx(b, { name: `camera`, size: 18 }), `Take photo`],
            }),
          E.jsxs(x, {
            isMultiple: !0,
            variant: `outline`,
            accept: lh,
            onFiles: $,
            children: [E.jsx(b, { name: `receipt`, size: 18 }), `Choose files`],
          }),
        ],
      }),
      n.length > 0 && E.jsx(tg, { files: n }),
      E.jsxs(`div`, {
        className: `grid gap-1.5`,
        children: [
          E.jsx(`label`, {
            htmlFor: `add-receipt-text`,
            className: `block text-sm font-normal`,
            children: `Text`,
          }),
          E.jsx(ot, {
            id: `add-receipt-text`,
            rows: 5,
            className: `min-h-32 md:text-base md:pointer-fine:text-sm`,
            value: r,
            onChange: e => dh({ text: e.target.value }),
            placeholder: hh,
          }),
        ],
      }),
      E.jsx(h, {
        type: `button`,
        className: `justify-self-start`,
        disabled: i || o,
        onClick: async () => {
          a(!0);
          const t = await e(`POST`, `/api/receipts`, eg(n, r.trim()));
          a(!1), t && dh({ files: [], text: `` });
        },
        children: i ? `Uploading` : `Read`,
      }),
    ],
  });
}
function eg(e, t) {
  const n = new FormData();
  t && n.append(`text`, t);
  for (const t of e) {
    n.append(`files`, t, t.name);
  }
  return n;
}
var tg = ({ files: e }) =>
  E.jsx(`ul`, {
    className: `divide-y border-y`,
    children: e.map((t, n) =>
      E.jsxs(
        `li`,
        {
          className: `flex items-center gap-3 py-1 text-sm`,
          children: [
            E.jsx(b, { name: `receipt`, size: 18 }),
            E.jsx(`span`, { className: `flex-1 truncate`, children: t.name }),
            E.jsx(h, {
              type: `button`,
              variant: `ghost`,
              size: `icon`,
              'aria-label': `Remove ${t.name}`,
              title: `Remove`,
              onClick: () => dh({ files: e.filter((e, t) => t !== n) }),
              children: E.jsx(b, { name: `close`, size: 18 }),
            }),
          ],
        },
        n,
      ),
    ),
  });
function ng({ way: e, drafts: t, isInPanel: n }) {
  const r = t.state.drafts;
  switch (e.id) {
    case `photos`:
      return E.jsx(dm, { say: t.say, isInPanel: n });
    case `receipt`:
      return E.jsx(gh, { drafts: r });
    case `email`:
      return E.jsx(rh, { drafts: r });
    default:
      return E.jsx(_m, { kind: e.id, drafts: r }, e.id);
  }
}
var rg = ({ open: e }) =>
  E.jsx(`nav`, {
    'aria-label': `Ways to add`,
    children: E.jsx(`ul`, {
      className: `grid grid-cols-3 gap-2 sm:grid-cols-5`,
      children: tn.map(t =>
        E.jsx(
          `li`,
          {
            children: E.jsxs(`a`, {
              href: `#add-${t.id}`,
              'aria-current': t === e ? `true` : void 0,
              className: `grid h-22 press place-content-center justify-items-center gap-2.5 rounded-md border text-center text-[15px] no-underline hover:bg-accent aria-[current]:border-foreground`,
              children: [E.jsx(b, { name: t.icon, size: 24 }), t.name],
            }),
          },
          t.id,
        ),
      ),
    }),
  });
var ig = ({ drafts: e }) =>
  E.jsxs(`div`, {
    className: `grid gap-7`,
    children: [
      E.jsxs(oe, {
        isAlone: !0,
        children: [
          E.jsx(du, { href: `#wardrobe`, name: `Wardrobe` }),
          E.jsx(`h1`, { className: `text-base font-medium`, children: `Add clothes` }),
        ],
      }),
      E.jsx(`h2`, { className: `sr-only`, children: `Ways to add` }),
      E.jsx(rg, {}),
      E.jsx(uu, { drafts: e }),
    ],
  });
function ag({ way: e, drafts: t }) {
  const n = e.id === `photos`;
  return E.jsxs(E.Fragment, {
    children: [
      E.jsxs(oe, {
        isAlone: !0,
        children: [
          E.jsx(du, { href: `#add`, name: `Add` }),
          E.jsx(`h1`, { className: `text-base font-medium`, children: e.name }),
        ],
      }),
      !n && E.jsx(`h2`, { className: `sr-only`, children: e.name }),
      E.jsxs(`div`, {
        className: `grid gap-8`,
        children: [E.jsx(ng, { way: e, drafts: t }), !n && E.jsx(uu, { drafts: t })],
      }),
    ],
  });
}
function og({ id: e, drafts: t }) {
  const { draft: n, index: r, count: i, step: a, goOnAfter: o } = _f(e, t);
  return E.jsxs(E.Fragment, {
    children: [
      E.jsxs(oe, {
        isAlone: !0,
        children: [
          E.jsx(du, { href: `#add`, name: `Add` }),
          i > 1 &&
            r >= 0 &&
            E.jsxs(`div`, {
              className: `ml-auto flex items-center gap-1 text-sm text-muted-foreground`,
              children: [
                E.jsxs(`span`, { 'aria-live': `polite`, children: [r + 1, ` of `, i] }),
                E.jsx(sg, { icon: `back`, name: `Previous`, onClick: () => a(-1) }),
                E.jsx(sg, { icon: `next`, name: `Next`, onClick: () => a(1) }),
              ],
            }),
        ],
      }),
      n
        ? E.jsx(hf, { draft: n, drafts: t, goOnAfter: o })
        : E.jsx(pe, {
            title: `Item not found`,
            drawing: `missing`,
            children: E.jsx(h, {
              asChild: !0,
              variant: `outline`,
              children: E.jsx(`a`, { href: `#add`, children: `Add` }),
            }),
          }),
    ],
  });
}
var sg = ({ icon: e, name: t, onClick: n }) =>
  E.jsx(h, {
    variant: `ghost`,
    size: `icon`,
    'aria-label': t,
    title: t,
    onClick: n,
    children: E.jsx(b, { name: e, size: 18 }),
  });
function cg({ link: e, close: n }) {
  const { act: r } = y();
  const [i, a] = C.useState(!1);
  const o = async (e, t, i, o) => {
    a(!0);
    const s = await r(`POST`, e, t, o);
    a(!1), s && n(i);
  };
  return E.jsxs(t, {
    title: fu(e),
    close: () => n(),
    children: [
      E.jsx(`p`, {
        className: `line-clamp-2 text-[13px] [overflow-wrap:anywhere] text-muted-foreground`,
        children: e,
      }),
      E.jsxs(`div`, {
        className: `flex justify-end gap-2`,
        children: [
          E.jsx(h, {
            type: `button`,
            variant: `outline`,
            disabled: i,
            onClick: () => o(`/api/watches`, { url: e }, `wardrobe-wanted`, `Added`),
            children: `Wanted`,
          }),
          E.jsx(h, {
            type: `button`,
            disabled: i,
            onClick: () => o(`/api/lookup`, { text: e }, `add`),
            children: `Mine`,
          }),
        ],
      }),
    ],
  });
}
function lg({ drafts: e, way: t, reviewId: n, onFiles: r }) {
  const i = ur(e.state.drafts)[0]?.id ?? ``;
  const { draft: a, goOnAfter: o } = _f(t ? `` : n || i, e);
  const s = t ?? (a ? void 0 : tn[0]);
  return E.jsxs(`div`, {
    className: ht,
    children: [
      E.jsxs(`div`, {
        className: `grid min-w-0 gap-7`,
        children: [
          E.jsxs(`div`, {
            className: `-mb-3 flex min-h-11 items-center gap-1`,
            children: [
              E.jsx(du, { href: `#wardrobe`, name: `Wardrobe` }),
              E.jsx(`h1`, { className: `text-lg font-medium`, children: `Add clothes` }),
            ],
          }),
          E.jsxs(`div`, {
            className: `grid gap-4`,
            children: [
              E.jsx(rg, { open: s }),
              E.jsxs(`label`, {
                className: `relative grid h-24 cursor-pointer place-items-center rounded-md border border-dashed text-[15px] text-muted-foreground hover:border-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring`,
                children: [
                  `Or drop photos, receipts and emails here`,
                  E.jsx(et, { isMultiple: !0, accept: lh, label: `Choose files`, onFiles: r }),
                ],
              }),
            ],
          }),
          E.jsx(uu, { drafts: e, selectedId: s ? void 0 : a?.id }),
        ],
      }),
      E.jsx(`aside`, {
        'aria-label': s?.name ?? `Check`,
        className: gt,
        children: s
          ? E.jsxs(E.Fragment, {
              children: [
                s.id !== `photos` && E.jsx(ug, { children: s.name }),
                E.jsx(ng, { way: s, drafts: e, isInPanel: !0 }),
              ],
            })
          : a && E.jsx(hf, { draft: a, drafts: e, goOnAfter: o, isInPanel: !0 }),
      }),
    ],
  });
}
var ug = ({ children: e }) =>
  E.jsx(`h2`, { className: `mb-3 flex min-h-11 items-center text-lg font-medium`, children: e });
var dg = e => [...(e?.files ?? [])];
var fg = e => !!e.dataTransfer?.types.includes(`Files`);
function pg(e) {
  const [t, n] = C.useState(!1);
  const r = C.useRef(e);
  return (
    (r.current = e),
    C.useEffect(() => {
      let e = 0;
      const t = () => {
        (e = 0), n(!1);
      };
      const i = t => {
        fg(t) && (e++, n(!0));
      };
      const a = n => {
        fg(n) && --e <= 0 && t();
      };
      const o = e => {
        fg(e) && e.preventDefault();
      };
      const s = (e, t) => {
        const n = dg(t);
        n.length && !e.defaultPrevented && (e.preventDefault(), r.current(n));
      };
      const c = new AbortController();
      const { signal: l } = c;
      return (
        addEventListener(`dragenter`, i, { signal: l }),
        addEventListener(`dragleave`, a, { signal: l }),
        addEventListener(`dragover`, o, { signal: l }),
        addEventListener(`drop`, t, { signal: l, capture: !0 }),
        addEventListener(`drop`, e => s(e, e.dataTransfer), { signal: l }),
        addEventListener(`paste`, e => s(e, e.clipboardData), { signal: l }),
        () => c.abort()
      );
    }, []),
    t
  );
}
var mg = `dresser-shared`;
async function hg() {
  if (!(`caches` in window) || !(await caches.has(mg))) {
    return null;
  }
  const e = await caches.open(mg);
  const t = (await (await e.match(`/share/text`))?.text()) ?? ``;
  const n = [];
  for (let t = await e.match(`/share/0`); t; ) {
    const r = await t.blob();
    n.push(new File([r], `shared-${n.length}`, { type: r.type })),
      (t = await e.match(`/share/${n.length}`));
  }
  return (await caches.delete(mg), { text: t, photos: n });
}
var gg = e => /https?:\/\/[^\s<>"']+/i.exec(e)?.[0];
function _g(e, t) {
  const { say: n } = y();
  const [r, i] = C.useState();
  return (
    C.useEffect(() => {
      e &&
        hg().then(e => {
          const r = e && gg(e.text);
          e?.photos.length
            ? t(e.photos)
            : r
              ? i(r)
              : (e && n(`No link or photo in that`, { bad: !0 }), p(`add`));
        });
    }, [e]),
    [
      r,
      (e = `add`) => {
        i(void 0), p(e);
      },
    ]
  );
}
var e_ = `review-`;
function t_({ id: e }) {
  const t = ar();
  const n = t.state.drafts;
  const r = l();
  const i = rn(e);
  const a = e.startsWith(e_) ? e.slice(7) : ``;
  const { take: o, sheet: s } = um(t.say);
  const c = e => n_(e, i, o);
  const u = pg(c);
  const [d, f] = _g(e === `shared`, c);
  return (
    C.useEffect(() => G(), []),
    C.useEffect(
      () =>
        (function (e) {
          for (const t of L()) {
            t.draft && e.some(e => e.id === t.draft) && U(t.id);
          }
        })(n),
      [n],
    ),
    E.jsxs(le, {
      children: [
        u && i?.id !== `photos` && E.jsx(r_, {}),
        s,
        d && E.jsx(cg, { link: d, close: f }),
        r
          ? E.jsx(lg, { drafts: t, way: i, reviewId: a, onFiles: c })
          : a
            ? E.jsx(og, { id: a, drafts: t })
            : i
              ? E.jsx(ag, { way: i, drafts: t })
              : E.jsx(ig, { drafts: t }),
      ],
    })
  );
}
function n_(e, t, n) {
  if (t?.id === `receipt`) {
    $(e);
    return;
  }
  const r = e.filter(mh);
  const i = e.filter(e => !mh(e));
  r.length && ($(r), p(`add-receipt`)),
    i.length && (n(i), i.length === 1 && t?.id !== `photos` && p(`add-photos`));
}
var r_ = () =>
  E.jsx(`div`, {
    className: `pointer-events-none fixed inset-3 z-40 grid place-items-center rounded-md border-2 border-dashed border-foreground bg-background/90`,
    'aria-hidden': `true`,
    children: `Drop files`,
  });

export { t_ as AddScreen };
