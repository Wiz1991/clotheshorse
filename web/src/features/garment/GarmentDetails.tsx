// The page of a garment without the frame around it: what stands where on a laptop and on a phone.

import { useMemo, useState } from 'react';
import { compare, fit, OCC, similar } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { GarmentThumbnails } from '../../components/GarmentThumbnails.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Textarea } from '../../components/ui/textarea.tsx';
import { family } from '../../lib/colour.ts';
import { findReference } from '../../lib/fitcheck/index.ts';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { able as canDo, date } from '../../lib/words.ts';
import { OwnFit } from '../fit/OwnFit.tsx';
import { GarmentWash } from '../laundry/GarmentWash.tsx';
import { GoesWith } from '../wardrobe/GoesWith.tsx';
import type { Look } from '../wardrobe/looks.ts';
import { PieceActions } from '../wardrobe/PieceActions.tsx';
import { PieceFacts } from '../wardrobe/PieceFacts.tsx';
import { AfterWearing } from './AfterWearing.tsx';
import { CareLabel } from './CareLabel.tsx';
import { FlatLays } from './flat-lay/FlatLays.tsx';
import { GarmentSection } from './GarmentSection.tsx';
import { GarmentTags } from './GarmentTags.tsx';
import { GarmentViews } from './GarmentViews.tsx';
import { canMeasure, listMeasurements } from './measurements.ts';
import { PhotoInput } from './PhotoInput.tsx';
import { PurchaseSection } from './PurchaseSection.tsx';
import type { GarmentPictures } from './use-garment-views.ts';
import { usePhotoUpload } from './use-photo-upload.ts';
import { ViewStrip } from './ViewStrip.tsx';

const AT_FIRST = 3;

/** The outings of this piece, with what else was worn. */
function WearHistory({ item }: { item: Item }) {
  const { s: state, byId } = useApp();
  const [isAllShown, setIsAllShown] = useState(false);
  const outings = useMemo(
    () => state.log.filter(outing => outing.ids.includes(item.id)),
    [state.log, item.id],
  );
  if (!outings.length) {
    return null;
  }
  const findOthers = (ids: string[]) =>
    ids
      .filter(id => id !== item.id)
      .map(byId)
      .filter(other => !!other);
  return (
    <GarmentSection title="Worn with">
      <ul className="divide-y border-y">
        {(isAllShown ? outings : outings.slice(0, AT_FIRST)).map(outing => (
          <li key={outing.id} className="flex items-center gap-4 py-2">
            <span className="w-24 text-sm">
              {date(outing.at)}
              <span className="block text-[13px] text-muted-foreground">
                {OCC[outing.occ]?.label}
              </span>
            </span>
            <GarmentThumbnails items={findOthers(outing.ids)} />
          </li>
        ))}
      </ul>
      {outings.length > AT_FIRST && !isAllShown && (
        <Button
          variant="outline"
          size="sm"
          className="justify-self-start"
          onClick={() => setIsAllShown(true)}
        >
          Show all
        </Button>
      )}
    </GarmentSection>
  );
}

const MOST = 6;

/** The same kind of piece in the same family of colours. */
function SimilarGarments({ item }: { item: Item }) {
  const { s: state } = useApp();
  const twins = useMemo(() => {
    const isTwin = (other: Item) =>
      other.id !== item.id && similar(item, other) && family(item.hex) === family(other.hex);
    return state.items.filter(isTwin).slice(0, MOST);
  }, [state.items, item]);
  if (!twins.length) {
    return null;
  }
  return (
    <GarmentSection title="Similar">
      <ul className="flex flex-wrap gap-2">
        {twins.map(twin => (
          <li key={twin.id}>
            <a
              href={linkToGarment(twin)}
              aria-label={twin.name}
              title={twin.name}
              className="block h-20 w-17 bg-tile p-1"
            >
              <GarmentPicture
                item={twin}
                width={240}
                alt=""
                className="size-full object-contain [&.photo]:object-cover"
              />
            </a>
          </li>
        ))}
      </ul>
    </GarmentSection>
  );
}

/** How it fits. The bare measurements show only while nothing can be said about them. */
function FitSection({ item, onMeasure }: { item: Item; onMeasure: () => void }) {
  const { s: state } = useApp();
  const measurements = listMeasurements(item);
  const verdict = fit(item, state.settings.body) ?? compare(item, findReference(state, item));
  return (
    <GarmentSection id="part-fit" title="Fit">
      {!verdict && measurements.length > 0 && (
        <ul className="grid gap-1.5 text-sm">
          {measurements.map(({ name, size }) => (
            <li key={name} className="grid grid-cols-[96px_minmax(0,1fr)]">
              <span className="text-muted-foreground">{name}</span>
              <span className="tabular-nums">{size} cm</span>
            </li>
          ))}
        </ul>
      )}
      <OwnFit item={item}>
        <Button variant="outline" size="sm" onClick={onMeasure}>
          {measurements.length ? 'Edit measurements' : 'Add measurements'}
        </Button>
      </OwnFit>
    </GarmentSection>
  );
}

/** Offered until the label was photographed, or what is on it is known. */
function ScanLabelButton({ item }: { item: Item }) {
  const { s: state } = useApp();
  const { step, upload } = usePhotoUpload(item);
  if (step) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {step}
      </p>
    );
  }
  const isRead = item.src.comp === 'label' && item.comp.length > 0;
  if (item.photos.label || isRead || !canDo(state, 'read')) {
    return null;
  }
  return (
    <Button asChild variant="outline" size="sm" className="relative justify-self-start">
      <label>
        <Icon name="camera" size={16} />
        Scan label
        <PhotoInput isMultiple label="Scan label" onPick={files => upload('label', files)} />
      </label>
    </Button>
  );
}

/** Saved when the field is left. */
function GarmentNotes({ item }: { item: Item }) {
  const { act } = useApp();
  const [draft, setDraft] = useState<string | null>(null);
  const saved = item.notes ?? '';
  const save = async () => {
    if (draft !== null && draft.trim() !== saved) {
      await act('PATCH', `/api/items/${item.id}`, { notes: draft.trim() }, 'Saved');
    }
    setDraft(null);
  };
  return (
    <Textarea
      aria-label="Notes"
      rows={2}
      maxLength={2000}
      placeholder="Notes"
      value={draft ?? saved}
      onChange={event => setDraft(event.target.value)}
      onBlur={save}
    />
  );
}

interface GarmentDetailsProps {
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

interface PhoneDetailsProps extends GarmentDetailsProps {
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
