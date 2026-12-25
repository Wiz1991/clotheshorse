// Taking the photos. On a phone one at a time with the button under the picture; on wider screens all four next to each other, to drop files on.
import { FileButton } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { cn } from '../../../lib/cn.ts';
import { go } from '../../../lib/route.ts';
import { useIsPhone } from '../../../lib/use-is-phone.ts';
import {
  countFinished,
  findOpenGarment,
  finishGarment,
  type QueuedGarment,
  useQueue,
} from '../photo-queue/index.ts';
import { AllShots } from './AllShots.tsx';
import { OneShot } from './OneShot.tsx';
import { type Say, type TakeFiles, useArrivals } from './use-arrivals.tsx';

export interface PhotoWayProps {
  say: Say;
  /** It stands beside the list, so there is a title to write and less room. */
  isInPanel?: boolean;
}

export function PhotoWay({ say, isInPanel }: PhotoWayProps) {
  const garment = findOpenGarment(useQueue());
  const isPhone = useIsPhone();
  const { take, sheet } = useArrivals(say);
  return (
    <>
      <PhotoHeader garment={garment} isInPanel={isInPanel} isPhone={isPhone} take={take} />
      {garment?.error && (
        <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Icon name="warn" size={16} />
          {garment.error}
        </p>
      )}
      {isPhone ? (
        <OneShot garment={garment} take={take} />
      ) : (
        <AllShots garment={garment} take={take} isInPanel={isInPanel} />
      )}
      {sheet}
    </>
  );
}

interface PhotoHeaderProps {
  garment?: QueuedGarment;
  isInPanel?: boolean;
  isPhone: boolean;
  take: TakeFiles;
}

/** Which one it is, and going on to the next. */
function PhotoHeader({ garment, isInPanel, isPhone, take }: PhotoHeaderProps) {
  const number = countFinished() + 1;
  const isLater = number > 1;
  const hasPhotos = !!garment && Object.keys(garment.shots).length > 0;
  const finish = () => {
    if (garment) {
      finishGarment(garment.id);
    }
  };
  // on a phone the bar at the top has the title, and there is nothing else to show yet
  if (isPhone && !hasPhotos && !isLater) {
    return <h2 className="sr-only">Photos</h2>;
  }
  return (
    <header className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
      <h2
        className={cn(
          'flex items-baseline gap-2 text-lg font-medium',
          !isInPanel && !isLater && 'sr-only',
        )}
      >
        {isLater ? `Item ${number}` : 'Photos'}
      </h2>
      <div className="ml-auto flex gap-2">
        {!isPhone && !hasPhotos && (
          <FileButton isMultiple variant="outline" onFiles={take}>
            Several items
          </FileButton>
        )}
        {(hasPhotos || isLater) && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              finish();
              go('add');
            }}
          >
            Done
          </Button>
        )}
        {!isPhone && hasPhotos && (
          <Button
            type="button"
            onClick={() => {
              finish();
              scrollTo({ top: 0 });
            }}
          >
            Next item
          </Button>
        )}
      </div>
    </header>
  );
}
