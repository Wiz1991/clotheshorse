// Checking what was found before it goes into the wardrobe, one after the other. Fields in doubt carry a small "Check".
import type { Draft } from '../../../../../shared/types.ts';
import type { Drafts } from '../drafts/use-drafts.ts';
import { ProductChoice } from './ProductChoice.tsx';
import { ReviewForm } from './ReviewForm.tsx';
import type { GoOnAfter } from './use-review.ts';

export interface DraftReviewProps {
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
