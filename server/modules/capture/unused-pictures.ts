// Pictures nobody uses any more are removed, but not while something can still bring them back.
import { DAY } from '../../../shared/time.ts';
import type { ItemPhotos } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { labelPages } from './draft-label.ts';

const MINUTE = 6e4;
/** Undo can still bring a draft back for ten minutes. */
const AFTER_UNDO = 12 * MINUTE;
const OLD = 7 * DAY;

/** Removes these pictures a while from now, those that are still unused by then. */
export function dropLater({ jobs }: Dresser, photos: ItemPhotos | undefined) {
  if (!photos) {
    return;
  }
  const { front, back, texture, cut, shop, more = [] } = photos;
  const ids = [front, back, texture, ...labelPages(photos), cut, shop, ...more].filter(id => !!id);
  if (ids.length) {
    jobs.add('media.drop', { ids }, { at: Date.now() + AFTER_UNDO });
  }
}

/** Gives how many were removed. */
async function dropUnused({ store, media }: Dresser, ids: string[]): Promise<number> {
  if (!ids.length) {
    return 0;
  }
  const used = store.mentions(['media.drop']);
  let removed = 0;
  for (const id of ids) {
    if (!used.includes(id)) {
      await media.remove(id);
      removed++;
    }
  }
  return removed;
}

export const tidyOldPictures = (r: Dresser, now = Date.now()) =>
  dropUnused(r, r.media.old(now - OLD));

export function unusedPictures(r: Dresser) {
  r.jobs.on(
    'media.drop',
    async ({ ids }: { ids: string[] }) => {
      await dropUnused(r, ids);
    },
    { lane: 'tidy' },
  );
  r.jobs.every(DAY, () => tidyOldPictures(r), 10 * MINUTE);
}
