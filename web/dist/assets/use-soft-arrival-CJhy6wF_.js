import { gi as n, xr as r, Sr as t } from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var i = e(n(), 1);
var a = 120;
function o() {
  const e = i.useRef(null);
  return (
    (e.current ??= performance.now()),
    ({ currentTarget: n }) => {
      const i = performance.now() - e.current > a;
      (e.current = 1 / 0), (n.decoding = `sync`), i && r(n, [{ opacity: 0 }, {}], t.move);
    }
  );
}

export { o as t };
