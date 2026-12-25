import { xr as i, br as n, gi as r, Sr as t } from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var a = e(r(), 1);
var o = 0.25;
function s(e) {
  const r = a.useRef(null);
  const s = a.useRef(e);
  return (
    a.useLayoutEffect(() => {
      const a = Math.sign(e - s.current);
      if (((s.current = e), !a || !r.current)) {
        return;
      }
      const c = n() ? {} : { transform: `translateX(${a * o * 100}%)` };
      i(r.current, [{ opacity: 0, ...c }, {}], t.page);
    }, [e]),
    r
  );
}

export { s as t };
