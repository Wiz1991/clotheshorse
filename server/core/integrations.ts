import type { Integration } from '../../shared/types.ts';
import type { Dresser } from './context.ts';

const HOUR = 36e5;

/** Record whether an outside service works, so Settings can show it. Only writes when something changed. */
export function mark(
  { store }: Dresser,
  id: Integration['id'],
  state: Integration['state'],
  detail?: string,
) {
  const known = store.get('integration', id);
  const isSame = known?.state === state && known.detail === detail;
  if (isSame && Date.now() - (known.checked ?? 0) < HOUR) {
    return;
  }
  store.change(() => store.put('integration', { id, state, detail, checked: Date.now() }));
}
