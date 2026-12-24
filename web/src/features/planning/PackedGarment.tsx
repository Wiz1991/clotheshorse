import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Checkbox } from '../../components/ui/checkbox.tsx';
import { cn } from '../../lib/cn.ts';
import { TICK_BOX } from './control-classes.ts';
import type { Note } from './outfit-note.ts';

export interface PackedGarmentProps {
  item: Item;
  note: Note;
  isPacked: boolean;
  /** Left out when there is nothing to tick any more. */
  onTick?: (isTicked: boolean) => void;
}

/** One piece of the list, ticked once it is in the suitcase. */
export function PackedGarment({ item, note, isPacked, onTick }: PackedGarmentProps) {
  const isDealtWith = !!onTick && isPacked;
  return (
    <li>
      <label
        className={cn(
          'flex min-h-14 items-center gap-3 py-1 text-sm font-normal',
          onTick && 'cursor-pointer',
        )}
      >
        {onTick && (
          <Checkbox
            className={TICK_BOX}
            aria-label={item.name}
            checked={isPacked}
            onCheckedChange={isTicked => onTick(!!isTicked)}
          />
        )}
        <span
          className={cn(
            'block h-[46px] w-[38px] shrink-0 bg-tile p-0.5',
            isDealtWith && 'opacity-40',
          )}
        >
          <GarmentPicture
            item={item}
            width={160}
            alt=""
            className="size-full object-contain [&.photo]:object-cover"
          />
        </span>
        <span className={cn('min-w-0 flex-1 truncate', isDealtWith && 'text-muted-foreground')}>
          {item.name}
        </span>
        <span
          className={cn(
            'shrink-0 text-[13px]',
            note.isUrgent ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {note.text}
        </span>
      </label>
    </li>
  );
}
