import { useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { DeletePhotoButton } from '../../components/DeletePhotoButton.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { cn } from '../../lib/cn.ts';
import { drawGarment, getMediaUrl } from '../../lib/garment.ts';
import { pictureOf } from '../../lib/motion/shared-picture.ts';
import type { GarmentView } from './garment-views.ts';
import { PhotoInput } from './PhotoInput.tsx';
import { PictureZoom } from './PictureZoom.tsx';
import type { GarmentPictures } from './use-garment-views.ts';
import { labelPhotos, type PhotoKind, usePhotoUpload } from './use-photo-upload.ts';

const PHOTOS: { kind: PhotoKind; name: string; tip: string }[] = [
  { kind: 'front', name: 'Front', tip: 'Whole garment, flat or on a hanger' },
  { kind: 'back', name: 'Back', tip: 'Turned over' },
  { kind: 'texture', name: 'Close-up', tip: 'Fabric, sharp' },
  { kind: 'label', name: 'Label', tip: 'Every part of it, text readable' },
];

interface AddPhotosSheetProps {
  item: Item;
  onPick: (kind: PhotoKind, files: File[]) => void;
  /** Another one beside the one that is there. */
  onPickMore: (kind: PhotoKind, files: File[]) => void;
  onDeleteLabel: (media: string) => void;
  close: () => void;
}

/** The photos worth having of a garment, each with a place to add or replace it. */
function AddPhotosSheet({ item, onPick, onPickMore, onDeleteLabel, close }: AddPhotosSheetProps) {
  const closeAnd = (add: AddPhotosSheetProps['onPick'], kind: PhotoKind) => (files: File[]) => {
    close();
    add(kind, files);
  };
  return (
    <Sheet title="Photos" close={close}>
      <ul className="divide-y">
        {PHOTOS.map(({ kind, name, tip }) => {
          const photo = item.photos[kind];
          // the parts of a label are read together, so a new photo never takes the place of one
          const isLabel = kind === 'label';
          const verb = photo && !isLabel ? 'Replace' : 'Add';
          return (
            <li
              key={kind}
              className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 py-3"
            >
              <span className="grid h-16 w-14 place-items-center overflow-hidden bg-tile text-neutral-500">
                {photo ? (
                  <img className="size-full object-cover" src={getMediaUrl(photo, 160)} alt="" />
                ) : (
                  <Icon name="camera" />
                )}
              </span>
              <div className="text-sm">
                {name}
                <p className="text-[13px] text-muted-foreground">{tip}</p>
              </div>
              <span className="flex gap-2">
                <Button asChild variant="outline" size="sm" className="relative">
                  <label>
                    {verb}
                    <PhotoInput
                      isMultiple={isLabel}
                      label={`${verb} ${name}`}
                      onPick={closeAnd(onPick, kind)}
                    />
                  </label>
                </Button>
                {photo && !isLabel && (
                  <Button asChild variant="outline" size="sm" className="relative">
                    <label title="Add another">
                      <Icon name="plus" size={16} />
                      <PhotoInput
                        isMultiple
                        label={`Add another ${name}`}
                        onPick={closeAnd(onPickMore, kind)}
                      />
                    </label>
                  </Button>
                )}
              </span>
              {isLabel && photo && (
                <div className="col-span-full flex flex-wrap gap-2">
                  {labelPhotos(item).map((id, index) => (
                    <span key={id} className="relative h-17 w-14 overflow-hidden bg-tile">
                      <img className="size-full object-cover" src={getMediaUrl(id, 160)} alt="" />
                      <DeletePhotoButton
                        label={`Delete label photo ${index + 1}`}
                        onClick={() => onDeleteLabel(id)}
                      />
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

const FRAME =
  'relative aspect-[4/5] max-h-[56dvh] w-full overflow-hidden bg-tile xl:max-h-none max-md:-mx-4 max-md:w-auto max-md:aspect-auto max-md:h-[42dvh] max-md:min-h-52 max-md:group-has-[[data-line]]/pics:h-[36dvh]';

export interface GarmentViewsProps {
  item: Item;
  pictures: GarmentPictures;
}

/** The large picture, swiped through. Until there is one, the drawing. */
export function GarmentViews({ item, pictures }: GarmentViewsProps) {
  const { views, index, goTo, setPicked, isAdding, setIsAdding } = pictures;
  const { step, upload, addMore, deleteLabel } = usePhotoUpload(item);
  const [isZoomed, setIsZoomed] = useState(false);
  const openZoom = (target: number) => {
    setPicked(target);
    setIsZoomed(true);
  };
  return (
    <>
      {views.length > 0 ? (
        <PictureTrack item={item} pictures={pictures} onOpen={openZoom} />
      ) : (
        <div {...pictureOf(item.id)} className={FRAME}>
          <img
            src={drawGarment(item)}
            className="size-full object-contain p-[9%] max-md:p-4"
            alt={item.name}
          />
        </div>
      )}
      {(step || item.photos.worn === 'busy') && (
        <Spinner label={step || 'Extracting the clothing'} />
      )}
      <PictureZoom
        views={views}
        isOpen={isZoomed}
        index={index}
        garmentName={item.name}
        onStep={target => goTo(target, false)}
        onClose={() => setIsZoomed(false)}
      />
      {isAdding && (
        <AddPhotosSheet
          item={item}
          onPick={upload}
          onPickMore={addMore}
          onDeleteLabel={deleteLabel}
          close={() => setIsAdding(false)}
        />
      )}
    </>
  );
}

interface PictureTrackProps {
  item: Item;
  pictures: GarmentPictures;
  onOpen: (index: number) => void;
}

const PictureTrack = ({ item, pictures, onOpen }: PictureTrackProps) => (
  <div {...pictureOf(item.id)} className={FRAME}>
    <div
      className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
      ref={pictures.track}
      onScroll={pictures.handleScroll}
    >
      {pictures.views.map((view, index) => (
        <button
          type="button"
          key={view.kind}
          className="relative h-full w-full shrink-0 cursor-zoom-in snap-start snap-always focus-visible:-outline-offset-4"
          tabIndex={index === pictures.index ? 0 : -1}
          aria-label={`${view.name}, full screen`}
          onClick={() => onOpen(index)}
        >
          <LargePicture view={view} garmentName={item.name} isEager={index === 0} />
        </button>
      ))}
    </div>
    {pictures.views.length > 1 && (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 bottom-3 bg-white px-1.5 py-0.5 text-xs text-neutral-900 tabular-nums md:hidden"
      >
        {pictures.index + 1}/{pictures.views.length}
      </span>
    )}
  </div>
);

interface LargePictureProps {
  view: GarmentView;
  garmentName: string;
  isEager: boolean;
}

const LargePicture = ({ view, garmentName, isEager }: LargePictureProps) => (
  <>
    <img
      src={getMediaUrl(view.id, 960)}
      className={cn(
        'size-full',
        view.hasBackground
          ? 'object-cover max-md:object-contain'
          : 'object-contain p-[7%] max-md:p-4',
      )}
      alt={`${garmentName}, ${view.name.toLowerCase()}`}
      loading={isEager ? 'eager' : 'lazy'}
      draggable={false}
    />
    {view.kind === 'flat' && (
      <span className="absolute bottom-3 left-3 bg-white px-1.5 py-0.5 text-xs text-neutral-900">
        AI image
      </span>
    )}
  </>
);
