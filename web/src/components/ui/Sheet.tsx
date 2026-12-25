import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react';
import { cn } from '../../lib/cn.ts';
import { Button } from './button.tsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './dialog.tsx';
import { Icon } from './Icon.tsx';

export interface SheetProps {
  title: string;
  close: () => void;
  children: ReactNode;
  isWide?: boolean;
}

/** Inside this a `Sheet` stands in the page, in the place it is given, so that what it is about stays in sight. */
export const SheetInPlace = createContext(false);

/** A dialog: centred on wide screens, a bottom sheet on phones. */
export function Sheet(props: SheetProps) {
  const isInPlace = useContext(SheetInPlace);
  return isInPlace ? <InPageSheet {...props} /> : <DialogSheet {...props} />;
}

/** A sheet has no trigger of its own, so give the focus back to whatever opened it. */
function useFocusReturn() {
  const opener = useRef(document.activeElement as HTMLElement | null);
  return () => {
    if (opener.current?.isConnected) {
      opener.current.focus({ preventScroll: true });
    }
  };
}

function InPageSheet({ title, close, children }: SheetProps) {
  const box = useRef<HTMLElement>(null);
  const returnFocus = useFocusReturn();
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    return returnFocus;
  }, []);
  return (
    <section
      ref={box}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          close();
        }
      }}
      className="grid animate-fade gap-4 outline-none"
    >
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-base font-medium">{title}</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-mr-2.5"
          aria-label="Close"
          title="Close"
          onClick={close}
        >
          <Icon name="close" />
        </Button>
      </div>
      {children}
    </section>
  );
}

const isInToast = (target: EventTarget | null) => !!(target as Element | null)?.closest('#toast');

function DialogSheet({ title, close, children, isWide }: SheetProps) {
  const box = useRef<HTMLDivElement>(null);
  const returnFocus = useFocusReturn();
  /** A field that asks for the focus gets it; otherwise the sheet itself, not its first button. */
  const focusOnOpen = (event: Event) => {
    if (!box.current?.querySelector('[autofocus]')) {
      event.preventDefault();
      box.current?.focus({ preventScroll: true });
    }
  };
  return (
    <Dialog open onOpenChange={isOpen => !isOpen && close()}>
      <DialogContent
        ref={box}
        tabIndex={-1}
        aria-describedby={undefined}
        onPullDown={close}
        onInteractOutside={event => {
          if (isInToast(event.detail.originalEvent.target)) {
            event.preventDefault();
          }
        }}
        onOpenAutoFocus={focusOnOpen}
        onCloseAutoFocus={event => {
          event.preventDefault();
          returnFocus();
        }}
        className={cn(
          'max-h-[92dvh] max-sm:max-h-[min(92dvh,calc(100dvh-3.75rem-env(safe-area-inset-top,0px)))] gap-5 overflow-y-auto overscroll-contain rounded-lg p-5 outline-none max-sm:top-auto max-sm:bottom-0 max-sm:max-w-none max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]',
          isWide ? 'sm:max-w-4xl' : 'sm:max-w-lg',
        )}
      >
        <DialogHeader className="text-left">
          <DialogTitle className="pr-8 text-base font-medium">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
