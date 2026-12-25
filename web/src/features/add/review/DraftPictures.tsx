import { type ReactNode, useState } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { cn } from '../../../lib/cn.ts';
import { getMediaUrl } from '../../../lib/garment.ts';
import { useApp } from '../../../lib/store.tsx';
import { DraftPicture, findPictureId, isFloatingPicture } from '../DraftPicture.tsx';
import { SOURCE_ICONS } from '../drafts/draft-words.ts';

interface NamedPicture {
  id: string;
  name: string;
}

/** Each picture once, the one it will get first. */
function listPictures(item: Partial<Item>): NamedPicture[] {
  const { photos = {} } = item;
  const all: [string | undefined, string][] = [
    [photos.shop, 'Shop'],
    [photos.flat, 'AI image'],
    [photos.front ?? photos.back, 'Photo'],
    [photos.texture, 'Fabric'],
    [photos.label, 'Label'],
    ...(photos.labelMore ?? []).map((id, index): [string, string] => [id, `Label ${index + 2}`]),
    [photos.back, 'Back'],
  ];
  const pictures = new Map<string, NamedPicture>();
  for (const [id, name] of all) {
    if (id && !pictures.has(id)) {
      pictures.set(id, { id, name });
    }
  }
  const mainId = findPictureId(item);
  return [...pictures.values()].sort(
    (one, other) => Number(other.id === mainId) - Number(one.id === mainId),
  );
}

const isLabelPhoto = ({ photos }: Partial<Item>, id: string) =>
  photos?.label === id || !!photos?.labelMore?.includes(id);

export interface DraftPicturesProps {
  draft: Draft;
  item: Partial<Item>;
  /** Goes beside the picture. */
  children: ReactNode;
}

/** The picture it will get, and small beside it what that was made from, so a mistake shows at a glance. All of them open larger. */
export function DraftPictures({ draft, item, children }: DraftPicturesProps) {
  const [enlarged, setEnlarged] = useState<NamedPicture | null>(null);
  const { act } = useApp();
  const [main, ...others] = listPictures(item);
  /** The rest of the label is read again without it. */
  const deleteLabel = (id: string) => {
    setEnlarged(null);
    act('DELETE', `/api/drafts/${draft.id}/label/${id}`, undefined, 'Photo deleted');
  };
  return (
    <div className="flex gap-4">
      {main ? (
        <MainPicture item={item} picture={main} onClick={() => setEnlarged(main)} />
      ) : (
        <div className="h-36 w-30 shrink-0 overflow-hidden bg-tile">
          <DraftPicture item={{ ...item, photos: {} }} icon={SOURCE_ICONS[draft.from]} />
        </div>
      )}
      <div className="grid min-w-0 flex-1 content-start gap-2">
        {children}
        {others.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {others.map(picture => (
              <SmallPicture
                key={picture.id}
                item={item}
                picture={picture}
                onClick={() => setEnlarged(picture)}
              />
            ))}
          </div>
        )}
        {item.photos?.worn === 'busy' && <Spinner label="Extracting the clothing" />}
        <PictureSwitch draft={draft} item={item} />
      </div>
      {enlarged && (
        <Sheet isWide title={enlarged.name} close={() => setEnlarged(null)}>
          <img
            className="max-h-[75dvh] w-full bg-tile object-contain"
            src={getMediaUrl(enlarged.id, 1600)}
            alt={enlarged.name}
          />
          {draft.state !== 'working' && isLabelPhoto(item, enlarged.id) && (
            <Button type="button" variant="outline" onClick={() => deleteLabel(enlarged.id)}>
              <Icon name="trash" size={18} />
              Delete
            </Button>
          )}
        </Sheet>
      )}
    </div>
  );
}

interface PictureButtonProps {
  item: Partial<Item>;
  picture: NamedPicture;
  onClick: () => void;
}

const MainPicture = ({ item, picture, onClick }: PictureButtonProps) => (
  <button
    type="button"
    className="relative h-36 w-30 shrink-0 overflow-hidden bg-tile"
    aria-label={`${picture.name}, larger`}
    onClick={onClick}
  >
    <img
      src={getMediaUrl(picture.id, 480)}
      alt=""
      className={cn(
        'size-full',
        isFloatingPicture(item, picture.id) ? 'object-contain p-[7%]' : 'object-cover',
      )}
    />
    <span className="absolute bottom-1.5 left-1.5 bg-white px-1.5 py-0.5 text-xs text-neutral-900">
      {picture.name}
    </span>
  </button>
);

const SmallPicture = ({ item, picture, onClick }: PictureButtonProps) => (
  <button
    type="button"
    className="h-14 w-11 overflow-hidden bg-tile"
    aria-label={`${picture.name}, larger`}
    title={picture.name}
    onClick={onClick}
  >
    <img
      src={getMediaUrl(picture.id, 160)}
      alt=""
      className={cn(
        'size-full',
        isFloatingPicture(item, picture.id) ? 'object-contain p-0.5' : 'object-cover',
      )}
    />
  </button>
);

/** Changes which of the two stands for it, when there is a picture of the shop and one that was made. */
function PictureSwitch({ draft, item }: Pick<DraftPicturesProps, 'draft' | 'item'>) {
  const { act } = useApp();
  const { flat, shop, shown } = item.photos ?? {};
  if (!flat || !shop) {
    return null;
  }
  const isShopShown = shown === 'shop';
  const change = () =>
    act('PATCH', `/api/drafts/${draft.id}`, {
      item: { photos: { shown: isShopShown ? 'flat' : 'shop' } },
    });
  return (
    <Button
      type="button"
      variant="link"
      size="sm"
      className="justify-self-start px-0"
      onClick={change}
    >
      {isShopShown ? 'Use AI image' : 'Use shop photo'}
    </Button>
  );
}
