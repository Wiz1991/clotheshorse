import { useState } from 'react';
import { TONES } from '../../../../shared/stylist.ts';
import type { Tone } from '../../../../shared/types.ts';
import { type Look } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { getMediaUrl } from '../../lib/garment.ts';
import { useLook } from './use-look.ts';

// Which colours suit somebody, from choosing between two of them, over and over.

type Scores = NonNullable<Look['tones']>;

/** The colours next to a face, so mostly those of tops. */
const COLOURS: Tone[] = [
  'navy',
  'black',
  'white',
  'cream',
  'grey',
  'charcoal',
  'sky',
  'olive',
  'green',
  'burgundy',
  'orange',
  'beige',
  'brown',
  'teal',
];
const ROUNDS = 14;
/** The most one answer can move a score. */
const LARGEST_STEP = 0.7;

interface Comparison {
  /** From -1 to 1. */
  scores: Scores;
  timesSeen: Map<Tone, number>;
  round: number;
  pair: [Tone, Tone];
}

/** Another order in each round, so that the same colours do not always come first. */
const getOrder = (tone: Tone, round: number) =>
  (COLOURS.indexOf(tone) * 5 + round * 3) % COLOURS.length;

/** Two colours that say the most next: seen least so far, and closest to each other in the score. */
function choosePair({ scores, timesSeen, round }: Omit<Comparison, 'pair'>): [Tone, Tone] {
  const countSeen = (tone: Tone) => timesSeen.get(tone) ?? 0;
  const [first] = [...COLOURS].sort(
    (one, other) =>
      countSeen(one) - countSeen(other) || getOrder(one, round) - getOrder(other, round),
  );
  const getDistance = (tone: Tone) => Math.abs((scores[tone] ?? 0) - (scores[first] ?? 0));
  const [second] = COLOURS.filter(tone => tone !== first).sort(
    (one, other) => countSeen(one) - countSeen(other) || getDistance(one) - getDistance(other),
  );
  return round % 2 ? [first, second] : [second, first];
}

const withPair = (comparison: Omit<Comparison, 'pair'>): Comparison => ({
  ...comparison,
  pair: choosePair(comparison),
});

const startComparison = (saved: Scores = {}) =>
  withPair({ scores: { ...saved }, timesSeen: new Map(), round: 0 });

/** The less expected the answer, the more it moves the two scores. */
function scoreAnswer(scores: Scores, winner: Tone, loser: Tone): Scores {
  const winnerScore = scores[winner] ?? 0;
  const loserScore = scores[loser] ?? 0;
  const step = LARGEST_STEP / (1 + Math.exp(3 * (winnerScore - loserScore)));
  return {
    ...scores,
    [winner]: Math.min(1, winnerScore + step),
    [loser]: Math.max(-1, loserScore - step),
  };
}

/** The next round. Without a winner the two were the same. */
function answerComparison(comparison: Comparison, winner?: Tone): Comparison {
  const { scores, pair, round } = comparison;
  const timesSeen = new Map(comparison.timesSeen);
  for (const tone of pair) {
    timesSeen.set(tone, (timesSeen.get(tone) ?? 0) + 1);
  }
  const loser = pair[0] === winner ? pair[1] : pair[0];
  return withPair({
    scores: winner ? scoreAnswer(scores, winner, loser) : scores,
    timesSeen,
    round: round + 1,
  });
}

const roundScores = (scores: Scores): Scores =>
  Object.fromEntries(
    Object.entries(scores).map(([tone, score]) => [tone, Math.round(score * 100) / 100]),
  );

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
