import type { ComponentProps } from 'react';
import { Button } from './button.tsx';
import { Icon, type IconName } from './Icon.tsx';

interface IconButtonProps extends Omit<ComponentProps<typeof Button>, 'size' | 'children'> {
  icon: IconName;
  /** What it does, for screen readers. */
  label: string;
  /** Shown while the mouse rests on it, when that can be shorter. */
  title?: string;
  iconSize?: number;
  /** Makes it a link. */
  href?: string;
}

/** A button with only a sign on it. */
export function IconButton({
  icon,
  label,
  title = label,
  iconSize,
  href,
  variant = 'ghost',
  ...props
}: IconButtonProps) {
  const sign = <Icon name={icon} size={iconSize} />;
  const names = { 'aria-label': label, title };
  return href === undefined ? (
    <Button type="button" variant={variant} size="icon" {...names} {...props}>
      {sign}
    </Button>
  ) : (
    <Button asChild variant={variant} size="icon" {...props}>
      <a href={href} {...names}>
        {sign}
      </a>
    </Button>
  );
}
