import { useState } from 'react';
import { TONES } from '../../../../shared/stylist.ts';
import type { Tone } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { getMediaUrl } from '../../lib/garment.ts';
import { answerComparison, ROUNDS, roundScores, startComparison } from './compare-colours.ts';
import { useLook } from './use-look.ts';

/** From here on there is enough to keep. */
const CAN_STOP_AFTER = 3;

/** Two colours at a time, right under the face. */
export function CompareColours({ photoId, close }: { photoId: string; close: () => void }) {
  const { look, save } = useLook();
  const [comparison, setComparison] = useState(() => startComparison(look.tones));
  const { pair, round, scores } = comparison;
  const answer = (winner?: Tone) => setComparison(answerComparison(comparison, winner));
  const keep = async () => {
    if (await save({ tones: roundScores(scores) })) {
      close();
    }
  };
  return (
    <Sheet title="Which looks better on you?" close={close} isWide>
      {round >= ROUNDS ? (
        <div className="flex justify-end">
          <Button onClick={keep}>Save</Button>
        </div>
      ) : (
        <>
          <div className="mx-auto grid w-full max-w-2xl grid-cols-2 gap-3">
            {pair.map(tone => (
              <ToneUnderFace
                key={tone}
                photoId={photoId}
                tone={tone}
                onChoose={() => answer(tone)}
              />
            ))}
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground tabular-nums">
              {round + 1} of {ROUNDS}
            </span>
            <span className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => answer()}>
                Same
              </Button>
              {round > CAN_STOP_AFTER && (
                <Button variant="outline" size="sm" onClick={keep}>
                  Save now
                </Button>
              )}
            </span>
          </div>
        </>
      )}
    </Sheet>
  );
}

interface ToneUnderFaceProps {
  photoId: string;
  tone: Tone;
  onChoose: () => void;
}

const ToneUnderFace = ({ photoId, tone, onChoose }: ToneUnderFaceProps) => (
  <button
    type="button"
    onClick={onChoose}
    aria-label={TONES[tone].name}
    className="grid gap-2 text-sm"
  >
    <span className="block overflow-hidden">
      <img
        src={getMediaUrl(photoId, 640)}
        alt=""
        className="block aspect-square w-full object-cover object-top"
        draggable={false}
      />
      <span className="block aspect-[2/1] w-full" style={{ background: TONES[tone].hex }} />
    </span>
    {TONES[tone].name}
  </button>
);
