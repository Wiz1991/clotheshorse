import { Yn as e } from './index-BPINVgin.js';
import { i as t } from './plan-words-DChp50la.js';

var n = ({ min: e, max: t }) => (e === t ? `${e}°` : `${e}° to ${t}°`);
var r = (t, n) => t.how?.what?.[n.d] ?? e[n.occ].label;
function i({ weather: e, temp: r, rain: i }) {
  return e && e.temp === r && !!e.rain == !!i
    ? `${e.kind === `usual` ? `Usually ` : ``}${n(e)}${e.rain ? `, rain` : ``}`
    : r === void 0
      ? ``
      : t({ temp: r, rain: i });
}

export { i as t, n, r };
