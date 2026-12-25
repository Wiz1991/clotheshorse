import type { ReactNode } from 'react';
import { useWide } from '../lib/wide.ts';
import { TopBar } from './TopBar.tsx';
import { Button } from './ui/button.tsx';
import { Icon, type IconName } from './ui/Icon.tsx';
import { IconButton } from './ui/IconButton.tsx';

interface ScreenHeaderProps {
  children: ReactNode;
  /** The page has a way back of its own, so the button to You goes too. */
  isAlone?: boolean;
}

/** The row over a page: above it where there is room, otherwise in the bar at the top. */
export const ScreenHeader = ({ children, isAlone }: ScreenHeaderProps) =>
  useWide() ? (
    <div className="mb-3 flex min-h-11 items-center gap-2">{children}</div>
  ) : (
    <TopBar isAlone={isAlone}>{children}</TopBar>
  );

interface HeaderActionProps {
  icon: IconName;
  label: string;
  /** The word on it, when that can be shorter. */
  text?: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

/** Something to do from that row. In the bar there is only room for its sign. */
export function HeaderAction({ text, ...action }: HeaderActionProps) {
  const isWide = useWide();
  const { icon, label, href, onClick, disabled, className = '' } = action;
  if (!isWide) {
    return <IconButton {...action} className={`shrink-0 ${className}`} />;
  }
  const content = (
    <>
      <Icon name={icon} size={18} />
      {text ?? label}
    </>
  );
  return (
    <Button
      asChild={!!href}
      variant="outline"
      aria-label={text && label}
      className={className}
      onClick={onClick}
      disabled={disabled}
    >
      {href ? <a href={href}>{content}</a> : content}
    </Button>
  );
}
