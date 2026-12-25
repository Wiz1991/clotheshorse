import { useState } from 'react';
import { chosenStudioPhoto, isStudioPhoto, type StudioPose } from '../../../../shared/studio.ts';
import type { State } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';
import { findLatestPhoto } from './body-photos.ts';

/** What has to be there first, in words for the person. */
function findMissing({ bodyPhotos }: State): string {
  const hasFront = !!findLatestPhoto(bodyPhotos, 'front');
  const hasFace = !!findLatestPhoto(bodyPhotos, 'face');
  if (!hasFront) {
    return hasFace ? 'Add a front photo first' : 'Add a front and a face photo first';
  }
  return hasFace ? '' : 'Add a face photo first';
}

/** The studio photo that is used, the ones to choose from, and what can be done with them. */
export function useStudioPhoto() {
  const { s: state, act } = useApp();
  const [pose, setPose] = useState<StudioPose>('relaxed');
  const [isBusy, setIsBusy] = useState(false);
  const chosen = chosenStudioPhoto(state.bodyPhotos);
  const orders = state.tryons
    .filter(isStudioPhoto)
    .sort((one, other) => other.created - one.created);
  const latest = orders[0];

  const run = async (deed: () => Promise<unknown>) => {
    setIsBusy(true);
    await deed();
    setIsBusy(false);
  };
  return {
    chosen,
    /** Not the one in use: that one is shown by itself. */
    choices: orders.filter(({ state: at, media }) => at === 'ready' && media !== chosen?.id),
    working: orders.find(order => order.state === 'working'),
    /** Only while it is the last thing that happened. */
    error: latest?.state === 'failed' ? (latest.error ?? 'No picture this time') : '',
    missing: findMissing(state),
    isBusy,
    pose,
    setPose,
    make: () => run(() => act('POST', '/api/body/studio', { pose })),
    choose: (id: string) =>
      run(() => act('POST', `/api/body/studio/${id}/choose`, {}, 'Used for try-ons')),
    discard: (id: string) => run(() => act('DELETE', `/api/tryon/${id}`, undefined, 'Deleted')),
    remove: () => run(() => act('DELETE', `/api/body/photos/${chosen?.id}`, undefined, 'Deleted')),
  };
}
