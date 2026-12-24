// The page of a garment without the frame around it: what stands where on a laptop and on a phone.
import type { Item } from '../../../../shared/types.ts';
import { GarmentWash } from '../laundry/GarmentWash.tsx';
import { GoesWith } from '../wardrobe/GoesWith.tsx';
import type { Look } from '../wardrobe/looks.ts';
import { PieceActions } from '../wardrobe/PieceActions.tsx';
import { PieceFacts } from '../wardrobe/PieceFacts.tsx';
import { AfterWearing } from './AfterWearing.tsx';
import { CareLabel } from './CareLabel.tsx';
import { FitSection } from './FitSection.tsx';
import { FlatLays } from './flat-lay/FlatLays.tsx';
import { GarmentNotes } from './GarmentNotes.tsx';
import { GarmentTags } from './GarmentTags.tsx';
import { GarmentViews } from './GarmentViews.tsx';
import { canMeasure, listMeasurements } from './measurements.ts';
import { PurchaseSection } from './PurchaseSection.tsx';
import { ScanLabelButton } from './ScanLabelButton.tsx';
import { SimilarGarments } from './SimilarGarments.tsx';
import type { GarmentPictures } from './use-garment-views.ts';
import { ViewStrip } from './ViewStrip.tsx';
import { WearHistory } from './WearHistory.tsx';

export interface GarmentDetailsProps {
  item: Item;
  pictures: GarmentPictures;
  /** The address asks for the fit, so it shows before there are measurements. */
  isFitAsked: boolean;
  onMeasure: () => void;
}

const LookText = ({ item }: { item: Item }) => item.look && <p className="text-sm">{item.look}</p>;

/** What is known about it. */
function Facts({ item, isFitAsked, onMeasure }: Omit<GarmentDetailsProps, 'pictures'>) {
  const isMeasured = listMeasurements(item).length > 0;
  return (
    <>
      <CareLabel item={item}>
        <ScanLabelButton item={item} />
        <GarmentWash item={item} />
        <AfterWearing item={item} />
      </CareLabel>
      {canMeasure(item) && (isMeasured || isFitAsked) && (
        <FitSection item={item} onMeasure={onMeasure} />
      )}
      <PurchaseSection item={item} />
      <SimilarGarments item={item} />
    </>
  );
}

/** What the person wrote about it and did with it. */
const OwnRecords = ({ item }: { item: Item }) => (
  <>
    <GarmentTags item={item} />
    <WearHistory item={item} />
    <GarmentNotes item={item} />
  </>
);

export const WideDetails = ({ pictures, ...facts }: GarmentDetailsProps) => (
  <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,10fr)_minmax(0,11fr)]">
    <div className="group/pics grid content-start gap-4">
      <div className="grid gap-2">
        <GarmentViews item={facts.item} pictures={pictures} />
        <ViewStrip item={facts.item} pictures={pictures} />
      </div>
      <LookText item={facts.item} />
      <OwnRecords item={facts.item} />
      <FlatLays item={facts.item} />
    </div>
    <div className="grid content-start gap-5">
      <Facts {...facts} />
    </div>
  </div>
);

export interface PhoneDetailsProps extends GarmentDetailsProps {
  onOpenLook: (look: Look) => void;
}

export const PhoneDetails = ({ pictures, onOpenLook, ...facts }: PhoneDetailsProps) => (
  <div className="grid gap-6">
    <div className="group/pics grid gap-2">
      <GarmentViews item={facts.item} pictures={pictures} />
      <FlatLays item={facts.item} phonePlace="top" />
      <ViewStrip item={facts.item} pictures={pictures} />
    </div>
    <div className="grid gap-3">
      <PieceFacts item={facts.item} />
      <LookText item={facts.item} />
      <PieceActions item={facts.item} />
    </div>
    <Facts {...facts} />
    <GoesWith item={facts.item} onOpen={onOpenLook} />
    <OwnRecords item={facts.item} />
    <FlatLays item={facts.item} phonePlace="end" />
  </div>
);
