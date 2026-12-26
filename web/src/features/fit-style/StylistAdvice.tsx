// The stylist: looks at the photos of the person and at the clothes they wear most, and says what works on them. Only when asked.

import { type ReactNode, useState } from 'react';
import type { Item, State } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { ToggleRow } from '../../components/ui/field.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { able as canDo, date as formatDate } from '../../lib/words.ts';
import { usePhotoServices } from '../you/use-photo-services.ts';

interface AdvisedPiece {
  item: Item;
  text: string;
  works: boolean;
}

const listAdvisedPieces = ({ advice, items }: State): AdvisedPiece[] =>
  (advice?.pieces ?? []).flatMap(said => {
    const item = items.find(({ id }) => id === said.id);
    return item ? [{ ...said, item }] : [];
  });

export function StylistAdvice() {
  const { s: state, act } = useApp();
  const { advice } = state;
  const canAsk = canDo(state, 'read');
  const isBusy = state.notices.some(notice => notice.key === 'style:running');
  const failure = state.notices.find(notice => notice.key === 'style');
  const hasPhotos = state.bodyPhotos.some(({ kind }) => kind === 'face' || kind === 'front');
  const [choice, setChoice] = useState<boolean | null>(null);
  // once is enough: what was seen is kept
  const sendsPhotos = hasPhotos && (choice ?? !advice);
  const service = usePhotoServices(canAsk && hasPhotos)?.read;
  if (!canAsk && !advice) {
    return null;
  }
  const pieces = listAdvisedPieces(state);
  return (
    <section aria-label="Advice">
      <SectionHeading title="Advice" note={advice && !isBusy ? formatDate(advice.at) : undefined}>
        {canAsk && (
          <Button
            variant="outline"
            size="sm"
            disabled={isBusy || (sendsPhotos && !service)}
            onClick={() => act('POST', '/api/style/advice', { photos: sendsPhotos })}
          >
            <AskText isBusy={isBusy}>{advice ? 'Update' : 'Get advice'}</AskText>
          </Button>
        )}
      </SectionHeading>
      {advice?.sum && <p className="max-w-prose text-[15px] leading-relaxed">{advice.sum}</p>}
      {failure && !isBusy && <p className="text-sm text-destructive">{failure.body}</p>}
      {canAsk && hasPhotos && (
        <div className="mt-2">
          <ToggleRow isOn={sendsPhotos} onChange={setChoice}>
            <span className="text-sm">Send my photos along</span>
          </ToggleRow>
          {sendsPhotos && service && (
            <p className="text-[13px] text-muted-foreground">
              Your selfie and full-length photo go to {service}
            </p>
          )}
        </div>
      )}
      {pieces.length > 0 && (
        <div className="mt-6 grid gap-6">
          <PieceList title="Works on you" pieces={pieces.filter(({ works }) => works)} />
          <PieceList title="Works less" pieces={pieces.filter(({ works }) => !works)} />
        </div>
      )}
    </section>
  );
}

const AskText = ({ isBusy, children }: { isBusy: boolean; children: ReactNode }) =>
  isBusy ? <Spinner label="Working" /> : children;

function PieceList({ title, pieces }: { title: string; pieces: AdvisedPiece[] }) {
  if (!pieces.length) {
    return null;
  }
  return (
    <div>
      <h3 className="mb-2 text-sm text-muted-foreground">{title}</h3>
      <ul className="divide-y border-y">
        {pieces.map(({ item, text }) => (
          <li key={item.id}>
            <a
              href={linkToGarment(item)}
              className="flex items-center gap-3 py-2 text-sm no-underline"
            >
              <span className="h-14 w-11 shrink-0 bg-tile p-0.5 has-[.photo]:p-0">
                <GarmentPicture
                  item={item}
                  width={160}
                  alt=""
                  className="size-full object-contain"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{item.name}</span>
                <span className="block text-[13px] text-muted-foreground">{text}</span>
              </span>
              <Icon name="next" size={16} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
