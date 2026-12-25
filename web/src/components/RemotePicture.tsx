import { useState } from 'react';
import type { SavedLook } from '../../../shared/types.ts';
import { getLookPictureUrl, getMediaUrl } from '../lib/garment.ts';
import { useSoftArrival } from '../lib/motion/use-soft-arrival.ts';
import { Icon, type IconName } from './ui/Icon.tsx';

interface RemotePictureProps {
  src?: string;
  alt: string;
  /** Stands there when there is no picture. */
  icon: IconName;
  iconSize: number;
  onLoad?: ReturnType<typeof useSoftArrival>;
}

/** It fills what it stands in. */
function RemotePicture({ src, alt, icon, iconSize, onLoad }: RemotePictureProps) {
  const [isBroken, setIsBroken] = useState(false);
  if (src && !isBroken) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={onLoad}
        onError={() => setIsBroken(true)}
        className="size-full object-cover"
      />
    );
  }
  return (
    <span className="grid size-full place-items-center text-neutral-500">
      <Icon name={icon} size={iconSize} />
    </span>
  );
}

/** The picture of a saved look, fetched from Pinterest each time. */
export const PinPicture = ({ look }: { look: SavedLook }) => (
  <RemotePicture
    src={getLookPictureUrl(look.id)}
    alt={look.about}
    icon="photo"
    iconSize={24}
    onLoad={useSoftArrival()}
  />
);

interface ShopPictureProps {
  /** A media id. */
  id?: string;
  alt?: string;
  isSmall?: boolean;
}

/** The shop's picture, or a price tag when there is none. */
export const ShopPicture = ({ id, alt = '', isSmall }: ShopPictureProps) => (
  <RemotePicture
    src={id && getMediaUrl(id, isSmall ? 160 : 480)}
    alt={alt}
    icon="tag"
    iconSize={isSmall ? 18 : 28}
  />
);
