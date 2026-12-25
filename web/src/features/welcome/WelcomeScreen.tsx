// First run. Five short steps, each can be skipped. #welcome opens it again.
import { useEffect, useRef, useState } from 'react';
import { type State } from '../../../../shared/types.ts';
import { Drawing } from '../../components/Drawing.tsx';
import { Logo } from '../../components/Logo.tsx';
import { PlaceSearch } from '../../components/PlaceSearch.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { Passing } from '../../components/ui/Passing.tsx';
import { cn } from '../../lib/cn.ts';
import { MAIN } from '../../lib/pose/index.ts';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { BodyPhotos } from '../body/BodyPhotos.tsx';
import { BodyCamera } from '../body/camera/BodyCamera.tsx';
import { LookReading } from '../fit-style/LookReading.tsx';
import { StyleStep } from '../fit-style/StyleStep.tsx';
import { FIT_FORM_ID, FitStep } from './FitStep.tsx';
import { type Start, useWelcome, type Welcome } from './use-welcome.ts';
import { STEP_COUNT } from './welcome-progress.ts';

// What stands around every step: how far it is, the way out, and the buttons below.

/** Only who has been through it once can close it. */
const WelcomeTop = ({ step, canClose }: { step: number; canClose: boolean }) => (
  <>
    <div className="mb-8 flex min-h-11 items-center justify-between gap-4">
      <Logo size={32} title="Komoda" />
      <span className={cn('text-sm text-muted-foreground', canClose && 'mr-9')}>
        {step} of {STEP_COUNT}
      </span>
    </div>
    {canClose && (
      <Button
        asChild
        variant="ghost"
        size="icon"
        title="Close"
        className="absolute top-3 right-2 lg:top-[calc(12vh-.5rem)]"
      >
        <a href="#you-settings" aria-label="Close">
          <Icon name="close" />
        </a>
      </Button>
    )}
  </>
);

const NextLabel = () => (
  <>
    <Icon name="next" size={18} />
    Next
  </>
);

/** `isDone`: the step has what it asks for, so there is nothing to skip. */
function StepButtons({ welcome, isDone }: { welcome: Welcome; isDone: boolean }) {
  const { step, isBusy, change, goNext } = welcome;
  const isFit = step === 2;
  const isStyle = step === 3;
  return (
    <div className="mt-8 flex items-center justify-between">
      {step > 1 ? (
        <Button
          type="button"
          variant="ghost"
          className="-ml-4 px-4"
          disabled={isBusy}
          onClick={() => change({ step: step - 1 })}
        >
          Back
        </Button>
      ) : (
        <span />
      )}
      <div className="flex gap-2">
        {!isDone && (
          <Button
            type="button"
            variant="ghost"
            className={cn('px-4', !isFit && !isStyle && '-mr-4')}
            disabled={isBusy}
            onClick={goNext}
          >
            Skip
          </Button>
        )}
        {(isDone || isStyle) && (
          <Button type="button" onClick={goNext}>
            <NextLabel />
          </Button>
        )}
        {isFit && (
          <Button form={FIT_FORM_ID}>
            <NextLabel />
          </Button>
        )}
      </div>
    </div>
  );
}

interface Way {
  start: Start;
  icon: IconName;
  title: string;
  note: string;
}

const WAYS: Way[] = [
  {
    start: 'photo',
    icon: 'plus',
    title: 'Your own clothes',
    note: 'Photos, barcode, shop link or receipt',
  },
  {
    start: 'mail',
    icon: 'mail',
    title: 'Order emails',
    note: 'Finds clothes bought online',
  },
  {
    start: 'sample',
    icon: 'wardrobe',
    title: 'Sample wardrobe',
    note: 'A made-up wardrobe, removable',
  },
];

interface ClothesStepProps {
  isBusy: boolean;
  onStart: (start: Start) => void;
}

/** The ways to the first clothes. */
const ClothesStep = ({ isBusy, onStart }: ClothesStepProps) => (
  <>
    <Drawing name="empty" className="mx-auto mb-3" />
    <ul className="divide-y border-y">
      {WAYS.map(({ start, icon, title, note }) => (
        <li key={start}>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStart(start)}
            className="flex w-full items-center gap-4 py-3 text-left underline-offset-4 disabled:opacity-50 [&:hover_.t]:underline"
          >
            <Icon name={icon} />
            <span className="flex-1">
              <span className="t block text-sm">{title}</span>
              <span className="block text-[13px] text-muted-foreground">{note}</span>
            </span>
            <Icon name="next" size={18} stroke="var(--muted-foreground)" />
          </button>
        </li>
      ))}
    </ul>
  </>
);

/** How many of the photos that count most are there. */
const countPhotos = ({ bodyPhotos }: State) =>
  MAIN.filter(kind => bodyPhotos.some(photo => photo.kind === kind)).length;

function PhotosStep({ onCamera }: { onCamera: (start: 'camera' | 'files') => void }) {
  const { s: state } = useApp();
  const hasPhotos = countPhotos(state) > 0;
  return (
    <>
      <BodyPhotos kinds={MAIN} className="grid-cols-3" />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={hasPhotos ? 'outline' : 'default'}
          onClick={() => onCamera('camera')}
        >
          {hasPhotos ? 'Retake' : 'Take photos'}
        </Button>
        <Button type="button" variant="outline" onClick={() => onCamera('files')}>
          Choose photos
        </Button>
      </div>
      {hasPhotos && (
        <div className="mt-3">
          <LookReading />
        </div>
      )}
    </>
  );
}

/** Browsers only tell where somebody is over https. */
const canLocate = () => isSecureContext && 'geolocation' in navigator;

function LocationStep({ welcome }: { welcome: Welcome }) {
  const { s: state } = useApp();
  const { place } = state.settings;
  return (
    <>
      {place && (
        <p className="flex items-center gap-2 text-sm">
          <Icon name="ok" size={16} />
          {place.name}
        </p>
      )}
      <PlaceSearch onPick={welcome.savePlace} hasSuggestion={!place} />
      {canLocate() && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="justify-self-start"
          disabled={welcome.isBusy}
          onClick={welcome.locate}
        >
          {welcome.isLocating ? 'Locating' : 'Use location'}
        </Button>
      )}
    </>
  );
}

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
      <Passing position={step}>
        <div className="mb-5 grid gap-1">
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-medium outline-none">
            {title}
          </h1>
          {reason && <p className="text-[15px] text-muted-foreground">{reason}</p>}
        </div>
        <div className="grid gap-3">
          <StepBody welcome={welcome} onCamera={setCamera} />
        </div>
      </Passing>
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
