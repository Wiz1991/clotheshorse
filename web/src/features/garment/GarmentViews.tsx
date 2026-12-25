import { useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { cn } from '../../lib/cn.ts';
import { drawGarment, getMediaUrl } from '../../lib/garment.ts';
import { pictureOf } from '../../lib/motion/shared-picture.ts';
import { AddPhotosSheet } from './AddPhotosSheet.tsx';
import type { GarmentView } from './garment-views.ts';
import { PictureZoom } from './PictureZoom.tsx';
import type { GarmentPictures } from './use-garment-views.ts';
import { usePhotoUpload } from './use-photo-upload.ts';

const FRAME =
  'relative aspect-[4/5] max-h-[56dvh] w-full overflow-hidden bg-tile xl:max-h-none max-md:-mx-4 max-md:w-auto max-md:aspect-auto max-md:h-[42dvh] max-md:min-h-52 max-md:group-has-[[data-line]]/pics:h-[36dvh]';

export interface GarmentViewsProps {
  item: Item;
  pictures: GarmentPictures;
}

/** The large picture, swiped through. Until there is one, the drawing. */
export function GarmentViews({ item, pictures }: GarmentViewsProps) {
  const { views, index, view, goTo, setPicked, isAdding, setIsAdding } = pictures;
  const { step, upload, addMore, deleteLabel } = usePhotoUpload(item);
  const [isZoomed, setIsZoomed] = useState(false);
  const openZoom = (target: number) => {
    setPicked(target);
    setIsZoomed(true);
  };
  const closeZoom = (target: number) => {
    setIsZoomed(false);
    goTo(target, false);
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
      {isZoomed && view && (
        <PictureZoom
          views={views}
          startIndex={index}
          garmentName={item.name}
          findSource={target => pictures.track.current?.children[target]?.querySelector('img')}
          onClose={closeZoom}
        />
      )}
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
