import { clsx } from 'clsx';
import type { Item } from '../../../shared/types.ts';
import { useDrawingBitmap } from '../lib/drawing-bitmaps.ts';
import {
  drawGarment,
  findShownPhoto,
  getMediaUrl,
  getTileUrl,
  hasBackground,
} from '../lib/garment.ts';
import { useSoftArrival } from '../lib/motion/use-soft-arrival.ts';

/** Wide enough for a sharp picture on a phone, in few enough sizes that pictures can share them. */
function chooseBitmapWidth(width: number) {
  if (width <= 200) {
    return 240;
  }
  return width <= 480 ? 560 : 1100;
}

/** Out of the flow, or a tall picture would stretch its box. */
const IN_TILE = 'absolute inset-0 size-full object-contain p-[7%]';
/** A photo goes to the edges, and a white ground takes the colour of the box. */
const PHOTO = '[&.photo]:object-cover [&.photo]:p-0 [&.photo]:mix-blend-multiply';

interface GarmentPictureProps {
  item: Item;
  /** How wide the photo is asked from the server, in pixels. */
  width?: number;
  /** The default is the name of the garment. */
  alt?: string;
  /** Fills a product box, which has to be `relative`. */
  isTile?: boolean;
  /** A photo is shown as it was taken: where pieces lie over each other, and in a box that is wider than it is high. */
  isWhole?: boolean;
  className?: string;
  isEager?: boolean;
}

/** The photo of a garment, or its drawing, about as large in every box. A photo with a background has the class `photo`: a box with a padding needs `has-[.photo]:p-0`, so that the photo fills it. */
export function GarmentPicture({
  item,
  width = 480,
  alt,
  isTile,
  isWhole,
  className,
  isEager,
}: GarmentPictureProps) {
  const photo = findShownPhoto(item);
  const drawing = photo ? '' : drawGarment(item);
  const bitmapUrl = useDrawingBitmap(drawing, chooseBitmapWidth(width));
  const isPhoto = !!photo && hasBackground(photo);
  const isFramed = isPhoto && !isWhole;
  const getUrl = isFramed ? getTileUrl : getMediaUrl;
  const showLoaded = useSoftArrival();
  return (
    <img
      onLoad={showLoaded}
      // not `cn`: what the caller asks for stays as it is
      className={clsx(isTile && IN_TILE, className, isPhoto && 'photo', isFramed && PHOTO)}
      src={photo ? getUrl(photo.id, width) : (bitmapUrl ?? drawing)}
      alt={alt ?? item.name}
      loading={isEager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
    />
  );
}
