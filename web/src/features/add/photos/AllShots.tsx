import { useState } from 'react';
import { DeletePhotoButton } from '../../../components/DeletePhotoButton.tsx';
import { FileInput } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { cn } from '../../../lib/cn.ts';
import {
  addMore,
  addShot,
  allowShot,
  findFreeSlot,
  listSlots,
  numberOf,
  type QueuedGarment,
  type QueuedPhoto,
  removeShot,
  SHOTS,
  type ShotKind,
} from '../photo-queue/index.ts';
import { PhotoVerdict } from './PhotoVerdict.tsx';
import { ShotOutline } from './ShotOutline.tsx';
import { describePhoto, nameShot, SHOT_WORDS } from './shot-words.ts';
import type { TakeFiles } from './use-arrivals.tsx';

export interface AllShotsProps {
  garment?: QueuedGarment;
  take: TakeFiles;
  isInPanel?: boolean;
}

/** The four photos next to each other. Files can be dropped on each. */
export function AllShots({ garment, take, isInPanel }: AllShotsProps) {
  const [draggedOver, setDraggedOver] = useState<ShotKind | null>(null);
  const shots = garment?.shots ?? {};
  const isEmpty = !Object.keys(shots).length;
  return (
    <div className={cn('grid grid-cols-2 gap-x-2 gap-y-7', !isInPanel && 'md:grid-cols-4')}>
      {SHOTS.map(kind => (
        <section
          key={kind}
          aria-label={SHOT_WORDS[kind].name}
          onDragOver={event => {
            event.preventDefault();
            setDraggedOver(kind);
          }}
          onDragLeave={() => setDraggedOver(null)}
          onDrop={event => {
            event.preventDefault();
            // the page takes dropped files too
            event.stopPropagation();
            setDraggedOver(null);
            take([...event.dataTransfer.files], kind);
          }}
        >
          <ShotBox
            kind={kind}
            photo={shots[kind]}
            isDraggedOver={draggedOver === kind}
            canTakeSeveral={!shots[kind] && (kind !== 'front' || isEmpty)}
            onFiles={files => (shots[kind] ? addShot(kind, files[0]) : take(files, kind))}
            onDelete={() => garment && removeShot(garment.id, kind)}
          />
          {garment && shots[kind] && (
            <MoreShots garment={garment} kind={kind} onFiles={files => addMore(kind, files)} />
          )}
          <h2 className="text-sm font-normal">{SHOT_WORDS[kind].name}</h2>
          <ShotNotes kind={kind} garment={garment} />
        </section>
      ))}
    </div>
  );
}

interface ShotBoxProps {
  kind: ShotKind;
  photo?: QueuedPhoto;
  isDraggedOver: boolean;
  canTakeSeveral: boolean;
  onFiles: (files: File[]) => void;
  onDelete: () => void;
}

function ShotBox({ kind, photo, isDraggedOver, canTakeSeveral, onFiles, onDelete }: ShotBoxProps) {
  const name = SHOT_WORDS[kind].name.toLowerCase();
  return (
    <div className="relative mb-2.5">
      <label
        className={cn(
          'relative block aspect-[4/5] cursor-pointer overflow-hidden bg-tile has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
          isDraggedOver && 'outline-2 outline-foreground',
        )}
      >
        {photo?.url ? (
          <img src={photo.url} alt="" className="absolute inset-0 size-full object-contain" />
        ) : (
          <span className="absolute inset-0 grid place-items-center">
            <ShotOutline kind={kind} className="size-32" />
          </span>
        )}
        {!photo && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 bg-white px-2 py-1 text-xs font-normal text-neutral-900">
            <Icon name="plus" size={14} />
            Add
          </span>
        )}
        <FileInput
          isMultiple={canTakeSeveral}
          onFiles={onFiles}
          label={`${photo ? 'Replace' : 'Add'} ${name} photo`}
        />
      </label>
      {photo && <DeletePhotoButton label={`Delete ${name} photo`} onClick={onDelete} />}
    </div>
  );
}

interface MoreShotsProps {
  garment: QueuedGarment;
  kind: ShotKind;
  onFiles: (files: File[]) => void;
}

/** The other photos of the same kind, small, and room for one more. */
function MoreShots({ garment, kind, onFiles }: MoreShotsProps) {
  const name = SHOT_WORDS[kind].name.toLowerCase();
  return (
    <div className="mb-2.5 flex flex-wrap gap-2">
      {listSlots(garment, [kind])
        .slice(1)
        .map(slot => (
          <span key={slot} className="relative h-17 w-14 overflow-hidden bg-tile">
            <img
              src={garment.shots[slot]?.url}
              alt={`${nameShot(slot)} photo`}
              className="size-full object-cover"
            />
            <DeletePhotoButton
              label={`Delete ${nameShot(slot).toLowerCase()} photo`}
              onClick={() => removeShot(garment.id, slot)}
            />
          </span>
        ))}
      {findFreeSlot(garment, kind) && (
        <label
          title="Add another"
          className="relative grid h-17 w-14 cursor-pointer place-items-center border border-dashed text-muted-foreground hover:border-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring"
        >
          <Icon name="plus" size={18} />
          <FileInput isMultiple onFiles={onFiles} label={`Add another ${name} photo`} />
        </label>
      )}
    </div>
  );
}

/** How to take it, and then how each one came out. */
function ShotNotes({ kind, garment }: { kind: ShotKind; garment?: QueuedGarment }) {
  const slots = garment ? listSlots(garment, [kind]) : [];
  if (!garment || !slots.length) {
    return <p className="text-[13px] text-muted-foreground">{SHOT_WORDS[kind].tip}</p>;
  }
  // the others are only spoken of when something is wrong with them
  const shown = slots.filter((slot, index) => !index || describePhoto(garment.shots[slot]!));
  return (
    <div className="mt-1 grid justify-items-start gap-2">
      {shown.map(slot => {
        const photo = garment.shots[slot]!;
        return (
          <div key={slot} className="grid justify-items-start gap-2">
            {numberOf(slot) > 1 && (
              <span className="text-[13px] text-muted-foreground">{nameShot(slot)}</span>
            )}
            <PhotoVerdict photo={photo} />
            {photo.state === 'ask' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => allowShot(garment.id, slot)}
              >
                Use anyway
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
