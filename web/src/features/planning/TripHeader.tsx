import type { ReactNode } from 'react';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { openAssistant } from '../assistant/assistant-store.ts';
import { MENU_ROW } from './control-classes.ts';
import type { TripActions, TripView } from './use-trip.ts';

/** The menu has to be gone before the page is printed. */
const printPage = () => setTimeout(() => print(), 50);

function TripMenu({ view, actions }: { view: TripView; actions: TripActions }) {
  const { trip, isPlanned } = view;
  const canReset = isPlanned && !!trip.swaps && !trip.packed.length;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="shrink-0" aria-label="More" title="More">
          <Icon name="more" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canReset && (
          <DropdownMenuItem className={MENU_ROW} onSelect={actions.resetOutfits}>
            Reset outfits
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className={MENU_ROW} onSelect={actions.copyList}>
          Copy list
        </DropdownMenuItem>
        <DropdownMenuItem className={MENU_ROW} onSelect={printPage}>
          Print
        </DropdownMenuItem>
        <DropdownMenuItem className={MENU_ROW} variant="destructive" onSelect={actions.remove}>
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const BackToPlan = ({ className }: { className: string }) => (
  <Button asChild variant="ghost" size="icon" className={className}>
    <a href="#plan" aria-label="Plan" title="Plan">
      <Icon name="back" />
    </a>
  </Button>
);

export interface TripHeaderProps {
  view: TripView;
  actions: TripActions;
  isWide: boolean;
  /** The main button. On a phone it stands at the bottom instead. */
  nextStep: ReactNode;
}
export function TripHeader({ view, actions, isWide, nextStep }: TripHeaderProps) {
  const { trip, isDone } = view;
  const change = () => openAssistant({ about: trip.id });
  const menu = <TripMenu view={view} actions={actions} />;
  if (isWide) {
    return (
      <div className="flex min-h-11 items-center gap-2">
        <BackToPlan className="-ml-3" />
        <h1 className="mr-auto truncate text-lg font-medium">{trip.place}</h1>
        {!isDone && (
          <Button variant="outline" onClick={change}>
            <Icon name="edit" size={18} />
            Change
          </Button>
        )}
        {nextStep}
        {menu}
      </div>
    );
  }
  return (
    <TopBar isAlone>
      <BackToPlan className="-ml-3 shrink-0" />
      <h1 className="mr-auto truncate text-base font-medium">{trip.place}</h1>
      {!isDone && (
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0"
          aria-label="Change"
          title="Change"
          onClick={change}
        >
          <Icon name="edit" />
        </Button>
      )}
      {menu}
    </TopBar>
  );
}
