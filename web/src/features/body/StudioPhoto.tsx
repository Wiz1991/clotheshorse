// One good picture of the person, made by AI from their own photos. Try-ons start from the one they choose.

import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  chosenStudioPhoto,
  isStudioPhoto,
  STUDIO_POSES,
  type StudioPose,
} from '../../../../shared/studio.ts';
import { type State } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { getMediaUrl } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { usePhotoConsent } from '../you/use-photo-consent.tsx';
import { usePhotoServices } from '../you/use-photo-services.ts';
import { findLatestPhoto } from './body-photos.ts';

/** What has to be there first, in words for the person. */
function findMissing({ bodyPhotos }: State): string {
  const hasFront = !!findLatestPhoto(bodyPhotos, 'front');
  const hasFace = !!findLatestPhoto(bodyPhotos, 'face');
  if (!hasFront) {
    return hasFace ? 'Add a front photo first' : 'Add a front and a face photo first';
  }
  return hasFace ? '' : 'Add a face photo first';
}

/** The studio photo that is used, the ones to choose from, and what can be done with them. */
function useStudioPhoto() {
  const { s: state, act } = useApp();
  const [pose, setPose] = useState<StudioPose>('relaxed');
  const [isBusy, setIsBusy] = useState(false);
  const chosen = chosenStudioPhoto(state.bodyPhotos);
  const orders = state.tryons
    .filter(isStudioPhoto)
    .sort((one, other) => other.created - one.created);
  const latest = orders[0];

  const run = async (deed: () => Promise<unknown>) => {
    setIsBusy(true);
    await deed();
    setIsBusy(false);
  };
  return {
    chosen,
    /** Not the one in use: that one is shown by itself. */
    choices: orders.filter(({ state: at, media }) => at === 'ready' && media !== chosen?.id),
    working: orders.find(order => order.state === 'working'),
    /** Only while it is the last thing that happened. */
    error: latest?.state === 'failed' ? (latest.error ?? 'No picture this time') : '',
    missing: findMissing(state),
    isBusy,
    pose,
    setPose,
    make: () => run(() => act('POST', '/api/body/studio', { pose })),
    choose: (id: string) =>
      run(() => act('POST', `/api/body/studio/${id}/choose`, {}, 'Used for try-ons')),
    discard: (id: string) => run(() => act('DELETE', `/api/tryon/${id}`, undefined, 'Deleted')),
    remove: () => run(() => act('DELETE', `/api/body/photos/${chosen?.id}`, undefined, 'Deleted')),
  };
}

const POSE_NAMES: Record<StudioPose, string> = {
  relaxed: 'Relaxed',
  pocket: 'Pocket',
  walking: 'Walking',
  turned: 'Turned',
};

export function StudioPhoto() {
  const studio = useStudioPhoto();
  const { askFirst, sheet: consentSheet } = usePhotoConsent();
  const service = usePhotoServices(true)?.tryon;
  const { chosen, choices, working, error, missing, isBusy } = studio;
  const hasAny = !!chosen || choices.length > 0;
  return (
    <div className="grid gap-4">
      <p className="max-w-prose text-[15px] text-muted-foreground">
        You as a model in a studio, made from your photos. Try-ons start from it.
      </p>
      {(hasAny || working) && (
        <ul className="grid grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-4">
          {working && (
            <li className="grid aspect-[2/3] place-content-center justify-items-center gap-3 bg-card p-3 text-center text-sm">
              <Spinner />
              <span role="status">{working.step || 'Making the picture'}</span>
            </li>
          )}
          {chosen && (
            <StudioPicture
              media={chosen.id}
              name="In use"
              isBusy={isBusy}
              onDelete={studio.remove}
            />
          )}
          {choices.map(choice => (
            <StudioPicture
              key={choice.id}
              media={choice.media!}
              name="Not used"
              isBusy={isBusy}
              onDelete={() => studio.discard(choice.id)}
            >
              <Button size="sm" disabled={isBusy} onClick={() => studio.choose(choice.id)}>
                Use
              </Button>
            </StudioPicture>
          ))}
        </ul>
      )}
      {error && !working && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
      <div className="grid gap-1.5">
        <p className="text-sm text-muted-foreground">Pose</p>
        <SegmentedControl
          label="Pose"
          value={studio.pose}
          onChange={studio.setPose}
          options={STUDIO_POSES.map(pose => [pose, POSE_NAMES[pose]])}
        />
      </div>
      <div className="grid justify-items-start gap-2">
        <Button
          variant={hasAny ? 'outline' : 'default'}
          disabled={!!missing || !!working || isBusy}
          onClick={() => askFirst(studio.make)}
        >
          <Icon name={hasAny ? 'refresh' : 'camera'} size={18} />
          {hasAny ? 'Make another' : 'Make studio photo'}
        </Button>
        <p className="text-[13px] text-muted-foreground">
          {missing || `Sends your photos${service ? ` to ${service}` : ''}. About 1 minute`}
        </p>
      </div>
      {consentSheet}
    </div>
  );
}

interface StudioPictureProps {
  media: string;
  name: string;
  isBusy: boolean;
  onDelete: () => void;
  children?: ReactNode;
}

const StudioPicture = ({ media, name, isBusy, onDelete, children }: StudioPictureProps) => (
  <li>
    <a href={getMediaUrl(media, 1600)} target="_blank" rel="noreferrer" className="relative block">
      <img
        src={getMediaUrl(media, 1100)}
        alt={`You, made by AI. ${name}`}
        className="aspect-[2/3] w-full bg-tile object-cover object-top"
      />
      <span className="absolute bottom-2 left-2 rounded-sm bg-black/75 px-2 py-1 text-[13px] text-white">
        AI picture
      </span>
    </a>
    <div className="flex min-h-11 items-center justify-between gap-1 text-[13px]">
      {children ?? <span>{name}</span>}
      <IconButton
        icon="trash"
        label="Delete studio photo"
        title="Delete"
        iconSize={16}
        className="-mr-2 shrink-0"
        disabled={isBusy}
        onClick={onDelete}
      />
    </div>
  </li>
);
