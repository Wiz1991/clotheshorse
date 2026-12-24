import { clsx } from 'clsx';
import type { ReactNode } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import type { Wall } from './use-wall.ts';
import { MAIN_BUTTON } from './wall-classes.ts';

interface ActionProps {
  icon: IconName;
  isOutline?: boolean;
  className?: string;
  onClick: () => void;
  children: ReactNode;
}

const Action = ({ icon, isOutline, className, onClick, children }: ActionProps) => (
  <Button
    variant={isOutline ? 'outline' : 'default'}
    className={clsx(MAIN_BUTTON, className)}
    onClick={onClick}
  >
    <Icon name={icon} />
    {children}
  </Button>
);

/** The main buttons. On a phone they stay at the bottom while the clothes scroll. */
export function WallActions({ wall, isFit }: { wall: Wall; isFit: boolean }) {
  const { view, setOpen } = wall;
  const { mode, suggested, needsWash } = view;
  const { current, toPutAway } = view.outings;
  return (
    <div
      className={clsx(
        'flex shrink-0 items-center gap-2 bg-background empty:hidden',
        !isFit && 'sticky bottom-0 py-2 pb-[max(.5rem,env(safe-area-inset-bottom,0px))]',
      )}
    >
      {toPutAway && !suggested && (
        <Action
          icon="ok"
          isOutline
          onClick={() => setOpen({ kind: 'coming-home', outingId: toPutAway.id })}
        >
          Put away
        </Action>
      )}
      {mode === 'wearing' && (
        <Action icon="close" isOutline className="sm:flex-none sm:px-5!" onClick={wall.stopWearing}>
          Not wearing this
        </Action>
      )}
      {current && (mode === 'wearing' || mode === 'home') && (
        <Action icon="house" onClick={() => setOpen({ kind: 'coming-home', outingId: current.id })}>
          Back home
        </Action>
      )}
      {suggested && (
        <Action icon="refresh" isOutline onClick={wall.showAnother}>
          Different outfit
        </Action>
      )}
      {suggested && (
        <Action icon="ok" isOutline={needsWash} onClick={wall.wear}>
          Wear this
        </Action>
      )}
      {needsWash && (
        <Action icon="basket" onClick={() => setOpen({ kind: 'laundry' })}>
          Laundry
        </Action>
      )}
      {mode === 'home' && !current && view.items.length > 0 && (
        <Action icon="plus" isOutline onClick={() => setOpen({ kind: 'home-piece' })}>
          Add
        </Action>
      )}
    </div>
  );
}
