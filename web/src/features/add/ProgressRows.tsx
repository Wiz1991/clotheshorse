// Rows of "To review" for photos that are not a draft yet.
import { FileButton } from '../../components/FileButton.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import {
  addShot,
  allowShot,
  type QueuedGarment,
  type QueuedPhoto,
  removeGarment,
  retryGarment,
} from './photo-queue/index.ts';
import { PhotoCount } from './photos/PhotoCount.tsx';
import { describePhoto, SHOT_WORDS } from './photos/shot-words.ts';
import { findProblemShot, getFirstPicture } from './use-progress.ts';

/** A row of the list that waits, and the picture in it. */
export const REVIEW_ROW = 'flex items-center gap-3.5 py-2 pr-2';
export const REVIEW_PICTURE =
  'grid h-17 w-14 shrink-0 place-items-center overflow-hidden bg-tile text-neutral-400';

/** A photo that did not pass its check, or could not be sent. Nothing happens to it until someone says so. */
export function HeldPhotoRow({ garment }: { garment: QueuedGarment }) {
  const kind = findProblemShot(garment) ?? 'front';
  const photo = garment.shots[kind]!;
  const isBroken = photo.state === 'failed' || !!garment.stuck;
  return (
    <li className={cn(REVIEW_ROW, 'max-sm:flex-wrap')}>
      <span className={cn(REVIEW_PICTURE, 'lg:ml-2')}>
        {photo.url ? (
          <img src={photo.url} alt="" className="size-full object-cover" />
        ) : (
          <Icon name="camera" />
        )}
      </span>
      <span className="min-w-0 flex-1 text-[15px] leading-snug">
        {SHOT_WORDS[kind].name} photo
        <span className={cn('block text-sm', isBroken ? 'text-destructive' : 'text-warn')}>
          {describeHeld(garment, photo, isBroken)}
        </span>
      </span>
      <span className="flex items-center gap-2 max-sm:order-last max-sm:w-full">
        {isBroken && photo.check && (
          <Button
            type="button"
            variant="outline"
            className="max-sm:flex-1"
            onClick={() => retryGarment(garment.id)}
          >
            <Icon name="refresh" size={18} />
            Try again
          </Button>
        )}
        {!isBroken && (
          <Button
            type="button"
            variant="outline"
            className="max-sm:flex-1"
            onClick={() => allowShot(garment.id, kind)}
          >
            Use anyway
          </Button>
        )}
        <FileButton
          variant="outline"
          className="max-sm:flex-1"
          onFiles={([file]) => addShot(kind, file, garment.id)}
        >
          Replace
        </FileButton>
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Delete photo"
        title="Delete photo"
        onClick={() => removeGarment(garment.id)}
      >
        <Icon name="close" size={18} />
      </Button>
    </li>
  );
}

function describeHeld(garment: QueuedGarment, photo: QueuedPhoto, isBroken: boolean) {
  if (isBroken) {
    return photo.error ?? garment.error ?? 'Not sent';
  }
  return describePhoto(photo) || 'Check the photo';
}

/** The one that is being photographed. */
export const UnfinishedRow = ({ garment }: { garment: QueuedGarment }) => (
  <li className={REVIEW_ROW}>
    <span className={cn(REVIEW_PICTURE, 'lg:ml-2')}>
      <img src={getFirstPicture(garment)} alt="" className="size-full object-cover" />
    </span>
    <span className="min-w-0 flex-1 text-[15px] leading-snug">
      Unfinished item
      <span className="block text-sm text-muted-foreground">
        <PhotoCount garment={garment} />
      </span>
    </span>
    <Button asChild variant="outline">
      <a href="#add-photos">Continue</a>
    </Button>
  </li>
);
