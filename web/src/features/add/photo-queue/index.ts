// Pictures on their way in. Lives outside React and in the browser's own storage, so nothing is lost by leaving the screen, losing the network or closing the app.
import './restore-queue.ts';

export { describeUnreadable } from './describe-problem.ts';
export { findOpenGarment, removeGarment, useQueue } from './garment-list.ts';
export {
  findFreeSlot,
  kindOf,
  listSlots,
  MOST_AT_ONCE,
  MOST_OF_A_KIND,
  numberOf,
  type QueuedGarment,
  type QueuedPhoto,
  SHOTS,
  type ShotKind,
  type ShotSlot,
} from './queue-types.ts';
export { dropListed, sendWaiting } from './send-photos.ts';
export {
  addMany,
  addMore,
  addShot,
  allowShot,
  countFinished,
  finishGarment,
  markNoLabel,
  removeShot,
  retryGarment,
} from './take-photos.ts';
