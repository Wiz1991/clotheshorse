import { useEffect, useState } from 'react';
import {
  addMore,
  addShot,
  allowShot,
  findFreeSlot,
  finishGarment,
  kindOf,
  listSlots,
  markNoLabel,
  type QueuedGarment,
  removeShot,
  type ShotKind,
  type ShotSlot,
} from '../photo-queue/index.ts';
import { needsDecision } from './shot-words.ts';
import type { TakeFiles } from './use-arrivals.tsx';

/** The back is optional, so nobody is asked for it. */
const ASKED_FOR: ShotKind[] = ['front', 'texture', 'label'];

/** Which photo is asked for now: the one that was tapped, one with a problem, or the next in line. */
export function useOneShot(garment: QueuedGarment | undefined, take: TakeFiles) {
  const [selected, setSelected] = useState<ShotSlot | null>(null);
  useEffect(() => setSelected(null), [garment?.id]);
  const shots = garment?.shots ?? {};
  const taken = garment ? listSlots(garment) : [];
  const unfinished = taken.find(
    slot => needsDecision(shots[slot]) || shots[slot]?.state === 'checking',
  );
  const next = ASKED_FOR.find(kind => !shots[kind] && !(kind === 'label' && garment?.noLabel));
  const slot = selected ?? unfinished ?? next ?? 'front';
  const kind = kindOf(slot);
  /** A label often has more parts, so that is offered before going on. */
  const canTakeMoreLabel = !!shots.label && !!findFreeSlot(garment, 'label');

  /** Runs a change to the garment, and then goes on with the photo that is needed next. */
  const changeAndGoOn = (change: (garmentId: string) => void) => () => {
    if (garment) {
      change(garment.id);
    }
    setSelected(null);
  };
  return {
    slot,
    kind,
    photo: shots[slot],
    canTakeMoreLabel,
    canTakeMore: !!shots[slot] && !!findFreeSlot(garment, kind),
    isDone: !next && !unfinished && !selected,
    /** One was tapped, so it is not the one that was asked for. */
    hasSelected: !!selected,
    select: setSelected,
    shoot: (files: File[]) => {
      setSelected(null);
      if (files.length > 1) {
        take(files, kind);
      } else {
        addShot(slot, files[0]);
      }
    },
    /** Beside the ones of this kind that are there. */
    shootMore: (more: ShotKind, files: File[]) => {
      setSelected(null);
      addMore(more, files);
    },
    shootNextGarment: (files: File[]) => {
      changeAndGoOn(finishGarment)();
      if (files.length > 1) {
        take(files);
      } else {
        addShot('front', files[0]);
      }
    },
    remove: changeAndGoOn(id => removeShot(id, slot)),
    allow: changeAndGoOn(id => allowShot(id, slot)),
    skipLabel: changeAndGoOn(markNoLabel),
  };
}
