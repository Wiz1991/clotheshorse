import type { ReactNode } from 'react';
import type { Item } from '../../../shared/types.ts';
import { cn } from '../lib/cn.ts';
import { describeGarment, linkToGarment } from '../lib/garment.ts';
import { pictureOf } from '../lib/motion/shared-picture.ts';
import { useApp } from '../lib/store.tsx';
import { GarmentFlag } from './GarmentFlag.tsx';
import { GarmentPicture } from './GarmentPicture.tsx';

export interface GarmentCardProps {
  item: Item;
  /** Under the name. The default says how it is: clean, worn, in the laundry. */
  line?: ReactNode;
  /** Lies on the picture. */
  corner?: ReactNode;
  children?: ReactNode;
  /** On phones the picture stands beside the text, so the controls get the full width. */
  isRow?: boolean;
  isFaded?: boolean;
  pictureWidth?: number;
}

/** A garment as a product box. */
export function GarmentCard({
  item,
  line,
  corner,
  children,
  isRow,
  isFaded,
  pictureWidth = 480,
}: GarmentCardProps) {
  const { s: state } = useApp();
  const text = line ?? describeGarment(item, state);
  return (
    <article className={cn(isRow && 'grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 sm:block')}>
      <div
        {...pictureOf(item.id)}
        className={cn('relative press bg-tile aspect-[4/5]', isRow ? 'sm:mb-2.5' : 'mb-2.5')}
      >
        <a
          href={linkToGarment(item)}
          tabIndex={-1}
          aria-hidden
          className={cn(
            'grid size-full place-items-center overflow-hidden transition-opacity',
            isFaded && 'opacity-40',
          )}
        >
          <GarmentPicture
            item={item}
            width={pictureWidth}
            alt=""
            className="size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0"
          />
        </a>
        {!isRow && <GarmentFlag item={item} />}
        {corner}
      </div>
      <div className={cn(isRow && 'flex flex-col justify-center sm:block')}>
        <a href={linkToGarment(item)} className="block truncate text-sm no-underline">
          {item.name}
        </a>
        {text && <p className="truncate text-[13px] text-muted-foreground">{text}</p>}
        {children && <div className="mt-2">{children}</div>}
      </div>
    </article>
  );
}
