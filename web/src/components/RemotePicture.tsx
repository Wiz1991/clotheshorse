import { clsx } from 'clsx';
import { useState } from 'react';
import type { SavedLook } from '../../../shared/types.ts';
import { getLookPictureUrl, getMediaUrl, getTileUrl } from '../lib/garment.ts';
import { useSoftArrival } from '../lib/motion/use-soft-arrival.ts';
import { Icon, type IconName } from './ui/Icon.tsx';

interface RemotePictureProps {
  src?: string;
  alt: string;
  /** Stands there when there is no picture. */
  icon: IconName;
  iconSize: number;
  onLoad?: ReturnType<typeof useSoftArrival>;
  /** The white around a product takes the colour of the box. */
  isTile?: boolean;
}

/** It fills what it stands in. */
function RemotePicture({ src, alt, icon, iconSize, onLoad, isTile }: RemotePictureProps) {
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
        className={clsx('size-full object-cover', isTile && 'mix-blend-multiply')}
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
  /** For a product box, with the garment as large as in every other one. */
  isTile?: boolean;
}

/** The shop's picture, or a price tag when there is none. */
export const ShopPicture = ({ id, alt = '', isSmall, isTile }: ShopPictureProps) => (
  <RemotePicture
    src={id && (isTile ? getTileUrl(id, 480) : getMediaUrl(id, isSmall ? 160 : 480))}
    isTile={isTile}
    alt={alt}
    icon="tag"
    iconSize={isSmall ? 18 : 28}
  />
);
