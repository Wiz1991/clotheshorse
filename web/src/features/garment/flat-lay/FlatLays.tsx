// A product picture made from the person's own photo. A faithful one is shown at once. One that is not sure waits until they have compared the two.
import { useState } from 'react';
import type { FlatLay, Item } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { ElapsedTime } from './ElapsedTime.tsx';
import { PictureChoices } from './PictureChoices.tsx';
import { useFlatLay } from './use-flat-lay.ts';

export interface FlatLaysProps {
  item: Item;
  /** On a phone what is waiting stands right under the picture (top) and the rest at the end, so the buttons stay in sight. */
  phonePlace?: 'top' | 'end';
}

export function FlatLays({ item, phonePlace }: FlatLaysProps) {
  const { photo, flatLay, step, canMake, isBusy, make, choose, dismiss } = useFlatLay(item);
  const [isChoosing, setIsChoosing] = useState(false);
  const isWaiting = step === 'working' || step === 'choose';
  if (!photo || (phonePlace && (phonePlace === 'top') !== isWaiting)) {
    return null;
  }
  const start = () => make({ thenShow: !!phonePlace });
  const chooseAndClose = async (media: string | null) => {
    await choose(media);
    setIsChoosing(false);
  };
  if (!flatLay || step === 'start') {
    return canMake ? (
      <Button variant="outline" size="sm" disabled={isBusy} onClick={start}>
        {item.photos.flat ? 'New product picture' : 'Make product picture'}
      </Button>
    ) : null;
  }
  if (step === 'working') {
    return <WorkingLine flatLay={flatLay} />;
  }
  if (step === 'failed') {
    return (
      <FailedLine
        text={flatLay.error || 'Product picture failed'}
        canRetry={canMake}
        isBusy={isBusy}
        onRetry={start}
        onDismiss={dismiss}
      />
    );
  }
  const choices = (
    <PictureChoices
      photo={photo}
      candidates={flatLay.candidates}
      hasTitle={!phonePlace}
      isBusy={isBusy}
      onChoose={chooseAndClose}
    />
  );
  if (!phonePlace) {
    return choices;
  }
  return (
    <>
      <div data-line="" className="flex min-h-11 items-center justify-between gap-3 text-sm">
        <p>Product picture ready</p>
        <Button variant="outline" size="sm" onClick={() => setIsChoosing(true)}>
          Choose
        </Button>
      </div>
      {isChoosing && (
        <Sheet title="Main picture" close={() => setIsChoosing(false)}>
          {choices}
        </Sheet>
      )}
    </>
  );
}

const WorkingLine = ({ flatLay }: { flatLay: FlatLay }) => (
  <div
    data-line=""
    className="flex items-center justify-between text-sm max-md:min-h-11 md:border-y md:py-3"
    role="status"
  >
    <Spinner label={flatLay.step || 'Making the product picture'} />
    <span className="text-muted-foreground tabular-nums">
      <ElapsedTime from={flatLay.created} />
    </span>
  </div>
);

interface FailedLineProps {
  text: string;
  canRetry: boolean;
  isBusy: boolean;
  onRetry: () => void;
  onDismiss: () => void;
}

const FailedLine = ({ text, canRetry, isBusy, onRetry, onDismiss }: FailedLineProps) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-y py-3 text-sm">
    <p>{text}</p>
    <div className="flex gap-2">
      {canRetry && (
        <Button variant="outline" size="sm" disabled={isBusy} onClick={onRetry}>
          <Icon name="refresh" />
          Try again
        </Button>
      )}
      <Button variant="ghost" size="sm" onClick={onDismiss}>
        Dismiss
      </Button>
    </div>
  </div>
);
