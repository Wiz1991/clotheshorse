// Clothes on the person, made from their own photo. First what goes on, then the picture with the fit beside it. The fit is worked out from sizes and never read from the picture, because pictures flatter.
import { type ReactNode, useEffect, useState } from 'react';
import { ctxOf, slot } from '../../../../shared/logic.ts';
import type { Item, Slot, TryOn } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { cn } from '../../lib/cn.ts';
import { getMediaUrl } from '../../lib/garment.ts';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { sortCoatDown } from '../wardrobe/looks.ts';
import { PiecePicker } from '../wardrobe/PiecePicker.tsx';
import { usePhotoConsent } from '../you/use-photo-consent.tsx';
import { ClothesToTry } from './ClothesToTry.tsx';
import { SendTryOn } from './SendTryOn.tsx';
import { TriedOn } from './TriedOn.tsx';
import { TryOnActions } from './TryOnActions.tsx';
import { TryOnFit } from './TryOnFit.tsx';
import {
  findItems,
  hasPhoto,
  listClothesOfToday,
  listOwnTryOns,
  nameClothes,
  photoForAnother,
  toOutfit,
} from './try-ons.ts';

const FRAME = 'relative aspect-[2/3] w-full overflow-hidden';

const Message = ({ title, text }: { title: ReactNode; text: string }) => (
  <div
    className={cn(
      FRAME,
      'grid place-content-center justify-items-center gap-1 bg-card p-6 text-center',
    )}
  >
    {title}
    <p className="text-sm text-muted-foreground">{text}</p>
  </div>
);

/** The picture, or how far it is. */
function TryOnPicture({ tried, name }: { tried: TryOn; name: string }) {
  if (tried.state === 'ready' && tried.media) {
    return (
      <figure className={cn(FRAME, 'bg-tile')}>
        <img
          src={getMediaUrl(tried.media, 1100)}
          alt={`${name} on you, made by AI`}
          className="absolute inset-0 size-full object-contain"
        />
        <figcaption className="absolute top-2 left-2 rounded-sm bg-black/75 px-2 py-1 text-[13px] text-white">
          AI picture
        </figcaption>
      </figure>
    );
  }
  if (tried.state === 'working') {
    const title = (
      <>
        <Spinner />
        <p className="mt-3 text-[15px]" role="status">
          {tried.step || 'Making the picture'}
        </p>
      </>
    );
    return <Message title={title} text="About 1 minute. You can leave." />;
  }
  const title = (
    <>
      <Icon name="warn" />
      <p className="mt-2 text-[15px] font-medium" role="alert">
        No picture this time
      </p>
    </>
  );
  return <Message title={title} text={tried.error?.replace(/\.$/, '') ?? 'Try again'} />;
}

interface EarlierTryOnsProps {
  chosenId: string;
  onChoose: (id: string) => void;
}

function EarlierTryOns({ chosenId, onChoose }: EarlierTryOnsProps) {
  const { s: state } = useApp();
  const tryOns = listOwnTryOns(state);
  // the one on screen already is no choice
  const hasChoice = tryOns.length > 1 || (tryOns.length === 1 && tryOns[0].id !== chosenId);
  if (!hasChoice) {
    return null;
  }
  return (
    <section aria-label="Earlier">
      <h2 className="mb-2 font-medium">Earlier</h2>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {tryOns.map(tried => (
          <li key={tried.id} className="min-w-0">
            <button
              type="button"
              aria-pressed={tried.id === chosenId}
              className="block w-full text-left"
              onClick={() => onChoose(tried.id)}
            >
              <TriedOn tried={tried} isChosen={tried.id === chosenId} className="aspect-[2/3]" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const TryOnTitle = ({ items, onBack }: { items: Item[]; onBack: () => void }) => (
  <>
    <Button
      variant="ghost"
      size="icon"
      className="-ml-3 shrink-0"
      aria-label="Back"
      title="Back"
      onClick={onBack}
    >
      <Icon name="back" />
    </Button>
    <h1 className="truncate text-base font-medium lg:text-lg">
      {items.length ? nameClothes(items) : 'Try on'}
    </h1>
  </>
);

/** Asks the server for a picture. `chosenId`: the try-on on screen, empty while the clothes are chosen. */
function useTryOn(startId: string) {
  const { s: state, act } = useApp();
  const [chosenId, setChosenId] = useState(startId);
  const [isSending, setIsSending] = useState(false);
  const send = async (ids: string[], photo?: string) => {
    setIsSending(true);
    const answer = await act('POST', '/api/tryon', { ids, ...(photo && { photo }) });
    setIsSending(false);
    if (answer) {
      setChosenId((answer.data as TryOn).id);
    }
  };
  const tried = state.tryons.find(tryOn => tryOn.id === chosenId);
  return { tried, chosenId, setChosenId, isSending, send };
}

export interface TryOnScreenProps {
  /** The pieces to start with. */
  id: string;
  /** A picture that was made before. */
  part: string;
}

export function TryOnScreen({ id, part }: TryOnScreenProps) {
  const { s: state } = useApp();
  const isWide = useWide();
  const { askFirst, sheet: consentSheet } = usePhotoConsent();
  const [ids, setIds] = useState(() => (id ? id.split(',') : listClothesOfToday(state)));
  const [picking, setPicking] = useState<Slot | 'any' | null>(null);
  const { tried, chosenId, setChosenId, isSending, send } = useTryOn(part);
  const shown = findItems(state, tried ? tried.ids : ids);
  const items = sortCoatDown(shown.filter(item => slot(item) !== 'base'));
  useEffect(() => {
    scrollTo(0, 0);
  }, [chosenId]);

  const goBack = () => {
    if (tried && !part) {
      setChosenId('');
    } else if (history.length > 1) {
      history.back();
    } else {
      go('today');
    }
  };
  const sendClothes = (photo: string) => {
    const usable = items.filter(hasPhoto).map(item => item.id);
    askFirst(() => send(usable, photo));
  };
  const title = <TryOnTitle items={items} onBack={goBack} />;
  const actions = tried && (
    <TryOnActions
      tried={tried}
      items={items}
      onRetry={() => askFirst(() => send(tried.ids, photoForAnother(state, tried)))}
      onDeleted={() => setChosenId('')}
      isSending={isSending}
    />
  );

  return (
    <Page>
      <div className={isWide ? TWO_COLUMNS : 'grid gap-5'}>
        {isWide ? (
          <div className="mb-3 flex min-h-11 items-center">{title}</div>
        ) : (
          <TopBar isAlone>{title}</TopBar>
        )}
        <div className="min-w-0">
          {tried ? (
            <div className="grid items-start gap-6 sm:grid-cols-2 lg:gap-8">
              <TryOnPicture tried={tried} name={nameClothes(items)} />
              <div className="max-sm:order-2">
                <TryOnFit items={items} tried={tried} />
              </div>
              {!isWide && <div className="max-sm:order-1 sm:col-span-2">{actions}</div>}
            </div>
          ) : (
            <ChooseClothes items={items} isWide={isWide} onPick={setPicking} />
          )}
        </div>
        <section
          aria-label="Try on"
          className={cn(isWide && SIDE_COLUMN, 'grid gap-8', isWide && 'pt-14')}
        >
          {tried ? (
            isWide && actions
          ) : (
            <SendTryOn items={items} isSending={isSending} onSend={sendClothes} />
          )}
          <EarlierTryOns chosenId={chosenId} onChoose={setChosenId} />
        </section>
      </div>
      {consentSheet}
      {picking && (
        <PiecePicker
          title="Clothes"
          start={toOutfit(items)}
          firstKind={picking === 'any' ? undefined : picking}
          context={ctxOf(state, 'casual')}
          checkAvailability={() => ({ k: 'yes' })}
          onSave={async next => {
            setIds(next);
            return true;
          }}
          close={() => setPicking(null)}
        />
      )}
    </Page>
  );
}

interface ChooseClothesProps {
  items: Item[];
  isWide: boolean;
  /** Opens the picker, at one kind of clothes or at the first. */
  onPick: (kind: Slot | 'any') => void;
}

function ChooseClothes({ items, isWide, onPick }: ChooseClothesProps) {
  if (!items.length) {
    return (
      <EmptyState title="Choose clothes" drawing="mirror">
        <Button onClick={() => onPick('any')}>
          <Icon name="wardrobe" />
          Choose
        </Button>
      </EmptyState>
    );
  }
  return (
    <>
      <h2 className="sr-only">Clothes</h2>
      <ClothesToTry
        items={items}
        isWide={isWide}
        onSwap={item => onPick(slot(item))}
        onAdd={() => onPick('any')}
      />
    </>
  );
}
