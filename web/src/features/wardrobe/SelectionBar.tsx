import { useRef } from 'react';
import { SIDE_COLUMN } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { slideDown } from '../../lib/motion/leave.ts';
import { useLeaving } from '../../lib/motion/use-leaving.ts';
import type { BulkAction } from './use-bulk-actions.ts';

const MoreActions = ({ actions, isDisabled }: { actions: BulkAction[]; isDisabled: boolean }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="ghost" size="icon" aria-label="More" title="More" disabled={isDisabled}>
        <Icon name="more" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {actions.map(({ icon, label, isPossible, run }) => (
        <DropdownMenuItem
          key={label}
          disabled={!isPossible}
          variant={icon === 'trash' ? 'destructive' : 'default'}
          className="min-h-11 pointer-fine:min-h-9"
          onSelect={run}
        >
          <Icon name={icon} size={18} />
          {label}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

export interface SelectionBarProps {
  isWide: boolean;
  count: number;
  isAll: boolean;
  onAll: () => void;
  mainActions: BulkAction[];
  moreActions: BulkAction[];
}

/** What to do with the ticked pieces: the second column, or a bar at the bottom of a phone. */
export function SelectionBar({
  isWide,
  count,
  isAll,
  onAll,
  mainActions,
  moreActions,
}: SelectionBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  useLeaving(bar, (element, leaving) => (isWide ? null : slideDown(element, leaving)));
  return (
    <div
      ref={bar}
      id={isWide ? undefined : 'dock'}
      role="region"
      aria-label="Selected"
      className={
        isWide
          ? cn(SIDE_COLUMN, 'grid gap-3')
          : 'fixed inset-x-0 bottom-0 z-30 grid animate-sheet gap-1 border-t bg-background px-4 pt-1 pb-[calc(.75rem+env(safe-area-inset-bottom,0px))]'
      }
    >
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-base font-medium" aria-live="polite">
          {count} selected
        </h2>
        <Button variant="link" className="px-0" onClick={onAll}>
          {isAll && count ? 'None' : 'All'}
        </Button>
      </div>
      <div className="flex gap-2">
        {mainActions.map(({ icon, label, isPossible, run }, index) => (
          <Button
            key={label}
            variant={index ? 'outline' : 'default'}
            className="flex-1"
            disabled={!isPossible}
            onClick={run}
          >
            <Icon name={icon} size={18} />
            {label}
          </Button>
        ))}
        <MoreActions actions={moreActions} isDisabled={!count} />
      </div>
    </div>
  );
}
