// Checking what was found before it goes into the wardrobe, one after the other. Fields in doubt carry a small "Check".

import { useState } from 'react';
import type { Draft } from '../../../../../shared/types.ts';
import { type ShopMatch } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { cn } from '../../../lib/cn.ts';
import { getMediaUrl } from '../../../lib/garment.ts';
import { useApp } from '../../../lib/store.tsx';
import { money } from '../../../lib/words.ts';
import type { Drafts } from '../drafts/use-drafts.ts';
import { getHost } from '../get-host.ts';
import { ReviewForm } from './ReviewForm.tsx';
import type { GoOnAfter } from './use-review.ts';

interface ProductChoiceProps {
  draftId: string;
  matches: ShopMatch[];
  heading: 'h1' | 'h2';
  onNone: () => void;
}

/** More than one product fits: pick it from the pictures. The same draft goes on with the chosen page. */
function ProductChoice({ draftId, matches, heading: Heading, onNone }: ProductChoiceProps) {
  const { act } = useApp();
  const [pickedUrl, setPickedUrl] = useState('');
  const isBusy = !!pickedUrl;
  const pick = async ({ url }: ShopMatch) => {
    setPickedUrl(url);
    await act('POST', '/api/lookup', { text: url, draft: draftId });
    setPickedUrl('');
  };
  return (
    <section>
      <div className="mb-5 flex items-center justify-between gap-4">
        <Heading className="text-lg font-medium">Matches</Heading>
        <Button type="button" variant="outline" disabled={isBusy} onClick={onNone}>
          None
        </Button>
      </div>
      <div className={cn('grid grid-cols-2 gap-x-2 gap-y-7', Heading === 'h1' && 'sm:grid-cols-3')}>
        {matches.map(match => (
          <MatchButton
            key={match.url}
            match={match}
            isDisabled={isBusy}
            isLoading={pickedUrl === match.url}
            onClick={() => pick(match)}
          />
        ))}
      </div>
    </section>
  );
}

interface MatchButtonProps {
  match: ShopMatch;
  isDisabled: boolean;
  isLoading: boolean;
  onClick: () => void;
}

function MatchButton({ match, isDisabled, isLoading, onClick }: MatchButtonProps) {
  // a media id, not the address of a picture at the shop
  const pictureId = match.image && /^[\w-]+$/.test(match.image) ? match.image : null;
  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      className="block self-start text-left disabled:opacity-60"
    >
      <span className="relative mb-2.5 grid aspect-[4/5] place-items-center overflow-hidden bg-tile text-neutral-400">
        {pictureId ? (
          <img
            src={getMediaUrl(pictureId, 480)}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <Icon name="tag" size={28} />
        )}
        {isLoading && (
          <span className="absolute bottom-2 left-2 bg-background px-2 py-1">
            <Spinner label="Loading" />
          </span>
        )}
      </span>
      <span className="line-clamp-2 text-sm">{match.name}</span>
      <span className="block truncate text-[13px] text-muted-foreground">
        {[match.brand, match.colour].filter(Boolean).join(' · ') || getHost(match.url)}
      </span>
      {match.price !== undefined && (
        <span className="block text-[13px]">{money(match.price, match.currency)}</span>
      )}
    </button>
  );
}

interface DraftReviewProps {
  draft: Draft;
  drafts: Drafts;
  goOnAfter: GoOnAfter;
  /** Beside the list, where the page has its title already. */
  isInPanel?: boolean;
}

export function DraftReview({ draft, drafts, goOnAfter, isInPanel }: DraftReviewProps) {
  const heading = isInPanel ? 'h2' : 'h1';
  if (draft.state !== 'ready' || !draft.candidates?.length) {
    return (
      <ReviewForm
        key={draft.id}
        draft={draft}
        drafts={drafts}
        goOnAfter={goOnAfter}
        heading={heading}
      />
    );
  }
  /** Photos are worth keeping without a product. A code or a link is nothing without one. */
  const refuseAll = () =>
    draft.from === 'photos'
      ? drafts.act('PATCH', `/api/drafts/${draft.id}`, { candidates: null })
      : goOnAfter(() => drafts.remove(draft));
  return (
    <ProductChoice
      draftId={draft.id}
      matches={draft.candidates}
      heading={heading}
      onNone={refuseAll}
    />
  );
}
