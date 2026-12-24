import { useState } from 'react';
import { FileInput } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { cn } from '../../../lib/cn.ts';
import {
  allowShot,
  type QueuedGarment,
  type QueuedPhoto,
  removeShot,
  SHOTS,
  type ShotKind,
} from '../photo-queue/index.ts';
import { DeletePhotoButton } from './DeletePhotoButton.tsx';
import { PhotoVerdict } from './PhotoVerdict.tsx';
import { ShotOutline } from './ShotOutline.tsx';
import { SHOT_WORDS } from './shot-words.ts';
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
            canTakeSeveral={kind === 'front' && isEmpty}
            onFiles={files => take(files, kind)}
            onDelete={() => garment && removeShot(garment.id, kind)}
          />
          <h2 className="text-sm font-normal">{SHOT_WORDS[kind].name}</h2>
          <ShotNote
            kind={kind}
            photo={shots[kind]}
            onAllow={() => garment && allowShot(garment.id, kind)}
          />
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

interface ShotNoteProps {
  kind: ShotKind;
  photo?: QueuedPhoto;
  onAllow: () => void;
}

/** How to take it, and then how it came out. */
function ShotNote({ kind, photo, onAllow }: ShotNoteProps) {
  if (!photo) {
    return <p className="text-[13px] text-muted-foreground">{SHOT_WORDS[kind].tip}</p>;
  }
  return (
    <div className="mt-1 grid justify-items-start gap-2">
      <PhotoVerdict photo={photo} />
      {photo.state === 'ask' && (
        <Button type="button" variant="outline" size="sm" onClick={onAllow}>
          Use anyway
        </Button>
      )}
    </div>
  );
}
