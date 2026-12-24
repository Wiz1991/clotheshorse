// A shim: all of this moved to components/stage, with words for names. New code imports it from there.
import type { Item } from '../../../shared/types.ts';
import { AddTile, OutfitTile, type OutfitTileProps } from '../components/stage/OutfitTiles.tsx';
import { StyleTabs as NewStyleTabs, type StyleTabsProps } from '../components/stage/StyleTabs.tsx';

export { OutfitGrid as Fit } from '../components/stage/OutfitTiles.tsx';
export { StageMessage as Say } from '../components/stage/StageMessage.tsx';
export { STYLE_ICONS as STYLE_ICON } from '../components/stage/style-icons.tsx';
export {
  findChosenTab as picked,
  findCurrentKey as onNow,
  listStyleTabs as tabsOf,
  type StyleTab as Tab,
  showTab as show,
} from '../components/stage/style-tabs.ts';

// These have the old, short names of the properties too.
export const StyleTabs = ({
  l,
  at,
  now,
  pick,
  big,
}: {
  l: StyleTabsProps['tabs'];
  at: string;
  now: string;
  pick: StyleTabsProps['onChoose'];
  big?: boolean;
}) => (
  <NewStyleTabs
    tabs={l}
    chosenKey={at}
    currentKey={now}
    onChoose={pick}
    size={big ? 'big' : 'default'}
  />
);
export const Tile = ({
  i,
  n,
  k,
  faded,
  open,
  on,
  note,
}: Pick<OutfitTileProps, 'note'> & {
  i: Item;
  n: number;
  k: number;
  faded?: boolean;
  open?: () => void;
  on?: boolean;
}) => (
  <OutfitTile item={i} count={n} index={k} note={note} isFaded={faded} onOpen={open} isOpen={on} />
);
export const More = ({ open }: { open: () => void }) => <AddTile onOpen={open} />;
