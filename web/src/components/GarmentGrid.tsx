import type { ReactNode } from 'react';
import { cn } from '../lib/cn.ts';

export interface GarmentGridProps {
  children: ReactNode;
  /** The cards are rows on a phone (`isRow` of GarmentCard). */
  isRow?: boolean;
  /** Five across from a landscape tablet on, for boxes with two controls or none. */
  isFiveAcross?: boolean;
  /** Six are given and only full rows are shown: six on an upright tablet and five elsewhere. */
  isFirstRowOnly?: boolean;
}

function chooseColumns(isRow?: boolean, isFiveAcross?: boolean) {
  if (!isRow) {
    return 'grid-cols-2 gap-y-7 sm:grid-cols-3 lg:grid-cols-5';
  }
  const across = isFiveAcross ? 'lg:grid-cols-5' : 'lg:grid-cols-4 xl:grid-cols-5';
  return `gap-y-4 sm:grid-cols-3 sm:gap-y-8 ${across}`;
}

export function GarmentGrid({ children, isRow, isFiveAcross, isFirstRowOnly }: GarmentGridProps) {
  return (
    <div
      className={cn(
        'grid gap-x-2',
        isFirstRowOnly && 'max-sm:[&>*:nth-child(6)]:hidden lg:[&>*:nth-child(6)]:hidden',
        chooseColumns(isRow, isFiveAcross),
      )}
    >
      {children}
    </div>
  );
}
