import type { Item } from '../../../shared/types.ts';
import { cn } from '../lib/cn.ts';
import { useApp } from '../lib/store.tsx';
import { Button } from './ui/button.tsx';
import { Icon } from './ui/Icon.tsx';

export interface LaundryButtonProps {
  item: Item;
  /** The outing it was worn on. */
  outing?: string;
  className?: string;
  size?: 'sm' | 'default';
  /** Called right after the tap. */
  onSent?: () => void;
}

/** Puts one piece in the laundry. What happens to the rest of an outfit is asked once, on the way home (`BackHome.tsx`). */
export function LaundryButton({
  item,
  outing,
  className,
  size = 'sm',
  onSent,
}: LaundryButtonProps) {
  const { act } = useApp();
  const send = () => {
    act('POST', '/api/piece', { id: item.id, to: 'basket', outing }, 'In laundry');
    onSent?.();
  };
  return (
    <Button
      variant="outline"
      size={size}
      className={cn('gap-1.5 font-normal', className)}
      aria-label={`${item.name}: laundry`}
      onClick={send}
    >
      <Icon name="basket" size={16} />
      Laundry
    </Button>
  );
}
