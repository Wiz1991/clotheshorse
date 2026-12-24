import { FileInput } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { cn } from '../../../lib/cn.ts';
import { getMediaUrl } from '../../../lib/garment.ts';
import { FAULT, type Kind, POSES } from '../../../lib/pose/index.ts';
import { useApp } from '../../../lib/store.tsx';
import { PhotoBusy } from '../PhotoBusy.tsx';
import { PosePicture } from '../PoseOutline.tsx';
import type { BodyShot } from './body-shot.ts';

export interface ShotCardProps {
  kind: Kind;
  shot?: BodyShot;
  isBusy: boolean;
  isChoosingFiles: boolean;
  /** One of the photos has a fault, so all leave the line for it. */
  hasRoomForFault: boolean;
  onRetake: () => void;
  onChooseFile: (file: File) => void;
}

function writeButton(isChoosingFiles: boolean, hasPhoto: boolean) {
  if (isChoosingFiles) {
    return hasPhoto ? 'Change' : 'Choose';
  }
  return hasPhoto ? 'Retake' : 'Take';
}

/** The new photo of a pose, or the saved one, or an example. */
export function ShotCard({
  kind,
  shot,
  isBusy,
  isChoosingFiles,
  hasRoomForFault,
  onRetake,
  onChooseFile,
}: ShotCardProps) {
  const { s: state } = useApp();
  const saved = state.bodyPhotos.find(photo => photo.kind === kind);
  const url = shot?.url ?? (saved && getMediaUrl(saved.id, 480));
  const { name } = POSES[kind];
  const fault = shot?.faults[0];
  const action = writeButton(isChoosingFiles, !!url);
  const label = `${action} ${name.toLowerCase()} photo`;
  return (
    <li className="text-sm">
      <div className="relative mb-2 aspect-[2/3] overflow-hidden bg-tile">
        {url ? (
          <img
            src={url}
            alt={`${name} photo`}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <PosePicture kind={kind} />
        )}
        {isBusy && <PhotoBusy />}
      </div>
      {name}
      <span
        className={cn(
          'flex items-center gap-1 text-[13px] text-muted-foreground',
          hasRoomForFault && 'min-h-5',
        )}
        role="status"
      >
        {fault && (
          <>
            <StateIcon state="warn" />
            {FAULT[fault][1]}
          </>
        )}
      </span>
      {isChoosingFiles ? (
        <Button
          asChild
          variant="outline"
          size="sm"
          className="relative mt-2 w-full px-2 has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
        >
          <label>
            {action}
            <FileInput label={label} onFiles={files => onChooseFile(files[0])} />
          </label>
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="mt-2 w-full px-2"
          aria-label={label}
          onClick={onRetake}
        >
          {action}
        </Button>
      )}
    </li>
  );
}
