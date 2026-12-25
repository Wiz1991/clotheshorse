import { Collapsible } from '@base-ui/react/collapsible';
import { ChevronDownIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';

interface FoldedProps
  extends Pick<Collapsible.Root.Props, 'open' | 'onOpenChange' | 'defaultOpen'> {
  title: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A closed line that opens to what few people want. */
export const Folded = ({ title, children, className, ...props }: FoldedProps) => (
  <Collapsible.Root className="border-b" {...props}>
    <Collapsible.Trigger className="flex w-full items-center justify-between gap-4 rounded-md py-4 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-panel-open:[&>svg]:rotate-180">
      {title}
      <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--move-time) ease-(--move)" />
    </Collapsible.Trigger>
    <Collapsible.Panel className="h-(--collapsible-panel-height) overflow-hidden text-sm transition-[height] duration-(--move-time) ease-(--move) data-ending-style:h-0 data-starting-style:h-0">
      <div className={cn('grid gap-4 pb-4', className)}>{children}</div>
    </Collapsible.Panel>
  </Collapsible.Root>
);
