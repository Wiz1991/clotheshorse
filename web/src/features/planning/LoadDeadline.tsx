import { washOn } from '../../../../shared/logic.ts';
import type { Wash } from '../../../../shared/washing.ts';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { date, soon } from '../../lib/words.ts';
import { isDueSoon } from './plan-words.ts';

export interface LoadDeadlineProps {
  load: Pick<Wash, 'k'>;
  by?: number;
  /** The plan or trip that needs it. */
  reason?: string;
  isBig?: boolean;
}

/** "Wash tomorrow", "Wash Thu 24 Dec". */
const nameWashDay = (day: string) => `Wash ${/^To/.test(day) ? day.toLowerCase() : day}`;

/** By when a load has to start, or the wash day for it: "By Thu 16:00", "Wash tomorrow". Red when it is time. */
export function LoadDeadline({ load, by, reason, isBig }: LoadDeadlineProps) {
  const { s: state } = useApp();
  const now = Date.now();
  if (by === undefined || by === Infinity) {
    return null;
  }
  const isWashed = load.k !== 'clean' && load.k !== 'wipe';
  const washDay = isWashed ? washOn(by, now, state.settings.washDays) : undefined;
  const isEarlierDay = washDay !== undefined && date(washDay) !== date(by);
  const isUrgent = isDueSoon(by, now) || (washDay !== undefined && washDay <= now);
  return (
    <span
      className={cn(
        'line-clamp-2',
        isBig ? 'text-base' : 'text-[13px]',
        isUrgent ? 'text-destructive' : 'text-muted-foreground',
      )}
    >
      {isEarlierDay ? nameWashDay(date(washDay)) : `By ${soon(by)}`}
      {reason && ` for ${reason}`}
    </span>
  );
}
