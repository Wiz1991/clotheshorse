// Photos of the person. A full-screen camera with an outline to stand in, which counts down and goes through the poses by itself, so nobody has to hold the phone.
// After it, or without a camera, one box for each pose: take it again, choose a file, save. Nothing is stored before "Save" and the confirmation behind it.
import { useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Dialog, DialogContent, DialogTitle } from '../../../components/ui/dialog.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { type Kind, MAIN } from '../../../lib/pose/index.ts';
import { useConfirm } from '../../../ui/Confirm.tsx';
import { type CameraProblem, hasCameraAccess } from './camera-problem.ts';
import { LiveCamera } from './LiveCamera.tsx';
import { ShotReview } from './ShotReview.tsx';
import { useBodyShots } from './use-body-shots.ts';

const FULL_SCREEN =
  'inset-0 top-0 left-0 block h-dvh w-full max-w-none translate-x-0 translate-y-0 overflow-hidden rounded-none border-0 p-0 sm:max-w-none data-[state=open]:zoom-in-100';

export interface BodyCameraProps {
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
  const { first: confirmFirst, sheet: confirmSheet } = useConfirm();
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
  const confirmAndSave = () =>
    confirmFirst(save, kinds.map(kind => shots[kind]?.file).find(Boolean));

  return (
    <Dialog open onOpenChange={isOpen => !isOpen && leave()}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={event => event.preventDefault()}
        onInteractOutside={event => event.preventDefault()}
        className={FULL_SCREEN}
      >
        <DialogTitle className="sr-only">Photos</DialogTitle>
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
        {confirmSheet}
        {isLeaving && <DiscardSheet onDiscard={close} close={() => setIsLeaving(false)} />}
      </DialogContent>
    </Dialog>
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
