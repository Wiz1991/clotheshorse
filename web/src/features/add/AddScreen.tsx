// Everything that comes into the wardrobe comes through here: the ways in, what is on its way, and what waits to be checked. With room for two columns, a way or a piece opens beside the list. Without it, each is a page.
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { FileInput } from '../../components/FileButton.tsx';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { go } from '../../lib/route.ts';
import { findLink, takeShared } from '../../lib/shared.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { Arriving } from './Arriving.tsx';
import { findWay, WAYS, type Way } from './add-ways.ts';
import { BackLink } from './BackLink.tsx';
import { listWaiting } from './drafts/draft-words.ts';
import { type Drafts, useDrafts } from './drafts/use-drafts.ts';
import { getHost } from './get-host.ts';
import { AddHome, ReviewPage, WayPage } from './NarrowPages.tsx';
import { dropListed, sendWaiting } from './photo-queue/index.ts';
import { type TakeFiles, useArrivals } from './photos/use-arrivals.tsx';
import { DraftReview } from './review/DraftReview.tsx';
import { useReview } from './review/use-review.ts';
import { WayContent } from './WayContent.tsx';
import { WayLinks } from './WayLinks.tsx';
import { addPapers, isPaper, PAPER_TYPES } from './ways/receipt-papers.ts';

interface TwoColumnsProps {
  drafts: Drafts;
  way?: Way;
  reviewId: string;
  onFiles: (files: File[]) => void;
}

/** The ways and the list on the left, and what is open beside them. */
function TwoColumns({ drafts, way, reviewId, onFiles }: TwoColumnsProps) {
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

// Files that are dropped or pasted anywhere on the page.

const filesIn = (data: DataTransfer | null) => [...(data?.files ?? [])];
const holdsFiles = (event: DragEvent) => !!event.dataTransfer?.types.includes('Files');

/** Says whether files are being dragged over the page right now. */
function useDroppedFiles(receive: (files: File[]) => void) {
  const [isOver, setIsOver] = useState(false);
  const latest = useRef(receive);
  latest.current = receive;

  useEffect(() => {
    // every element on the way fires enter and leave, so they are counted
    let depth = 0;
    const endDrag = () => {
      depth = 0;
      setIsOver(false);
    };
    const enter = (event: DragEvent) => {
      if (holdsFiles(event)) {
        depth++;
        setIsOver(true);
      }
    };
    const leave = (event: DragEvent) => {
      if (holdsFiles(event) && --depth <= 0) {
        endDrag();
      }
    };
    const allowDrop = (event: DragEvent) => {
      if (holdsFiles(event)) {
        event.preventDefault();
      }
    };
    const takeFiles = (event: Event, data: DataTransfer | null) => {
      const files = filesIn(data);
      if (files.length && !event.defaultPrevented) {
        event.preventDefault();
        latest.current(files);
      }
    };
    const stop = new AbortController();
    const { signal } = stop;
    addEventListener('dragenter', enter, { signal });
    addEventListener('dragleave', leave, { signal });
    addEventListener('dragover', allowDrop, { signal });
    addEventListener('drop', endDrag, { signal, capture: true });
    addEventListener('drop', event => takeFiles(event, event.dataTransfer), { signal });
    addEventListener('paste', event => takeFiles(event, event.clipboardData), { signal });
    return () => stop.abort();
  }, []);

  return isOver;
}

interface SharedLinkSheetProps {
  link: string;
  /** `next`: the page to go on to. */
  close: (next?: string) => void;
}

/** A link came from the share menu: is that something they have, or something they want? */
function SharedLinkSheet({ link, close }: SharedLinkSheetProps) {
  const { act } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const send = async (url: string, body: object, next: string, message?: string) => {
    setIsBusy(true);
    const isSent = await act('POST', url, body, message);
    setIsBusy(false);
    if (isSent) {
      close(next);
    }
  };
  return (
    <Sheet title={getHost(link)} close={() => close()}>
      <p className="line-clamp-2 text-[13px] [overflow-wrap:anywhere] text-muted-foreground">
        {link}
      </p>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={() => send('/api/watches', { url: link }, 'wardrobe-wanted', 'Added')}
        >
          Wanted
        </Button>
        <Button
          type="button"
          disabled={isBusy}
          onClick={() => send('/api/lookup', { text: link }, 'add')}
        >
          Mine
        </Button>
      </div>
    </Sheet>
  );
}

/** Takes in what the share menu sent. Photos go where dropped ones go; a link is given back, for the person to say what it is. */
function useShared(isOpen: boolean, receive: (files: File[]) => void) {
  const { say } = useApp();
  const [link, setLink] = useState<string>();
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    takeShared().then(shared => {
      const found = shared && findLink(shared.text);
      if (shared?.photos.length) {
        receive(shared.photos);
      } else if (found) {
        setLink(found);
      } else {
        if (shared) {
          say('No link or photo in that', { bad: true });
        }
        // it was read before: the page was only loaded again
        go('add');
      }
    });
  }, [isOpen]);
  const close = (next = 'add') => {
    setLink(undefined);
    go(next);
  };
  return [link, close] as const;
}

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
