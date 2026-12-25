import { ut as e } from './index-BPINVgin.js';

function t() {
  const { s: t, act: n } = e();
  const { body: r } = t.settings;
  return (e, t) => {
    const i = Object.entries({ ...r.refs, [e]: t });
    const a = Object.fromEntries(i.filter(([, e]) => e));
    return n(`PATCH`, `/api/settings`, { body: { ...r, refs: a } }, t ? `Saved` : `Removed`);
  };
}

export { t };
