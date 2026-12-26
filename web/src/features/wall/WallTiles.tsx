import { clsx } from 'clsx';
import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { MUTED } from './wall-classes.ts';

const ONE_ROW = ['', 'col-span-6', 'col-span-3', 'col-span-2'];

function chooseSpan(count: number, index: number) {
  if (count < 4) {
    return ONE_ROW[count];
  }
  const isHalf = count === 4 || (count === 5 && index > 2);
  return isHalf ? 'col-span-3' : 'col-span-2';
}

/** Two rows from four pieces up: two and two, three and two. A phone always has two beside each other. */
export const getTileSpan = (count: number, index: number) =>
  `max-sm:col-span-3! ${chooseSpan(count, index)}`;

interface WallTilesProps {
  isFit: boolean;
  /** A long list to choose from, which scrolls. */
  isLong?: boolean;
  children: ReactNode;
}

/** On a tablet the pictures share the height there is. */
export const WallTiles = ({ isFit, isLong, children }: WallTilesProps) => (
  <div
    className={clsx(
      'grid grid-cols-6 gap-x-2 gap-y-3',
      isFit && [
        'min-h-0 flex-1',
        isLong
          ? 'auto-rows-[minmax(14rem,1fr)] overflow-y-auto [scrollbar-width:thin]'
          : 'auto-rows-[minmax(0,1fr)]',
      ],
    )}
  >
    {children}
  </div>
);

export interface GarmentTileProps {
  item: Item;
  /** Its columns, see `getTileSpan`. */
  span: string;
  isFit: boolean;
  isFaded?: boolean;
  isPressed?: boolean;
  note?: string;
  label?: string;
  onTap?: () => void;
  /** Under the name, part of the button. */
  footer?: ReactNode;
  /** Under the button. */
  children?: ReactNode;
}

const COLUMN = 'flex min-h-0 min-w-0 flex-col text-left';

/** A picture that takes the room it gets, over a name that can be read from the door. No link: a wet finger must not leave the wall. */
export function GarmentTile({
  span,
  isFit,
  isPressed,
  label,
  onTap,
  children,
  ...face
}: GarmentTileProps) {
  const className = clsx(COLUMN, isFit && 'flex-1');
  const body = <TileFace isFit={isFit} {...face} />;
  return (
    <div className={clsx(COLUMN, span)}>
      {onTap ? (
        <button
          type="button"
          className={className}
          aria-label={label}
          aria-pressed={isPressed}
          onClick={onTap}
        >
          {body}
        </button>
      ) : (
        <div className={className}>{body}</div>
      )}
      {children}
    </div>
  );
}

type TileFaceProps = Pick<GarmentTileProps, 'item' | 'isFit' | 'isFaded' | 'note' | 'footer'>;

const TileFace = ({ item, isFit, isFaded, note, footer }: TileFaceProps) => (
  <>
    <span
      className={clsx('relative block w-full bg-tile', isFit ? 'min-h-0 flex-1' : 'aspect-[4/5]')}
    >
      <GarmentPicture
        item={item}
        width={isFit ? 900 : 480}
        alt=""
        isEager
        className={clsx(
          'absolute inset-0 size-full object-contain p-2.5 transition-opacity [&.photo]:object-contain!',
          isFaded && 'opacity-40',
        )}
      />
    </span>
    <span className="block w-full shrink-0 truncate pt-1.5 text-sm sm:text-xl sm:leading-[26px]">
      {item.name}
      {note && <span className={MUTED}> {note}</span>}
    </span>
    {footer}
  </>
);

const MOST_AT_ONCE = 6;

interface GarmentChoicesProps {
  items: Item[];
  isFit: boolean;
  describe: (item: Item) => string;
  onPick: (item: Item) => void;
}

/** Pieces of which one can be put on. */
export function GarmentChoices({ items, isFit, describe, onPick }: GarmentChoicesProps) {
  const count = Math.min(items.length, MOST_AT_ONCE);
  return (
    <WallTiles isFit={isFit} isLong={items.length > MOST_AT_ONCE}>
      {items.map((item, index) => (
        <GarmentTile
          key={item.id}
          item={item}
          isFit={isFit}
          span={getTileSpan(count, index)}
          note={describe(item)}
          label={`Wear ${item.name}`}
          onTap={() => onPick(item)}
        />
      ))}
    </WallTiles>
  );
}
