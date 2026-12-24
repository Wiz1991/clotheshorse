import type { ReactNode } from 'react';
import { FileInput } from '../../components/FileButton.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { Arriving } from './Arriving.tsx';
import { WAYS, type Way } from './add-ways.ts';
import { BackLink } from './BackLink.tsx';
import { listWaiting } from './drafts/draft-words.ts';
import type { Drafts } from './drafts/use-drafts.ts';
import { DraftReview } from './review/DraftReview.tsx';
import { useReview } from './review/use-review.ts';
import { WayContent } from './WayContent.tsx';
import { WayLinks } from './WayLinks.tsx';
import { PAPER_TYPES } from './ways/receipt-papers.ts';

export interface TwoColumnsProps {
  drafts: Drafts;
  way?: Way;
  reviewId: string;
  onFiles: (files: File[]) => void;
}

/** The ways and the list on the left, and what is open beside them. */
export function TwoColumns({ drafts, way, reviewId, onFiles }: TwoColumnsProps) {
  const firstWaiting = listWaiting(drafts.state.drafts)[0]?.id ?? '';
  const { draft, goOnAfter } = useReview(way ? '' : reviewId || firstWaiting, drafts);
  // with nothing to check, the way most things come in is open already
  const openWay = way ?? (draft ? undefined : WAYS[0]);
  return (
    <div className={TWO_COLUMNS}>
      <div className="grid min-w-0 gap-7">
        <div className="-mb-3 flex min-h-11 items-center gap-1">
          <BackLink href="#wardrobe" name="Wardrobe" />
          <h1 className="text-lg font-medium">Add clothes</h1>
        </div>
        <div className="grid gap-4">
          <WayLinks open={openWay} />
          <label className="relative grid h-24 cursor-pointer place-items-center rounded-md border border-dashed text-[15px] text-muted-foreground hover:border-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring">
            Or drop photos, receipts and emails here
            <FileInput isMultiple accept={PAPER_TYPES} label="Choose files" onFiles={onFiles} />
          </label>
        </div>
        <Arriving drafts={drafts} selectedId={openWay ? undefined : draft?.id} />
      </div>
      <aside aria-label={openWay?.name ?? 'Check'} className={SIDE_COLUMN}>
        {openWay ? (
          <>
            {openWay.id !== 'photos' && <PanelTitle>{openWay.name}</PanelTitle>}
            <WayContent way={openWay} drafts={drafts} isInPanel />
          </>
        ) : (
          draft && <DraftReview draft={draft} drafts={drafts} goOnAfter={goOnAfter} isInPanel />
        )}
      </aside>
    </div>
  );
}

const PanelTitle = ({ children }: { children: ReactNode }) => (
  <h2 className="mb-3 flex min-h-11 items-center text-lg font-medium">{children}</h2>
);
