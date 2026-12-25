import { clsx } from 'clsx';
import type { Item } from '../../../shared/types.ts';
import { useDrawingBitmap } from '../lib/drawing-bitmaps.ts';
import { drawGarment, findShownPhoto, getMediaUrl } from '../lib/garment.ts';
import { useSoftArrival } from '../lib/motion/use-soft-arrival.ts';

/** Wide enough for a sharp picture on a phone, in few enough sizes that pictures can share them. */
function chooseBitmapWidth(width: number) {
  if (width <= 200) {
    return 240;
  }
  return width <= 480 ? 560 : 1100;
}

export interface GarmentPictureProps {
  item: Item;
  /** How wide the photo is asked from the server, in pixels. */
  width?: number;
  /** The default is the name of the garment. */
  alt?: string;
  className?: string;
  isEager?: boolean;
}

/** The photo of a garment, or its drawing. A photo with a background has the class `photo`, so that it can fill its box. */
export function GarmentPicture({
  item,
  width = 480,
  alt,
  className,
  isEager,
}: GarmentPictureProps) {
  const photo = findShownPhoto(item);
  const drawing = photo ? '' : drawGarment(item);
  const bitmapUrl = useDrawingBitmap(drawing, chooseBitmapWidth(width));
  const hasBackground = photo?.kind === 'front' || photo?.kind === 'shop';
  const showLoaded = useSoftArrival();
  return (
    <img
      onLoad={showLoaded}
      // not `cn`: what the caller asks for stays as it is
      className={clsx(className, hasBackground && 'photo')}
      src={photo ? getMediaUrl(photo.id, width) : (bitmapUrl ?? drawing)}
      alt={alt ?? item.name}
      loading={isEager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
    />
  );
}
