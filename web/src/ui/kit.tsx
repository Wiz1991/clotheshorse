// A shim: all of this moved to components/ui, components and lib, with words for names. New code imports it from there.
import type { ReactNode } from 'react';
import type { Outfit } from '../../../shared/logic.ts';
import type { Item, Slot } from '../../../shared/types.ts';
import { GarmentPicture, type GarmentPictureProps } from '../components/GarmentPicture.tsx';
import { OutfitCollage } from '../components/OutfitCollage.tsx';
import { type ChipProps, Chip as NewChip } from '../components/ui/Chip.tsx';
import { type FieldProps, Field as NewField } from '../components/ui/Field.tsx';
import { type IconName, type IconProps, Icon as NewIcon } from '../components/ui/Icon.tsx';
import {
  SegmentedControl,
  type SegmentedControlProps,
} from '../components/ui/SegmentedControl.tsx';
import { Sheet as NewSheet, type SheetProps } from '../components/ui/Sheet.tsx';
import { StateIcon as NewStateIcon } from '../components/ui/StateIcon.tsx';
import { ToggleRow } from '../components/ui/ToggleRow.tsx';

export { GarmentFlag as Flag } from '../components/GarmentFlag.tsx';
export { EmptyState as Empty } from '../components/ui/EmptyState.tsx';
export { SheetInPlace as InPlace } from '../components/ui/Sheet.tsx';
export { Spinner } from '../components/ui/Spinner.tsx';
export {
  drawGarment as drawing,
  findShownPhoto as shownPhoto,
  getMediaUrl as mediaUrl,
} from '../lib/garment.ts';
export type { IconName };

// These have the old, short names of the properties too.
export const Icon = ({ k, ...rest }: Omit<IconProps, 'name'> & { k: IconName }) => (
  <NewIcon name={k} {...rest} />
);
export const StateIcon = ({ k }: { k: 'ok' | 'warn' | 'bad' }) => <NewStateIcon state={k} />;
export const Pic = ({
  w,
  eager,
  ...rest
}: Omit<GarmentPictureProps, 'width' | 'isEager'> & { w?: number; eager?: boolean }) => (
  <GarmentPicture width={w} isEager={eager} {...rest} />
);
export const Chip = ({ on, ...rest }: Omit<ChipProps, 'isOn'> & { on?: boolean }) => (
  <NewChip isOn={on} {...rest} />
);
export const Seg = <T extends string>({
  set,
  big,
  ...rest
}: Omit<SegmentedControlProps<T>, 'onChange' | 'size'> & {
  set: (value: T) => void;
  big?: boolean;
}) => <SegmentedControl onChange={set} size={big ? 'big' : 'default'} {...rest} />;
export const Field = ({ unsure, ...rest }: Omit<FieldProps, 'isUnsure'> & { unsure?: boolean }) => (
  <NewField isUnsure={unsure} {...rest} />
);
export const Toggle = ({
  on,
  set,
  children,
}: {
  on: boolean;
  set: (value: boolean) => void;
  children: ReactNode;
}) => (
  <ToggleRow isOn={on} onChange={set}>
    {children}
  </ToggleRow>
);
export const Sheet = ({ wide, ...rest }: Omit<SheetProps, 'isWide'> & { wide?: boolean }) => (
  <NewSheet isWide={wide} {...rest} />
);
export const Collage = ({
  o,
  w,
  onPick,
}: {
  o: Outfit;
  w?: number;
  onPick?: (slot: Slot, item: Item) => void;
}) => <OutfitCollage outfit={o} pictureWidth={w} onPick={onPick} />;
