import { gi as t } from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var n = e(t(), 1);
function r(e, t) {
  const [r, i] = n.useState(null);
  const a = n.useRef(e);
  const o = n.useRef(0);
  const s = n.useRef(Promise.resolve());
  return (
    r || (a.current = e),
    [
      r ?? e,
      (e, n = `Saved`) => {
        const r = e(a.current);
        (a.current = r), (o.current += 1);
        const c = o.current;
        i(r),
          (s.current = s.current
            .then(() => t(r, n))
            .catch(() => {})
            .finally(() => {
              c === o.current && i(null);
            }));
      },
    ]
  );
}

export { r as t };
