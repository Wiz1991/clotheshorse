import { type ReactNode, useState } from 'react';
import { shapeOf } from '../../../../shared/stylist.ts';
import { type Look, type State } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import type { Kind } from '../../lib/pose/index.ts';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';
import { usePhotoServices } from '../you/use-photo-services.ts';
import { BUILDS, EYE_COLOURS, HAIR_COLOURS, nameColour, SKIN_COLOURS } from './look-colours.ts';
import { useLook } from './use-look.ts';

interface KnownPart {
  label: string;
  /** Missing while it is not known. */
  words?: string;
  hex?: string;
}

function describeHair({ bald, hair }: Look): KnownPart {
  if (bald) {
    return { label: 'Hair', words: 'None' };
  }
  return { label: 'Hair', words: hair && nameColour(hair, HAIR_COLOURS), hex: hair };
}

function listKnownParts(settings: State['settings']): KnownPart[] {
  const { look } = settings;
  const { skin, eyes } = look;
  const { build } = shapeOf(settings);
  const parts: KnownPart[] = [
    { label: 'Skin', words: skin && nameColour(skin, SKIN_COLOURS), hex: skin },
    describeHair(look),
    { label: 'Eyes', words: eyes && nameColour(eyes, EYE_COLOURS), hex: eyes },
    { label: 'Build', words: BUILDS.find(([kind]) => kind === build)?.[1] },
  ];
  return parts.filter(({ words }) => words);
}

/** Skin, hair, eyes and build, as far as they are known. */
function LookFound() {
  const { s: state } = useApp();
  const parts = listKnownParts(state.settings);
  if (!parts.length) {
    return null;
  }
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm" aria-label="What is known">
      {parts.map(({ label, words, hex }) => (
        <div key={label} className={hex ? 'relative pl-11' : undefined}>
          <dt className="text-[13px] text-muted-foreground">{label}</dt>
          <dd>
            {hex && (
              <span
                className="absolute top-1/2 left-0 size-8 -translate-y-1/2 rounded-full border border-foreground/15"
                style={{ background: hex }}
              />
            )}
            {words}
          </dd>
        </div>
      ))}
    </dl>
  );
}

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
