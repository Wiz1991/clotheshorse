// Everything that comes into the wardrobe comes through here: the ways in, what is on its way, and what waits to be checked. With room for two columns, a way or a piece opens beside the list. Without it, each is a page.
import { type ReactNode, useEffect } from 'react';
import type { Item } from '../../../shared/types.ts';
import { Page } from '../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../components/SidePanel.tsx';
import { TopBar } from '../components/TopBar.tsx';
import { Button } from '../components/ui/button.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { Icon } from '../components/ui/Icon.tsx';
import { go } from '../lib/route.ts';
import { useWide } from '../lib/wide.ts';
import { FileInput } from '../ui/add/Choose.tsx';
import { Code } from '../ui/add/Code.tsx';
import { type D, useDrafts, waiting } from '../ui/add/drafts.ts';
import { Mail } from '../ui/add/Mail.tsx';
import { InProgress, useProgress } from '../ui/add/Progress.tsx';
import { pump, settle } from '../ui/add/queue.ts';
import { holdPapers, isPaper, PAPER, Receipt } from '../ui/add/Receipt.tsx';
import { Review, useReview } from '../ui/add/Review.tsx';
import { ReviewList } from '../ui/add/ReviewList.tsx';
import { Shots, useArrivals } from '../ui/add/Shots.tsx';
import { useDroppedFiles } from '../ui/add/useDroppedFiles.ts';
import { findWay, WAYS, type Way } from '../ui/add/ways.ts';

const REVIEW = 'review-';

export function Add({ id }: { id: string }) {
  const x = useDrafts();
  const { drafts } = x.s;
  const isWide = useWide();
  const way = findWay(id);
  const { take, sheet } = useArrivals(x.say);
  const receive = (files: File[]) => sortFiles(files, way, take);
  const isDragging = useDroppedFiles(receive);
  useEffect(() => pump(), []);
  useEffect(() => settle(drafts), [drafts]);

  const reviewId = id.startsWith(REVIEW) ? id.slice(REVIEW.length) : '';
  const overlay = (
    <>
      {isDragging && way?.id !== 'photos' && <DropVeil />}
      {sheet}
    </>
  );
  if (isWide) {
    return (
      <Page>
        {overlay}
        <WideAdd x={x} way={way} reviewId={reviewId} receive={receive} />
      </Page>
    );
  }
  return (
    <Page>
      {overlay}
      {reviewId ? (
        <ReviewPage id={reviewId} x={x} />
      ) : way ? (
        <WayPage way={way} x={x} />
      ) : (
        <NarrowAdd x={x} />
      )}
    </Page>
  );
}

/** Papers go to the receipts and pictures to the photos, unless the receipts are open: then a picture is one of a receipt. */
function sortFiles(files: File[], way: Way | undefined, take: (files: File[]) => void) {
  if (way?.id === 'receipt') {
    return holdPapers(files);
  }
  const papers = files.filter(isPaper);
  const pictures = files.filter(file => !isPaper(file));
  if (papers.length) {
    holdPapers(papers);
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

interface WideAddProps {
  x: D;
  way?: Way;
  reviewId: string;
  receive: (files: File[]) => void;
}

function WideAdd({ x, way, reviewId, receive }: WideAddProps) {
  const first = waiting(x.s.drafts)[0]?.id ?? '';
  const review = useReview(way ? '' : reviewId || first, x);
  // with nothing to check, the way most things come in is open already
  const openWay = way ?? (review.d ? undefined : WAYS[0]);
  return (
    <div className={TWO_COLUMNS}>
      <div className="grid min-w-0 gap-7">
        <div className="-mb-3 flex min-h-11 items-center gap-1">
          <BackTo href="#wardrobe" name="Wardrobe" />
          <h1 className="text-lg font-medium">Add clothes</h1>
        </div>
        <div className="grid gap-4">
          <Ways open={openWay} />
          <label className="relative grid h-24 cursor-pointer place-items-center rounded-md border border-dashed text-[15px] text-muted-foreground hover:border-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring">
            Or drop photos, receipts and emails here
            <FileInput many accept={PAPER} label="Choose files" on={receive} />
          </label>
        </div>
        <Arriving x={x} selected={openWay ? undefined : review.d?.id} />
      </div>
      <aside aria-label={openWay?.name ?? 'Check'} className={SIDE_COLUMN}>
        {openWay ? (
          <>
            {openWay.id !== 'photos' && <PanelTitle>{openWay.name}</PanelTitle>}
            <WayBody way={openWay} x={x} inPanel />
          </>
        ) : (
          review.d && <Review d={review.d} x={x} away={review.away} inPanel />
        )}
      </aside>
    </div>
  );
}

const PanelTitle = ({ children }: { children: ReactNode }) => (
  <h2 className="mb-3 flex min-h-11 items-center text-lg font-medium">{children}</h2>
);

function NarrowAdd({ x }: { x: D }) {
  return (
    <div className="grid gap-7">
      <TopBar isAlone>
        <BackTo href="#wardrobe" name="Wardrobe" />
        <h1 className="text-base font-medium">Add clothes</h1>
      </TopBar>
      <h2 className="sr-only">Ways to add</h2>
      <Ways />
      <Arriving x={x} />
    </div>
  );
}

function WayPage({ way, x }: { way: Way; x: D }) {
  return (
    <>
      <TopBar isAlone>
        <BackTo href="#add" name="Add" />
        <h1 className="text-base font-medium">{way.name}</h1>
      </TopBar>
      {way.id !== 'photos' && <h2 className="sr-only">{way.name}</h2>}
      <div className="grid gap-8">
        <WayBody way={way} x={x} />
        {way.id !== 'photos' && <Arriving x={x} />}
      </div>
    </>
  );
}

function ReviewPage({ id, x }: { id: string; x: D }) {
  const { d, k, count, step, away } = useReview(id, x);
  return (
    <>
      <TopBar isAlone>
        <BackTo href="#add" name="Add" />
        {count > 1 && k >= 0 && (
          <div className="ml-auto flex items-center gap-1 text-sm text-muted-foreground">
            <span aria-live="polite">
              {k + 1} of {count}
            </span>
            <StepButton icon="back" name="Previous" onClick={() => step(-1)} />
            <StepButton icon="next" name="Next" onClick={() => step(1)} />
          </div>
        )}
      </TopBar>
      {d ? (
        <Review d={d} x={x} away={away} />
      ) : (
        <EmptyState title="Item not found">
          <Button asChild variant="outline">
            <a href="#add">Add</a>
          </Button>
        </EmptyState>
      )}
    </>
  );
}

const StepButton = (props: { icon: 'back' | 'next'; name: string; onClick: () => void }) => (
  <Button
    variant="ghost"
    size="icon"
    aria-label={props.name}
    title={props.name}
    onClick={props.onClick}
  >
    <Icon name={props.icon} size={18} />
  </Button>
);

const BackTo = ({ href, name }: { href: string; name: string }) => (
  <Button asChild variant="ghost" size="icon" className="-ml-3 shrink-0">
    <a href={href} aria-label={name} title={name}>
      <Icon name="back" />
    </a>
  </Button>
);

const Ways = ({ open }: { open?: Way }) => (
  <nav aria-label="Ways to add">
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {WAYS.map(way => (
        <li key={way.id}>
          <a
            href={`#add-${way.id}`}
            aria-current={way === open ? 'true' : undefined}
            className="grid h-22 place-content-center justify-items-center gap-2.5 rounded-md border text-center text-[15px] no-underline hover:bg-accent aria-[current]:border-foreground"
          >
            <Icon name={way.icon} size={24} />
            {way.name}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

function WayBody({ way, x, inPanel }: { way: Way; x: D; inPanel?: boolean }) {
  const { drafts } = x.s;
  switch (way.id) {
    case 'photos':
      return <Shots say={x.say} inPanel={inPanel} />;
    case 'receipt':
      return <Receipt drafts={drafts} />;
    case 'email':
      return <Mail drafts={drafts} />;
    default:
      return <Code key={way.id} kind={way.id} drafts={drafts} />;
  }
}

/** What is being read, and what waits to be checked. */
function Arriving({ x, selected }: { x: D; selected?: string }) {
  const { drafts } = x.s;
  const progress = useProgress(drafts);
  const { held, going, open } = progress;
  /** Nothing left to do here: on to what was just saved. */
  const showSaved = (saved: Item[]) => {
    const isAllDone = saved.length === drafts.length && !held.length && !going.length && !open;
    if (saved.length && isAllDone) {
      go(saved.length > 1 ? 'wardrobe' : `item-${encodeURIComponent(saved[0].id)}`);
    }
  };
  return (
    <>
      <InProgress drafts={drafts} />
      <ReviewList
        drafts={waiting(drafts)}
        x={x}
        selected={selected}
        progress={progress}
        onSaved={showSaved}
      />
    </>
  );
}
