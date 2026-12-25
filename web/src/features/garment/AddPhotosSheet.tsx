import type { Item } from '../../../../shared/types.ts';
import { DeletePhotoButton } from '../../components/DeletePhotoButton.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { getMediaUrl } from '../../lib/garment.ts';
import { PhotoInput } from './PhotoInput.tsx';
import { labelPhotos, type PhotoKind } from './use-photo-upload.ts';

const PHOTOS: { kind: PhotoKind; name: string; tip: string }[] = [
  { kind: 'front', name: 'Front', tip: 'Whole garment, flat or on a hanger' },
  { kind: 'back', name: 'Back', tip: 'Turned over' },
  { kind: 'texture', name: 'Close-up', tip: 'Fabric, sharp' },
  { kind: 'label', name: 'Label', tip: 'Every part of it, text readable' },
];

export interface AddPhotosSheetProps {
  item: Item;
  onPick: (kind: PhotoKind, files: File[]) => void;
  /** Another one beside the one that is there. */
  onPickMore: (kind: PhotoKind, files: File[]) => void;
  onDeleteLabel: (media: string) => void;
  close: () => void;
}

/** The photos worth having of a garment, each with a place to add or replace it. */
export function AddPhotosSheet({
  item,
  onPick,
  onPickMore,
  onDeleteLabel,
  close,
}: AddPhotosSheetProps) {
  const closeAnd = (add: AddPhotosSheetProps['onPick'], kind: PhotoKind) => (files: File[]) => {
    close();
    add(kind, files);
  };
  return (
    <Sheet title="Photos" close={close}>
      <ul className="divide-y">
        {PHOTOS.map(({ kind, name, tip }) => {
          const photo = item.photos[kind];
          // the parts of a label are read together, so a new photo never takes the place of one
          const isLabel = kind === 'label';
          const verb = photo && !isLabel ? 'Replace' : 'Add';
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
              <span className="flex gap-2">
                <Button asChild variant="outline" size="sm" className="relative">
                  <label>
                    {verb}
                    <PhotoInput
                      isMultiple={isLabel}
                      label={`${verb} ${name}`}
                      onPick={closeAnd(onPick, kind)}
                    />
                  </label>
                </Button>
                {photo && !isLabel && (
                  <Button asChild variant="outline" size="sm" className="relative">
                    <label title="Add another">
                      <Icon name="plus" size={16} />
                      <PhotoInput
                        isMultiple
                        label={`Add another ${name}`}
                        onPick={closeAnd(onPickMore, kind)}
                      />
                    </label>
                  </Button>
                )}
              </span>
              {isLabel && photo && (
                <div className="col-span-full flex flex-wrap gap-2">
                  {labelPhotos(item).map((id, index) => (
                    <span key={id} className="relative h-17 w-14 overflow-hidden bg-tile">
                      <img className="size-full object-cover" src={getMediaUrl(id, 160)} alt="" />
                      <DeletePhotoButton
                        label={`Delete label photo ${index + 1}`}
                        onClick={() => onDeleteLabel(id)}
                      />
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
