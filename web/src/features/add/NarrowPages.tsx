// Without room for two columns, the list, each way in and each draft is a page of its own.

import { useEffect, useRef } from 'react';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { go } from '../../lib/route.ts';
import { Arriving } from './Arriving.tsx';
import { PHOTOS, type Way } from './add-ways.ts';
import { BackLink } from './BackLink.tsx';
import type { Drafts } from './drafts/use-drafts.ts';
import { DraftReview } from './review/DraftReview.tsx';
import { useReview } from './review/use-review.ts';
import { useProgress } from './use-progress.ts';
import { WayContent } from './WayContent.tsx';
import { OtherWayLinks, WayLinks } from './WayLinks.tsx';

/** With nothing on its way, the photos can be taken right here. They go on as a page of their own, because the list comes in as soon as one is finished. */
export function AddHome({ drafts }: { drafts: Drafts }) {
  const { held, going, reading, justSent, open } = useProgress(drafts.state.drafts);
  const isIdle =
    !drafts.state.drafts.length &&
    [held, going, reading, justSent].every(list => !list.length) &&
    !open;
  const wasIdle = useRef(isIdle);
  useEffect(() => {
    if (wasIdle.current && open) {
      go('add-photos');
    }
    wasIdle.current = isIdle;
  }, [isIdle, !!open]);
  return (
    <div className="grid gap-7">
      <TopBar isAlone>
        <BackLink href="#wardrobe" name="Wardrobe" />
        <h1 className="text-base font-medium">Add clothes</h1>
      </TopBar>
      {isIdle && (
        <div>
          <WayContent way={PHOTOS} drafts={drafts} isAtHome />
        </div>
      )}
      <h2 className="sr-only">Ways to add</h2>
      {isIdle ? <OtherWayLinks /> : <WayLinks />}
      <Arriving drafts={drafts} />
    </div>
  );
}

export function WayPage({ way, drafts }: { way: Way; drafts: Drafts }) {
  // the photos have a heading and a place for problems of their own
  const isPhotos = way.id === 'photos';
  return (
    <>
      <TopBar isAlone>
        <BackLink href="#add" name="Add" />
        <h1 className="text-base font-medium">{way.name}</h1>
      </TopBar>
      {!isPhotos && <h2 className="sr-only">{way.name}</h2>}
      <div className="grid gap-8">
        <WayContent way={way} drafts={drafts} />
        {!isPhotos && <Arriving drafts={drafts} />}
      </div>
    </>
  );
}

export function ReviewPage({ id, drafts }: { id: string; drafts: Drafts }) {
  const { draft, index, count, step, goOnAfter } = useReview(id, drafts);
  return (
    <>
      <TopBar isAlone>
        <BackLink href="#add" name="Add" />
        {count > 1 && index >= 0 && (
          <div className="ml-auto flex items-center gap-1 text-sm text-muted-foreground">
            <span aria-live="polite">
              {index + 1} of {count}
            </span>
            <StepButton icon="back" name="Previous" onClick={() => step(-1)} />
            <StepButton icon="next" name="Next" onClick={() => step(1)} />
          </div>
        )}
      </TopBar>
      {draft ? (
        <DraftReview draft={draft} drafts={drafts} goOnAfter={goOnAfter} />
      ) : (
        <EmptyState title="Item not found" drawing="missing">
          <Button variant="outline" href="#add">
            Add
          </Button>
        </EmptyState>
      )}
    </>
  );
}

interface StepButtonProps {
  icon: 'back' | 'next';
  name: string;
  onClick: () => void;
}

const StepButton = ({ icon, name, onClick }: StepButtonProps) => (
  <IconButton icon={icon} label={name} iconSize={18} onClick={onClick} />
);
