// Everything that comes into the wardrobe comes through here: the ways in, what is on its way, and what waits to be checked. With room for two columns, a way or a piece opens beside the list. Without it, each is a page.
import { useEffect } from 'react';
import { Page } from '../../components/Page.tsx';
import { go } from '../../lib/route.ts';
import { useWide } from '../../lib/wide.ts';
import { findWay, type Way } from './add-ways.ts';
import { useDrafts } from './drafts/use-drafts.ts';
import { AddHome, ReviewPage, WayPage } from './NarrowPages.tsx';
import { dropListed, sendWaiting } from './photo-queue/index.ts';
import { type TakeFiles, useArrivals } from './photos/use-arrivals.tsx';
import { SharedLinkSheet } from './SharedLinkSheet.tsx';
import { TwoColumns } from './TwoColumns.tsx';
import { useDroppedFiles } from './use-dropped-files.ts';
import { useShared } from './use-shared.ts';
import { addPapers, isPaper } from './ways/receipt-papers.ts';

const REVIEW = 'review-';

/** `id`: what the address says after `#add-`. A way in, a draft to check, or `shared` for what came from the share menu of the phone. */
export function AddScreen({ id }: { id: string }) {
  const drafts = useDrafts();
  const listed = drafts.state.drafts;
  const isWide = useWide();
  const way = findWay(id);
  const reviewId = id.startsWith(REVIEW) ? id.slice(REVIEW.length) : '';
  const { take, sheet } = useArrivals(drafts.say);
  const receive = (files: File[]) => sortFiles(files, way, take);
  const isDragging = useDroppedFiles(receive);
  const [sharedLink, closeShared] = useShared(id === 'shared', receive);
  useEffect(() => sendWaiting(), []);
  useEffect(() => dropListed(listed), [listed]);

  const renderNarrow = () => {
    if (reviewId) {
      return <ReviewPage id={reviewId} drafts={drafts} />;
    }
    return way ? <WayPage way={way} drafts={drafts} /> : <AddHome drafts={drafts} />;
  };
  return (
    <Page>
      {isDragging && way?.id !== 'photos' && <DropVeil />}
      {sheet}
      {sharedLink && <SharedLinkSheet link={sharedLink} close={closeShared} />}
      {isWide ? (
        <TwoColumns drafts={drafts} way={way} reviewId={reviewId} onFiles={receive} />
      ) : (
        renderNarrow()
      )}
    </Page>
  );
}

/** Papers go to the receipts and pictures to the photos, unless the receipts are open: then a picture is one of a receipt. */
function sortFiles(files: File[], way: Way | undefined, take: TakeFiles) {
  if (way?.id === 'receipt') {
    addPapers(files);
    return;
  }
  const papers = files.filter(isPaper);
  const pictures = files.filter(file => !isPaper(file));
  if (papers.length) {
    addPapers(papers);
    go('add-receipt');
  }
  if (pictures.length) {
    take(pictures);
    if (pictures.length === 1 && way?.id !== 'photos') {
      go('add-photos');
    }
  }
}

const DropVeil = () => (
  <div
    className="pointer-events-none fixed inset-3 z-40 grid place-items-center rounded-md border-2 border-dashed border-foreground bg-background/90"
    aria-hidden="true"
  >
    Drop files
  </div>
);
