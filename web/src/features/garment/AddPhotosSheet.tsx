import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { getMediaUrl } from '../../lib/garment.ts';
import { PhotoInput } from './PhotoInput.tsx';
import type { PhotoKind } from './use-photo-upload.ts';

const PHOTOS: { kind: PhotoKind; name: string; tip: string }[] = [
  { kind: 'front', name: 'Front', tip: 'Whole garment, flat or on a hanger' },
  { kind: 'back', name: 'Back', tip: 'Turned over' },
  { kind: 'texture', name: 'Close-up', tip: 'Fabric, sharp' },
  { kind: 'label', name: 'Label', tip: 'Flat, text readable' },
];

export interface AddPhotosSheetProps {
  item: Item;
  onPick: (kind: PhotoKind, file: File) => void;
  close: () => void;
}

/** The photos worth having of a garment, each with a place to add or replace it. */
export function AddPhotosSheet({ item, onPick, close }: AddPhotosSheetProps) {
  const pick = (kind: PhotoKind, file: File | null) => {
    if (file) {
      close();
      onPick(kind, file);
    }
  };
  return (
    <Sheet title="Photos" close={close}>
      <ul className="divide-y">
        {PHOTOS.map(({ kind, name, tip }) => {
          const photo = item.photos[kind];
          const verb = photo ? 'Replace' : 'Add';
          return (
            <li
              key={kind}
              className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 py-3"
            >
              <span className="grid h-16 w-14 place-items-center overflow-hidden bg-tile text-neutral-500">
                {photo ? (
                  <img className="size-full object-cover" src={getMediaUrl(photo, 160)} alt="" />
                ) : (
                  <Icon name="camera" />
                )}
              </span>
              <div className="text-sm">
                {name}
                <p className="text-[13px] text-muted-foreground">{tip}</p>
              </div>
              <Button asChild variant="outline" size="sm" className="relative">
                <label>
                  {verb}
                  <PhotoInput label={`${verb} ${name}`} onPick={file => pick(kind, file)} />
                </label>
              </Button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
