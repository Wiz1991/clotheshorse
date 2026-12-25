import type { ReactNode } from 'react';
import { HeaderAction, ScreenHeader } from '../../components/ScreenHeader.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { MoreMenu } from '../../components/ui/MoreMenu.tsx';
import { openAssistant } from '../assistant/assistant-store.ts';
import type { TripActions, TripView } from './use-trip.ts';

/** The menu has to be gone before the page is printed. */
const printPage = () => setTimeout(() => print(), 50);

function TripMenu({ view, actions }: { view: TripView; actions: TripActions }) {
  const { trip, isPlanned } = view;
  const canReset = isPlanned && !!trip.swaps && !trip.packed.length;
  return (
    <MoreMenu className="shrink-0">
      {canReset && (
        <DropdownMenuItem onSelect={actions.resetOutfits}>Reset outfits</DropdownMenuItem>
      )}
      <DropdownMenuItem onSelect={actions.copyList}>Copy list</DropdownMenuItem>
      <DropdownMenuItem onSelect={printPage}>Print</DropdownMenuItem>
      <DropdownMenuItem variant="destructive" onSelect={actions.remove}>
        Delete
      </DropdownMenuItem>
    </MoreMenu>
  );
}

interface TripHeaderProps {
  view: TripView;
  actions: TripActions;
  isWide: boolean;
  /** The main button. On a phone it stands at the bottom instead. */
  nextStep: ReactNode;
}
export const TripHeader = ({ view, actions, isWide, nextStep }: TripHeaderProps) => (
  <ScreenHeader isAlone>
    <IconButton icon="back" label="Plan" href="#plan" className="-ml-3 shrink-0" />
    <h1 className="mr-auto truncate text-base font-medium lg:text-lg">{view.trip.place}</h1>
    {!view.isDone && (
      <HeaderAction
        icon="edit"
        label="Change"
        onClick={() => openAssistant({ about: view.trip.id })}
      />
    )}
    {isWide && nextStep}
    <TripMenu view={view} actions={actions} />
  </ScreenHeader>
);
