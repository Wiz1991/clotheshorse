// A shim: all of this moved to features/wardrobe, with words for names. New code imports it from there.
import type { Ctx } from '../../../shared/logic.ts';
import type { Item, Slot } from '../../../shared/types.ts';
import { PickSheet as NewPickSheet, type PickSheetProps } from '../features/wardrobe/PickSheet.tsx';
import {
  PiecePicker as NewPiecePicker,
  type PiecePickerProps,
} from '../features/wardrobe/PiecePicker.tsx';

// These have the old, short names of the properties too.
export const PiecePicker = ({
  first,
  ctx,
  avail,
  save,
  ...rest
}: Pick<PiecePickerProps, 'title' | 'start' | 'close'> & {
  first?: Slot;
  ctx: Ctx;
  avail: PiecePickerProps['checkAvailability'];
  save: PiecePickerProps['onSave'];
}) => (
  <NewPiecePicker
    firstKind={first}
    context={ctx}
    checkAvailability={avail}
    onSave={save}
    {...rest}
  />
);
export const PickSheet = ({
  line,
  save,
  ...rest
}: Pick<PickSheetProps, 'title' | 'items' | 'close'> & {
  line?: (item: Item) => { t: string; red?: boolean };
  save: PickSheetProps['onSave'];
}) => {
  const describe =
    line &&
    ((item: Item) => {
      const { t: text, red: isRed } = line(item);
      return { text, isRed };
    });
  return <NewPickSheet describe={describe} onSave={save} {...rest} />;
};
