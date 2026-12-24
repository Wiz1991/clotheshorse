// What stands around every step: how far it is, the way out, and the buttons below.
import { Logo } from '../../components/Logo.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { FIT_FORM_ID } from './FitStep.tsx';
import type { Welcome } from './use-welcome.ts';
import { STEP_COUNT } from './welcome-progress.ts';

/** Only who has been through it once can close it. */
export const WelcomeTop = ({ step, canClose }: { step: number; canClose: boolean }) => (
  <>
    <div className="mb-8 flex min-h-11 items-center justify-between gap-4">
      <Logo size={32} title="Dresser" />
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
export function StepButtons({ welcome, isDone }: { welcome: Welcome; isDone: boolean }) {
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
