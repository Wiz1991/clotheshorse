import { clsx } from 'clsx';
import type { ReactNode } from 'react';
import type { Item, State } from '../../../../shared/types.ts';
import { tumbleText } from '../../../../shared/washing.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { soon } from '../../lib/words.ts';
import { type Load, type Run, startLoad } from '../laundry/loads.ts';
import { useLaundryActions } from '../laundry/use-laundry-actions.ts';
import { getStartIcon, getStartWord, keepTimesTogether } from '../planning/load-words.ts';
import { LaundryPictures } from './LaundryPictures.tsx';
import { SettingLines } from './SettingLines.tsx';
import type { Wall } from './use-wall.ts';
import { describeReadyTime, useWallLaundry } from './use-wall-laundry.ts';
import { MUTED, SINGLE_BUTTON } from './wall-classes.ts';

const LARGE_TEXT = 'text-2xl font-medium sm:text-4xl sm:leading-[42px]';
const chooseRow = (isBeside: boolean) =>
  isBeside ? 'grid gap-3.5' : 'flex items-center gap-x-5 gap-y-3 max-sm:flex-wrap';
const chooseButton = (isBeside: boolean) =>
  clsx(SINGLE_BUTTON, isBeside ? 'w-full' : 'ml-auto shrink-0');

/** One wash, always in sight, below a line that opens all of them. */
export function LaundryBlock({ wall, isBeside }: { wall: Wall; isBeside: boolean }) {
  const { state, suggestion } = wall;
  const { runs, loads } = useWallLaundry(state, suggestion);
  const count = loads.reduce((sum, load) => sum + load.w.items.length, 0);
  return (
    <section aria-label="Laundry" className="shrink-0">
      <button
        type="button"
        aria-expanded={wall.open?.kind === 'laundry'}
        onClick={() => wall.toggle('laundry')}
        className="flex h-14 w-full items-center justify-between border-t text-lg sm:h-16 sm:text-2xl"
      >
        <span>
          Laundry
          {count > 0 && <span className={MUTED}> {count}</span>}
        </span>
        <Icon name="next" size={26} />
      </button>
      <CurrentWash runs={runs} next={loads[0]} state={state} isBeside={isBeside} />
    </section>
  );
}

interface CurrentWashProps {
  runs: Run[];
  next?: Load;
  state: State;
  isBeside: boolean;
}

/** A machine that waits to be emptied, then one that runs, then the load that is needed soonest. */
function CurrentWash({ runs, next, state, isBeside }: CurrentWashProps) {
  const { act } = useApp();
  const { putInLaundry } = useLaundryActions();
  const run = runs.find(({ full }) => full) ?? runs.find(({ k: step }) => step === 'washing');
  if (run?.full) {
    return <FinishedRun run={run} isBeside={isBeside} />;
  }
  if (run) {
    const isAtCleaner = run.w.k === 'clean';
    return (
      <WashRow
        isBeside={isBeside}
        title={
          <>
            {run.name}, {isAtCleaner ? 'at the cleaner' : 'ready'}
          </>
        }
        items={run.items}
        action={{
          icon: 'undo',
          word: 'Undo',
          onClick: () => putInLaundry(run.items, 'In laundry'),
        }}
      >
        <span
          className={clsx(
            'block font-medium tabular-nums',
            isAtCleaner ? LARGE_TEXT : 'text-5xl sm:text-7xl sm:leading-20',
          )}
        >
          {describeReadyTime(run, state)}
        </span>
      </WashRow>
    );
  }
  if (next) {
    const wash = next.w;
    const word = getStartWord(wash.k);
    return (
      <WashRow
        isBeside={isBeside}
        title={
          <>
            {wash.name}
            {next.due && ` by ${soon(next.due.by)}`}
          </>
        }
        items={wash.items}
        action={{
          icon: getStartIcon(wash.k),
          word,
          label: `${word}, ${wash.name}`,
          onClick: () => startLoad(act, wash),
        }}
      >
        <SettingLines wash={wash} firstClassName={LARGE_TEXT} />
      </WashRow>
    );
  }
  return <p className={clsx(LARGE_TEXT, 'pt-2 pb-5')}>All clean</p>;
}

interface WashRowProps {
  isBeside: boolean;
  title: ReactNode;
  items: Item[];
  action: { icon: IconName; word: string; label?: string; onClick: () => void };
  children: ReactNode;
}

const WashRow = ({ isBeside, title, items, action, children }: WashRowProps) => (
  <div className={chooseRow(isBeside)}>
    <p
      className={clsx(
        'min-w-0 text-lg leading-snug sm:text-[26px] sm:leading-[34px]',
        !isBeside && 'flex-1 max-sm:basis-full',
      )}
    >
      <span className={clsx('text-base sm:text-[22px] sm:leading-[30px]', MUTED)}>{title}</span>
      {children}
    </p>
    <LaundryPictures items={items} className="h-28 w-[102px]" />
    <Button
      variant="outline"
      className={chooseButton(isBeside)}
      aria-label={action.label}
      onClick={action.onClick}
    >
      <Icon name={action.icon} />
      {action.word}
    </Button>
  </div>
);

/** What to do with everything that is in the machine, which is done. */
function FinishedRun({ run, isBeside }: { run: Run; isBeside: boolean }) {
  const { emptyMachine } = useLaundryActions();
  const { tumble, hang, flat } = run.w;
  return (
    <div className={clsx('rounded-md bg-foreground p-4 text-background', chooseRow(isBeside))}>
      <p className={clsx(LARGE_TEXT, !isBeside && 'flex-1')}>{run.name} finished</p>
      {tumble.map((turn, index) => (
        <DryingGroup key={index} title={tumbleText(turn)} items={turn.items} />
      ))}
      {hang.length > 0 && <DryingGroup title="Hang" items={hang} />}
      {flat.length > 0 && <DryingGroup title="Lay flat" items={flat} />}
      <Button
        variant="secondary"
        className={clsx(
          chooseButton(isBeside),
          'bg-background text-foreground hover:bg-background/90',
        )}
        onClick={() => emptyMachine(run.id)}
      >
        <Icon name="ok" />
        Emptied
      </Button>
    </div>
  );
}

const DryingGroup = ({ title, items }: { title: string; items: Item[] }) => (
  <div className="min-w-0 text-base sm:text-[22px] sm:leading-7">
    <p className="mb-1.5">{keepTimesTogether(title)}</p>
    <LaundryPictures items={items} className="h-[88px] w-[72px]" />
  </div>
);
