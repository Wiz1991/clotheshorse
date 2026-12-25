import { useState } from 'react';
import { chosenStudioPhoto } from '../../../../shared/studio.ts';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';
import { BodyPhotos } from '../body/BodyPhotos.tsx';
import { findLatestPhoto, PHOTO_NAMES } from '../body/body-photos.ts';
import { usePhotoServices } from '../you/use-photo-services.ts';
import { hasPhoto } from './try-ons.ts';

const VIEWS = ['front', 'threequarter', 'side', 'back'] as const;
type View = (typeof VIEWS)[number];

export interface SendTryOnProps {
  items: Item[];
  isSending: boolean;
  onSend: (photoId: string) => void;
}

/** From which photo, the button, and before anything is sent: to whom. */
export function SendTryOn({ items, isSending, onSend }: SendTryOnProps) {
  const { s: state } = useApp();
  const [chosenView, setChosenView] = useState<View>('front');
  const service = usePhotoServices(true)?.tryon;
  const studioPhoto = chosenStudioPhoto(state.bodyPhotos);
  // seen from the front, the studio photo stands in for the photo it was made from
  const findPhoto = (kind: View) =>
    (kind === 'front' ? studioPhoto : undefined) ?? findLatestPhoto(state.bodyPhotos, kind);
  const views = VIEWS.filter(findPhoto);
  const view = views.includes(chosenView) ? chosenView : views[0];
  const photo = view && findPhoto(view);
  const hasUsable = items.some(hasPhoto);
  if (!canDo(state, 'tryon')) {
    return null;
  }

  const describeSending = () => {
    if (!photo) {
      return 'Add a front photo first';
    }
    if (items.length && !hasUsable) {
      return 'These clothes have no photo yet';
    }
    const face = findLatestPhoto(state.bodyPhotos, 'face') ? ' and face' : '';
    const receiver = service ? ` to ${service}` : '';
    return `Sends your photo${face}${receiver}. About 1 minute`;
  };

  return (
    <div className="grid gap-3">
      {!photo && (
        <section aria-label="Your photo">
          <h2 className="mb-2 font-medium">Your photo</h2>
          <BodyPhotos kinds={['front', 'threequarter']} className="grid-cols-2 max-w-64" />
        </section>
      )}
      {views.length > 1 && (
        <div className="grid gap-1.5">
          <p className="text-sm text-muted-foreground">Seen from</p>
          <SegmentedControl
            label="Seen from"
            value={view}
            onChange={setChosenView}
            options={views.map(kind => [kind, PHOTO_NAMES[kind]])}
          />
        </div>
      )}
      <Button
        className="h-12 text-base lg:h-11 lg:text-[15px]"
        disabled={!photo || !hasUsable || isSending}
        onClick={() => photo && onSend(photo.id)}
      >
        {isSending ? (
          <Spinner label="Sending" />
        ) : (
          <>
            <Icon name="person" size={18} />
            Try on
          </>
        )}
      </Button>
      <p className="text-[13px] text-muted-foreground">{describeSending()}</p>
      {photo && !studioPhoto && view === 'front' && (
        <Button asChild variant="outline">
          <a href="#you-photos">Make a studio photo first</a>
        </Button>
      )}
    </div>
  );
}
