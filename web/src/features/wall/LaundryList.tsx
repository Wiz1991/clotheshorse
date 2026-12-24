import { clsx } from 'clsx';
import { type ReactNode, useState } from 'react';
import { dryText } from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';
import { dryOf, settingText } from '../../../../shared/washing.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { soon } from '../../lib/words.ts';
import { type Load, type Run, startLoad } from '../laundry/loads.ts';
import { useLaundryActions } from '../laundry/use-laundry-actions.ts';
import { getStartIcon, getStartWord } from '../planning/load-words.ts';
import { AfterWash } from './AfterWash.tsx';
import { LaundryPictures } from './LaundryPictures.tsx';
import { SettingLines } from './SettingLines.tsx';
import type { Wall } from './use-wall.ts';
import { describeReadyTime, useWallLaundry } from './use-wall-laundry.ts';
import { WallLoadSheet } from './WallLoadSheet.tsx';
import { MUTED } from './wall-classes.ts';

const ROW_BUTTON =
  'max-sm:px-3 sm:h-20 sm:px-6 sm:text-base sm:pointer-fine:h-20 [&_svg]:size-5! w-36 shrink-0 text-base sm:w-44 sm:text-2xl!';
const LINE = 'block text-base sm:text-[22px] sm:leading-[30px]';
const LARGE_TEXT = 'text-2xl font-medium sm:text-3xl';

/** Every load and every run, in the place of the outfit. The name opens all the steps. */
export function LaundryList({ wall }: { wall: Wall }) {
  const { state, suggestion } = wall;
  const { runs, due, loads } = useWallLaundry(state, suggestion);
  const [openId, setOpenId] = useState<string | null>(null);
  const load = loads.find(({ w: wash }) => wash.id === openId)?.w;
  const run = runs.find(({ id }) => id === openId);
  const close = () => setOpenId(null);
  return (
    <ul className="min-h-0 flex-1 divide-y overflow-y-auto border-t [scrollbar-width:thin]">
      {runs.map(entry => (
        <RunRow key={entry.id} run={entry} state={state} onOpen={() => setOpenId(entry.id)} />
      ))}
      {loads.map(entry => (
        <LoadRow key={entry.w.id} load={entry} onOpen={() => setOpenId(entry.w.id)} />
      ))}
      {!loads.length && !runs.length && <li className="py-4 text-2xl font-medium">All clean</li>}
      {load && <WallLoadSheet key={load.id} load={load} due={due} close={close} />}
      {run && (
        <Sheet key={run.id} title={run.name} close={close} isWide>
          <p className="-mt-4 text-base text-muted-foreground">
            {dryText(run.items, state.now, state.settings)}
          </p>
          <AfterWash wash={run.w} />
        </Sheet>
      )}
    </ul>
  );
}

interface LaundryRowProps {
  name: ReactNode;
  /** For a screen reader. Without it the text of the row is read. */
  label?: string;
  items: Item[];
  onOpen: () => void;
  action: ReactNode;
  children: ReactNode;
}

const LaundryRow = ({ name, label, items, onOpen, action, children }: LaundryRowProps) => (
  <li className="flex items-center gap-4 py-3.5 max-sm:flex-wrap">
    <button
      type="button"
      className="min-w-0 flex-1 text-left max-sm:basis-full"
      aria-label={label}
      onClick={onOpen}
    >
      <span className={clsx('flex items-center gap-1 text-base sm:text-xl', MUTED)}>
        {name}
        <Icon name="next" size={18} />
      </span>
      {children}
    </button>
    <LaundryPictures items={items} className="h-22 w-18" />
    {action}
  </li>
);

function describeStep(run: Run, state: State) {
  if (run.full) {
    return 'Finished';
  }
  if (run.k !== 'washing') {
    return 'Drying';
  }
  return run.w.k === 'clean' ? 'At the cleaner' : `Ready ${describeReadyTime(run, state)}`;
}

function RunRow({ run, state, onOpen }: { run: Run; state: State; onOpen: () => void }) {
  const { emptyMachine, putAway } = useLaundryActions();
  const action = run.full ? (
    <Button
      className={ROW_BUTTON}
      aria-label={`Emptied, ${run.name}`}
      onClick={() => emptyMachine(run.id)}
    >
      <Icon name="ok" />
      Emptied
    </Button>
  ) : (
    <Button
      variant="outline"
      className={ROW_BUTTON}
      aria-label={`Clean, ${run.name}`}
      onClick={() => putAway(run.items)}
    >
      <Icon name="clean" />
      Clean
    </Button>
  );
  return (
    <LaundryRow name={run.name} items={run.items} onOpen={onOpen} action={action}>
      <span className={clsx('block', LARGE_TEXT)}>{describeStep(run, state)}</span>
      <span className={LINE}>{dryText(run.items, state.now, state.settings)}</span>
    </LaundryRow>
  );
}

function LoadRow({ load: { w: wash, due }, onOpen }: { load: Load; onOpen: () => void }) {
  const { act } = useApp();
  const word = getStartWord(wash.k);
  return (
    <LaundryRow
      name={
        <>
          {wash.name}
          {due && ` by ${soon(due.by)}`}
        </>
      }
      label={`${wash.name}, ${[settingText(wash), ...dryOf(wash)].join(', ')}`}
      items={wash.items}
      onOpen={onOpen}
      action={
        <Button
          variant="outline"
          className={ROW_BUTTON}
          aria-label={`${word}, ${wash.name}`}
          onClick={() => startLoad(act, wash)}
        >
          <Icon name={getStartIcon(wash.k)} />
          {word}
        </Button>
      }
    >
      <span className={LINE}>
        <SettingLines wash={wash} firstClassName={LARGE_TEXT} />
      </span>
    </LaundryRow>
  );
}
