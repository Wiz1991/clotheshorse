import { ut as n, gi as t } from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var r = e(t(), 1);
var i = 12e4;
function a(e = 15e3) {
  const [t, n] = r.useState(Date.now);
  return (
    r.useEffect(() => {
      const t = () => n(Date.now());
      const r = setInterval(t, e);
      return (
        document.addEventListener(`visibilitychange`, t),
        () => {
          clearInterval(r), document.removeEventListener(`visibilitychange`, t);
        }
      );
    }, [e]),
    t
  );
}
function o(e) {
  const { s: t } = n();
  const a = Math.floor(Math.max(0, e - t.now) / i);
  return r.useMemo(() => (a ? { ...t, now: e } : t), [t, a]);
}

export { a as n, o as t };
