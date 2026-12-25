import Lightbox from 'yet-another-react-lightbox';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import 'yet-another-react-lightbox/styles.css';
import { Icon } from '../../components/ui/Icon.tsx';
import { getMediaUrl } from '../../lib/garment.ts';
import type { GarmentView } from './garment-views.ts';

interface PictureZoomProps {
  views: GarmentView[];
  isOpen: boolean;
  index: number;
  garmentName: string;
  onStep: (index: number) => void;
  onClose: () => void;
}

const HIDDEN = () => null;
/** Dark behind the buttons and the name, because a picture can be white. */
const SHADE = { backgroundColor: 'rgb(0 0 0 / 0.6)', borderRadius: 999, filter: 'none', margin: 8 };

/** Full screen: pinch, wheel or double tap to zoom, swipe for the next picture, pull down to close. */
export function PictureZoom({
  views,
  isOpen,
  index,
  garmentName,
  onStep,
  onClose,
}: PictureZoomProps) {
  const hasMore = views.length > 1;
  const view = views[index];
  return (
    <Lightbox
      open={isOpen}
      close={onClose}
      index={index}
      slides={views.map(({ id, name }) => ({
        src: getMediaUrl(id, 1920),
        alt: `${garmentName}, ${name.toLowerCase()}`,
      }))}
      on={{
        view: shown => onStep(shown.index),
        // the focus goes back to the picture that was tapped, which scrolls the page to that one
        exiting: () => onStep(index),
      }}
      plugins={[Zoom]}
      zoom={{ scrollToZoom: true, maxZoomPixelRatio: 3 }}
      carousel={{ finite: !hasMore, padding: 0, imageProps: { className: 'bg-tile' } }}
      controller={{ closeOnPullDown: true }}
      styles={{ button: SHADE }}
      labels={{ Previous: 'Previous picture', Next: 'Next picture', Lightbox: garmentName }}
      render={{
        iconClose: () => <Icon name="close" />,
        iconPrev: () => <Icon name="back" />,
        iconNext: () => <Icon name="next" />,
        buttonZoom: HIDDEN,
        ...(!hasMore && { buttonPrev: HIDDEN, buttonNext: HIDDEN }),
        controls: () =>
          view && (
            <p
              aria-live="polite"
              className="pointer-events-none absolute inset-x-0 bottom-0 p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] text-center text-sm text-white"
            >
              <span className="rounded-full bg-black/60 px-3 py-1.5">
                {view.name}
                {view.kind === 'flat' && ', AI image'}
                {hasMore && ` ${index + 1} of ${views.length}`}
              </span>
            </p>
          ),
      }}
    />
  );
}
