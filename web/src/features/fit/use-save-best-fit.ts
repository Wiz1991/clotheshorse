import type { RefSlot } from '../../lib/fitcheck/index.ts';
import { useApp } from '../../lib/store.tsx';

/** Says for one part of the body which piece fits best, or, without an id, that none does. */
export function useSaveBestFit() {
  const { s: state, act } = useApp();
  const { body } = state.settings;
  return (kind: RefSlot, id?: string) => {
    const all = Object.entries({ ...body.refs, [kind]: id });
    const refs = Object.fromEntries(all.filter(([, pieceId]) => pieceId));
    return act('PATCH', '/api/settings', { body: { ...body, refs } }, id ? 'Saved' : 'Removed');
  };
}
