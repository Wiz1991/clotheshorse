import { useState } from 'react';
import type { SavedLook } from '../../../shared/types.ts';
import { getLookPictureUrl } from '../lib/garment.ts';
import { useSoftArrival } from '../lib/motion/use-soft-arrival.ts';
import { Icon } from './ui/Icon.tsx';

/** The picture of a saved look, fetched from Pinterest each time. It fills what it stands in. */
export function PinPicture({ look }: { look: SavedLook }) {
  const [isBroken, setIsBroken] = useState(false);
  const showLoaded = useSoftArrival();
  if (isBroken) {
    return (
      <span className="grid size-full place-items-center text-neutral-500">
        <Icon name="photo" size={24} />
      </span>
    );
  }
  return (
    <img
      src={getLookPictureUrl(look.id)}
      alt={look.about}
      loading="lazy"
      decoding="async"
      onLoad={showLoaded}
      onError={() => setIsBroken(true)}
      className="size-full object-cover"
    />
  );
}
