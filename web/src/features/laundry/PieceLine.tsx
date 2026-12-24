import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';

export interface PieceLineProps {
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
    <span className={cn('block h-[54px] w-11 shrink-0 bg-tile p-0.5', isFaded && 'opacity-40')}>
      <GarmentPicture
        item={item}
        width={160}
        alt=""
        className="size-full object-contain [&.photo]:object-cover"
      />
    </span>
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
  <Button
    variant="ghost"
    size="icon"
    className="-mr-3 shrink-0"
    aria-label={label}
    title={label}
    onClick={onClick}
  >
    <Icon name={icon} size={18} />
  </Button>
);
