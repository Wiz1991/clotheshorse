// A shim: all of this moved to features/wardrobe, with words for names. New code imports it from there.
import { type GoesWithProps, GoesWith as NewGoesWith } from '../features/wardrobe/GoesWith.tsx';
import {
  PiecePanel as NewPiecePanel,
  type PiecePanelProps,
} from '../features/wardrobe/PiecePanel.tsx';

export { PieceActions } from '../features/wardrobe/PieceActions.tsx';
export { PieceFacts } from '../features/wardrobe/PieceFacts.tsx';

// These have the old, short names of the properties too.
export const GoesWith = ({
  open,
  ...rest
}: Omit<GoesWithProps, 'onOpen'> & { open: GoesWithProps['onOpen'] }) => (
  <NewGoesWith onOpen={open} {...rest} />
);
export const PiecePanel = ({
  page,
  ...rest
}: Omit<PiecePanelProps, 'isBesidePage'> & { page?: boolean }) => (
  <NewPiecePanel isBesidePage={page} {...rest} />
);
