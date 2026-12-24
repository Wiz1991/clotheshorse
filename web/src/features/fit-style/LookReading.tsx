import { type ReactNode, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import type { Kind } from '../../lib/pose/index.ts';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';
import { usePhotoServices } from '../you/use-photo-services.ts';
import { LookFound } from './LookFound.tsx';
import { useLook } from './use-look.ts';

export const LOOK_PHOTOS: Kind[] = ['face', 'front'];

/** What is found in the photos there are, and which of them are sent for it. */
function describeReading(hasFace: boolean, hasFront: boolean) {
  if (hasFace && hasFront) {
    return {
      parts: 'skin, hair, eyes and build',
      sent: 'Your selfie and full-length photo go',
    };
  }
  return hasFace
    ? { parts: 'skin, hair and eyes', sent: 'Your selfie goes' }
    : { parts: 'build', sent: 'Your full-length photo goes' };
}

function useReadPhotos() {
  const { act } = useApp();
  const [isReading, setIsReading] = useState(false);
  const [problem, setProblem] = useState('');
  const read = async () => {
    setIsReading(true);
    setProblem('');
    const answer = await act<{ problem?: string }>('POST', '/api/style/read', undefined, 'Read');
    setProblem(answer?.data?.problem ?? '');
    setIsReading(false);
  };
  return { isReading, problem, read };
}

/** What was found, the button that reads the photos, and who gets them. */
export function LookReading() {
  const { s: state } = useApp();
  const { look } = useLook();
  const { isReading, problem, read } = useReadPhotos();
  const hasPhoto = (kind: Kind) => state.bodyPhotos.some(photo => photo.kind === kind);
  const hasFace = hasPhoto('face');
  const hasFront = hasPhoto('front');
  const hasReader = canDo(state, 'read');
  const canRead = hasReader && (hasFace || hasFront);
  const service = usePhotoServices(canRead)?.read;
  const isKnown = !!(look.skin || look.eyes || look.build);
  const { parts, sent } = describeReading(hasFace, hasFront);
  return (
    <div className="grid gap-3">
      <LookFound />
      {problem && (
        <p className="text-sm text-destructive" role="alert">
          {problem}
        </p>
      )}
      {canRead && isReading && <Spinner label="Reading your photos" />}
      {canRead && !isReading && (
        <div className="grid justify-items-start gap-2">
          <Button
            variant={isKnown ? 'outline' : 'default'}
            size={isKnown ? 'sm' : 'default'}
            disabled={!service}
            onClick={read}
          >
            {isKnown ? 'Read again' : 'Read my photos'}
          </Button>
          {service && (
            <Hint>
              Finds your {parts}. {sent} to {service} for this.
            </Hint>
          )}
        </div>
      )}
      {hasReader && !hasFace && !look.skin && <Hint>Add a selfie to find your colours</Hint>}
      {hasReader && hasFace && !hasFront && !look.build && (
        <Hint>Add a full-length photo to find your build</Hint>
      )}
    </div>
  );
}

const Hint = ({ children }: { children: ReactNode }) => (
  <p className="text-[13px] text-muted-foreground">{children}</p>
);
