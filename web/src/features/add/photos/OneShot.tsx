import { DeletePhotoButton } from '../../../components/DeletePhotoButton.tsx';
import { FileButton, type FileButtonProps } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { useApp } from '../../../lib/store.tsx';
import { able as canDo } from '../../../lib/words.ts';
import type { QueuedGarment } from '../photo-queue/index.ts';
import { PhotoCount } from './PhotoCount.tsx';
import { PhotoVerdict } from './PhotoVerdict.tsx';
import { ShotOutline } from './ShotOutline.tsx';
import { ShotPicker } from './ShotPicker.tsx';
import { nameShot, needsDecision, SHOT_WORDS } from './shot-words.ts';
import type { TakeFiles } from './use-arrivals.tsx';
import { useOneShot } from './use-one-shot.ts';

interface OneShotProps {
  garment?: QueuedGarment;
  take: TakeFiles;
}
interface ShotProps {
  garment?: QueuedGarment;
  shot: ReturnType<typeof useOneShot>;
}

/** One photo at a time, for a phone. */
export function OneShot({ garment, take }: OneShotProps) {
  const shot = useOneShot(garment, take);
  return (
    <div className="grid gap-4">
      <ShotPicture shot={shot} />
      <div className="flex min-h-6 items-center">
        <ShotStatus garment={garment} shot={shot} />
      </div>
      <div className="flex flex-wrap gap-2">
        <ShotButtons garment={garment} shot={shot} />
      </div>
      <ShotPicker
        garment={garment}
        selected={shot.isDone ? undefined : shot.slot}
        onSelect={shot.select}
      />
    </div>
  );
}

function ShotPicture({ shot }: Pick<ShotProps, 'shot'>) {
  const { slot, kind, photo } = shot;
  const name = nameShot(slot);
  return (
    <div className="relative h-[calc(100dvh-29rem)] max-h-[44dvh] min-h-48 overflow-hidden bg-tile">
      {photo?.url ? (
        <img
          src={photo.url}
          alt={`${name} photo`}
          className="absolute inset-0 size-full object-contain"
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center">
          <ShotOutline kind={kind} className="size-36" />
        </span>
      )}
      {photo && !shot.isDone && (
        <DeletePhotoButton label={`Delete ${name.toLowerCase()} photo`} onClick={shot.remove} />
      )}
    </div>
  );
}

function ShotStatus({ garment, shot }: ShotProps) {
  const { s: state } = useApp();
  if (shot.isDone) {
    return (
      <p className="flex items-center gap-2 text-sm" role="status">
        <StateIcon state="ok" />
        <PhotoCount garment={garment} />
      </p>
    );
  }
  if (shot.photo) {
    return <PhotoVerdict photo={shot.photo} />;
  }
  const { name, tip } = SHOT_WORDS[shot.kind];
  const isKeptOnly = shot.kind === 'label' && !canDo(state, 'read');
  return (
    <p className="text-sm">
      {name}
      <span className="ml-2 text-muted-foreground">
        {isKeptOnly ? 'Kept as a photo. This server does not read it' : tip}
      </span>
    </p>
  );
}

const CameraButton = ({
  children,
  ...button
}: Pick<FileButtonProps, 'children' | 'variant' | 'onFiles'>) => (
  <FileButton isCamera {...button}>
    <Icon name="camera" size={18} />
    {children}
  </FileButton>
);

interface LibraryButtonProps {
  onFiles: (files: File[]) => void;
  isMultiple?: boolean;
}

const LibraryButton = ({ onFiles, isMultiple }: LibraryButtonProps) => (
  <FileButton variant="outline" isMultiple={isMultiple} onFiles={onFiles}>
    Library
  </FileButton>
);

/** The camera is always the first button, so that it keeps the focus from one photo to the next. */
function ShotButtons({ garment, shot }: ShotProps) {
  const { photo } = shot;
  if (shot.isDone) {
    return (
      <>
        <CameraButton onFiles={shot.shootNextGarment}>Next item</CameraButton>
        {shot.canTakeMoreLabel && (
          <CameraButton variant="outline" onFiles={files => shot.shootMore('label', files)}>
            Add label
          </CameraButton>
        )}
        <LibraryButton onFiles={shot.shootNextGarment} isMultiple />
      </>
    );
  }
  if (!photo) {
    return (
      <>
        <CameraButton onFiles={shot.shoot}>Take photo</CameraButton>
        <LibraryButton onFiles={shot.shoot} isMultiple={!garment || shot.kind === 'label'} />
        <SkipButton garment={garment} shot={shot} />
      </>
    );
  }
  if (needsDecision(photo)) {
    return (
      <>
        <CameraButton onFiles={shot.shoot}>Retake</CameraButton>
        {photo.state === 'ask' && (
          <Button type="button" variant="outline" onClick={shot.allow}>
            Use anyway
          </Button>
        )}
        <LibraryButton onFiles={shot.shoot} />
      </>
    );
  }
  return (
    <>
      <CameraButton variant="outline" onFiles={shot.shoot}>
        Retake
      </CameraButton>
      {shot.canTakeMore && (
        <FileButton
          variant="outline"
          isMultiple
          onFiles={files => shot.shootMore(shot.kind, files)}
        >
          <Icon name="plus" size={18} />
          Add another
        </FileButton>
      )}
      <LibraryButton onFiles={shot.shoot} />
    </>
  );
}

/** Going on without the photo that is asked for. */
function SkipButton({ garment, shot }: ShotProps) {
  if (shot.kind === 'label' && garment && !garment.noLabel) {
    return (
      <Button type="button" variant="ghost" onClick={shot.skipLabel}>
        No label
      </Button>
    );
  }
  return (
    garment?.shots.front &&
    !shot.hasSelected && (
      <FileButton isCamera variant="ghost" onFiles={shot.shootNextGarment}>
        Next item
      </FileButton>
    )
  );
}
