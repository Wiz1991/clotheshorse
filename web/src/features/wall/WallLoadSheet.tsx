// One load on the wall, in letters that can be read from beside the machine: what goes in, what to prepare, detergent, what to select, drying, ironing.
import { settingOf, type Wash } from '../../../../shared/washing.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import type { Due } from '../laundry/loads.ts';
import { MachineSettings } from '../laundry/MachineSettings.tsx';
import { SHEET_FOOTER } from '../planning/control-classes.ts';
import { LoadDeadline } from '../planning/LoadDeadline.tsx';
import { getStartIcon, getStartWord } from '../planning/load-words.ts';
import { AfterWash } from './AfterWash.tsx';
import { LoadPart, LoadStep, LoadWarning } from './LoadStep.tsx';
import { PutInStep } from './PutInStep.tsx';
import { type LoadChoice, useLoadChoice } from './use-load-choice.ts';

interface WallLoadSheetProps {
  load: Wash;
  due: Map<string, Due>;
  close: () => void;
}

export function WallLoadSheet({ load, due, close }: WallLoadSheetProps) {
  const choice = useLoadChoice(load, due, close);
  const { wash, items, firstDue } = choice;
  return (
    <Sheet title={load.name} close={close} isWide>
      {firstDue && (
        <p className="-mt-4">
          <LoadDeadline load={wash} by={firstDue.by} reason={firstDue.for} isBig />
        </p>
      )}
      <div className="grid content-start gap-5 md:grid-cols-2 md:gap-x-10">
        <div className="grid content-start gap-5">
          <PutInStep load={load} due={due} choice={choice} />
          {items.length > 0 && <PrepareStep choice={choice} />}
          <DetergentStep wash={wash} />
        </div>
        <div className="grid content-start gap-5">
          {wash.k !== 'clean' && <SelectStep wash={wash} />}
          <AfterWash wash={wash} />
        </div>
      </div>
      <StartBar choice={choice} />
    </Sheet>
  );
}

/** What to do with single pieces before they go in. */
function PrepareStep({ choice: { wash, items } }: { choice: LoadChoice }) {
  const tips = wash.tips.filter(tip => tip.ids);
  if (!tips.length) {
    return null;
  }
  return (
    <LoadStep icon="hand" title="Prepare">
      {tips.map(tip => (
        <LoadPart
          key={tip.text}
          title={tip.text}
          items={items.filter(item => tip.ids?.includes(item.id))}
        />
      ))}
    </LoadStep>
  );
}

function DetergentStep({ wash }: { wash: Wash }) {
  const { s: state } = useApp();
  if (!wash.detergent) {
    return null;
  }
  const drawer = wash.set && state.machine?.drawer.main;
  const options = wash.tips.filter(tip => !tip.ids).map(tip => tip.text);
  return (
    <LoadStep icon="soap" title="Detergent" note={drawer && `Drawer ${drawer}`}>
      <p className="text-lg">
        {[wash.detergent, ...options].map(line => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>
    </LoadStep>
  );
}

function SelectStep({ wash }: { wash: Wash }) {
  const alternative = wash.also ?? wash.both;
  return (
    <LoadStep icon="washing" title="Select">
      <MachineSettings load={wash} isBig />
      {wash.none && <LoadWarning>{wash.none}</LoadWarning>}
      {alternative && (
        <p className="text-base text-muted-foreground">Or {settingOf(alternative).join(', ')}</p>
      )}
      {wash.check && <LoadWarning>Check in the manual</LoadWarning>}
    </LoadStep>
  );
}

const StartBar = ({
  choice: { wash, items, readyText, isBusy, start },
}: {
  choice: LoadChoice;
}) => (
  <div className={`${SHEET_FOOTER} flex-wrap`}>
    <p className="min-w-20 flex-1 text-base text-muted-foreground">
      {items.length > 0 && wash.k !== 'wipe' && readyText}
    </p>
    <Button
      size="lg"
      className="h-14! px-6 text-base"
      disabled={!items.length || isBusy}
      onClick={start}
    >
      <Icon name={getStartIcon(wash.k)} />
      {getStartWord(wash.k)}
    </Button>
  </div>
);
