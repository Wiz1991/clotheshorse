import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { findShownPhoto, getMediaUrl } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import type { GarmentViewsProps } from './GarmentViews.tsx';
import type { GarmentView } from './garment-views.ts';

/** All pictures small, a place to add one, and which one the wardrobe shows. */
export function ViewStrip({ item, pictures }: GarmentViewsProps) {
  const { s: state } = useApp();
  const { views, index: openIndex, goTo, setIsAdding } = pictures;
  return (
    <>
      <div
        className="-m-0.5 flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:none]"
        role="group"
        aria-label="Pictures"
      >
        {views.length > 1 &&
          views.map((view, index) => (
            <SmallPicture
              key={view.kind}
              view={view}
              isOpen={index === openIndex}
              onPick={() => goTo(index)}
            />
          ))}
        {state.role === 'owner' && <AddPictureButton onClick={() => setIsAdding(true)} />}
      </div>
      <MainPictureLine item={item} pictures={pictures} />
    </>
  );
}

interface SmallPictureProps {
  view: GarmentView;
  isOpen: boolean;
  onPick: () => void;
}

const SmallPicture = ({ view, isOpen, onPick }: SmallPictureProps) => (
  <button
    type="button"
    aria-pressed={isOpen}
    aria-label={view.name}
    title={view.name}
    onClick={onPick}
    className="h-20 w-16 shrink-0 bg-tile aria-pressed:outline aria-pressed:outline-foreground"
  >
    <img
      src={getMediaUrl(view.id, 160)}
      className={cn('size-full', view.hasBackground ? 'object-cover' : 'object-contain p-[7%]')}
      alt=""
      loading="lazy"
      draggable={false}
    />
  </button>
);

const AddPictureButton = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    className="grid h-20 w-16 shrink-0 place-content-center justify-items-center gap-1 border text-[11px] text-muted-foreground hover:text-foreground"
    onClick={onClick}
  >
    <Icon name="camera" size={20} />
    Add
  </button>
);

/** Only when there is more than one picture to choose from. */
function MainPictureLine({ item, pictures: { views, view } }: GarmentViewsProps) {
  const { act } = useApp();
  if (!view?.shownAs || views.filter(({ shownAs }) => shownAs).length < 2) {
    return null;
  }
  if (view.shownAs === findShownPhoto(item)?.kind) {
    return <p className="text-[13px] text-muted-foreground">{view.name}, main picture</p>;
  }
  const change = { photos: { shown: view.shownAs } };
  return (
    <Button
      variant="link"
      size="sm"
      className="justify-self-start px-0"
      onClick={() => act('PATCH', `/api/items/${item.id}`, change, 'Main picture changed')}
    >
      Use as main picture
    </Button>
  );
}
