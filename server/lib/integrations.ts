import type { Integration } from '../../shared/types.ts';
import type { Dresser } from '../context.ts';
/** Record whether an outside service works, so Settings can show it. Only writes when something changed. */
export function mark(
  r: Dresser,
  id: Integration['id'],
  state: Integration['state'],
  detail?: string,
) {
  const o = r.store.get('integration', id);
  if (o && o.state === state && o.detail === detail && Date.now() - (o.checked ?? 0) < 36e5) {
    return;
  }
  r.store.change(() => r.store.put('integration', { id, state, detail, checked: Date.now() }));
}
