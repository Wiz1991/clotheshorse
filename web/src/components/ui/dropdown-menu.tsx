import { Menu } from '@base-ui/react/menu';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';
import { IconButton } from './IconButton.tsx';

/** What opens over the page grows out of the button it belongs to. */
export const POPUP =
  'max-h-(--available-height) min-w-32 origin-(--transform-origin) overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none transition-[opacity,scale] duration-(--move-time) ease-(--move) data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-80 data-starting-style:opacity-0';

interface DropdownMenuProps {
  /** The button that opens it. */
  trigger: ComponentProps<typeof Menu.Trigger>['render'];
  align?: 'start' | 'center' | 'end';
  className?: string;
  /** Its rows. */
  children: ReactNode;
}

export const DropdownMenu = ({
  trigger,
  align = 'end',
  className,
  children,
}: DropdownMenuProps) => (
  <Menu.Root>
    <Menu.Trigger render={trigger} />
    <Menu.Portal>
      <Menu.Positioner align={align} sideOffset={4} className="z-50">
        <Menu.Popup className={cn(POPUP, className)}>{children}</Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
);

export const DropdownMenuItem = ({
  className,
  isDestructive,
  ...props
}: Menu.Item.Props & { isDestructive?: boolean }) => (
  <Menu.Item
    className={cn(
      "flex min-h-11 cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-accent pointer-fine:min-h-9 [&_svg]:shrink-0 [&_svg]:text-muted-foreground [&_svg:not([class*='size-'])]:size-4",
      isDestructive &&
        'text-destructive data-highlighted:bg-destructive/10 dark:data-highlighted:bg-destructive/20 [&_svg]:text-destructive',
      className,
    )}
    {...props}
  />
);

export const DropdownMenuSeparator = () => <Menu.Separator className="-mx-1 my-1 h-px bg-border" />;

interface MoreMenuProps extends Partial<ComponentProps<typeof IconButton>> {
  children: ReactNode;
  menuClassName?: string;
}

/** The three dots, and what they open. */
export const MoreMenu = ({ children, menuClassName, ...button }: MoreMenuProps) => (
  <DropdownMenu
    trigger={<IconButton icon="more" label="More" {...button} />}
    className={menuClassName}
  >
    {children}
  </DropdownMenu>
);
