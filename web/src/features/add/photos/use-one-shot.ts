import { useEffect, useState } from 'react';
import {
  addShot,
  allowShot,
  finishGarment,
  markNoLabel,
  type QueuedGarment,
  removeShot,
  SHOTS,
  type ShotKind,
} from '../photo-queue/index.ts';
import { needsDecision } from './shot-words.ts';
import type { TakeFiles } from './use-arrivals.tsx';

/** The back is optional, so nobody is asked for it. */
const ASKED_FOR: ShotKind[] = ['front', 'texture', 'label'];

/** Which photo is asked for now: the one that was tapped, one with a problem, or the next in line. */
export function useOneShot(garment: QueuedGarment | undefined, take: TakeFiles) {
  const [selected, setSelected] = useState<ShotKind | null>(null);
  useEffect(() => setSelected(null), [garment?.id]);
  const shots = garment?.shots ?? {};
  const unfinished = SHOTS.find(
    kind => needsDecision(shots[kind]) || shots[kind]?.state === 'checking',
  );
  const next = ASKED_FOR.find(kind => !shots[kind] && !(kind === 'label' && garment?.noLabel));
  const kind = selected ?? unfinished ?? next ?? 'front';

  /** Runs a change to the garment, and then goes on with the photo that is needed next. */
  const changeAndGoOn = (change: (garmentId: string) => void) => () => {
    if (garment) {
      change(garment.id);
    }
    setSelected(null);
  };
  return {
    kind,
    photo: shots[kind],
    isDone: !next && !unfinished && !selected,
    /** One was tapped, so it is not the one that was asked for. */
    hasSelected: !!selected,
    select: setSelected,
    shoot: (files: File[]) => {
      setSelected(null);
      if (files.length > 1) {
        take(files, kind);
      } else {
        addShot(kind, files[0]);
      }
    },
    shootNextGarment: (files: File[]) => {
      changeAndGoOn(finishGarment)();
      if (files.length > 1) {
        take(files);
      } else {
        addShot('front', files[0]);
      }
    },
    remove: changeAndGoOn(id => removeShot(id, kind)),
    allow: changeAndGoOn(id => allowShot(id, kind)),
    skipLabel: changeAndGoOn(markNoLabel),
  };
}
