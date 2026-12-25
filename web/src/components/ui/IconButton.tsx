import type { ComponentProps } from 'react';
import { Button } from './button.tsx';
import { Icon, type IconName } from './Icon.tsx';

interface IconButtonProps extends Omit<ComponentProps<typeof Button>, 'size' | 'children'> {
  icon: IconName;
  /** What it does, for screen readers. */
  label: string;
  iconSize?: number;
}

/** A button or a link with only a sign on it. */
export const IconButton = ({ icon, label, iconSize, ...props }: IconButtonProps) => (
  <Button variant="ghost" size="icon" aria-label={label} title={label} {...props}>
    <Icon name={icon} size={iconSize} />
  </Button>
);
