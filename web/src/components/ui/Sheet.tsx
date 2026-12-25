import { Drawer } from '@base-ui/react/drawer';
import { XIcon } from 'lucide-react';
import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react';
import { cn } from '../../lib/cn.ts';
import { keepForExit } from '../../lib/motion/keep-for-exit.ts';
import { IconButton } from './IconButton.tsx';

interface SheetProps {
  title: string;
  close: () => void;
  children: ReactNode;
  isWide?: boolean;
}

/** Inside this a `Sheet` stands in the page, in the place it is given, so that what it is about stays in sight. */
export const SheetInPlace = createContext(false);

/** A dialog: centred on wide screens, on phones a sheet at the bottom that can be pulled down. */
export function Sheet({ title, close, children, isWide }: SheetProps) {
  const box = useRef<HTMLDivElement>(null);
  if (useContext(SheetInPlace)) {
    return (
      <InPageSheet title={title} close={close}>
        {children}
      </InPageSheet>
    );
  }
  return (
    <Drawer.Root
      open
      onOpenChange={(_, { reason, event, cancel }) => {
        // a message lies over the sheet, and Undo in it is no wish to close
        if (reason === 'outside-press' && (event.target as Element).closest('#toast')) {
          cancel();
        } else {
          close();
        }
      }}
    >
      <Drawer.Portal>
        <div ref={keepForExit}>
          <Drawer.Backdrop
            forceRender
            data-slot="veil"
            className="fixed inset-0 z-50 animate-fade bg-black/50 opacity-[calc(1-var(--drawer-swipe-progress,0))]"
          />
          <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
            <Drawer.Popup
              ref={box}
              data-slot="sheet"
              {...(matchMedia('(min-width: 640px)').matches && { 'data-base-ui-swipe-ignore': '' })}
              // a field that asked for the focus keeps it; otherwise the sheet itself gets it, not its first button
              initialFocus={() => !box.current?.contains(document.activeElement) && box.current}
              className={cn(
                'relative grid max-h-[min(92dvh,calc(100dvh-3.75rem-env(safe-area-inset-top,0px)))] w-full gap-5 overflow-y-auto overscroll-contain rounded-t-lg border bg-background p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] outline-none',
                'max-sm:translate-y-(--drawer-swipe-movement-y,0) max-sm:animate-sheet max-sm:transition-[translate] max-sm:duration-(--sheet-time) max-sm:ease-(--sheet) max-sm:data-swiping:duration-0',
                'sm:max-h-[92dvh] sm:w-[calc(100%-2rem)] sm:animate-pop sm:rounded-lg sm:pb-5',
                isWide ? 'sm:max-w-4xl' : 'sm:max-w-lg',
              )}
            >
              <span
                aria-hidden="true"
                className="absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-input sm:hidden"
              />
              <Drawer.Title className="pr-8 text-base leading-none">{title}</Drawer.Title>
              {children}
              <Drawer.Close
                aria-label="Close"
                className="absolute top-2 right-2 grid size-11 press place-items-center rounded-md text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-5" />
              </Drawer.Close>
            </Drawer.Popup>
          </Drawer.Viewport>
        </div>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function InPageSheet({ title, close, children }: SheetProps) {
  const box = useRef<HTMLElement>(null);
  const opener = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    return () => opener.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section
      ref={box}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={event => event.key === 'Escape' && close()}
      className="grid animate-fade gap-4 outline-none"
    >
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-base">{title}</h2>
        <IconButton icon="close" label="Close" className="-mr-2.5" onClick={close} />
      </div>
      {children}
    </section>
  );
}
