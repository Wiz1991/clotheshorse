import {
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { getMediaUrl } from '../../lib/garment.ts';
import { useLeaving } from '../../lib/motion/use-leaving.ts';
import type { GarmentView } from './garment-views.ts';
import { usePictureZoom } from './use-picture-zoom.ts';
import { darken, growFrom, shrinkInto, slideAside, slideIn } from './zoom-motion.ts';

const KEY_ZOOM = 1.4;

export interface PictureZoomProps {
  views: GarmentView[];
  startIndex: number;
  garmentName: string;
  /** The picture in the page with this place in the list: it grows out of that one and goes back into it. */
  findSource: (index: number) => HTMLImageElement | null | undefined;
  /** Gets the picture that was open last. */
  onClose: (index: number) => void;
}

/** Open from the start. Behind it the page stands still, and afterwards the focus is where it was. */
function useModal(dialog: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current!.showModal();
    darken(dialog.current!);
    document.documentElement.classList.add('locked');
    return () => {
      dialog.current?.close();
      document.documentElement.classList.remove('locked');
      opener?.focus?.({ preventScroll: true });
    };
  }, []);
}

/** Full screen: pinch, wheel, double tap or click to zoom, drag to move, swipe for the next picture. */
export function PictureZoom({
  views,
  startIndex,
  garmentName,
  findSource,
  onClose,
}: PictureZoomProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(startIndex);
  const view = views[index];
  const close = () => onClose(index);
  const arrival = useRef<{ step: 1 | -1; from: number } | null>(null);
  const [isShown, setIsShown] = useState(false);
  const go = (step: 1 | -1) => {
    const picture = zoom.picture.current;
    if (views.length > 1 && picture) {
      arrival.current = { step, from: zoom.readX() };
      slideAside(picture, step);
      zoom.reset();
      setIndex(current => (current + step + views.length) % views.length);
    }
  };
  const shownIndex = useRef(index);
  shownIndex.current = index;
  // there is one picture, also while it is pulled down and the page shows behind it
  useLayoutEffect(() => {
    const source = isShown ? findSource(index) : null;
    source?.style.setProperty('visibility', 'hidden');
    return () => void source?.style.removeProperty('visibility');
  }, [index, isShown]);
  useLeaving(dialog, element => shrinkInto(element, findSource(shownIndex.current)));
  useModal(dialog);
  const zoom = usePictureZoom(dialog, { onSwipeAside: go, onSwipeDown: close });
  useEffect(() => {
    zoom.reset();
    zoom.paint();
    if (zoom.picture.current && arrival.current) {
      slideIn(zoom.picture.current, arrival.current.step, arrival.current.from);
    }
  }, [index]);
  const showLoaded = (picture: HTMLImageElement) => {
    zoom.paint();
    if (!isShown) {
      setIsShown(true);
      growFrom(picture, findSource(index));
    }
  };

  const enlarge = () => zoom.zoomInMiddle(scale => scale * KEY_ZOOM);
  const actionsByKey: Record<string, () => void> = {
    ArrowRight: () => go(1),
    ArrowLeft: () => go(-1),
    '+': enlarge,
    '=': enlarge,
    '-': () => zoom.zoomInMiddle(scale => scale / KEY_ZOOM),
  };
  const handleKey = (event: KeyboardEvent) => {
    const action = actionsByKey[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  };
  return (
    <dialog
      ref={dialog}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-neutral-950 p-0 text-white backdrop:bg-transparent"
      aria-label={`${garmentName}, ${view.name}`}
      onCancel={event => {
        event.preventDefault();
        close();
      }}
      onKeyDown={handleKey}
    >
      <div
        className={cn(
          'absolute inset-0 grid touch-none place-items-center select-none',
          zoom.isLarge ? 'cursor-zoom-out' : 'cursor-zoom-in',
        )}
        {...zoom.pointerHandlers}
      >
        <img
          ref={zoom.picture}
          key={view.id}
          className="pointer-events-none max-h-[calc(100dvh-120px)] max-w-[100vw] bg-tile object-contain will-change-transform"
          src={getMediaUrl(view.id, 1920)}
          alt={`${garmentName}, ${view.name.toLowerCase()}`}
          draggable={false}
          onLoad={event => showLoaded(event.currentTarget)}
        />
      </div>
      <RoundButton
        icon="close"
        label="Close"
        className="absolute top-[calc(8px+env(safe-area-inset-top,0px))] right-3"
        onClick={close}
      />
      <ZoomFooter views={views} index={index} onStep={go} />
    </dialog>
  );
}

interface ZoomFooterProps {
  views: GarmentView[];
  index: number;
  onStep: (step: 1 | -1) => void;
}

function ZoomFooter({ views, index, onStep }: ZoomFooterProps) {
  const view = views[index];
  const hasMore = views.length > 1;
  return (
    <div className="absolute inset-x-0 bottom-0 flex animate-fade items-center justify-center gap-4 px-4 pb-[calc(10px+env(safe-area-inset-bottom,0px))] text-sm">
      {hasMore && <RoundButton icon="back" label="Previous picture" onClick={() => onStep(-1)} />}
      <p aria-live="polite">
        {view.name}
        {view.kind === 'flat' && ', AI image'}
        {hasMore && (
          <span>
            {' '}
            {index + 1} of {views.length}
          </span>
        )}
      </p>
      {hasMore && <RoundButton icon="next" label="Next picture" onClick={() => onStep(1)} />}
    </div>
  );
}

interface RoundButtonProps {
  icon: IconName;
  label: string;
  className?: string;
  onClick: () => void;
}

const RoundButton = ({ icon, label, className, onClick }: RoundButtonProps) => (
  <button
    type="button"
    className={cn(
      'grid size-11 press animate-fade place-items-center rounded-full bg-black/60 text-white',
      className,
    )}
    aria-label={label}
    onClick={onClick}
  >
    <Icon name={icon} />
  </button>
);
