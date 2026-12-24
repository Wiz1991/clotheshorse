// The picture of something that is not in the wardrobe yet.
import type { Item } from '../../../../shared/types.ts';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { drawGarment, getMediaUrl } from '../../lib/garment.ts';

const PLAIN: Partial<Item> = {
  hex: '#8d9096',
  pattern: 'plain',
  texture: 'jersey',
  name: '',
  photos: {},
};

/** The picture that stands for it: the one that was chosen, otherwise the neatest there is. */
function findPictureId({ photos = {} }: Partial<Item>) {
  const own = photos.front ?? photos.back;
  if (photos.shown === 'front' && own) {
    return own;
  }
  if (photos.shown === 'shop' && photos.shop) {
    return photos.shop;
  }
  return photos.flat ?? photos.cut ?? photos.shop ?? own ?? photos.texture ?? photos.label;
}

/** Cut out: it floats on the tile. Other photos fill it. */
export const isCutOut = ({ photos = {} }: Partial<Item>, pictureId: string) =>
  pictureId === photos.cut || pictureId === photos.flat;

export interface DraftPictureProps {
  item: Partial<Item>;
  /** How wide the photo is asked from the server, in pixels. */
  width?: number;
  /** For something of which not even the type is known. */
  icon: IconName;
  isSmall?: boolean;
}

export function DraftPicture({ item, width = 480, icon, isSmall }: DraftPictureProps) {
  const pictureId = findPictureId(item);
  if (!pictureId && !item.type) {
    return (
      <span className="grid size-full place-items-center text-neutral-400">
        <Icon name={icon} size={isSmall ? 20 : 28} />
      </span>
    );
  }
  const isFloating = !pictureId || isCutOut(item, pictureId);
  return (
    <img
      src={pictureId ? getMediaUrl(pictureId, width) : drawGarment({ ...PLAIN, ...item } as Item)}
      alt=""
      loading="lazy"
      draggable={false}
      className={cn('size-full', getFit(isFloating, isSmall))}
    />
  );
}

function getFit(isFloating: boolean, isSmall?: boolean) {
  if (!isFloating) {
    return 'object-cover';
  }
  return isSmall ? 'object-contain p-0.5' : 'object-contain p-[7%]';
}
