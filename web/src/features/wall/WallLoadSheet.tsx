// One load on the wall, in letters that can be read from beside the machine: what goes in, what to prepare, detergent, what to select, drying, ironing.

import { clsx } from 'clsx';
import { useState } from 'react';
import { dryText } from '../../../../shared/logic.ts';
import { type Item } from '../../../../shared/types.ts';
import { changed, settingOf, type Wash } from '../../../../shared/washing.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Checkbox } from '../../components/ui/checkbox.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { soon } from '../../lib/words.ts';
import type { Due } from '../laundry/loads.ts';
import { startLoad } from '../laundry/loads.ts';
import { MachineSettings } from '../laundry/MachineSettings.tsx';
import { SHEET_FOOTER, TICK_BOX } from '../planning/control-classes.ts';
import { LoadDeadline } from '../planning/LoadDeadline.tsx';
import { getStartIcon, getStartWord } from '../planning/load-words.ts';
import { isDueSoon } from '../planning/plan-words.ts';
import { AfterWash } from './AfterWash.tsx';
import { LoadPart, LoadStep, LoadWarning } from './LoadStep.tsx';

/** Which pieces of a load go in now. What is left out stays in the laundry, and the settings follow what is in. */
function useLoadChoice(load: Wash, due: Map<string, Due>, close: () => void) {
  const { s: state, act } = useApp();
  const [leftOutIds, setLeftOutIds] = useState<string[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const now = Date.now();
  const items = load.items.filter(item => !leftOutIds.includes(item.id));
  const wash = leftOutIds.length ? changed(load, items, state.machine, state.settings) : load;
  const [firstDue] = items
    .flatMap(item => due.get(item.id) ?? [])
    .sort((one, other) => one.by - other.by);
  // as if it started now
  const washing = items.map(
    (item): Item => ({
      ...item,
      status: 'washing',
      washAt: now,
      washMin: wash.set?.programme.minutes,
    }),
  );
  const start = async () => {
    setIsBusy(true);
    if (await startLoad(act, wash)) {
      close();
    } else {
      setIsBusy(false);
    }
  };
  return {
    now,
    items,
    wash,
    firstDue,
    readyText: dryText(washing, now, state.settings),
    isBusy,
    start,
    isIn: (item: Item) => !leftOutIds.includes(item.id),
    setIsIn: (item: Item, isIn: boolean) =>
      setLeftOutIds(isIn ? leftOutIds.filter(id => id !== item.id) : [...leftOutIds, item.id]),
    leaveOut: (some: Item[]) => setLeftOutIds([...leftOutIds, ...some.map(item => item.id)]),
  };
}
type LoadChoice = ReturnType<typeof useLoadChoice>;

const roundKilos = (kilos: number) => String(Math.round(kilos * 10) / 10);

/** "3.2 of 5 kg, too full". */
function describeWeight({ kg, set }: Wash) {
  const limit = set?.max;
  if (!limit) {
    return undefined;
  }
  const isTooFull = kg > limit + 0.01;
  return `${roundKilos(kg)} of ${roundKilos(limit)} kg${isTooFull ? ', too full' : ''}`;
}

interface PutInStepProps {
  load: Wash;
  due: Map<string, Due>;
  choice: LoadChoice;
}

/** The pieces, each with a tick, and which ones better stay out. */
function PutInStep({ load, due, choice }: PutInStepProps) {
  const { wash, items, now, isIn, setIsIn, leaveOut } = choice;
  const describe = (item: Item) => {
    if (wash.because?.id === item.id) {
      return `Max ${wash.temp}°`;
    }
    const deadline = due.get(item.id);
    return deadline ? `By ${soon(deadline.by)}` : item.colour;
  };
  const isUrgent = (item: Item) => {
    const deadline = due.get(item.id);
    return !!deadline && isDueSoon(deadline.by, now);
  };
  const renderLeaveOut = (some: Item[]) =>
    some.length < items.length && (
      <Button variant="outline" size="lg" onClick={() => leaveOut(some)}>
        Leave out
      </Button>
    );
  return (
    <LoadStep
      icon="basket"
      title={wash.k === 'clean' ? 'Drop off' : 'Put in'}
      note={items.length > 0 ? describeWeight(wash) : undefined}
    >
      <ul className="grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 md:grid-cols-3">
        {load.items.map(item => (
          <TickedGarment
            key={item.id}
            item={item}
            isIn={isIn(item)}
            onChange={value => setIsIn(item, value)}
            note={describe(item)}
            isUrgent={isUrgent(item)}
          />
        ))}
      </ul>
      {wash.dye.length > 0 && (
        <LoadWarning items={wash.dye} button={renderLeaveOut(wash.dye)}>
          Colours may run
        </LoadWarning>
      )}
      {!!wash.cls && wash.blind.length > 0 && (
        <LoadWarning items={wash.blind} button={renderLeaveOut(wash.blind)}>
          No care label
        </LoadWarning>
      )}
    </LoadStep>
  );
}

/** The tick lies on a photo, so it has the same colours in the dark. */
const TICK_ON_PHOTO =
  'absolute! top-1.5 left-1.5 border-neutral-500! bg-white! data-[state=checked]:border-neutral-900! data-[state=checked]:bg-neutral-900! data-[state=checked]:text-white!';

interface TickedGarmentProps {
  item: Item;
  isIn: boolean;
  onChange: (isIn: boolean) => void;
  note?: string;
  isUrgent: boolean;
}

/** A piece with a tick. Without it the piece stays in the laundry for another time. */
const TickedGarment = ({ item, isIn, onChange, note, isUrgent }: TickedGarmentProps) => (
  <li className="min-w-0">
    <label className="block cursor-pointer">
      <span className="relative block aspect-[4/5] bg-tile">
        <GarmentPicture
          item={item}
          width={240}
          alt=""
          isTile
          className={isIn ? undefined : 'opacity-40'}
        />
        <Checkbox
          className={`${TICK_BOX} ${TICK_ON_PHOTO}`}
          checked={isIn}
          onCheckedChange={value => onChange(!!value)}
        />
      </span>
      <span className="mt-1 block truncate text-base font-normal">{item.name}</span>
    </label>
    <span
      className={clsx(
        'block truncate text-sm',
        isUrgent ? 'text-destructive' : 'text-muted-foreground',
      )}
    >
      {isIn ? note : 'Stays'}
    </span>
  </li>
);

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
