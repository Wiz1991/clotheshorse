// One piece in the second column: what it is, what to do with it now, and what it goes with. Its whole page is behind Details.
import { useState } from 'react';
import { OCC } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { SidePanel } from '../../components/SidePanel.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { linkToGarment } from '../../lib/garment.ts';
import { pictureOf } from '../../lib/motion/shared-picture.ts';
import { useWide } from '../../lib/wide.ts';
import { GoesWith } from './GoesWith.tsx';
import { LookPanel } from './LookPanel.tsx';
import type { Look } from './looks.ts';
import { PieceActions } from './PieceActions.tsx';
import { PieceFacts } from './PieceFacts.tsx';

const DetailsLink = ({ item }: { item: Item }) => (
  <a
    href={linkToGarment(item)}
    className="hit inline-flex shrink-0 items-center gap-1 text-sm no-underline underline-offset-4 hover:underline"
  >
    Details
    <Icon name="next" size={16} />
  </a>
);

/** Leads to the page too, but only for a finger or a mouse: Details is there for the others. */
const PictureLink = ({ item }: { item: Item }) => (
  <a
    href={linkToGarment(item)}
    {...pictureOf(item.id)}
    tabIndex={-1}
    aria-hidden="true"
    className="block press bg-tile p-3 [&:has(.photo)]:p-0"
  >
    <GarmentPicture
      item={item}
      width={960}
      alt=""
      isEager
      className="size-full object-contain [&.photo]:object-cover"
    />
  </a>
);

/** On a phone the picture stands beside the facts. */
const PhoneSummary = ({ item }: { item: Item }) => (
  <div className="grid grid-cols-[132px_minmax(0,1fr)] gap-4">
    <div className="h-40 *:size-full">
      <PictureLink item={item} />
    </div>
    <div className="grid content-start gap-2">
      <PieceFacts item={item} />
      <DetailsLink item={item} />
    </div>
  </div>
);

const WideSummary = ({ item, hasPicture }: { item: Item; hasPicture: boolean }) => (
  <>
    {hasPicture && (
      <div className="h-[300px] *:size-full">
        <PictureLink item={item} />
      </div>
    )}
    <PieceFacts item={item} />
  </>
);

export interface PiecePanelProps {
  item: Item;
  close: () => void;
  /** Beside the whole page of the piece, which has the pictures already. */
  isBesidePage?: boolean;
}

export function PiecePanel({ item, close, isBesidePage = false }: PiecePanelProps) {
  const isWide = useWide();
  const [look, setLook] = useState<Look | null>(null);
  if (look) {
    return (
      <LookPanel
        look={look}
        title={OCC[look.occ].label}
        back={{ name: item.name, go: () => setLook(null) }}
        close={close}
      />
    );
  }
  return (
    <SidePanel
      title={item.name}
      link={isBesidePage ? undefined : <DetailsLink item={item} />}
      heading={isBesidePage ? 'h1' : 'h2'}
      close={close}
    >
      {isWide ? (
        <WideSummary item={item} hasPicture={!isBesidePage} />
      ) : (
        <PhoneSummary item={item} />
      )}
      <PieceActions key={item.id} item={item} />
      <GoesWith item={item} onOpen={setLook} />
    </SidePanel>
  );
}
