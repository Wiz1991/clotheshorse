// What is still on its way: pictures being sent, garments being read, and pictures that need a decision first.
import type { Draft } from '../../../../shared/types.ts';
import { allowShot, listSlots, type QueuedGarment, useQueue } from './photo-queue/index.ts';
import { needsDecision } from './photos/shot-words.ts';

export const findProblemShot = (garment: QueuedGarment) =>
  listSlots(garment).find(slot => needsDecision(garment.shots[slot]));

export const getFirstPicture = (garment: QueuedGarment) =>
  listSlots(garment)
    .map(slot => garment.shots[slot]?.url)
    .find(Boolean);

export type Progress = ReturnType<typeof useProgress>;

export function useProgress(drafts: Draft[]) {
  const queue = useQueue();
  const finished = queue.filter(garment => garment.closed && !garment.draft);
  const isHeld = (garment: QueuedGarment) => garment.stuck || findProblemShot(garment);
  const isListed = (id: string) => drafts.some(draft => draft.id === id);
  return {
    /** Waits for the person. */
    held: finished.filter(isHeld),
    /** Being checked or uploaded. */
    going: finished.filter(garment => !isHeld(garment)),
    /** Being read by the server. */
    reading: drafts.filter(draft => draft.state === 'working'),
    /** Sent, and not in the list of the server yet. */
    justSent: queue.filter(({ draft }) => draft && !isListed(draft)),
    /** The one being photographed. */
    open: queue.find(garment => !garment.closed && Object.keys(garment.shots).length),
  };
}

/** Held only for what the check said, so "Use anyway" is enough. */
export const listAllowable = (held: QueuedGarment[]) =>
  held.filter(garment => {
    const kind = findProblemShot(garment);
    return !garment.stuck && kind && garment.shots[kind]?.state === 'ask';
  });

export function allowAll(held: QueuedGarment[]) {
  for (const garment of listAllowable(held)) {
    allowShot(garment.id, findProblemShot(garment)!);
  }
}
