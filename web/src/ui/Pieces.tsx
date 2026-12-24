// A shim: all of this moved to components and lib, with words for names. New code imports it from there.
import type { Item } from '../../../shared/types.ts';
import { GarmentCard, type GarmentCardProps } from '../components/GarmentCard.tsx';
import { GarmentGrid, type GarmentGridProps } from '../components/GarmentGrid.tsx';
import { LaundryButton, type LaundryButtonProps } from '../components/LaundryButton.tsx';
import { SwapButton } from '../components/SwapButton.tsx';

export { GarmentThumbnails as Thumbs } from '../components/GarmentThumbnails.tsx';
export { Page } from '../components/Page.tsx';
export { SectionHeading as Head } from '../components/SectionHeading.tsx';
export { describeGarment as stateText, linkToGarment as href } from '../lib/garment.ts';

// These have the old, short names of the properties too.
export const ToLaundry = ({
  i,
  then,
  ...rest
}: Omit<LaundryButtonProps, 'item' | 'onSent'> & { i: Item; then?: () => void }) => (
  <LaundryButton item={i} onSent={then} {...rest} />
);
export const Swap = ({ i, open }: { i: Item; open: () => void }) => (
  <SwapButton item={i} onOpen={open} />
);
export const Box = ({
  i,
  row,
  faded,
  w,
  ...rest
}: Omit<GarmentCardProps, 'item' | 'isRow' | 'isFaded' | 'pictureWidth'> & {
  i: Item;
  row?: boolean;
  faded?: boolean;
  w?: number;
}) => <GarmentCard item={i} isRow={row} isFaded={faded} pictureWidth={w} {...rest} />;
export const Boxes = ({
  row,
  five,
  first,
  children,
}: Pick<GarmentGridProps, 'children'> & { row?: boolean; five?: boolean; first?: boolean }) => (
  <GarmentGrid isRow={row} isFiveAcross={five} isFirstRowOnly={first}>
    {children}
  </GarmentGrid>
);
