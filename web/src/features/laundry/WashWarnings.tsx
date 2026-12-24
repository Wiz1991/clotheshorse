import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import type { Wash } from '../../../../shared/washing.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { manualPage } from '../../ui/WashBits.tsx';

interface WarningProps {
  children: ReactNode;
  /** The pieces it is about. */
  names?: string;
  button?: ReactNode;
}

const Warning = ({ children, names, button }: WarningProps) => (
  <div className="flex items-center gap-3 border-t py-2.5 text-sm">
    <Icon name="warn" size={18} stroke="var(--warn)" />
    <p className="min-w-0 flex-1">
      {children}
      {names && <span className="block text-[13px] text-muted-foreground">{names}</span>}
    </p>
    {button}
  </div>
);

function CheckManual({ wash }: { wash: Wash }) {
  const { s: state } = useApp();
  if (!wash.check) {
    return null;
  }
  const page = wash.set?.programme.page;
  const manual = state.role === 'owner' ? manualPage(state.machine, page) : undefined;
  const link = manual && (
    <Button asChild variant="outline">
      <a href={manual} target="_blank" rel="noreferrer">
        {page ? `Page ${page}` : 'Manual'}
      </a>
    </Button>
  );
  return <Warning button={link}>Check in the manual</Warning>;
}

const listNames = (items: Item[]) => items.map(item => item.name).join(', ');

export function WashWarnings({
  wash,
  pieceCount,
  onLeaveOut,
}: {
  wash: Wash;
  /** How many go in. Leaving out all of them makes no sense. */
  pieceCount: number;
  onLeaveOut: (items: Item[]) => void;
}) {
  const renderLeaveOut = (items: Item[]) =>
    items.length < pieceCount && (
      <Button variant="outline" onClick={() => onLeaveOut(items)}>
        Leave out
      </Button>
    );
  return (
    <>
      {wash.none && <Warning>{wash.none}</Warning>}
      <CheckManual wash={wash} />
      {wash.dye.length > 0 && (
        <Warning names={listNames(wash.dye)} button={renderLeaveOut(wash.dye)}>
          Colours may run
        </Warning>
      )}
      {!!wash.cls && wash.blind.length > 0 && (
        <Warning names={listNames(wash.blind)} button={renderLeaveOut(wash.blind)}>
          No care label
        </Warning>
      )}
    </>
  );
}
