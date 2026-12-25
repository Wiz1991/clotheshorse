import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { GarmentThumb } from '../../components/GarmentThumb.tsx';
import { type IconName } from '../../components/ui/Icon.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { cn } from '../../lib/cn.ts';

interface PieceLineProps {
  item: Item;
  note?: string;
  /** How it is dried. */
  method?: string;
  /** Stays out of this wash. */
  isFaded?: boolean;
  /** Buttons at the end. */
  children?: ReactNode;
}

/** One piece of a wash, with how to prepare and dry it. */
export const PieceLine = ({ item, note, method, isFaded, children }: PieceLineProps) => (
  <li className="flex min-h-[67px] items-center gap-3 border-t py-1.5 text-[15px]">
    <GarmentThumb item={item} className="h-[54px] w-11 p-0.5" isFaded={isFaded} />
    <span className={cn('min-w-0 flex-1', isFaded && 'text-muted-foreground')}>
      <span className="block truncate">{item.name}</span>
      {note && <span className="block text-[13px] text-muted-foreground">{note}</span>}
    </span>
    {method && <span className="shrink-0 text-sm text-muted-foreground">{method}</span>}
    {children}
  </li>
);

export const PieceButton = ({
  icon,
  label,
  onClick,
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
}) => (
  <IconButton
    icon={icon}
    label={label}
    iconSize={18}
    className="-mr-3 shrink-0"
    onClick={onClick}
  />
);
