import { type ReactNode, useMemo } from 'react';
import type { TryOn } from '../../../../shared/types.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { getMediaUrl } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { date as formatDate } from '../../lib/words.ts';
import { findItems, nameClothes } from './try-ons.ts';

export interface TriedOnProps {
  tried: TryOn;
  isChosen?: boolean;
  /** For the box of the picture. */
  className: string;
  children?: ReactNode;
}

/** A try-on made before, as a small picture. Used by Try on and by the photos under You. */
export function TriedOn({ tried, isChosen, className, children }: TriedOnProps) {
  const { s: state } = useApp();
  const name = useMemo(() => {
    const items = findItems(state, tried.ids);
    return items.length ? nameClothes(items) : 'Outfit';
  }, [state.items, tried.ids]);
  return (
    <>
      <span
        className={cn(
          'mb-1.5 grid place-items-center overflow-hidden bg-tile text-neutral-600',
          className,
          isChosen && 'outline-2 outline-offset-2 outline-foreground',
        )}
      >
        {tried.state === 'ready' && tried.media ? (
          <img
            src={getMediaUrl(tried.media, 480)}
            alt=""
            loading="lazy"
            className="size-full object-cover object-top"
          />
        ) : (
          <Icon name={tried.state === 'failed' ? 'warn' : 'more'} size={18} />
        )}
      </span>
      <span className="block truncate text-[13px]">{name}</span>
      <span className="block text-xs text-muted-foreground">{formatDate(tried.created)}</span>
      {children}
    </>
  );
}
