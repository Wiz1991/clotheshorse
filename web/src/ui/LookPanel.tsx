// A shim: all of this moved to features/wardrobe, with words for names. New code imports it from there.
import {
  type LookBodyProps,
  type LookPanelProps,
  LookBody as NewLookBody,
  LookPanel as NewLookPanel,
} from '../features/wardrobe/LookPanel.tsx';
import {
  type LookPiecesProps,
  LookPieces as NewLookPieces,
} from '../features/wardrobe/LookPieces.tsx';

export { sortCoatDown as coatDown } from '../features/wardrobe/looks.ts';
export { SaveOutfitButton as SaveOutfit } from '../features/wardrobe/SaveOutfitButton.tsx';

// These have the old, short names of the properties too.
type Gone = { gone?: () => void };
export const LookBody = ({ gone, ...rest }: Omit<LookBodyProps, 'onDeleted'> & Gone) => (
  <NewLookBody onDeleted={gone} {...rest} />
);
export const LookPanel = ({ gone, ...rest }: Omit<LookPanelProps, 'onDeleted'> & Gone) => (
  <NewLookPanel onDeleted={gone} {...rest} />
);
export const LookPieces = ({
  note,
  faded,
  open,
  items,
}: Pick<LookPiecesProps, 'items'> & {
  note: LookPiecesProps['describe'];
  faded?: LookPiecesProps['isFaded'];
  open?: LookPiecesProps['onSwap'];
}) => <NewLookPieces items={items} describe={note} isFaded={faded} onSwap={open} />;
