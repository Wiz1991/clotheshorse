import { useState } from 'react';
import { getMediaUrl } from '../lib/garment.ts';
import { Icon } from './ui/Icon.tsx';

export interface ShopPictureProps {
  /** A media id. */
  id?: string;
  alt?: string;
  isSmall?: boolean;
  /** How wide the picture is asked from the server, in pixels. */
  width?: number;
}

/** The shop's picture, or a price tag when there is none. */
export function ShopPicture({
  id,
  alt = '',
  isSmall,
  width = isSmall ? 160 : 480,
}: ShopPictureProps) {
  const [isBroken, setIsBroken] = useState(false);
  if (id && !isBroken) {
    return (
      <img
        src={getMediaUrl(id, width)}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setIsBroken(true)}
        className="size-full object-cover"
      />
    );
  }
  return (
    <span className="grid size-full place-items-center text-neutral-500">
      <Icon name="tag" size={isSmall ? 18 : 28} />
    </span>
  );
}
