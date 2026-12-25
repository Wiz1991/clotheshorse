// The second column: what was tapped in the list beside it. Without room for two columns the same thing is a sheet over the page.
import { type ReactNode, useEffect, useRef } from 'react';
import { useAssistant } from '../features/assistant/assistant-store.ts';
import { useWide } from '../lib/wide.ts';
import { Button } from './ui/button.tsx';
import { Icon } from './ui/Icon.tsx';
import { Sheet, SheetInPlace } from './ui/Sheet.tsx';

/** For what holds the list and the panel. */
export const TWO_COLUMNS =
  'grid grid-cols-[minmax(0,1fr)_380px] grid-rows-[auto_1fr] items-start gap-x-10';
/** Beside the list, in sight while it scrolls. */
export const SIDE_COLUMN =
  'sticky top-16 col-start-2 row-start-1 row-span-2 -my-1 max-h-[calc(100dvh-4rem)] -mr-3 overflow-y-auto py-1 pr-3 [scrollbar-width:none]';

/** The assistant took the second column: what stood there closes instead of jumping over the page. */
function usePushedOut(isWide: boolean, close: () => void) {
  const { takesRoom: isTalking } = useAssistant();
  const wasTalking = useRef(isTalking);
  const isPushedOut = !isWide && isTalking && !wasTalking.current;
  useEffect(() => {
    wasTalking.current = isTalking;
    if (isPushedOut) {
      close();
    }
  }, [isTalking]);
  return isPushedOut;
}

export interface SidePanelProps {
  title: string;
  /** Stands beside the title. */
  link?: ReactNode;
  /** What it was opened from. */
  back?: { name: string; go: () => void };
  close: () => void;
  children: ReactNode;
  heading?: 'h1' | 'h2';
}

export function SidePanel({
  title,
  link,
  back,
  close,
  children,
  heading: Heading = 'h2',
}: SidePanelProps) {
  const isWide = useWide();
  const isPushedOut = usePushedOut(isWide, close);
  if (isPushedOut) {
    return null;
  }
  const wayBack = back && (
    <Button
      variant="ghost"
      className="-ml-3 justify-self-start font-normal text-muted-foreground"
      onClick={back.go}
    >
      <Icon name="back" size={18} />
      {back.name}
    </Button>
  );
  if (!isWide) {
    return (
      <Sheet title={title} close={close}>
        {wayBack}
        {children}
      </Sheet>
    );
  }
  return (
    <section aria-label={title} className="grid gap-4">
      {wayBack}
      <div className="flex min-h-11 items-center justify-between gap-3">
        <Heading className="truncate text-base font-medium">{title}</Heading>
        {link}
      </div>
      <SheetInPlace value={true}>{children}</SheetInPlace>
    </section>
  );
}
