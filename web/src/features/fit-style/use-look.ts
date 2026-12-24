import type { Look } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';

/** Null takes a part away. */
type LookChanges = { [Part in keyof Look]?: Look[Part] | null };

/** What is known about how the person looks, and a way to change parts of it. */
export function useLook() {
  const { s: state, act } = useApp();
  const save = (look: LookChanges, text = 'Saved') => act('PATCH', '/api/settings', { look }, text);
  return { look: state.settings.look, save };
}
