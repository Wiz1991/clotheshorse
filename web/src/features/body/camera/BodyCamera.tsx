// Photos of the person. A full-screen camera with an outline to stand in, which counts down and goes through the poses by itself, so nobody has to hold the phone.
// After it, or without a camera, one box for each pose: take it again, choose a file, save. Nothing is stored before "Save" and the confirmation behind it.
import { Dialog } from '@base-ui/react/dialog';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { type ApiFail } from '../../../lib/api.ts';
import { keepForExit } from '../../../lib/motion/keep-for-exit.ts';
import { makeSmallCopy } from '../../../lib/photo/index.ts';
import { type Kind, MAIN } from '../../../lib/pose/index.ts';
import { useApp } from '../../../lib/store.tsx';
import { usePhotoConsent } from '../../you/use-photo-consent.tsx';
import { saveBodyPhoto } from '../save-body-photo.ts';
import { type BodyShot, type BodyShots, findFaults } from './body-shot.ts';
import { type CameraProblem, hasCameraAccess } from './camera-problem.ts';
import { LiveCamera } from './LiveCamera.tsx';
import { ShotReview } from './ShotReview.tsx';

/** Fails when the file is not a picture. */
const READABLE_SIZE = 40;

/** The photos that were taken or chosen, until they are saved. */
function useBodyShots(kinds: Kind[], onSaved: () => void) {
  const { say, refresh } = useApp();
  const [shots, setShots] = useState<BodyShots>({});
  const [busy, setBusy] = useState<Kind | 'save' | null>(null);
  const latest = useRef(shots);
  latest.current = shots;
  useEffect(
    () => () => {
      for (const shot of Object.values(latest.current)) {
        URL.revokeObjectURL(shot.url);
      }
    },
    [],
  );

  /** Without a shot the one there was is taken away. */
  const put = (kind: Kind, shot?: BodyShot) =>
    setShots(({ [kind]: old, ...rest }) => {
      if (old && old.url !== shot?.url) {
        URL.revokeObjectURL(old.url);
      }
      return shot ? { ...rest, [kind]: shot } : rest;
    });

  const choose = async (kind: Kind, file?: File) => {
    if (!file) {
      return;
    }
    setBusy(kind);
    try {
      await makeSmallCopy(file, READABLE_SIZE);
      const url = URL.createObjectURL(file);
      put(kind, { file, url, faults: await findFaults(kind, file) });
    } catch (error) {
      say((error as Error).message, { bad: true });
    }
    setBusy(null);
  };

  const save = async () => {
    setBusy('save');
    try {
      for (const kind of kinds) {
        const shot = latest.current[kind];
        if (shot) {
          await saveBodyPhoto(kind, shot.file, true);
          put(kind);
        }
      }
      await refresh();
      say('Saved');
      onSaved();
    } catch (error) {
      await refresh();
      say((error as ApiFail).message, { bad: true });
      setBusy(null);
    }
  };

  return { shots, hasShots: Object.keys(shots).length > 0, busy, put, choose, save };
}

const FULL_SCREEN =
  'fixed inset-0 z-50 h-dvh w-full overflow-hidden bg-background outline-none max-sm:animate-sheet sm:animate-pop';

interface BodyCameraProps {
  kinds?: Kind[];
  /** Start with choosing files. */
  startsWithFiles?: boolean;
  close: () => void;
  onSaved?: () => void;
}

export function BodyCamera({
  kinds = MAIN,
  startsWithFiles = false,
  close,
  onSaved = close,
}: BodyCameraProps) {
  const { askFirst, sheet: consentSheet } = usePhotoConsent();
  const { shots, hasShots, busy, put, choose, save } = useBodyShots(kinds, onSaved);
  const [canUseCamera] = useState(() => !startsWithFiles && hasCameraAccess());
  const [problem, setProblem] = useState<CameraProblem | null>(
    startsWithFiles || canUseCamera ? null : 'https',
  );
  /** The poses the camera goes through now. Without them the photos are looked at. */
  const [liveKinds, setLiveKinds] = useState<Kind[] | null>(canUseCamera ? kinds : null);
  const [isChoosingFiles, setIsChoosingFiles] = useState(!canUseCamera);
  const [isLeaving, setIsLeaving] = useState(false);

  const leave = () => {
    if (!hasShots) {
      close();
    } else if (liveKinds) {
      setLiveKinds(null);
    } else {
      setIsLeaving(true);
    }
  };
  const chooseFiles = () => {
    setIsChoosingFiles(true);
    setLiveKinds(null);
  };
  const retryCamera = () => {
    const missing = kinds.filter(kind => !shots[kind]);
    setProblem(null);
    setIsChoosingFiles(false);
    setLiveKinds(missing.length ? missing : kinds);
  };
  const confirmAndSave = () => askFirst(save, kinds.map(kind => shots[kind]?.file).find(Boolean));

  const box = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open disablePointerDismissal onOpenChange={leave}>
      <Dialog.Portal>
        <div ref={keepForExit}>
          <Dialog.Popup data-slot="sheet" ref={box} initialFocus={box} className={FULL_SCREEN}>
            <Dialog.Title className="sr-only">Photos</Dialog.Title>
            {liveKinds ? (
              <LiveCamera
                key={liveKinds.join()}
                kinds={liveKinds}
                onShot={put}
                onEnd={() => setLiveKinds(null)}
                close={leave}
                onChooseFiles={chooseFiles}
                onFail={reason => {
                  setProblem(reason);
                  chooseFiles();
                }}
              />
            ) : (
              <ShotReview
                kinds={kinds}
                shots={shots}
                busy={busy}
                problem={problem}
                isChoosingFiles={isChoosingFiles}
                onToggleFiles={() => {
                  setProblem(null);
                  setIsChoosingFiles(!isChoosingFiles);
                }}
                onRetryCamera={retryCamera}
                onRetake={kind => setLiveKinds([kind])}
                onChooseFile={choose}
                onSave={confirmAndSave}
                close={leave}
              />
            )}
            {consentSheet}
            {isLeaving && <DiscardSheet onDiscard={close} close={() => setIsLeaving(false)} />}
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const DiscardSheet = ({ onDiscard, close }: { onDiscard: () => void; close: () => void }) => (
  <Sheet title="Discard photos?" close={close}>
    <div className="flex justify-end gap-2">
      <Button variant="outline" size="sm" onClick={close}>
        Cancel
      </Button>
      <Button variant="destructive" size="sm" onClick={onDiscard}>
        Discard
      </Button>
    </div>
  </Sheet>
);
