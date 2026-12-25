// The parts the choosers of Today share: product boxes that are chosen with a tap.
import { type ReactNode, useContext } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { GarmentFlag } from '../../components/GarmentFlag.tsx';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SheetInPlace } from '../../components/ui/Sheet.tsx';
import { cn } from '../../lib/cn.ts';
import { linkToGarment } from '../../lib/garment.ts';

export const DIALOG_GRID = 'grid grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-4';

interface GarmentChoiceProps {
  item: Item;
  line: string;
  isOn?: boolean;
  /** Without it the box is only shown: not available now. */
  onPick?: () => void;
}

export function GarmentChoice({ item, line, isOn = false, onPick }: GarmentChoiceProps) {
  const content = (
    <>
      <span className="relative mb-2 grid aspect-[4/5] place-items-center overflow-hidden bg-tile">
        <GarmentPicture
          item={item}
          width={480}
          alt=""
          className={cn(
            'size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0',
            !onPick && 'opacity-40',
          )}
        />
        {!onPick && <GarmentFlag item={item} />}
        {onPick && isOn && (
          <span className="absolute top-2 left-2 grid size-7 place-items-center rounded-full bg-neutral-900 text-white">
            <Icon name="ok" size={16} />
          </span>
        )}
      </span>
      <span className="block truncate text-sm">{item.name}</span>
      <span className="block truncate text-[13px] text-muted-foreground">{line}</span>
    </>
  );
  if (!onPick) {
    return <div>{content}</div>;
  }
  return (
    <button type="button" aria-pressed={isOn} onClick={onPick} className="block w-full text-left">
      {content}
    </button>
  );
}

export interface GarmentChoicesProps {
  ready: Item[];
  unavailable: Item[];
  /** The one that is on. */
  currentId?: string;
  describe: (item: Item) => string;
  describeUnavailable: (item: Item) => string;
  onPick: (item: Item) => void;
}

/** What can be put on, and apart from that what cannot be worn now. */
export function GarmentChoices({
  ready,
  unavailable,
  currentId,
  describe,
  describeUnavailable,
  onPick,
}: GarmentChoicesProps) {
  // beside an outfit there is room for three, in a dialog for more
  const isInPlace = useContext(SheetInPlace);
  const grid = isInPlace ? 'grid grid-cols-3 gap-x-2 gap-y-4' : DIALOG_GRID;
  if (!ready.length && !unavailable.length) {
    return <EmptyState title="Nothing here" drawing="empty" />;
  }
  return (
    <>
      {ready.length > 0 && (
        <div className={grid}>
          {ready.map(item => (
            <GarmentChoice
              key={item.id}
              item={item}
              isOn={item.id === currentId}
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
              <GarmentChoice key={item.id} item={item} line={describeUnavailable(item)} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/** What else there is to do with the piece that is on: its page, the laundry, and without it. */
export const CurrentPieceActions = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap gap-2 empty:hidden">{children}</div>
);

export const DetailsButton = ({ item }: { item: Item }) => (
  <Button asChild variant="outline">
    <a href={linkToGarment(item)}>Details</a>
  </Button>
);
