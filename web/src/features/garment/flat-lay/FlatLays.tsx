// A product picture made from the person's own photo. A faithful one is shown at once. One that is not sure waits until they have compared the two.
import { type ReactNode, useEffect, useState } from 'react';
import { hasShopPicture } from '../../../../../shared/logic.ts';
import type { FlatLay, Item } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { getMediaUrl } from '../../../lib/garment.ts';
import { isCalm } from '../../../lib/motion/play.ts';
import { useApp } from '../../../lib/store.tsx';
import { able as canDo } from '../../../lib/words.ts';
import { type GarmentView, listViews } from '../garment-views.ts';

type Candidate = FlatLay['candidates'][number];

const isFaithful = (candidate: Candidate) => candidate.checks.every(check => check.ok);

interface PictureChoicesProps {
  /** The real picture. */
  photo: GarmentView;
  candidates: Candidate[];
  hasTitle: boolean;
  isBusy: boolean;
  /** Nothing keeps the real picture. */
  onChoose: (media: string | null) => void;
}

/** The real picture beside the made ones. */
function PictureChoices(props: PictureChoicesProps) {
  const { photo, candidates, hasTitle, isBusy, onChoose } = props;
  const best = candidates.find(isFaithful);
  const nameCandidate = (index: number) =>
    candidates.length > 1 ? `Product picture ${index + 1}` : 'Product picture';
  return (
    <section aria-label="Choose the picture">
      {hasTitle && <h2 className="mb-3 text-base font-medium">Main picture</h2>}
      <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3">
        <PictureChoice mediaId={photo.id} name={photo.name}>
          <Button variant="outline" size="sm" disabled={isBusy} onClick={() => onChoose(null)}>
            Keep
          </Button>
        </PictureChoice>
        {candidates.map((candidate, index) => (
          <PictureChoice
            key={candidate.media}
            mediaId={candidate.media}
            name={nameCandidate(index)}
            tag="AI image"
            checks={candidate.checks}
          >
            <Button
              variant={candidate === best ? 'default' : 'outline'}
              size="sm"
              disabled={isBusy}
              onClick={() => onChoose(candidate.media)}
            >
              Use
            </Button>
          </PictureChoice>
        ))}
      </div>
    </section>
  );
}

interface PictureChoiceProps {
  mediaId: string;
  name: string;
  tag?: string;
  checks?: Candidate['checks'];
  children: ReactNode;
}

const PictureChoice = ({ mediaId, name, tag, checks = [], children }: PictureChoiceProps) => (
  <figure className="grid content-start gap-2 text-sm">
    <div className="relative aspect-[4/5] bg-tile">
      <img className="size-full object-contain p-[5%]" src={getMediaUrl(mediaId, 640)} alt={name} />
      {tag && (
        <span className="absolute bottom-2 left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900">
          {tag}
        </span>
      )}
    </div>
    <figcaption>{name}</figcaption>
    {checks.length > 0 && (
      <ul className="grid gap-1">
        {checks.map(check => (
          <CheckLine key={check.name} check={check} />
        ))}
      </ul>
    )}
    <div>{children}</div>
  </figure>
);

/** Only what differs from the real thing is worth reading. */
const CheckLine = ({ check }: { check: Candidate['checks'][number] }) => (
  <li className="grid grid-cols-[18px_minmax(0,1fr)] text-[13px]">
    <StateIcon state={check.ok ? 'ok' : 'warn'} />
    <span>
      {check.name}
      {!check.ok && check.note && <span className="block text-muted-foreground">{check.note}</span>}
    </span>
  </li>
);

type FlatLayStep = 'start' | 'working' | 'failed' | 'choose';

/** One that was chosen already is no question any more. */
function findStep(flatLay: FlatLay | undefined, item: Item): FlatLayStep {
  if (flatLay?.state === 'working' || flatLay?.state === 'failed') {
    return flatLay.state;
  }
  const media = flatLay?.candidates.map(candidate => candidate.media) ?? [];
  const isChosen = !!item.photos.flat && media.includes(item.photos.flat);
  return media.length && !isChosen ? 'choose' : 'start';
}

function scrollToPicture() {
  scrollTo({ top: 0, behavior: isCalm() ? 'auto' : 'smooth' });
}

/** The newest flat lay of a garment, and what can be done with it. */
function useFlatLay(item: Item) {
  const { s: state, act } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const photo = listViews(item).find(({ kind }) => kind === 'front' || kind === 'back');
  const flatLay = state.flatlays
    .filter(({ itemId }) => itemId === item.id)
    .sort((one, other) => other.created - one.created)[0] as FlatLay | undefined;

  const make = async ({ thenShow }: { thenShow: boolean }) => {
    setIsBusy(true);
    const isStarted = await act('POST', `/api/items/${item.id}/flatlay`, {});
    setIsBusy(false);
    if (isStarted && thenShow) {
      scrollToPicture();
    }
  };
  /** Without a picture the photo stays the main one. */
  const choose = async (media: string | null) => {
    setIsBusy(true);
    const text = media ? 'Main picture changed' : `${photo?.name} kept`;
    await act('POST', `/api/flatlays/${flatLay?.id}/choose`, { media }, text);
    setIsBusy(false);
  };
  return {
    /** The real picture. Without one there is nothing to make a flat lay from. */
    photo,
    flatLay,
    step: findStep(flatLay, item),
    canMake: canDo(state, 'pictures') && !hasShopPicture(item),
    isBusy,
    make,
    choose,
    dismiss: () => act('DELETE', `/api/flatlays/${flatLay?.id}`),
  };
}

/** Minutes and seconds since then, counting. */
function ElapsedTime({ from }: { from: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.round((now - from) / 1000));
  return (
    <>
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </>
  );
}

interface FlatLaysProps {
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
