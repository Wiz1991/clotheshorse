import type { State } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { MAIN } from '../../lib/pose/index.ts';
import { useApp } from '../../lib/store.tsx';
import { BodyPhotos } from '../body/BodyPhotos.tsx';
import { LookReading } from '../fit-style/LookReading.tsx';

/** How many of the photos that count most are there. */
export const countPhotos = ({ bodyPhotos }: State) =>
  MAIN.filter(kind => bodyPhotos.some(photo => photo.kind === kind)).length;

export function PhotosStep({ onCamera }: { onCamera: (start: 'camera' | 'files') => void }) {
  const { s: state } = useApp();
  const hasPhotos = countPhotos(state) > 0;
  return (
    <>
      <BodyPhotos kinds={MAIN} className="grid-cols-3" />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={hasPhotos ? 'outline' : 'default'}
          onClick={() => onCamera('camera')}
        >
          {hasPhotos ? 'Retake' : 'Take photos'}
        </Button>
        <Button type="button" variant="outline" onClick={() => onCamera('files')}>
          Choose photos
        </Button>
      </div>
      {hasPhotos && (
        <div className="mt-3">
          <LookReading />
        </div>
      )}
    </>
  );
}
