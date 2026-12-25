import { XIcon } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import * as React from 'react';
import { cn } from '../../lib/cn.ts';
import { fadeAway, slideDown } from '../../lib/motion/leave.ts';
import { isCalm, play } from '../../lib/motion/play.ts';
import { SPRINGS } from '../../lib/motion/spring.ts';
import { type Leaving, useLeaving } from '../../lib/motion/use-leaving.ts';
import { useSwipeAway } from '../../lib/motion/use-swipe-away.ts';
import { Button } from './button.tsx';

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

/** From here on a dialog stands in the middle; below, it is a sheet at the bottom. `sm` of Tailwind. */
const IN_THE_MIDDLE = '(min-width: 640px)';
const isSheet = () => !matchMedia(IN_THE_MIDDLE).matches;

/** Down again on a phone, as fast as it was pulled. In the middle it steps back. */
function leaveScreen(element: HTMLElement, leaving: Leaving) {
  if (isSheet() || isCalm()) {
    return slideDown(element, leaving);
  }
  const { opacity, transform } = leaving;
  const end = { opacity: 0, transform: 'scale(.96)' };
  return play(element, [{ opacity, transform }, end], SPRINGS.move, { stays: true });
}

/** The sheet is taken out first, so the veil has to go back under it. */
function leaveUnderSheet(veil: HTMLElement, leaving: Leaving) {
  const before = veil.previousElementSibling;
  if (before?.matches('[data-slot=dialog-content][data-leaving]')) {
    before.before(veil);
  }
  return fadeAway(veil, leaving);
}

function DialogOverlay({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay> & {
  ref: React.RefObject<HTMLDivElement | null>;
}) {
  useLeaving(ref, leaveUnderSheet);
  return (
    <DialogPrimitive.Overlay
      ref={ref}
      data-slot="dialog-overlay"
      className={cn('fixed inset-0 z-50 animate-fade bg-black/50', className)}
      {...props}
    />
  );
}

const useSharedRef = <Element,>(given?: React.Ref<Element>) => {
  const own = React.useRef<Element>(null);
  React.useImperativeHandle(given, () => own.current as Element);
  return own;
};

interface DialogContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  showCloseButton?: boolean;
  /** On a phone it can be pulled down, and this is called when it is. */
  onPullDown?: () => void;
}

function DialogContent({ children, ...props }: DialogContentProps) {
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogBox {...props}>{children}</DialogBox>
    </DialogPortal>
  );
}

/** Inside the portal, so that both elements are there when its effects run. */
function DialogBox({
  className,
  children,
  showCloseButton = true,
  onPullDown,
  ref,
  ...props
}: DialogContentProps) {
  const box = useSharedRef(ref);
  const overlay = React.useRef<HTMLDivElement>(null);
  useLeaving(box, leaveScreen);
  useSwipeAway(box, {
    toward: 'down',
    isOn: () => !!onPullDown && isSheet(),
    onMove: left => {
      overlay.current?.style.setProperty('opacity', String(left));
    },
    onAway: () => onPullDown?.(),
  });
  return (
    <>
      <DialogOverlay ref={overlay} />
      <DialogPrimitive.Content
        ref={box}
        data-slot="dialog-content"
        className={cn(
          'fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 outline-none max-sm:animate-sheet sm:max-w-lg sm:animate-pop',
          className,
        )}
        {...props}
      >
        {onPullDown && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-input sm:hidden"
          />
        )}
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="absolute top-2 right-2 grid size-11 press place-items-center rounded-md text-muted-foreground hover:text-foreground [&_svg]:size-5"
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('text-lg leading-none font-semibold', className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
