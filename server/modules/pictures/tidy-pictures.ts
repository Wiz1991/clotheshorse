// Upkeep: deleted pictures really go once they can no longer be brought back by undo, and work that lost its job is not left spinning.
import type { TryOn } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { forget } from './try-ons.ts';

const MINUTE = 6e4;
/** Undo lasts ten minutes. */
const UNDO = 10 * MINUTE;
/** A job that is really under way is in the queue long before this. */
const LOST_AFTER = 2 * MINUTE;

export async function tidyPictures(r: Dresser, now = Date.now()) {
  const queued = new Set(
    r.jobs
      .open('flatlay', 'tryon')
      .map(({ kind, payload }) => `${kind}:${payload.itemId ?? payload.id}`),
  );
  tidyFlatLays(r, queued, now);
  tidyTryOns(r, queued, now);
  await removeUnused(r, now);
}

function tidyFlatLays({ store, jobs }: Dresser, queued: Set<string>, now: number) {
  const unkept = new Set(store.unkept().map(item => item.id));
  for (const { id, itemId, state, created } of store.all('flatlay')) {
    const isOrphan = !unkept.has(itemId) && !store.get('item', itemId);
    const key = 'flatlay:' + itemId;
    if (isOrphan && created < now - UNDO) {
      store.change(() => store.del('flatlay', id));
    } else if (state === 'working' && created < now - LOST_AFTER && !queued.has(key)) {
      jobs.add('flatlay', { itemId }, { key });
    }
  }
}

function tidyTryOns(r: Dresser, queued: Set<string>, now: number) {
  for (const { id, state, created } of r.store.all('tryon')) {
    const key = 'tryon:' + id;
    if (state === 'working' && created < now - LOST_AFTER && !queued.has(key)) {
      r.jobs.add('tryon', { id }, { key });
    }
  }
  for (const tryOn of r.store.all('tryon')) {
    if (tryOn.state !== 'working' && isFindGone(r, tryOn, now)) {
      forget(r, tryOn);
    }
  }
}

/** The picture of a discarded find goes once undo has run out; the find itself and its shop picture stay. */
function isFindGone({ store }: Dresser, { deal, created }: TryOn, now: number) {
  if (!deal) {
    return false;
  }
  const outOfUndo = now - UNDO - MINUTE;
  const find = store.get('deal', deal);
  if (!find) {
    return created < outOfUndo;
  }
  return find.state === 'hidden' && (find.discarded ?? 0) < outOfUndo;
}

async function removeUnused({ store, media }: Dresser, now: number) {
  const old = media.old(now - UNDO, ['flat', 'tryon', 'body', 'raw']);
  if (!old.length) {
    return;
  }
  const used = store.mentions([], now);
  for (const picture of old) {
    if (!used.includes(picture)) {
      await media.remove(picture);
    }
  }
}
