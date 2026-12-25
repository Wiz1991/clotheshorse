// The photos of the person that try-ons and the stylist work from. They stay on this server until one of the two is asked for.

import { useRef, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { type ApiFail } from '../../lib/api.ts';
import { cn } from '../../lib/cn.ts';
import { getMediaUrl } from '../../lib/garment.ts';
import type { Kind } from '../../lib/pose/index.ts';
import { useApp } from '../../lib/store.tsx';
import { usePhotoConsent } from '../you/use-photo-consent.tsx';
import { findLatestPhoto, PHOTO_KINDS, PHOTO_NAMES } from './body-photos.ts';
import { BodyCamera } from './camera/BodyCamera.tsx';
import { PhotoBusy } from './PhotoBusy.tsx';
import { PosePicture } from './PoseOutline.tsx';
import { saveBodyPhoto } from './save-body-photo.ts';

/** A photo the server is not sure about, and why. */
interface DoubtfulPhoto {
  kind: Kind;
  file: File;
  reason: string;
}

function useAddPhoto() {
  const { say, refresh } = useApp();
  const [sending, setSending] = useState<Kind | null>(null);
  const [doubt, setDoubt] = useState<DoubtfulPhoto | null>(null);
  const add = async (kind: Kind, file: File, isAccepted = false) => {
    setDoubt(null);
    setSending(kind);
    try {
      await saveBodyPhoto(kind, file, isAccepted);
      await refresh();
      say('Added');
    } catch (error) {
      const failure = error as ApiFail;
      if (failure.code === 'photo_check') {
        setDoubt({ kind, file, reason: failure.message });
      } else {
        say(failure.message, { bad: true });
      }
    }
    setSending(null);
  };
  return { sending, doubt, dropDoubt: () => setDoubt(null), add };
}

interface BodyPhotosProps {
  kinds?: Kind[];
  className?: string;
}

export function BodyPhotos({
  kinds = PHOTO_KINDS,
  className = 'grid-cols-3 sm:grid-cols-5',
}: BodyPhotosProps) {
  const { askFirst, sheet: consentSheet } = usePhotoConsent();
  const { sending, doubt, dropDoubt, add } = useAddPhoto();
  const [cameraKind, setCameraKind] = useState<Kind | null>(null);
  return (
    <>
      <ul className={cn('grid gap-x-2 gap-y-1', className)}>
        {kinds.map(kind => (
          <PhotoBox
            key={kind}
            kind={kind}
            isBusy={sending === kind}
            isLocked={!!sending}
            onAdd={file => askFirst(() => add(kind, file), file)}
            onOpenCamera={() => setCameraKind(kind)}
          />
        ))}
      </ul>
      {consentSheet}
      {cameraKind && <BodyCamera kinds={[cameraKind]} close={() => setCameraKind(null)} />}
      {doubt && (
        <DoubtSheet
          doubt={doubt}
          onAccept={() => add(doubt.kind, doubt.file, true)}
          close={dropDoubt}
        />
      )}
    </>
  );
}

interface PhotoBoxProps {
  kind: Kind;
  isBusy: boolean;
  /** Another photo is being sent. */
  isLocked: boolean;
  onAdd: (file: File) => void;
  onOpenCamera: () => void;
}

function PhotoBox({ kind, isBusy, isLocked, onAdd, onOpenCamera }: PhotoBoxProps) {
  const { s: state, act } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const photo = findLatestPhoto(state.bodyPhotos, kind);
  const name = PHOTO_NAMES[kind];
  const remove = (id: string) => act('DELETE', `/api/body/photos/${id}`, undefined, 'Deleted');
  return (
    <li>
      <DropdownMenu>
        <DropdownMenuTrigger
          className="relative block aspect-[2/3] w-full overflow-hidden bg-tile text-neutral-900"
          aria-label={`${name} photo`}
          disabled={isLocked}
        >
          {photo ? (
            <img
              src={getMediaUrl(photo.id, 480)}
              alt=""
              className="absolute inset-0 size-full object-cover object-top"
            />
          ) : (
            <EmptyPhoto kind={kind} />
          )}
          {isBusy && <PhotoBusy />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem className="min-h-11" onSelect={onOpenCamera}>
            Take photo
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11" onSelect={() => input.current?.click()}>
            Choose photo
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <input
        ref={input}
        type="file"
        className="hidden"
        accept="image/jpeg,image/png,image/webp"
        aria-label={`${photo ? 'Replace' : 'Add'} the photo of your ${name.toLowerCase()}`}
        disabled={isLocked}
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) {
            onAdd(file);
          }
          event.target.value = '';
        }}
      />
      <div className="flex min-h-11 items-center justify-between gap-1 text-[13px]">
        <span className="truncate">{name}</span>
        {photo && (
          <IconButton
            icon="trash"
            label={`Delete ${name.toLowerCase()} photo`}
            title="Delete"
            iconSize={16}
            className="-mr-2 shrink-0"
            onClick={() => remove(photo.id)}
          />
        )}
      </div>
    </li>
  );
}

/** The pose as an example, with a camera on it. */
const EmptyPhoto = ({ kind }: { kind: Kind }) => (
  <>
    <PosePicture kind={kind} />
    <span className="absolute inset-0 grid place-items-center">
      <span className="grid size-10 place-items-center rounded-full bg-white">
        <Icon name="camera" />
      </span>
    </span>
  </>
);

interface DoubtSheetProps {
  doubt: DoubtfulPhoto;
  onAccept: () => void;
  close: () => void;
}

const DoubtSheet = ({ doubt, onAccept, close }: DoubtSheetProps) => (
  <Sheet title="Check photo" close={close}>
    <p className="text-sm">{doubt.reason}</p>
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={onAccept}>
        Use anyway
      </Button>
      <Button onClick={close}>Choose another</Button>
    </div>
  </Sheet>
);
