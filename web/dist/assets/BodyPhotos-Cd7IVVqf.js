import { t as _, r as g, n as h, a as m } from './dropdown-menu-B91mvWUb.js';
import { o as b, l as v, s as x, n as y } from './FileButton-D-Nm4ZwU.js';
import {
  fi as a,
  jr as c,
  s as d,
  ut as f,
  W as i,
  pi as l,
  H as n,
  gi as o,
  wr as p,
  U as r,
  gt as s,
  B as t,
  pr as u,
} from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';
import { t as S } from './StateIcon-C67k4Bhm.js';

var C = e(o(), 1);
var w = a();
var T = ({ pictureUrl: e, services: n, isBusy: r, onConfirm: i, close: a }) =>
  w.jsxs(t, {
    title: `Confirm`,
    close: a,
    children: [
      w.jsxs(`div`, {
        className: `flex items-start gap-4`,
        children: [
          e &&
            w.jsx(`img`, {
              src: e,
              alt: ``,
              className: `h-32 w-24 shrink-0 bg-tile object-cover object-top`,
              onError: e => {
                e.currentTarget.hidden = !0;
              },
            }),
          w.jsxs(`div`, {
            className: `grid gap-2 text-sm`,
            children: [
              w.jsx(`p`, { children: `These are photos of me, and I am an adult` }),
              n?.tryon &&
                w.jsxs(E, {
                  children: [
                    `Each try-on sends photos to the AI service this server uses, `,
                    n.tryon,
                  ],
                }),
              n?.read &&
                w.jsxs(E, {
                  children: [`Colours and style advice send them to `, D(n), `, only when you ask`],
                }),
            ],
          }),
        ],
      }),
      w.jsxs(`div`, {
        className: `flex justify-end gap-2`,
        children: [
          w.jsx(c, { variant: `outline`, size: `sm`, onClick: a, children: `Cancel` }),
          w.jsx(c, { size: `sm`, disabled: r || !n, onClick: i, children: `Confirm` }),
        ],
      }),
    ],
  });
var E = ({ children: e }) =>
  w.jsx(`p`, { className: `text-[13px] text-muted-foreground`, children: e });
var D = ({ read: e, tryon: t }) =>
  e === t ? `the same one` : `the AI service this server uses, ${e}`;
function O(e) {
  const [t, n] = C.useState(null);
  return (
    C.useEffect(() => {
      e &&
        u(`GET`, `/api/ai/where`).then(
          e => n(e.data),
          () => n(null),
        );
    }, [e]),
    t
  );
}
function k() {
  const { s: e, act: t } = f();
  const [n, r] = C.useState(null);
  const [i, a] = C.useState(!1);
  const o = O(!!n);
  const s = () => {
    n?.pictureUrl && URL.revokeObjectURL(n.pictureUrl), r(null);
  };
  return {
    askFirst: (t, n) => {
      e.settings.adultConfirmed ? t() : r({ goOn: t, pictureUrl: n && URL.createObjectURL(n) });
    },
    sheet:
      n &&
      w.jsx(T, {
        pictureUrl: n.pictureUrl,
        services: o,
        isBusy: i,
        onConfirm: async () => {
          a(!0);
          const e = await t(`PATCH`, `/api/settings`, { adultConfirmed: !0 });
          a(!1), e && (s(), n?.goOn());
        },
        close: s,
      }),
  };
}
var A = [`front`, `threequarter`, `side`, `back`, `face`];
var j = { front: `Front`, threequarter: `Half turned`, side: `Side`, back: `Back`, face: `Face` };
var M = (e, t) => e.filter(e => e.kind === t).sort((e, t) => t.at - e.at)[0];
var ee = 2 / 3;
var N = {
  name: `Front`,
  say: `Step back`,
  box: [52, 24, 148, 276],
  floor: [
    [72, 92],
    [108, 128],
  ],
  inner: ``,
  edge: `M100.7 24C93.7 23.4 90.4 30.2 89.1 35.9C88.5 38.3 88.1 40.7 88.5 43.1C88.8 44.6 89.7 45.5 90.3 46.8C91.2 48.7 91.6 51.1 91.9 53.2C92.2 55.8 92.3 59.1 91.1 61.5C89.4 64.8 83.9 66.5 80.5 67.3C78.8 67.7 77 67.8 75.4 68.4C73.1 69.3 71.3 71.4 70.1 73.5C69.3 74.8 68.9 76.3 68.4 77.7C65.6 85.1 64.6 93 63.4 100.8C62.7 105 62 109.2 61.1 113.4C60 118.4 58.7 123.4 58 128.4C56.8 136.2 56.8 144.3 55.2 152C54.3 156.4 52.8 160.9 52.3 165.4C52.1 167.4 52.2 169.5 52.4 171.5C52.5 173.2 52.2 177 53.7 178.1C55.2 179.2 56.8 177.7 57.4 176.3C57.9 175 58.2 173.4 58.5 171.9C59 169.8 59.5 167.6 60 165.4C60.9 160.6 61.7 155.7 62.9 151C64.5 144.3 66.7 137.8 68.4 131.2C69.5 126.9 70.3 122.5 71.4 118.2C72.7 113.5 73.9 108.6 75.6 104C76.2 102.5 78.1 97.8 79.2 102C79.8 104.2 80 106.7 80.2 109C80.6 116.7 79.5 124.1 78.2 131.6C77.6 135.5 76.8 139.4 76.7 143.3C76.7 146 77 148.6 77.2 151.3C77.3 154 77.4 156.7 77.4 159.3C77.5 161.4 77.3 163.5 77.2 165.6C77.2 168.6 77.2 171.6 77.3 174.6C77.5 183.2 78.2 191.7 78.4 200.3C78.7 207.2 78.1 214.1 78.1 221.1C78.1 226.3 78.6 231.5 79.1 236.7C79.8 244 80.8 251.7 78.8 258.9C77.7 262.8 74.4 265.9 73.9 269.5C73.4 272.8 75 275.6 78.4 276C80.1 276.1 81.7 275.8 83.2 275.1C87 273.4 88.1 270.9 89.2 267.2C90.1 263.8 90.5 261.7 90.4 258.2C90.3 255.2 90.1 252.2 90.3 249.2C90.9 240.7 92.7 232.2 93.5 223.6C94.2 217.1 93.9 210.4 94.3 203.8C94.5 198.9 95.2 194.1 95.9 189.2C96.8 182.8 97.8 176.4 98.5 169.9C98.6 168.8 98.6 164.3 99.9 164.1C101.4 163.9 101.5 169.2 101.6 170.2C102.3 177.1 103.4 183.9 104.3 190.7C104.9 195.5 105.6 200.3 105.8 205.1C106.1 211.4 105.9 217.7 106.5 224C107.5 234.8 110.1 245.5 109.7 256.5C109.6 258.3 109.5 260.3 109.6 262.2C109.8 263.8 110.3 265.3 110.8 266.9C111.1 268.2 111.4 269.6 112 270.8C113.6 273.9 117.2 276 120.7 276C124.2 276 126.5 273.6 126.2 270.1C125.9 266.2 122.4 263 121.3 259.2C119.4 252.8 120.1 246.1 120.6 239.6C121.1 233.8 121.8 227.9 121.9 222.1C122 217.6 121.7 213.1 121.6 208.6C121.5 203.5 121.6 198.4 121.9 193.3C122.3 185.3 122.7 177.4 122.8 169.4C122.8 166 122.5 162.7 122.6 159.3C122.6 156.7 122.7 154 122.8 151.3C123.1 146.9 123.5 142.6 122.9 138.2C121.5 128.5 119.3 120 119.8 110C119.9 108.3 120.3 101.5 121.5 100.5C122.8 99.5 124 103 124.3 103.8C126 108.2 127.1 112.8 128.3 117.4C129.6 122.1 130.5 126.8 131.7 131.4C133.4 138 135.5 144.4 137.1 151C138.3 155.6 139 160.4 140 165.1C140.4 167.4 141 169.7 141.5 171.9C141.8 173.4 142.1 175 142.6 176.3C143.2 177.6 144.6 179.1 146.1 178.2C148 177.2 147.5 173.6 147.6 171.8C147.7 169.8 147.9 167.7 147.7 165.7C147.3 161.2 145.8 156.7 144.9 152.3C143.2 144.5 143.2 136.3 142 128.4C141.2 123.3 139.9 118.2 138.9 113.1C138 109 137.3 104.7 136.6 100.5C135.3 92.8 134.4 85 131.6 77.7C131.1 76.3 130.7 74.8 129.9 73.5C126.3 67 121.4 68.3 115.3 65.9C112.7 64.9 110 63.9 108.8 61.3C107 57.6 108.1 51.1 109.5 47.3C110.1 45.7 111.3 44.6 111.5 42.8C111.9 40.4 111.5 38.2 110.9 35.9C109.7 30.6 106.9 24.6 100.7 24Z`,
};
var P = {
  front: N,
  threequarter: {
    name: `Half turned`,
    say: `Half turn right`,
    box: [56.3, 24, 143.7, 276],
    floor: [
      [66, 96],
      [96, 121],
    ],
    edge: `M101.7 24.3C96 23 93 25.7 89.7 29.6C88.9 30.6 87.8 31.5 87.4 32.7C87 34.1 87.4 35.5 87.3 36.8C87.3 38.6 87.1 40.3 87.1 42C87.1 45.6 87.8 49.5 89.1 52.9C89.5 53.9 90.2 54.8 90.7 55.7C91.8 57.7 92 60.4 91.5 62.6C90.9 65.7 87.7 68 85 69.3C83.7 69.9 82.4 70.3 81.3 71.1C79.4 72.3 78.2 74.4 77.4 76.4C76.4 78.9 75.4 81.5 74.7 84C72.7 92 72.3 100.4 70.8 108.4C69.8 113.7 68.1 118.7 66.6 123.8C65.5 127.8 64.6 131.9 63.8 136C63 139.9 62.4 144.1 60.9 147.8C59 152.6 56.6 155.2 56.3 160.7C56.2 162.6 55.8 167.5 57.2 169C57.7 169.5 58.4 169.8 59.2 169.8C62.7 169.8 63.8 163.9 64.7 161.2C66.4 156.4 67.1 151.3 68.7 146.4C71 139.3 74.3 132.5 76.7 125.4C77.8 122.4 78.7 119.3 79.7 116.3C80.1 115 80.4 113.4 81.1 112.1C81.1 112 81.3 111.7 81.5 111.8C82 112.2 81.7 118.3 81.7 119.3C81.6 124 81 128.6 80.8 133.3C80.7 136.5 80.8 139.7 80.9 142.9C81.2 151.8 79.4 160.6 79.8 169.5C80 176.7 80.6 183.9 81.3 191C81.7 195.1 82.3 199.2 82.6 203.3C83.1 208.7 83 214.1 83.3 219.4C83.7 226.5 84.6 233.6 84.9 240.7C85 242.7 85.2 245 84.4 246.9C83.9 248.3 82.7 249.3 81.6 250.2C80.2 251.4 78.9 252.6 77.3 253.5C74.8 255 72 255.9 69.9 258C67.7 260.3 67.1 263.8 71 264.5C77.4 265.8 83.7 262.4 89.5 260.2C91.7 259.4 95 258.6 96.3 256.4C97.9 253.5 95.9 250.5 95.5 247.6C95.2 246.1 95.2 244.6 95.3 243.1C95.5 238.5 96.4 234 97.1 229.5C98.2 222.5 99 215.5 98.4 208.4C98 201.7 97.4 195.2 98.2 188.6C98.4 187.1 98.6 185.5 98.8 184.1C98.8 183.9 99 182.7 99.2 182.7C99.2 182.7 99.3 182.9 99.3 183C99.6 184.1 99.7 185.3 99.8 186.5C100.4 190.7 101.1 194.9 101.9 199.1C103.4 206.9 103.7 214.8 104.3 222.7C104.6 226 105 229.3 105.4 232.6C105.8 236.2 106.2 239.9 106.6 243.6C107.1 247.3 107.7 251.2 107.1 254.8C106.5 258.3 104.3 261.6 101.9 264C100.3 265.6 98.6 267 97.7 269.1C96 273.1 98 276 102.3 276C106.1 276 110.4 274.3 113.2 271.6C114.2 270.6 115 269.5 115.8 268.4C117 267 118.2 265.6 118.7 263.8C119.7 260 118.3 255.8 118.2 251.9C118 246.1 118.9 240.3 119.5 234.5C120.1 229 120.7 223.4 120.4 217.8C120.1 211.4 118.7 205 118.5 198.6C118.2 190.5 119.3 181.9 119.7 173.7C119.8 170.6 120.1 167.5 120.3 164.4C120.4 161.8 120.2 159.2 120.7 156.7C121.9 151 124.7 145.9 124.1 140C123.6 134.8 120.8 131.6 119.3 127C117 119.8 116.7 111.8 117.6 104.4C117.8 102.9 118.6 95.9 119.2 95.1C119.4 94.8 119.7 95 119.8 95.2C120.8 96.4 121.2 98.2 121.8 99.6C123.7 104.7 125.5 109.8 126.7 115.1C128.1 121.2 128.8 127.4 129.9 133.5C131 139.1 132.5 144.7 133.1 150.5C133.3 151.9 133.4 153.4 132.9 154.8C132.5 155.7 132 156.4 131.8 157.4C131.4 159.6 132 162.1 132.7 164.2C133.3 166.1 134.3 168 134.9 169.9C135.6 172.2 135.8 174.9 137 177C137.9 178.5 139.8 179.2 141.5 178.5C143.8 177.4 143.4 172.8 143.5 170.6C143.7 168.2 143.8 165.9 143.6 163.5C143.1 158.1 141.5 152.8 141 147.3C140.4 138.9 140.9 130.4 140 122C138.9 112.2 136.4 102.6 134.1 93C132.6 86.2 131 79.5 128.1 73C127.6 71.8 127.1 70.5 126.4 69.3C125.1 67.1 123.2 65.1 120.7 64.4C116.5 63.2 110.6 64.3 108.2 59.4C107.1 57.2 106.6 52.6 107.7 50.3C108.1 49.4 108.8 48.7 109.3 47.8C110.2 46.6 110.8 45.1 111.3 43.6C113.3 36.2 109.8 26.2 101.7 24.3Z`,
    inner: `M80.9 79.1C74.7 87.8 78.3 92.3 80.5 101C81.4 104.2 81.6 107.6 81.6 110.9M97.3 160.5C97.3 167.7 98.6 174.8 99 182`,
  },
  side: {
    name: `Side`,
    say: `Turn right`,
    box: [77.4, 24, 122.6, 276],
    floor: [[76, 114]],
    edge: `M106 24.3C100.1 23.1 95.9 25.7 92.2 30C91.3 31 90.3 31.9 89.7 33.1C88.8 34.8 88.5 36.7 87.9 38.5C87.2 40.5 85.2 42.2 85.6 44.4C85.9 45.9 87.4 46.6 87.9 47.9C88.8 50.2 88.7 54.4 90 56.2C90.9 57.7 92.7 58 93.9 59.2C95.7 60.9 96.3 64.1 96.4 66.4C96.6 69.6 94.8 70.6 93.3 73C90 78.5 86.8 80.9 86.5 87.9C86.3 91.1 87 94.2 87.3 97.3C87.9 101.7 88.2 106.2 88.5 110.7C89 119.1 88.7 127.6 89.1 136C89.3 140.5 89.7 145 90.2 149.5C90.4 151.7 90.8 153.8 90.9 156C91.2 158.9 90.2 160 89.4 162.6C89 164.2 88.9 165.8 88.9 167.5C89 169.7 89.7 171.7 90.1 173.8C90.5 176.1 90.8 178.4 91.1 180.7C92.3 188.3 92.9 195.6 94.4 203.1C95.5 208.7 96.3 214.5 96.7 220.2C96.9 222.8 96.9 225.5 97.1 228.1C97.4 232.3 97.8 236.6 98.2 240.8C98.5 244.4 100 255.2 99 258.1C98.3 260.1 96.2 260.8 94.5 261.8C92.8 262.8 91.2 264 89.4 264.7C86.1 265.8 82.8 266 79.9 268C78.8 268.8 77.7 269.9 77.4 271.3C76.7 275 82.1 275.6 84.6 275.9C91.7 276.5 98.8 275 105.8 273.9C108.3 273.5 112.1 273.2 113.4 270.7C115 267.5 112.8 264.4 111.9 261.5C111.2 259.2 111.2 256.8 111.4 254.4C111.9 244.5 114.5 234.7 114.5 224.6C114.6 216.9 112.2 209.4 111.8 201.7C111.5 194.9 112.8 187.9 113.5 181.2C114 176.6 114.7 172 115.3 167.4C115.6 165.4 115.5 163.4 116 161.5C116.4 160 117.4 159 118.1 157.7C120 153.8 122.2 149.6 122.6 145.2C122.9 141.5 122.1 137.8 120.5 134.4C119.7 132.8 118.7 131.3 118 129.6C117.1 127.2 116.6 124.6 116.3 122C114.7 110.3 117.6 99.9 118 88.4C118.1 85.2 117.9 82 117.7 78.7C117.6 77.1 117.6 75.3 117.1 73.7C116.6 72.1 115.6 70.8 115.1 69.2C114.5 67.4 114.4 65.4 113.7 63.7C113.2 62.5 112.4 61.5 111.8 60.4C110.9 58.8 110.7 56.9 110.5 55.1C110.1 49.9 114 48.7 115.9 44.3C119.2 36.3 114.9 26 106 24.3Z`,
    inner: `M113 65.9C109.5 62.2 104.2 60.5 100 64.3C98.7 65.4 97.8 67 96.7 68.3M114.4 75.2C113.8 78.8 114.2 82.4 114 85.9C113.4 96.6 113.1 107.3 111.8 118C110.3 130.5 105.8 142.3 103.9 154.8C103.6 156.9 103.7 159.1 103.5 161.3C103.1 166.2 102.6 183.4 96 183.8C93.9 184 92.5 183 91.2 181.5M97.8 92.6C98.5 100.2 99.5 107.7 99.1 115.4C98.7 124.6 96.8 133.9 96.1 143.1C95.8 146.9 95.7 155.8 93.2 158.6C92.6 159.4 91.8 159.5 90.9 159.7`,
  },
  back: { ...N, name: `Back`, say: `Turn around` },
  face: {
    name: `Face`,
    say: `Come closer`,
    box: [52, 50, 148, 190],
    floor: [],
    edge: `M52 120a48 70 0 1 0 96 0a48 70 0 1 0-96 0Z`,
    inner: `M0 243.5C20 238.5 57 229 62 213.5C65 204 62.5 180 59.5 160M200 243.5C180 238.5 143 229 138 213.5C135 204 137.5 180 140.5 160`,
  },
};
var te = [`front`, `threequarter`, `face`];
function F(e, t, n = ee) {
  const r = Math.min(e, Math.round(t * n));
  const i = Math.min(t, Math.round(r / n));
  return { x: (e - r) >> 1, y: (t - i) >> 1, w: r, h: i };
}
function ne(e, t, n) {
  const r = new Int32Array(t);
  const i = new Int32Array(n);
  let a = 0;
  for (let o = 0, s = 0; o < n; o++) {
    for (let n = 0; n < t; n++, s++) {
      e[s] && (r[n]++, i[o]++, a++);
    }
  }
  const o = Math.max(1, n * 0.004);
  const s = Math.max(1, t * 0.004);
  const c = r.findIndex(e => e > o);
  const l = r.findLastIndex(e => e > o);
  const u = i.findIndex(e => e > s);
  const d = i.findLastIndex(e => e > s);
  return c < 0 || u < 0 || a < t * n * 0.004
    ? null
    : { x: c, y: u, w: l - c + 1, h: d - u + 1, area: a };
}
function re(e, t, n) {
  const r = new Uint8Array(t * n);
  const i = Math.max(2, Math.round(t * 0.03));
  const a = new Float32Array(n * 3);
  const o = new Float32Array(n * 3);
  for (let r = 0; r < n; r++) {
    for (let n = 0; n < 3; n++) {
      for (let s = 0; s < i; s++) {
        (a[r * 3 + n] += e[(r * t + s) * 4 + n] / i),
          (o[r * 3 + n] += e[(r * t + t - 1 - s) * 4 + n] / i);
      }
    }
  }
  const s = (t, n, r) => {
    for (let i = 0; i < 3; i++) {
      if (Math.abs(e[t + i] - a[n + i] * (1 - r) - o[n + i] * r) > 20) {
        return !1;
      }
    }
    return !0;
  };
  for (let e = 0; e < n; e++) {
    for (let i = 0; i < t; i++) {
      const a = (e * t + i) * 4;
      const o = i / t;
      let c = !1;
      for (let t = Math.max(0, e - 1); t <= Math.min(n - 1, e + 1) && !c; t++) {
        c = s(a, t * 3, o) || s(a, t * 3, 0) || s(a, t * 3, 1);
      }
      r[e * t + i] = +!c;
    }
  }
  const c = ne(r, t, n);
  const l = c ? c.area / (t * n) : 0;
  return !c || l < 0.04
    ? { k: `nobody` }
    : l > 0.62 || c.w > t * 0.92
      ? { k: `busy` }
      : c.h < n * 0.2
        ? { k: `nobody` }
        : { k: `person`, m: r, b: c };
}
function ie(e, t) {
  if (t === `face`) {
    return null;
  }
  const n = re(e.data, e.width, e.height);
  return n.k === `nobody` ? `Step in` : n.k === `person` ? (ae(e, t, n.b) ?? oe(e, t, n.b)) : null;
}
function ae(e, t, n) {
  const [, r, , i] = P[t].box;
  const a = n.y / e.height;
  const o = (n.y + n.h) / e.height;
  const s = (o - a) / ((i - r) / 300);
  const c = n.y <= 1;
  const l = n.y + n.h >= e.height - 1;
  return c && !l && o < 0.85
    ? `Tilt up`
    : l && !c && a > 0.18
      ? `Tilt down`
      : c || l || s > 1.13
        ? `Step back`
        : s < 0.82
          ? `Come closer`
          : null;
}
function oe(e, t, n) {
  if (n.w > n.h * 0.75) {
    return null;
  }
  const [r, , i] = P[t].box;
  const a = (n.x + n.w / 2) / e.width - (r + i) / 400;
  return a < -0.09 ? `Move left` : a > 0.09 ? `Move right` : `fits`;
}
function se({ data: e, width: t, height: n }) {
  const r = t * n;
  let i = 0;
  let a = 0;
  let o = 0;
  for (let t = 0; t < r * 4; t += 4) {
    const n = 0.299 * e[t] + 0.587 * e[t + 1] + 0.114 * e[t + 2];
    (i += n), n < 22 && a++, n > 252 && o++;
  }
  return i / r < 52 || a / r > 0.55 ? `More light` : o / r > 0.4 ? `Less light` : null;
}
var I = Math.PI / 180;
function ce(e, t) {
  const n = Math.cos(e * I) * Math.sin(t * I);
  const r = Math.sin(e * I);
  const i = Math.cos(e * I) * Math.cos(t * I);
  if (Math.abs(i) > Math.sin(25 * I)) {
    return !0;
  }
  const a = Math.atan2(n, r) / I;
  return Math.abs(a - Math.round(a / 90) * 90) > 6;
}
var L = {
  small: [`Use a better camera`, `Too small`],
  upright: [`Hold phone upright`, `Not upright`],
  dark: [`More light`, `Too dark`],
  bright: [`Less light`, `Too bright`],
  blur: [`Stand still`, `Blurred`],
  nobody: [`Step in`, `Nobody found`],
  far: [`Come closer`, `Too far away`],
  head: [`Step back`, `Head cut off`],
  feet: [`Step back`, `Feet cut off`],
};
var le = 6;
function ue(e) {
  const { values: t, width: n, height: r } = v(e);
  let i = 0;
  for (let e = 1; e < r - 1; e++) {
    for (let r = 1; r < n - 1; r++) {
      const a = e * n + r;
      const o = 4 * t[a] - t[a - 1] - t[a + 1] - t[a - n] - t[a + n];
      Math.abs(o) > le && (i += o * o);
    }
  }
  return i / ((n - 2) * (r - 2));
}
var de = {
  blocked: `Camera is blocked`,
  none: `No camera found`,
  busy: `Camera is in use`,
  https: `Camera needs https`,
};
var et = e => e === `https` || e === `none`;
var R = () => !!navigator.mediaDevices?.getUserMedia;
function tt(e) {
  switch (e.name) {
    case `NotAllowedError`:
    case `SecurityError`:
      return `blocked`;
    case `NotFoundError`:
    case `OverconstrainedError`:
      return `none`;
    default:
      return `busy`;
  }
}
var z = ({ name: e, icon: t, onClick: n, isDisabled: r, children: i }) =>
  w.jsx(`button`, {
    type: `button`,
    'aria-label': e,
    title: e,
    onClick: n,
    className: `grid h-12 min-w-12 place-items-center rounded-full px-2 text-[15px] tabular-nums outline-offset-2 outline-white disabled:invisible`,
    disabled: r,
    children: t ? w.jsx(p, { name: t, size: 24 }) : i,
  });
var nt = e =>
  w.jsx(`div`, {
    className: `flex h-24 items-center justify-center gap-3 px-3 sm:gap-8 [@media(max-height:480px)]:col-start-3 [@media(max-height:480px)]:row-span-2 [@media(max-height:480px)]:row-start-1 [@media(max-height:480px)]:h-full [@media(max-height:480px)]:flex-col [@media(max-height:480px)]:gap-2`,
    children:
      e.run.phase === `fix`
        ? w.jsx(it, { mainButton: e.mainButton, onAnswer: e.run.answerFault })
        : w.jsx(rt, { ...e }),
  });
function rt({
  mainButton: e,
  run: t,
  seconds: n,
  hasPicture: r,
  canFlip: i,
  onChooseFiles: a,
  onChangeTimer: o,
  onFlip: s,
}) {
  const c = t.phase !== `ready`;
  return w.jsxs(w.Fragment, {
    children: [
      w.jsx(z, { icon: `photo`, name: `Choose photos`, onClick: a, isDisabled: c }),
      w.jsxs(z, { name: `Timer, ${n} seconds`, onClick: o, isDisabled: c, children: [n, ` s`] }),
      w.jsx(`button`, {
        ref: e,
        type: `button`,
        disabled: !r,
        onClick: c ? t.stop : t.start,
        className: `grid size-18 place-items-center rounded-full border-2 border-white text-[15px] font-medium outline-offset-4 outline-white disabled:opacity-40 ${c ? `` : `bg-white text-black`}`,
        children: c ? `Stop` : `Start`,
      }),
      w.jsx(z, { icon: `flip`, name: `Switch camera`, onClick: s, isDisabled: c || !i }),
      w.jsx(`span`, { className: `w-12`, 'aria-hidden': `true` }),
    ],
  });
}
var it = ({ mainButton: e, onAnswer: t }) =>
  w.jsxs(w.Fragment, {
    children: [
      w.jsx(c, {
        ref: e,
        variant: `outline`,
        className: `min-w-28 border-white/50 bg-black text-white hover:bg-white/10 hover:text-white dark:border-white/50 dark:bg-black`,
        onClick: () => t(`again`),
        children: `Retake`,
      }),
      w.jsx(c, {
        className: `min-w-28 bg-white text-black hover:bg-white/90`,
        onClick: () => t(`use`),
        children: `Use`,
      }),
    ],
  });
function B({ hint: e, isCrooked: t }) {
  return t ? `Straighten phone` : e === `fits` ? null : e;
}
function at(e) {
  const { hasPicture: t, phase: n, kind: r, secondsLeft: i, hint: a, retryFault: o, fault: s } = e;
  const c = P[r];
  const l = o ? L[o][0] : c.say;
  if (!t) {
    return `Allow camera`;
  }
  switch (n) {
    case `ready`:
      return B(e) ?? c.name;
    case `count`: {
      const t = i < 3 || (a === `fits` && r === `front`);
      return B(e) ?? (t ? `Stand still` : l);
    }
    case `shoot`:
      return `Stand still`;
    case `check`:
      return `Checking`;
    case `fix`:
      return l;
    case `done`:
      return s ? L[s][1] : `Done`;
  }
}
var V = { seconds: 5, isMuted: !1, camera: { facing: `user` } };
var ot = {
  tick: [{ hertz: 880, start: 0, length: 0.09 }],
  go: [{ hertz: 1320, start: 0, length: 0.4 }],
  done: [
    { hertz: 880, start: 0, length: 0.12 },
    { hertz: 1320, start: 0.13, length: 0.22 },
  ],
  bad: [
    { hertz: 330, start: 0, length: 0.16 },
    { hertz: 330, start: 0.24, length: 0.16 },
  ],
};
var H = 0.35;
function st(e, { hertz: t, start: n, length: r }) {
  const i = e.createOscillator();
  const a = e.createGain();
  const { gain: o } = a;
  const s = e.currentTime + n;
  const c = s + r;
  (i.frequency.value = t),
    o.setValueAtTime(0, s),
    o.linearRampToValueAtTime(H, s + 0.01),
    o.setValueAtTime(H, c - 0.03),
    o.linearRampToValueAtTime(0, c),
    i.connect(a).connect(e.destination),
    i.start(s),
    i.stop(c);
}
function ct() {
  const e = C.useRef(null);
  return (
    C.useEffect(
      () => () => {
        e.current?.close().catch(() => {}), (e.current = null);
      },
      [],
    ),
    {
      prepare: () => {
        try {
          (e.current ??= new AudioContext()), e.current.resume();
        } catch {}
      },
      play: t => {
        const n = e.current;
        if (n && !V.isMuted) {
          for (const e of ot[t]) {
            st(n, e);
          }
        }
      },
    }
  );
}
function U(e) {
  for (const t of e?.getTracks() ?? []) {
    (t.onended = null), t.stop();
  }
}
var lt = { width: { ideal: 4032 }, height: { ideal: 3024 }, resizeMode: `none` };
var ut = ({ id: e, facing: t }) =>
  navigator.mediaDevices.getUserMedia({
    audio: !1,
    video: { ...(e ? { deviceId: { exact: e } } : { facingMode: { ideal: t } }), ...lt },
  });
async function dt() {
  return (await navigator.mediaDevices.enumerateDevices())
    .filter(e => e.kind === `videoinput`)
    .map(e => e.deviceId);
}
function en(e, t, { onChange: n, onFail: r }) {
  let i = !1;
  let a = !1;
  let o = null;
  const s = () => i || document.hidden;
  const c = () => {
    U(o), (o = null);
    const t = e();
    t && (t.srcObject = null), n(null);
  };
  const l = async t => {
    const i = e();
    const [a] = t.getVideoTracks();
    const { facingMode: s, deviceId: l } = a.getSettings();
    (a.onended = () => {
      c(), r(`busy`);
    }),
      (i.srcObject = t),
      await i.play();
    const u = await dt();
    o === t && n({ isFront: s !== `environment`, id: l, ids: u });
  };
  const u = async () => {
    if (!(o || a || document.hidden)) {
      a = !0;
      try {
        const e = await ut(t);
        if (((a = !1), s())) {
          U(e);
          return;
        }
        (o = e), await l(e);
      } catch (e) {
        if (((a = !1), s() || e.name === `AbortError`)) {
          return;
        }
        c(), r(tt(e));
      }
    }
  };
  const d = () => (document.hidden ? c() : void u());
  return (
    u(),
    document.addEventListener(`visibilitychange`, d),
    addEventListener(`pagehide`, c),
    addEventListener(`hashchange`, c),
    () => {
      (i = !0),
        document.removeEventListener(`visibilitychange`, d),
        removeEventListener(`pagehide`, c),
        removeEventListener(`hashchange`, c),
        c();
    }
  );
}
function tn() {
  C.useEffect(() => {
    let e = !1;
    let t = null;
    const n = async () => {
      if (!(e || document.hidden || (t && !t.released))) {
        try {
          const n = (await navigator.wakeLock?.request(`screen`)) ?? null;
          e ? n?.release() : (t = n);
        } catch {}
      }
    };
    return (
      n(),
      document.addEventListener(`visibilitychange`, n),
      () => {
        (e = !0), document.removeEventListener(`visibilitychange`, n), t?.release();
      }
    );
  }, []);
}
var nn = 20;
var rn = 12;
function an() {
  const [e, t] = C.useState(!1);
  return (
    C.useEffect(() => {
      if (
        !(function () {
          const e = globalThis.DeviceOrientationEvent;
          return !!e && typeof e.requestPermission != `function`;
        })()
      ) {
        return;
      }
      let e = 0;
      const n = ({ beta: n, gamma: r }) => {
        n !== null &&
          r !== null &&
          ((e = ce(n, r) ? Math.min(nn, e + 1) : Math.max(0, e - 2)), t(e > rn));
      };
      return (
        addEventListener(`deviceorientation`, n), () => removeEventListener(`deviceorientation`, n)
      );
    }, []),
    e
  );
}
async function W(e, t) {
  const n = new FormData();
  n.append(`kind`, e), n.append(`file`, await b(t), `${e}.jpg`);
  try {
    return (await u(`POST`, `/api/body/check`, n)).data;
  } catch {
    return [];
  }
}
var G = (e, t) =>
  new Promise((n, r) => {
    if (t.aborted) {
      r(t.reason);
      return;
    }
    const i = () => {
      clearTimeout(a), r(t.reason);
    };
    const a = setTimeout(() => {
      t.removeEventListener(`abort`, i), n();
    }, e);
    t.addEventListener(`abort`, i, { once: !0 });
  });
function K(e, t) {
  const n = document.createElement(`canvas`);
  return ((n.width = e), (n.height = t), n);
}
function q(e) {
  (e.width = 0), (e.height = 0);
}
var J = e => e.getContext(`2d`, { willReadFrequently: !0 });
function on(e, t) {
  if (!e.videoWidth) {
    return null;
  }
  const { x: n, y: r, w: i, h: a } = F(e.videoWidth, e.videoHeight);
  const o = J(t);
  return (
    o.drawImage(e, n, r, i, a, 0, 0, t.width, t.height), o.getImageData(0, 0, t.width, t.height)
  );
}
var sn = 4;
var cn = 900;
var ln = 110;
var un = 0.94;
var Y = { width: 320, height: 400 };
function dn(e, t) {
  const { width: n, height: r } = e;
  const i = J(t);
  return (
    i.drawImage(e, n * 0.2, r * 0.06, n * 0.6, r * 0.5, 0, 0, t.width, t.height),
    ue(i.getImageData(0, 0, t.width, t.height))
  );
}
var er = e =>
  new Promise((t, n) => {
    e.toBlob(
      e => {
        e ? t(e) : n(Error(`This picture could not be saved. Try again.`));
      },
      `image/jpeg`,
      un,
    );
  });
async function tr(e, t) {
  const { x: n, y: r, w: i, h: a } = F(e.videoWidth, e.videoHeight);
  const o = K(Y.width, Y.height);
  let s = K(i, a);
  let c = K(i, a);
  let l = -1;
  const u = performance.now();
  try {
    for (let d = 0; d < sn || performance.now() - u < cn; d++) {
      d && (await G(ln, t)), c.getContext(`2d`).drawImage(e, n, r, i, a, 0, 0, i, a);
      const u = dn(c, o);
      u > l && ((l = u), ([s, c] = [c, s]));
    }
    return await er(s);
  } finally {
    [s, c, o].forEach(q);
  }
}
var nr = 1100;
var rr = 3500;
function ir(e) {
  const { video: t, kinds: n, seconds: r, beeps: i, onShot: a, onEnd: o, onBroken: s } = e;
  const [c, l] = C.useState(0);
  const [u, d] = C.useState(`ready`);
  const [f, p] = C.useState(0);
  const [m, h] = C.useState(null);
  const [g, _] = C.useState(null);
  const v = C.useRef(null);
  const y = C.useRef(null);
  C.useEffect(() => () => v.current?.abort(), []);
  const b = () => {
    v.current?.abort(), (v.current = null), d(`ready`), h(null), _(null);
  };
  const x = async e => {
    h(null), d(`count`);
    for (let t = r; t > 0; t--) {
      p(t), i.play(`tick`), await G(1e3, e);
    }
  };
  const S = async (e, n) => {
    d(`shoot`), i.play(`go`);
    const r = await tr(t.current, n);
    n.throwIfAborted();
    const o = URL.createObjectURL(r);
    h({ file: r, url: o, faults: [] }), d(`check`);
    const s = await W(e, r);
    if (n.aborted) {
      throw (URL.revokeObjectURL(o), n.reason);
    }
    const c = { file: r, url: o, faults: s };
    return (a(e, c), h(c), s);
  };
  const w = async (e, t) => {
    _(e), i.play(`bad`), d(`fix`);
    const n = await Promise.race([
      new Promise(e => {
        y.current = e;
      }),
      G(rr, t),
    ]);
    return ((y.current = null), n);
  };
  const T = async (e, t) => {
    for (let n = 0; ; n++) {
      await x(t);
      const r = await S(e, t);
      if (!r.length || n || r[0] === `small`) {
        _(null), i.play(r.length ? `bad` : `done`), d(`done`), await G(nr, t);
        return;
      }
      if ((await w(r[0], t)) === `use`) {
        _(null);
        return;
      }
    }
  };
  return {
    index: c,
    phase: u,
    secondsLeft: f,
    still: m,
    retryFault: g,
    start: async () => {
      i.prepare(), v.current?.abort(), (v.current = new AbortController());
      const { signal: e } = v.current;
      try {
        for (let t = c; t < n.length; t++) {
          l(t), await T(n[t], e);
        }
        o();
      } catch {
        e.aborted || (b(), s());
      }
    },
    stop: b,
    answerFault: e => y.current?.(e),
  };
}
var ar = 250;
function or(e, t, n, r) {
  const [i, a] = C.useState(null);
  return (
    C.useEffect(() => {
      if ((a(null), !t || (n !== `ready` && n !== `count`))) {
        return;
      }
      const i = K(214, 320);
      let o = null;
      const s = setInterval(() => {
        const t = e.current && on(e.current, i);
        if (!t) {
          return;
        }
        const s = n === `count`;
        const c = se(t) ?? (s ? ie(t, r) : null);
        c === o && a(c), (o = c);
      }, ar);
      return () => {
        clearInterval(s), q(i);
      };
    }, [t, n, r]),
    i
  );
}
var sr = `M0 243.5C20 238.5 57 229 62 213.5C65 204 62.5 180 59.5 160H140.5C137.5 180 135 204 138 213.5C143 229 180 238.5 200 243.5V300H0Z`;
var cr = `#4ade80`;
var lr = `#fff`;
function ur({ kind: e, isInPlace: t, isMirrored: n }) {
  const r = P[e];
  const i = t ? cr : lr;
  return w.jsxs(`svg`, {
    viewBox: `0 0 200 300`,
    className: l(`absolute inset-0 size-full`, n && `-scale-x-100`),
    fill: `none`,
    strokeLinecap: `round`,
    strokeLinejoin: `round`,
    'aria-hidden': `true`,
    children: [
      w.jsx(`path`, {
        d: `M-1-1H201V301H-1Z${r.edge}`,
        fill: `#000`,
        fillOpacity: `.34`,
        fillRule: `evenodd`,
      }),
      w.jsx(`path`, { d: r.edge, stroke: `#000`, strokeOpacity: `.35`, strokeWidth: `3.6` }),
      w.jsx(`path`, { d: r.edge, stroke: i, strokeWidth: `1.7` }),
      r.inner && w.jsx(`path`, { d: r.inner, stroke: i, strokeOpacity: `.6`, strokeWidth: `1.1` }),
      e === `face` ? w.jsx(dr, { color: i }) : w.jsx(ei, { feet: r.floor, color: i }),
    ],
  });
}
var dr = ({ color: e }) =>
  w.jsx(`path`, {
    d: `M36 118H52M148 118H164M78 118H90M110 118H122`,
    stroke: e,
    strokeOpacity: `.85`,
    strokeWidth: `1.3`,
  });
var ei = ({ feet: e, color: t }) =>
  w.jsxs(w.Fragment, {
    children: [
      w.jsx(`path`, { d: `M12 281H188`, stroke: `#fff`, strokeOpacity: `.45`, strokeWidth: `.8` }),
      e.map(([e, n]) => w.jsx(`path`, { d: `M${e} 281H${n}`, stroke: t, strokeWidth: `2.6` }, e)),
    ],
  });
var X = ({ kind: e }) =>
  w.jsx(`svg`, {
    viewBox: `0 0 200 300`,
    preserveAspectRatio: e === `face` ? `xMidYMax slice` : void 0,
    className: `absolute inset-0 size-full`,
    fill: `none`,
    strokeLinecap: `round`,
    'aria-hidden': `true`,
    children: e === `face` ? w.jsx(ti, {}) : w.jsx(ni, { pose: P[e] }),
  });
var ti = () =>
  w.jsxs(w.Fragment, {
    children: [
      w.jsx(`path`, { d: sr, fill: `#cfcfcf` }),
      w.jsx(`path`, { d: P.face.edge, fill: `#dcdcdc`, stroke: `#a6a6a6`, strokeWidth: `1.5` }),
      w.jsx(`path`, { d: `M78 118H90M110 118H122`, stroke: `#a6a6a6`, strokeWidth: `1.5` }),
    ],
  });
var ni = ({ pose: e }) =>
  w.jsxs(w.Fragment, {
    children: [
      w.jsx(`path`, {
        d: `M30 281H170`,
        stroke: `#a6a6a6`,
        strokeOpacity: `.6`,
        strokeWidth: `1.2`,
      }),
      w.jsx(`path`, {
        d: e.edge,
        fill: `#cfcfcf`,
        stroke: `#a6a6a6`,
        strokeWidth: `1.5`,
        strokeLinejoin: `round`,
      }),
      w.jsx(`path`, { d: e.inner, stroke: `#a6a6a6`, strokeWidth: `1.2` }),
    ],
  });
var Z = `absolute inset-0 size-full object-cover`;
var Q = `-scale-x-100`;
var ri = ({
  video: e,
  kind: t,
  phase: n,
  hasPicture: r,
  isFront: i,
  stillUrl: a,
  isInPlace: o,
  secondsLeft: s,
}) =>
  w.jsx(`div`, {
    className: `grid min-h-0 place-items-center [container-type:size] [@media(max-height:480px)]:col-start-2 [@media(max-height:480px)]:row-span-2 [@media(max-height:480px)]:row-start-1 [@media(max-height:480px)]:w-[66vh]`,
    children: w.jsxs(`div`, {
      className: `relative aspect-[2/3] w-[min(100cqw,66.666cqh)] overflow-hidden bg-neutral-900 [container-type:size]`,
      children: [
        w.jsx(`video`, {
          ref: e,
          playsInline: !0,
          muted: !0,
          autoPlay: !0,
          'aria-hidden': `true`,
          className: l(Z, i && Q, !r && `opacity-0`),
        }),
        a && w.jsx(`img`, { src: a, alt: ``, className: l(Z, i && Q) }),
        n !== `done` && n !== `check` && w.jsx(ur, { kind: t, isMirrored: !r || i, isInPlace: o }),
        !r &&
          w.jsx(`span`, {
            className: `absolute inset-0 grid place-items-center [&_*]:text-white`,
            children: w.jsx(d, {}),
          }),
        n === `count` && w.jsx(ii, { kind: t, seconds: s }),
        n === `shoot` &&
          w.jsx(`span`, {
            className: `absolute inset-0 animate-out bg-white duration-500 fade-out fill-mode-forwards motion-reduce:hidden`,
          }),
      ],
    }),
  });
var ii = ({ kind: e, seconds: t }) =>
  w.jsx(`span`, {
    role: `timer`,
    'aria-live': `assertive`,
    className: `absolute inset-0 grid justify-items-center leading-none font-medium tabular-nums [text-shadow:0_0_.08em_rgb(0_0_0/.55)] ${e === `face` ? `items-end pb-[3cqh] text-[28cqh]` : `items-center text-[46cqh]`}`,
    children: t,
  });
function ai({ isFront: e, id: t = ``, ids: n }) {
  return navigator.maxTouchPoints > 0
    ? { facing: e ? `environment` : `user` }
    : { id: n[(n.indexOf(t) + 1) % n.length] };
}
function oi(e) {
  const { kinds: t, onShot: n, onEnd: r, close: i, onChooseFiles: a, onFail: o } = e;
  const s = C.useRef(null);
  const c = C.useRef(null);
  const [l, u] = C.useState(V.camera);
  const [d, f] = C.useState(V.seconds);
  const m = (function (e, t, n) {
    const [r, i] = C.useState(null);
    const a = C.useRef(n);
    return (
      (a.current = n),
      C.useEffect(
        () => en(() => e.current, t, { onChange: i, onFail: e => a.current(e) }),
        [t.facing, t.id],
      ),
      r
    );
  })(s, l, o);
  const h = an();
  const g = ct();
  tn();
  const _ = ir({
    video: s,
    kinds: t,
    seconds: d,
    beeps: g,
    onShot: n,
    onEnd: r,
    onBroken: () => o(`busy`),
  });
  const { phase: v, still: y } = _;
  const b = t[_.index];
  const x = or(s, m, v, b);
  const S = y?.faults[0];
  C.useEffect(() => {
    c.current?.focus({ preventScroll: !0 });
  }, [!m, v === `fix`]),
    C.useEffect(() => {
      m || _.stop();
    }, [m]);
  const T = e => () => {
    _.stop(), e();
  };
  const E = () => {
    (V.seconds = d === 5 ? 10 : 5), f(V.seconds);
  };
  const D = T(() => {
    (V.camera = ai(m)), u(V.camera);
  });
  return w.jsxs(`div`, {
    className: `grid h-full grid-rows-[auto_auto_minmax(0,1fr)_auto] bg-black pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] text-white select-none [@media(max-height:480px)]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] [@media(max-height:480px)]:grid-rows-[auto_minmax(0,1fr)]`,
    children: [
      w.jsx(si, { kinds: t, index: _.index, close: T(i) }),
      w.jsxs(`p`, {
        role: `status`,
        className: `flex h-14 items-center justify-center gap-2 px-2 text-center sm:h-20 text-[min(11vw,6.5vh,3.25rem)] leading-none font-medium whitespace-nowrap [@media(max-height:480px)]:col-start-1 [@media(max-height:480px)]:row-start-2 [@media(max-height:480px)]:h-full [@media(max-height:480px)]:text-[min(4.6vw,2.5rem)] [@media(max-height:480px)]:whitespace-normal`,
        children: [
          v === `done` && !S && w.jsx(p, { name: `ok`, size: 36, stroke: `#4ade80` }),
          at({ ..._, hasPicture: !!m, kind: b, hint: x, isCrooked: h, fault: S }),
        ],
      }),
      w.jsx(ri, {
        video: s,
        kind: b,
        phase: v,
        hasPicture: !!m,
        isFront: m?.isFront,
        stillUrl: y?.url,
        isInPlace: x === `fits` && (b === `front` || b === `back`),
        secondsLeft: _.secondsLeft,
      }),
      w.jsx(nt, {
        mainButton: c,
        run: _,
        seconds: d,
        hasPicture: !!m,
        canFlip: !!m && m.ids.length > 1,
        onChooseFiles: T(a),
        onChangeTimer: E,
        onFlip: D,
      }),
    ],
  });
}
function si({ kinds: e, index: t, close: n }) {
  const [r, i] = C.useState(V.isMuted);
  return w.jsxs(`div`, {
    className: `flex h-12 items-center justify-between px-1`,
    children: [
      w.jsx(z, { icon: `close`, name: `Close`, onClick: n }),
      e.length > 1 &&
        w.jsx(`span`, {
          className: `flex gap-1.5`,
          role: `img`,
          'aria-label': `${t + 1} of ${e.length}`,
          children: e.map((e, n) =>
            w.jsx(
              `span`,
              { className: `h-1 w-7 rounded-full ${n <= t ? `bg-white` : `bg-white/30`}` },
              e,
            ),
          ),
        }),
      w.jsx(z, {
        icon: r ? `mute` : `sound`,
        name: r ? `Sound on` : `Sound off`,
        onClick: () => {
          (V.isMuted = !r), i(!r);
        },
      }),
    ],
  });
}
var $ = () =>
  w.jsx(`span`, {
    className: `absolute inset-0 grid place-items-center bg-white/80 [&_*]:text-neutral-900`,
    children: w.jsx(d, {}),
  });
function ci({
  kind: e,
  shot: t,
  isBusy: n,
  isChoosingFiles: r,
  hasRoomForFault: i,
  onRetake: a,
  onChooseFile: o,
}) {
  const { s: u } = f();
  const d = u.bodyPhotos.find(t => t.kind === e);
  const p = t?.url ?? (d && s(d.id, 480));
  const { name: m } = P[e];
  const h = t?.faults[0];
  const g = (function (e, t) {
    return e ? (t ? `Change` : `Choose`) : t ? `Retake` : `Take`;
  })(r, !!p);
  const _ = `${g} ${m.toLowerCase()} photo`;
  return w.jsxs(`li`, {
    className: `text-sm`,
    children: [
      w.jsxs(`div`, {
        className: `relative mb-2 aspect-[2/3] overflow-hidden bg-tile`,
        children: [
          p
            ? w.jsx(`img`, {
                src: p,
                alt: `${m} photo`,
                className: `absolute inset-0 size-full object-cover`,
              })
            : w.jsx(X, { kind: e }),
          n && w.jsx($, {}),
        ],
      }),
      m,
      w.jsx(`span`, {
        className: l(`flex items-center gap-1 text-[13px] text-muted-foreground`, i && `min-h-5`),
        role: `status`,
        children: h && w.jsxs(w.Fragment, { children: [w.jsx(S, { state: `warn` }), L[h][1]] }),
      }),
      r
        ? w.jsx(c, {
            asChild: !0,
            variant: `outline`,
            size: `sm`,
            className: `relative mt-2 w-full px-2 has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50`,
            children: w.jsxs(`label`, {
              children: [g, w.jsx(y, { label: _, onFiles: e => o(e[0]) })],
            }),
          })
        : w.jsx(c, {
            variant: `outline`,
            size: `sm`,
            className: `mt-2 w-full px-2`,
            'aria-label': _,
            onClick: a,
            children: g,
          }),
    ],
  });
}
function li(e) {
  const { kinds: t, shots: n, busy: r, problem: i, isChoosingFiles: a, close: o } = e;
  const s = Object.values(n);
  const u = s.some(e => e.faults.length);
  return w.jsxs(`div`, {
    className: `mx-auto grid h-full w-full max-w-3xl grid-rows-[auto_minmax(0,1fr)_auto] pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]`,
    children: [
      w.jsxs(`div`, {
        className: `flex h-14 items-center gap-1 px-2 sm:px-4`,
        children: [
          w.jsx(c, {
            variant: `ghost`,
            size: `icon`,
            'aria-label': `Close`,
            title: `Close`,
            onClick: o,
            children: w.jsx(p, { name: `close` }),
          }),
          w.jsx(`h1`, { className: `text-lg font-medium`, children: `Photos` }),
        ],
      }),
      w.jsxs(`div`, {
        className: `overflow-y-auto px-4 pt-2 pb-6 sm:px-6`,
        children: [
          i && w.jsx(ui, { problem: i, onRetry: e.onRetryCamera }),
          w.jsx(`ul`, {
            className: l(
              `grid gap-x-2 gap-y-6 sm:gap-x-4`,
              t.length > 1 ? `grid-cols-3` : `mx-auto max-w-60`,
            ),
            children: t.map(t =>
              w.jsx(
                ci,
                {
                  kind: t,
                  shot: n[t],
                  isBusy: r === t,
                  isChoosingFiles: a,
                  hasRoomForFault: u,
                  onRetake: () => e.onRetake(t),
                  onChooseFile: n => e.onChooseFile(t, n),
                },
                t,
              ),
            ),
          }),
        ],
      }),
      w.jsxs(`div`, {
        className: `flex items-center justify-between gap-3 border-t px-4 py-3 sm:px-6`,
        children: [
          R() && i !== `none`
            ? w.jsx(c, {
                variant: `ghost`,
                size: `sm`,
                className: `-ml-3 font-normal`,
                onClick: e.onToggleFiles,
                children: a ? `Use camera` : `Choose photos`,
              })
            : w.jsx(`span`, {}),
          w.jsx(c, {
            disabled: !s.length || !!r,
            onClick: e.onSave,
            children: r === `save` ? w.jsx(d, { label: `Saving` }) : `Save`,
          }),
        ],
      }),
    ],
  });
}
var ui = ({ problem: e, onRetry: t }) =>
  w.jsxs(`div`, {
    className: `mb-4 flex min-h-11 items-center justify-between gap-4 text-sm`,
    role: `status`,
    children: [
      w.jsx(`span`, { children: de[e] }),
      !et(e) && w.jsx(c, { variant: `outline`, size: `sm`, onClick: t, children: `Try again` }),
    ],
  });
async function di(e, t, n) {
  const r = new FormData();
  r.append(`kind`, e),
    n && r.append(`anyway`, `1`),
    r.append(`file`, await x(t), `${e}.jpg`),
    await u(`POST`, `/api/body/photos`, r);
}
var ea = 40;
function ta(e, t) {
  const { say: n, refresh: r } = f();
  const [i, a] = C.useState({});
  const [o, s] = C.useState(null);
  const c = C.useRef(i);
  (c.current = i),
    C.useEffect(
      () => () => {
        for (const e of Object.values(c.current)) {
          URL.revokeObjectURL(e.url);
        }
      },
      [],
    );
  const l = (e, t) =>
    a(
      ({ [e]: n, ...r }) => (
        n && n.url !== t?.url && URL.revokeObjectURL(n.url), t ? { ...r, [e]: t } : r
      ),
    );
  return {
    shots: i,
    hasShots: Object.keys(i).length > 0,
    busy: o,
    put: l,
    choose: async (e, t) => {
      if (t) {
        s(e);
        try {
          await b(t, ea);
          const n = URL.createObjectURL(t);
          l(e, { file: t, url: n, faults: await W(e, t) });
        } catch (e) {
          n(e.message, { bad: !0 });
        }
        s(null);
      }
    },
    save: async () => {
      s(`save`);
      try {
        for (const t of e) {
          const e = c.current[t];
          e && (await di(t, e.file, !0), l(t));
        }
        await r(), n(`Saved`), t();
      } catch (e) {
        await r(), n(e.message, { bad: !0 }), s(null);
      }
    },
  };
}
var na = `inset-0 top-0 left-0 block h-dvh w-full max-w-none translate-x-0 translate-y-0 overflow-hidden rounded-none border-0 p-0 sm:max-w-none`;
function ra({ kinds: e = te, startsWithFiles: t = !1, close: a, onSaved: o = a }) {
  const { askFirst: s, sheet: c } = k();
  const { shots: l, hasShots: u, busy: d, put: f, choose: p, save: m } = ta(e, o);
  const [h] = C.useState(() => !t && R());
  const [g, _] = C.useState(t || h ? null : `https`);
  const [v, y] = C.useState(h ? e : null);
  const [b, x] = C.useState(!h);
  const [S, T] = C.useState(!1);
  const E = () => {
    u ? (v ? y(null) : T(!0)) : a();
  };
  const D = () => {
    x(!0), y(null);
  };
  return w.jsx(n, {
    open: !0,
    onOpenChange: e => !e && E(),
    children: w.jsxs(r, {
      showCloseButton: !1,
      'aria-describedby': void 0,
      onOpenAutoFocus: e => e.preventDefault(),
      onInteractOutside: e => e.preventDefault(),
      className: na,
      children: [
        w.jsx(i, { className: `sr-only`, children: `Photos` }),
        v
          ? w.jsx(
              oi,
              {
                kinds: v,
                onShot: f,
                onEnd: () => y(null),
                close: E,
                onChooseFiles: D,
                onFail: e => {
                  _(e), D();
                },
              },
              v.join(),
            )
          : w.jsx(li, {
              kinds: e,
              shots: l,
              busy: d,
              problem: g,
              isChoosingFiles: b,
              onToggleFiles: () => {
                _(null), x(!b);
              },
              onRetryCamera: () => {
                const t = e.filter(e => !l[e]);
                _(null), x(!1), y(t.length ? t : e);
              },
              onRetake: e => y([e]),
              onChooseFile: p,
              onSave: () => s(m, e.map(e => l[e]?.file).find(Boolean)),
              close: E,
            }),
        c,
        S && w.jsx(ia, { onDiscard: a, close: () => T(!1) }),
      ],
    }),
  });
}
var ia = ({ onDiscard: e, close: n }) =>
  w.jsx(t, {
    title: `Discard photos?`,
    close: n,
    children: w.jsxs(`div`, {
      className: `flex justify-end gap-2`,
      children: [
        w.jsx(c, { variant: `outline`, size: `sm`, onClick: n, children: `Cancel` }),
        w.jsx(c, { variant: `destructive`, size: `sm`, onClick: e, children: `Discard` }),
      ],
    }),
  });
function aa() {
  const { say: e, refresh: t } = f();
  const [n, r] = C.useState(null);
  const [i, a] = C.useState(null);
  return {
    sending: n,
    doubt: i,
    dropDoubt: () => a(null),
    add: async (n, i, o = !1) => {
      a(null), r(n);
      try {
        await di(n, i, o), await t(), e(`Added`);
      } catch (t) {
        const r = t;
        r.code === `photo_check`
          ? a({ kind: n, file: i, reason: r.message })
          : e(r.message, { bad: !0 });
      }
      r(null);
    },
  };
}
function oa({ kinds: e = A, className: t = `grid-cols-3 sm:grid-cols-5` }) {
  const { askFirst: n, sheet: r } = k();
  const { sending: i, doubt: a, dropDoubt: o, add: s } = aa();
  const [c, u] = C.useState(null);
  return w.jsxs(w.Fragment, {
    children: [
      w.jsx(`ul`, {
        className: l(`grid gap-x-2 gap-y-1`, t),
        children: e.map(e =>
          w.jsx(
            sa,
            {
              kind: e,
              isBusy: i === e,
              isLocked: !!i,
              onAdd: t => n(() => s(e, t), t),
              onOpenCamera: () => u(e),
            },
            e,
          ),
        ),
      }),
      r,
      c && w.jsx(ra, { kinds: [c], close: () => u(null) }),
      a && w.jsx(la, { doubt: a, onAccept: () => s(a.kind, a.file, !0), close: o }),
    ],
  });
}
function sa({ kind: e, isBusy: t, isLocked: n, onAdd: r, onOpenCamera: i }) {
  const { s: a, act: o } = f();
  const l = C.useRef(null);
  const u = M(a.bodyPhotos, e);
  const d = j[e];
  const v = e => o(`DELETE`, `/api/body/photos/${e}`, void 0, `Deleted`);
  return w.jsxs(`li`, {
    children: [
      w.jsxs(_, {
        children: [
          w.jsxs(m, {
            className: `relative block aspect-[2/3] w-full overflow-hidden bg-tile text-neutral-900`,
            'aria-label': `${d} photo`,
            disabled: n,
            children: [
              u
                ? w.jsx(`img`, {
                    src: s(u.id, 480),
                    alt: ``,
                    className: `absolute inset-0 size-full object-cover object-top`,
                  })
                : w.jsx(ca, { kind: e }),
              t && w.jsx($, {}),
            ],
          }),
          w.jsxs(h, {
            align: `start`,
            children: [
              w.jsx(g, { className: `min-h-11`, onSelect: i, children: `Take photo` }),
              w.jsx(g, {
                className: `min-h-11`,
                onSelect: () => l.current?.click(),
                children: `Choose photo`,
              }),
            ],
          }),
        ],
      }),
      w.jsx(`input`, {
        ref: l,
        type: `file`,
        className: `hidden`,
        accept: `image/jpeg,image/png,image/webp`,
        'aria-label': `${u ? `Replace` : `Add`} the photo of your ${d.toLowerCase()}`,
        disabled: n,
        onChange: e => {
          const t = e.target.files?.[0];
          t && r(t), (e.target.value = ``);
        },
      }),
      w.jsxs(`div`, {
        className: `flex min-h-11 items-center justify-between gap-1 text-[13px]`,
        children: [
          w.jsx(`span`, { className: `truncate`, children: d }),
          u &&
            w.jsx(c, {
              variant: `ghost`,
              size: `icon`,
              className: `-mr-2 shrink-0`,
              'aria-label': `Delete ${d.toLowerCase()} photo`,
              title: `Delete`,
              onClick: () => v(u.id),
              children: w.jsx(p, { name: `trash`, size: 16 }),
            }),
        ],
      }),
    ],
  });
}
var ca = ({ kind: e }) =>
  w.jsxs(w.Fragment, {
    children: [
      w.jsx(X, { kind: e }),
      w.jsx(`span`, {
        className: `absolute inset-0 grid place-items-center`,
        children: w.jsx(`span`, {
          className: `grid size-10 place-items-center rounded-full bg-white`,
          children: w.jsx(p, { name: `camera` }),
        }),
      }),
    ],
  });
var la = ({ doubt: e, onAccept: n, close: r }) =>
  w.jsxs(t, {
    title: `Check photo`,
    close: r,
    children: [
      w.jsx(`p`, { className: `text-sm`, children: e.reason }),
      w.jsxs(`div`, {
        className: `flex justify-end gap-2`,
        children: [
          w.jsx(c, { variant: `outline`, onClick: n, children: `Use anyway` }),
          w.jsx(c, { onClick: r, children: `Choose another` }),
        ],
      }),
    ],
  });

export { A as i, j as a, k as s, M as o, O as c, oa as t, ra as n, te as r };
