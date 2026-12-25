import type { ComponentProps, ReactNode } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './dropdown-menu.tsx';
import { IconButton } from './IconButton.tsx';

interface MoreMenuProps extends Partial<ComponentProps<typeof IconButton>> {
  /** Its rows. */
  children: ReactNode;
  menuClassName?: string;
}

/** The three dots, and what they open. */
export const MoreMenu = ({ children, menuClassName, ...button }: MoreMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <IconButton icon="more" label="More" {...button} />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className={menuClassName}>
      {children}
    </DropdownMenuContent>
  </DropdownMenu>
);
