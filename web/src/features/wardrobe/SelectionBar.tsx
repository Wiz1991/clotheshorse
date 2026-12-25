import { SIDE_COLUMN } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { DropdownMenuItem, MoreMenu } from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { keepForExit } from '../../lib/motion/keep-for-exit.ts';
import type { BulkAction } from './use-bulk-actions.ts';

const MoreActions = ({ actions, isDisabled }: { actions: BulkAction[]; isDisabled: boolean }) => (
  <MoreMenu disabled={isDisabled}>
    {actions.map(({ icon, label, isPossible, run }) => (
      <DropdownMenuItem
        key={label}
        disabled={!isPossible}
        isDestructive={icon === 'trash'}
        onClick={run}
      >
        <Icon name={icon} size={18} />
        {label}
      </DropdownMenuItem>
    ))}
  </MoreMenu>
);

interface SelectionBarProps {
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
  return (
    <div
      ref={isWide ? undefined : keepForExit}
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
