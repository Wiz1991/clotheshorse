import { gi as t } from './index-BPINVgin.js';
import { r as e } from './rolldown-runtime-BLXQ4ufn.js';

var n = e(t(), 1);
function r(e, t) {
  const [r, i] = n.useState(!1);
  return {
    isBusy: r,
    run: async () => {
      i(!0), (await e()) ? t() : i(!1);
    },
  };
}

export { r as t };
