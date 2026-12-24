// A shim: all of this moved to components and lib, with words for names. New code imports it from there.
import type { Item } from '../../../shared/types.ts';
import { PickGarmentSheet, type PickGarmentSheetProps } from '../components/PickGarmentSheet.tsx';
import { ShopPicture, type ShopPictureProps } from '../components/ShopPicture.tsx';

export { TabBar } from '../components/TabBar.tsx';
export { FIELD_BOX as BOX, FIELD_HEIGHT as TALL } from '../components/ui/field-classes.ts';
export { getShopLink as shopLink } from '../lib/shop-link.ts';

// These have the old, short names of the properties too.
export const ShopPic = ({
  small,
  w,
  ...rest
}: Omit<ShopPictureProps, 'isSmall' | 'width'> & { small?: boolean; w?: number }) => (
  <ShopPicture isSmall={small} width={w} {...rest} />
);
export const PickItem = ({
  line,
  mark,
  on,
  pick,
  ...rest
}: Omit<PickGarmentSheetProps, 'describe' | 'getMark' | 'selectedId' | 'onPick'> & {
  line?: (item: Item) => string;
  mark?: PickGarmentSheetProps['getMark'];
  on?: string;
  pick: (item: Item) => void;
}) => <PickGarmentSheet describe={line} getMark={mark} selectedId={on} onPick={pick} {...rest} />;
