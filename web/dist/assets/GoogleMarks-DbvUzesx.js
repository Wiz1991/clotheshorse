import { ut as a, pr as i, gi as n, jr as r, fi as t } from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var o = e(n(), 1);
var s = t();
function c({ part: e, isAgain: t, isReady: n = !0, children: c, ...l }) {
  const { say: u } = a();
  const [d, f] = o.useState(!1);
  const p = e === `mail` ? `Gmail` : `Google Calendar`;
  return s.jsx(r, {
    type: `button`,
    size: `sm`,
    'aria-label': t ? `Connect ${p} again` : `Connect ${p}`,
    disabled: d || !n,
    onClick: async () => {
      f(!0);
      try {
        const t = await i(`POST`, `/api/google/${e}`);
        location.href = t.data.url;
      } catch (e) {
        u(e.message, { bad: !0 }), f(!1);
      }
    },
    ...l,
    children: c ?? (t ? `Connect again` : `Connect`),
  });
}
var l = ({ size: e = 22 }) =>
  s.jsxs(`svg`, {
    width: e,
    height: e,
    viewBox: `49 31 94 88`,
    'aria-hidden': `true`,
    className: `shrink-0`,
    children: [
      s.jsx(`path`, { fill: `#4285f4`, d: `M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6` }),
      s.jsx(`path`, { fill: `#34a853`, d: `M120 108h14c3.32 0 6-2.69 6-6V59l-20 15` }),
      s.jsx(`path`, { fill: `#fbbc04`, d: `M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2` }),
      s.jsx(`path`, { fill: `#ea4335`, d: `M72 74V48l24 18 24-18v26L96 92` }),
      s.jsx(`path`, {
        fill: `#c5221f`,
        d: `M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2`,
      }),
    ],
  });
var u = ({ size: e = 22 }) =>
  s.jsxs(`svg`, {
    width: e,
    height: e,
    viewBox: `0 0 200 200`,
    'aria-hidden': `true`,
    className: `shrink-0`,
    children: [
      s.jsx(`path`, {
        fill: `#fff`,
        d: `M152.637 47.363 105.263 42.1l-57.9 5.263L42.1 100l5.263 52.637L100 159.216l52.637-6.579L157.9 98.69z`,
      }),
      s.jsx(`path`, {
        fill: `#1a73e8`,
        d: `M68.961 129.026c-3.934-2.658-6.658-6.539-8.145-11.671l9.132-3.763c.829 3.158 2.276 5.605 4.342 7.342 2.053 1.737 4.553 2.592 7.474 2.592 2.987 0 5.553-.908 7.697-2.724s3.224-4.132 3.224-6.934c0-2.868-1.132-5.211-3.395-7.026s-5.105-2.724-8.5-2.724h-5.276v-9.039H80.25c2.921 0 5.382-.789 7.382-2.368s3-3.737 3-6.487c0-2.447-.895-4.395-2.684-5.855s-4.053-2.197-6.803-2.197c-2.684 0-4.816.711-6.395 2.145s-2.724 3.197-3.447 5.276l-9.039-3.763c1.197-3.395 3.395-6.395 6.618-8.987s7.342-3.895 12.342-3.895c3.697 0 7.026.711 9.974 2.145s5.263 3.421 6.934 5.947c1.671 2.539 2.5 5.382 2.5 8.539 0 3.224-.776 5.947-2.329 8.184s-3.461 3.947-5.724 5.145v.539a17.4 17.4 0 0 1 7.342 5.724c1.908 2.566 2.868 5.632 2.868 9.211s-.908 6.776-2.724 9.579-4.329 5.013-7.513 6.618-6.789 2.421-10.776 2.421c-4.618.013-8.881-1.316-12.815-3.974M125 83.711l-9.974 7.25-5.013-7.605L128 70.382h6.895v61.197H125z`,
      }),
      s.jsx(`path`, {
        fill: `#ea4335`,
        d: `M152.637 200 200 152.637l-23.684-10.526-23.679 10.526-10.526 23.679z`,
      }),
      s.jsx(`path`, { fill: `#34a853`, d: `M36.842 176.316 47.363 200h105.263v-47.363H47.363z` }),
      s.jsx(`path`, {
        fill: `#4285f4`,
        d: `M15.789 0C7.066 0 0 7.066 0 15.789v136.842l23.684 10.526 23.679-10.526V47.363h105.263l10.526-23.679L152.637 0z`,
      }),
      s.jsx(`path`, {
        fill: `#188038`,
        d: `M0 152.637v31.579C0 192.934 7.066 200 15.789 200h31.574v-47.363z`,
      }),
      s.jsx(`path`, { fill: `#fbbc04`, d: `M152.637 47.363v105.263H200V47.363l-23.684-10.526z` }),
      s.jsx(`path`, {
        fill: `#1967d2`,
        d: `M200 47.363V15.789C200 7.066 192.934 0 184.211 0h-31.579v47.363z`,
      }),
    ],
  });

export { c as r, l as n, u as t };
