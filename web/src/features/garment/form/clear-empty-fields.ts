import type { Item } from '../../../../../shared/types.ts';

/** Empty values leave the form as undefined. The server clears a field on null, so pass a change through this before sending it. */
export const clearEmptyFields = (change: Partial<Item>) =>
  Object.fromEntries(
    Object.entries(change).map(([field, value]) => [field, value === undefined ? null : value]),
  );
