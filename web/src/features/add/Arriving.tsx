import type { Item } from '../../../../shared/types.ts';
import { go } from '../../lib/route.ts';
import { listWaiting } from './drafts/draft-words.ts';
import type { Drafts } from './drafts/use-drafts.ts';
import { InProgress } from './InProgress.tsx';
import { ReviewList } from './review/ReviewList.tsx';
import { useProgress } from './use-progress.ts';

export interface ArrivingProps {
  drafts: Drafts;
  /** The draft that is open beside the list. */
  selectedId?: string;
}

/** What is being read, and what waits to be checked. */
export function Arriving({ drafts, selectedId }: ArrivingProps) {
  const listed = drafts.state.drafts;
  const progress = useProgress(listed);
  /** Nothing left to do here: on to what was just saved. */
  const showSaved = (saved: Item[]) => {
    const isAllDone =
      saved.length === listed.length &&
      !progress.held.length &&
      !progress.going.length &&
      !progress.open;
    if (saved.length && isAllDone) {
      go(saved.length > 1 ? 'wardrobe' : `item-${encodeURIComponent(saved[0].id)}`);
    }
  };
  return (
    <>
      <InProgress progress={progress} />
      <ReviewList
        drafts={drafts}
        waiting={listWaiting(listed)}
        selectedId={selectedId}
        progress={progress}
        onSaved={showSaved}
      />
    </>
  );
}
