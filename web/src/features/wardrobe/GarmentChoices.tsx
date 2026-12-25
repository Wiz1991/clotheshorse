// The parts the choosers of Today share: product boxes that are chosen with a tap.
import { type ReactNode, useContext } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { GarmentFlag } from '../../components/GarmentFlag.tsx';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Sheet, SheetInPlace } from '../../components/ui/Sheet.tsx';
import { cn } from '../../lib/cn.ts';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { TickMark } from './TickMark.tsx';

export const DIALOG_GRID = 'grid grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-4';

interface GarmentBoxProps {
  item: Item;
  /** Under the name. The default is the colour. */
  line?: string;
  isRed?: boolean;
  isOn?: boolean;
  /** One of several, so the ring for the tick is always there. */
  isTickable?: boolean;
  isDisabled?: boolean;
  /** Without it the box is only shown: not available now. */
  onPick?: () => void;
}

/** A piece to choose, with a tap. */
export function GarmentBox({
  item,
  line,
  isRed,
  isOn = false,
  isTickable,
  isDisabled,
  onPick,
}: GarmentBoxProps) {
  const content = (
    <>
      <span className="relative mb-2 grid aspect-[4/5] place-items-center overflow-hidden bg-tile">
        <GarmentPicture
          item={item}
          width={480}
          alt=""
          isTile
          className={onPick ? undefined : 'opacity-40'}
        />
        {!onPick && <GarmentFlag item={item} />}
        {onPick && (isTickable || isOn) && <TickMark isOn={isOn} />}
      </span>
      <span className="block truncate text-sm">{item.name}</span>
      <span
        className={cn(
          'block truncate text-[13px]',
          isRed ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {line || item.colour}
      </span>
    </>
  );
  return onPick ? (
    <button
      type="button"
      aria-pressed={isOn}
      disabled={isDisabled}
      title={item.name}
      onClick={onPick}
      className="block w-full self-start text-left disabled:opacity-40"
    >
      {content}
    </button>
  ) : (
    <div>{content}</div>
  );
}

interface PieceSheetProps {
  title: string;
  /** The one that is on. */
  current?: Item;
  ready: Item[];
  unavailable: Item[];
  describe: (item: Item) => string;
  describeUnavailable: (item: Item) => string;
  onPick: (item: Item) => void;
  /** Left out when it has to stay on. */
  onTakeOff?: () => void;
  /** What else can be done with the one that is on. */
  children?: ReactNode;
  close: () => void;
}

/** Another piece in the place of the one that is on: what can be put on, and apart from that what cannot be worn now. */
export function PieceSheet({
  title,
  current,
  ready,
  unavailable,
  describe,
  describeUnavailable,
  onPick,
  onTakeOff,
  children,
  close,
}: PieceSheetProps) {
  const { s: state } = useApp();
  // beside an outfit there is room for three, in a dialog for more
  const grid = useContext(SheetInPlace) ? 'grid grid-cols-3 gap-x-2 gap-y-4' : DIALOG_GRID;
  return (
    <Sheet title={title} close={close} isWide>
      {current && (
        <div className="flex flex-wrap gap-2 empty:hidden">
          {state.role !== 'tablet' && (
            <Button variant="outline" href={linkToGarment(current)}>
              Details
            </Button>
          )}
          {children}
          {onTakeOff && (
            <Button variant="outline" onClick={onTakeOff}>
              Take off
            </Button>
          )}
        </div>
      )}
      {!ready.length && !unavailable.length && <EmptyState title="Nothing here" drawing="empty" />}
      {ready.length > 0 && (
        <div className={grid}>
          {ready.map(item => (
            <GarmentBox
              key={item.id}
              item={item}
              isOn={item.id === current?.id}
              line={describe(item)}
              onPick={() => onPick(item)}
            />
          ))}
        </div>
      )}
      {unavailable.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-medium">Not available</h3>
          <div className={grid}>
            {unavailable.map(item => (
              <GarmentBox key={item.id} item={item} line={describeUnavailable(item)} />
            ))}
          </div>
        </section>
      )}
    </Sheet>
  );
}
