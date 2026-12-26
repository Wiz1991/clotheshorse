import type { Deal } from '../../../../shared/types.ts';

/** When it turned up. Older ones only know when they were last checked. */
export const getFoundAt = (deal: Deal) => deal.found ?? deal.checked;

export const sortNewestFirst = (deals: Deal[]) =>
  [...deals].sort((a, b) => getFoundAt(b) - getFoundAt(a));
