// One wash that waits, as one does it at the machine: what to set, then each piece with how to prepare and dry it.

import { type ReactNode, useState } from 'react';
import { dryText, isWorn, loadOf } from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';
import { canTreatStain, changed, type Wash, washes } from '../../../../shared/washing.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList, Reveal } from '../../lib/motion/moving.tsx';
import { useApp } from '../../lib/store.tsx';
import { useBusy } from '../../lib/use-busy.ts';
import { time } from '../../lib/words.ts';
import { LoadDeadline } from '../planning/LoadDeadline.tsx';
import { getStartIcon, getStartWord } from '../planning/load-words.ts';
import { type Due, startLoad } from './loads.ts';
import { linkToManual } from './manual-link.ts';
import { PieceButton, PieceLine } from './PieceLine.tsx';
import { StainSheet } from './StainSheet.tsx';
import { StartTimeField, useStartTime } from './StartTimeField.tsx';
import { useLaundryActions } from './use-laundry-actions.ts';
import { DryerFacts, Fact, MachineFacts, OtherFacts } from './WashFacts.tsx';
import { describeCare, describeDrying } from './wash-text.ts';

interface WarningProps {
  children: ReactNode;
  /** The pieces it is about. */
  names?: string;
  button?: ReactNode;
}

const Warning = ({ children, names, button }: WarningProps) => (
  <div className="flex items-center gap-3 border-t py-2.5 text-sm">
    <Icon name="warn" size={18} stroke="var(--warn)" />
    <p className="min-w-0 flex-1">
      {children}
      {names && <span className="block text-[13px] text-muted-foreground">{names}</span>}
    </p>
    {button}
  </div>
);

function CheckManual({ wash }: { wash: Wash }) {
  const { s: state } = useApp();
  if (!wash.check) {
    return null;
  }
  const page = wash.set?.programme.page;
  const manual = state.role === 'owner' ? linkToManual(state.machine, page) : undefined;
  const link = manual && (
    <Button variant="outline" href={manual} target="_blank" rel="noreferrer">
      {page ? `Page ${page}` : 'Manual'}
    </Button>
  );
  return <Warning button={link}>Check in the manual</Warning>;
}

const listNames = (items: Item[]) => items.map(item => item.name).join(', ');

function WashWarnings({
  wash,
  pieceCount,
  onLeaveOut,
}: {
  wash: Wash;
  /** How many go in. Leaving out all of them makes no sense. */
  pieceCount: number;
  onLeaveOut: (items: Item[]) => void;
}) {
  const renderLeaveOut = (items: Item[]) =>
    items.length < pieceCount && (
      <Button variant="outline" onClick={() => onLeaveOut(items)}>
        Leave out
      </Button>
    );
  return (
    <>
      {wash.none && <Warning>{wash.none}</Warning>}
      <CheckManual wash={wash} />
      {wash.dye.length > 0 && (
        <Warning names={listNames(wash.dye)} button={renderLeaveOut(wash.dye)}>
          Colours may run
        </Warning>
      )}
      {!!wash.cls && wash.blind.length > 0 && (
        <Warning names={listNames(wash.blind)} button={renderLeaveOut(wash.blind)}>
          No care label
        </Warning>
      )}
    </>
  );
}

/** Worn pieces that could go in with this load as it is. */
function listWornThatFit(load: Wash, worn: Item[], { machine, settings, now }: State) {
  if (!load.cls) {
    return [];
  }
  return worn.filter(
    item =>
      isWorn(item, now, settings) &&
      loadOf(item) === load.k &&
      washes([...load.items, item], machine, settings).length === 1,
  );
}

/** When all of it would be dry, if it went in at that time. */
function describeDryTime(wash: Wash, items: Item[], startedAt: number, state: State) {
  const washing = items.map(
    (item): Item => ({
      ...item,
      status: 'washing',
      washAt: startedAt,
      washMin: wash.set?.programme.minutes,
    }),
  );
  return dryText(washing, state.now, state.settings).replace(/^(All dry|Dry|Back) /, '');
}

/** The load without what the person leaves out. */
function useLoad(load: Wash) {
  const { s: state } = useApp();
  const [leftOut, setLeftOut] = useState<string[]>([]);
  const items = load.items.filter(item => !leftOut.includes(item.id));
  return {
    items,
    wash: leftOut.length ? changed(load, items, state.machine, state.settings) : load,
    isLeftOut: (item: Item) => leftOut.includes(item.id),
    leaveOut: (more: Item[]) => setLeftOut([...leftOut, ...more.map(item => item.id)]),
    putBack: (item: Item) => setLeftOut(leftOut.filter(id => id !== item.id)),
  };
}

interface LoadDetailsProps {
  load: Wash;
  /** Only where nothing above it says so already. */
  due?: Due;
  /** The whole pile of worn clothes. */
  worn: Item[];
  /** When the machine that runs now is done. */
  machineFreeAt?: number;
  onDone: () => void;
}

export function LoadDetails({ load, due, worn, machineFreeAt, onDone }: LoadDetailsProps) {
  const { s: state, act } = useApp();
  const { items, wash, isLeftOut, leaveOut, putBack } = useLoad(load);
  const startTime = useStartTime();
  const isWiped = load.k === 'wipe';
  const start = async () => {
    if (await startLoad(act, wash, startTime.countMinutesAgo())) {
      onDone();
    }
  };
  return (
    <div className="grid gap-4">
      {due && (
        <p>
          <LoadDeadline load={load} by={due.by} reason={due.for} />
        </p>
      )}
      <StartButton
        load={load}
        machineFreeAt={machineFreeAt}
        isEmpty={!items.length}
        onStart={start}
      />
      <div>
        <dl className="divide-y border-t">
          <MachineFacts wash={wash} />
          <DryerFacts wash={wash} />
          <OtherFacts wash={wash} />
          {!isWiped && items.length > 0 && (
            <Fact name={load.k === 'clean' ? 'Back' : 'Dry'} isSmall>
              {describeDryTime(wash, items, startTime.getStartedAt(), state)}
            </Fact>
          )}
          {!isWiped && <StartTimeField startTime={startTime} />}
        </dl>
        <WashWarnings wash={wash} pieceCount={items.length} onLeaveOut={leaveOut} />
        <MovingList aria-label="Pieces">
          {load.items.map(item => (
            <LoadPiece
              key={item.id}
              item={item}
              wash={wash}
              isLeftOut={isLeftOut(item)}
              onLeaveOut={() => leaveOut([item])}
              onPutBack={() => putBack(item)}
            />
          ))}
        </MovingList>
        <StainRow items={items.filter(canTreatStain)} />
        <WornThatFit items={listWornThatFit(load, worn, state)} />
      </div>
    </div>
  );
}

function StartButton({
  load,
  machineFreeAt,
  isEmpty,
  onStart,
}: {
  load: Wash;
  machineFreeAt?: number;
  isEmpty: boolean;
  onStart: () => Promise<void>;
}) {
  const [isBusy, run] = useBusy();
  const isForMachine = !!load.cls && !load.none && load.k !== 'hand';
  const isWaiting = isForMachine && machineFreeAt !== undefined;
  const word = getStartWord(load.k);
  const start = () => run(onStart);
  return (
    <div className="grid gap-2">
      {isWaiting && <p className="text-lg font-medium">Machine free {time(machineFreeAt)}</p>}
      <Button
        variant={isWaiting ? 'outline' : 'default'}
        className="h-12 text-base lg:h-11 lg:text-[15px]"
        aria-label={`${word}, ${load.name}`}
        disabled={isEmpty || isBusy}
        onClick={start}
      >
        <Icon name={getStartIcon(load.k)} size={18} />
        {word}
      </Button>
    </div>
  );
}

function LoadPiece({
  item,
  wash,
  isLeftOut,
  onLeaveOut,
  onPutBack,
}: {
  item: Item;
  wash: Wash;
  isLeftOut: boolean;
  onLeaveOut: () => void;
  onPutBack: () => void;
}) {
  const { takeOut } = useLaundryActions();
  if (isLeftOut) {
    return (
      <PieceLine item={item} note="Stays in the laundry" isFaded>
        <Button
          variant="ghost"
          className="font-normal"
          aria-label={`Remove ${item.name}`}
          onClick={() => takeOut([item])}
        >
          Remove
        </Button>
        <PieceButton icon="undo" label={`Put back ${item.name}`} onClick={onPutBack} />
      </PieceLine>
    );
  }
  return (
    <PieceLine item={item} note={describeCare(item, wash)} method={describeDrying(item, wash)}>
      <PieceButton icon="close" label={`Leave out ${item.name}`} onClick={onLeaveOut} />
    </PieceLine>
  );
}

function StainRow({ items }: { items: Item[] }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      {items.length > 0 && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex min-h-12 w-full press-row items-center justify-between gap-2 border-t text-left text-[15px]"
        >
          Stain
          <Icon name="plus" size={18} />
        </button>
      )}
      {isOpen && <StainSheet items={items} close={() => setIsOpen(false)} />}
    </>
  );
}

/** Always there, also without pieces, so that it stays open when the last one goes in and comes back. */
function WornThatFit({ items }: { items: Item[] }) {
  const { putInLaundry } = useLaundryActions();
  const [isOpen, setIsOpen] = useState(false);
  if (!items.length) {
    return null;
  }
  return (
    <div className="border-t">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-12 w-full press-row items-center gap-2 text-left text-[15px]"
      >
        Worn, fits in
        <span className="mr-auto text-muted-foreground">{items.length}</span>
        <Icon name={isOpen ? 'minus' : 'plus'} size={18} />
      </button>
      <Reveal>
        {isOpen && (
          <MovingList aria-label="Worn, fits in">
            {items.map(item => (
              <PieceLine key={item.id} item={item} note={item.colour}>
                <PieceButton
                  icon="plus"
                  label={`Add ${item.name}`}
                  onClick={() => putInLaundry([item], 'Added')}
                />
              </PieceLine>
            ))}
          </MovingList>
        )}
      </Reveal>
    </div>
  );
}
