// Measuring colours by tapping them in the photo of the face, for when the reading is off or there is no AI service.
import type { MouseEvent } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { getMediaUrl } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';
import { type FacePart, type Spot, type Spots, useColourPoints } from './use-colour-points.ts';

const PARTS: { part: FacePart; name: string }[] = [
  { part: 'skin', name: 'Skin' },
  { part: 'hair', name: 'Hair' },
  { part: 'eyes', name: 'Eye' },
  { part: 'white', name: 'White' },
];
const INSTRUCTIONS: Record<FacePart, string> = {
  skin: 'Tap your cheek',
  hair: 'Tap your hair',
  eyes: 'Tap the coloured ring of one eye',
  white: 'Tap something white, if there is any',
};

export function ColourPoints({ photoId, close }: { photoId: string; close: () => void }) {
  const { s: state } = useApp();
  const points = useColourPoints(photoId, close);
  const { spots, part, setPart, measured, isBusy, measure, mark, save } = points;
  const instruction = INSTRUCTIONS[part];
  const findColour = (name: FacePart) => {
    if (name === 'white') {
      return spots.white ? '#fff' : undefined;
    }
    return measured[name];
  };
  return (
    <Sheet title="Colours from photo" close={close} isWide>
      <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_240px]">
        <FacePhoto photoId={photoId} instruction={instruction} spots={spots} onTap={mark} />
        <div className="grid gap-5">
          <p className="text-sm">{instruction}</p>
          <ul className="divide-y border-y">
            {PARTS.map(({ part: name, name: text }) => (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={part === name}
                  onClick={() => setPart(name)}
                  className="flex h-11 w-full items-center gap-3 text-sm text-muted-foreground aria-pressed:text-foreground"
                >
                  <span
                    className="size-6 rounded-full border border-foreground/15"
                    style={{ background: findColour(name) }}
                  />
                  {text}
                  {spots[name] && <Icon name="ok" size={16} />}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={!measured.skin || isBusy} onClick={save}>
              Save
            </Button>
            {canDo(state, 'read') && (
              <Button variant="outline" size="sm" disabled={isBusy} onClick={() => measure()}>
                Find for me
              </Button>
            )}
            {isBusy && <Spinner />}
          </div>
        </div>
      </div>
    </Sheet>
  );
}

const keepInside = (share: number) => Math.min(1, Math.max(0, share));

function findSpot({ currentTarget, clientX, clientY }: MouseEvent<HTMLButtonElement>): Spot {
  const box = currentTarget.getBoundingClientRect();
  return [
    keepInside((clientX - box.left) / box.width),
    keepInside((clientY - box.top) / box.height),
  ];
}

interface FacePhotoProps {
  photoId: string;
  instruction: string;
  spots: Spots;
  onTap: (spot: Spot) => void;
}

/** The photo with a ring around each point that was tapped. */
const FacePhoto = ({ photoId, instruction, spots, onTap }: FacePhotoProps) => (
  <button
    type="button"
    onClick={event => onTap(findSpot(event))}
    className="relative block w-full max-w-md cursor-crosshair justify-self-center"
    aria-label={instruction}
  >
    <img src={getMediaUrl(photoId, 960)} alt="" className="block w-full" draggable={false} />
    {PARTS.map(({ part, name }) => {
      const spot = spots[part];
      return (
        spot && (
          <span
            key={part}
            className="pointer-events-none absolute size-5 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]"
            style={{ left: `${spot[0] * 100}%`, top: `${spot[1] * 100}%` }}
            title={name}
          />
        )
      );
    })}
  </button>
);
