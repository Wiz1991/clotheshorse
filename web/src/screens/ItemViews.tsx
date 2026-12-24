// A shim for ItemFlatlay.tsx: this moved to features/garment/garment-views.ts.
import type { Item } from '../../../shared/types.ts';
import { listViews } from '../features/garment/garment-views.ts';

export const viewsOf = (item: Item) => listViews(item).map(view => ({ ...view, k: view.kind }));
