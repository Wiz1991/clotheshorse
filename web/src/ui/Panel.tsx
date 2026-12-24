// The second column: what was tapped in the list beside it. Without room for two columns the same thing is a sheet over the page.
import { useEffect, useRef, type ReactNode } from 'react';
import { useWide } from '../lib/wide.ts';
import { useTalk } from './chat/store.ts';
import { Icon, InPlace, Sheet } from './kit.tsx';
import { Button } from './shadcn/button.tsx';

export const COLUMNS = 'grid grid-cols-[minmax(0,1fr)_380px] grid-rows-[auto_1fr] items-start gap-x-10';
/** Beside the list, in sight while it scrolls. */
export const SIDE = 'sticky top-16 col-start-2 row-start-1 row-span-2 -my-1 max-h-[calc(100dvh-4rem)] -mr-3 overflow-y-auto py-1 pr-3 [scrollbar-width:none]';
export function Panel({ title, link, back, close, children, heading: Heading = 'h2' }: {
  title: string; /** stands beside the title */ link?: ReactNode; /** what it was opened from */ back?: { name: string; go: () => void }; close: () => void; children: ReactNode; heading?: 'h1' | 'h2';
}) {
  const wide = useWide();
  const way = back && <Button variant="ghost" className="-ml-3 justify-self-start font-normal text-muted-foreground" onClick={back.go}><Icon k="back" size={18} />{back.name}</Button>;
  // the assistant took the second column: what stood there closes instead of jumping over the page
  const { open: isTalking } = useTalk();
  const wasTalking = useRef(isTalking);
  const isPushedOut = !wide && isTalking && !wasTalking.current;
  useEffect(() => { wasTalking.current = isTalking; if (isPushedOut) close(); }, [isTalking]);
  if (isPushedOut) return null;
  if (!wide) return <Sheet title={title} close={close}>{way}{children}</Sheet>;
  return <section aria-label={title} className="grid gap-4">
    {way}
    <div className="flex min-h-11 items-center justify-between gap-3"><Heading className="truncate text-base font-medium">{title}</Heading>{link}</div>
    <InPlace value={true}>{children}</InPlace>
  </section>;
}
