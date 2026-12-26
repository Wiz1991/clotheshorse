// A wash that runs, or dries: when it is ready, and what to do then.
import type { State } from '../../../../shared/types.ts';
import { stainOf } from '../../../../shared/washing.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../lib/motion/moving.tsx';
import { isInMachine } from './laundry-entries.ts';
import type { Run } from './loads.ts';
import { PieceButton, PieceLine } from './PieceLine.tsx';
import { describeRun } from './run-text.ts';
import { useLaundryActions } from './use-laundry-actions.ts';
import { DryerFacts, MachineFacts, OtherFacts } from './WashFacts.tsx';
import { describeCare, describeDrying } from './wash-text.ts';

interface RunDetailsProps {
  run: Run;
  /** With the time as it is now. */
  state: State;
  onEmptied: () => void;
  onDone: () => void;
}

export function RunDetails({ run, state, onEmptied, onDone }: RunDetailsProps) {
  const isWashing = run.k === 'washing';
  return (
    <div className="grid gap-4">
      <p className="text-[28px] leading-9 font-medium tabular-nums">{describeRun(run, state)}</p>
      <RunButtons run={run} onEmptied={onEmptied} onDone={onDone} />
      <div>
        <dl className="divide-y border-t">
          {isWashing && <MachineFacts wash={run.w} />}
          <DryerFacts wash={run.w} />
          {isWashing && <OtherFacts wash={run.w} />}
        </dl>
        <RunPieces run={run} />
      </div>
    </div>
  );
}

function RunButtons({ run, onEmptied, onDone }: Omit<RunDetailsProps, 'state'>) {
  const { putInLaundry, putAway, emptyMachine } = useLaundryActions();
  const isAtCleaner = run.w.k === 'clean';
  const canEmpty = !isAtCleaner && isInMachine(run);
  const empty = async () => {
    if (await emptyMachine(run.id)) {
      onEmptied();
    }
  };
  const finish = async () => {
    if (await putAway(run.items)) {
      onDone();
    }
  };
  const undo = async () => {
    if (await putInLaundry(run.items, 'In laundry')) {
      onDone();
    }
  };
  const finishWord = isAtCleaner ? 'Picked up' : 'Put away';
  const word = canEmpty ? 'Emptied' : finishWord;
  return (
    <div className="flex gap-2">
      <Button
        className="h-12 flex-1 text-base lg:h-11 lg:text-[15px]"
        aria-label={`${word}, ${run.name}`}
        onClick={canEmpty ? empty : finish}
      >
        <Icon name="ok" size={18} />
        {word}
      </Button>
      <Button
        variant="outline"
        className="h-12 lg:h-11"
        aria-label={`Back to laundry, ${run.name}`}
        onClick={undo}
      >
        <Icon name="undo" size={18} />
        Undo
      </Button>
    </div>
  );
}

function RunPieces({ run }: { run: Run }) {
  const { putAway } = useLaundryActions();
  const { w: wash, items } = run;
  const stained = items.filter(stainOf).map(item => item.id);
  // it is washed already: how hot no longer matters, and once it dries only a stain is left to look at
  const tips = run.k === 'washing' ? wash.tips : [{ text: 'Check the stain', ids: stained }];
  const prepared = { ...wash, tips, because: undefined };
  const canPutAwayOne = !isInMachine(run) && wash.k !== 'clean' && items.length > 1;
  return (
    <MovingList aria-label="Pieces">
      {items.map(item => (
        <PieceLine
          key={item.id}
          item={item}
          note={describeCare(item, prepared)}
          method={describeDrying(item, wash)}
        >
          {canPutAwayOne && (
            <PieceButton
              icon="ok"
              label={`Put away ${item.name}`}
              onClick={() => putAway([item])}
            />
          )}
        </PieceLine>
      ))}
    </MovingList>
  );
}
