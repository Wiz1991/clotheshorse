import type { QueuedGarment } from '../photo-queue/index.ts';

/** "1 photo", "3 photos" */
export function PhotoCount({ garment }: { garment?: QueuedGarment }) {
  const count = Object.keys(garment?.shots ?? {}).length;
  return (
    <>
      {count} {count === 1 ? 'photo' : 'photos'}
    </>
  );
}
