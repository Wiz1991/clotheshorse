// First run. Five short steps, each can be skipped. #welcome opens it again.
import { useEffect, useRef, useState } from 'react';
import { useArrival } from '../../lib/motion/use-arrival.ts';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { BodyCamera } from '../body/camera/BodyCamera.tsx';
import { StyleStep } from '../fit-style/StyleStep.tsx';
import { ClothesStep } from './ClothesStep.tsx';
import { FitStep } from './FitStep.tsx';
import { LocationStep } from './LocationStep.tsx';
import { countPhotos, PhotosStep } from './PhotosStep.tsx';
import { useWelcome, type Welcome } from './use-welcome.ts';
import { StepButtons, WelcomeTop } from './WelcomeFrame.tsx';

/** The title of each step, and what it is good for. */
const STEPS: Record<number, { title: string; reason?: string }> = {
  1: {
    title: 'Photos of you',
    reason: 'For trying clothes on. They stay on your server until you use them.',
  },
  2: { title: 'Fit', reason: 'To tell what will fit you.' },
  3: { title: 'Style', reason: 'For outfits and what to buy.' },
  4: { title: 'Location', reason: 'For the weather.' },
  5: { title: 'Add clothes' },
};

type CameraStart = 'camera' | 'files';

/** A new step starts at the top, and a screen reader hears its title. Not on the way in. */
function useStepFocus(step: number) {
  const heading = useRef<HTMLHeadingElement>(null);
  const isFirst = useRef(true);
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
    scrollTo(0, 0);
  }, [step]);
  return heading;
}

export function WelcomeScreen() {
  const { s: state } = useApp();
  const welcome = useWelcome();
  const [camera, setCamera] = useState<CameraStart | null>(null);
  const { step } = welcome;
  const heading = useStepFocus(step);
  const body = useArrival<HTMLDivElement>(step);
  const { title, reason } = STEPS[step];
  const isDone = (step === 1 && countPhotos(state) > 0) || (step === 4 && !!state.settings.place);
  const finishPhotos = () => {
    setCamera(null);
    // otherwise the photos can be read first
    if (!able(state, 'read')) {
      welcome.change({ step: 2 });
    }
  };
  return (
    <div className="relative mx-auto w-full max-w-md overflow-x-clip px-4 pt-5 pb-16 lg:pt-[12vh]">
      <WelcomeTop step={step} canClose={state.settings.onboarded} />
      <div ref={body}>
        <div className="mb-5 grid gap-1">
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-medium outline-none">
            {title}
          </h1>
          {reason && <p className="text-[15px] text-muted-foreground">{reason}</p>}
        </div>
        <div className="grid gap-3">
          <StepBody welcome={welcome} onCamera={setCamera} />
        </div>
      </div>
      <StepButtons welcome={welcome} isDone={isDone} />
      {camera && (
        <BodyCamera
          startsWithFiles={camera === 'files'}
          close={() => setCamera(null)}
          onSaved={finishPhotos}
        />
      )}
    </div>
  );
}

interface StepBodyProps {
  welcome: Welcome;
  onCamera: (start: CameraStart) => void;
}

function StepBody({ welcome, onCamera }: StepBodyProps) {
  switch (welcome.step) {
    case 1:
      return <PhotosStep onCamera={onCamera} />;
    case 2:
      return (
        <FitStep
          draft={welcome.fit}
          onChange={fit => welcome.change({ fit })}
          onSaved={() => welcome.change({ step: 3, fit: undefined })}
        />
      );
    case 3:
      return <StyleStep />;
    case 4:
      return <LocationStep welcome={welcome} />;
    default:
      return <ClothesStep isBusy={welcome.isBusy} onStart={welcome.start} />;
  }
}
