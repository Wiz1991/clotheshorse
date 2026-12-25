import { cap } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { type Draft } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { go } from '../../lib/route.ts';
import { DraftPicture } from './DraftPicture.tsx';
import { linkToReview, listWaiting, SOURCE_ICONS } from './drafts/draft-words.ts';
import type { Drafts } from './drafts/use-drafts.ts';
import { listSlots, type QueuedGarment } from './photo-queue/index.ts';
import { ReviewList } from './review/ReviewList.tsx';
import { getFirstPicture, type Progress, useProgress } from './use-progress.ts';

const PICTURE_BOX = 'h-14 w-11 shrink-0 overflow-hidden bg-tile';

const isBeingChecked = (garment: QueuedGarment) =>
  listSlots(garment).some(slot => garment.shots[slot]?.state === 'checking');

/** "Checking 2, uploading 1, reading 3". With one thing to say about all that is read, that. */
function describeProgress({ going, reading, justSent }: Progress) {
  const checkingCount = going.filter(isBeingChecked).length;
  const uploadingCount = going.length - checkingCount;
  const readingCount = reading.length + justSent.length;
  const steps = [...new Set(reading.flatMap(draft => draft.step || []))];
  const readingText = steps.length === 1 ? steps[0].toLowerCase() : `reading ${readingCount}`;
  return [
    checkingCount && `checking ${checkingCount}`,
    uploadingCount && `uploading ${uploadingCount}`,
    readingCount && readingText,
  ]
    .filter(Boolean)
    .join(', ');
}

/** One line for everything that is moving, with the pictures small beside it. */
function InProgress({ progress }: { progress: Progress }) {
  const { going, reading, justSent } = progress;
  const count = going.length + reading.length + justSent.length;
  if (!count) {
    return null;
  }
  const problem = going.find(garment => garment.error)?.error;
  return (
    <section aria-label="In progress">
      <SectionHeading title="In progress" note={count} />
      <div className="grid gap-3">
        {problem ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Icon name="warn" size={16} />
            {problem}
          </p>
        ) : (
          <Spinner label={cap(describeProgress(progress))} />
        )}
        <div className="flex flex-wrap gap-1">
          {[...going, ...justSent].map(garment => (
            <SentPicture key={garment.id} garment={garment} />
          ))}
          {reading.map(draft => (
            <ReadingPicture key={draft.id} draft={draft} />
          ))}
        </div>
      </div>
    </section>
  );
}

function SentPicture({ garment }: { garment: QueuedGarment }) {
  const picture = getFirstPicture(garment);
  return (
    picture && (
      <span className={PICTURE_BOX}>
        <img src={picture} alt="" className="size-full object-cover opacity-60" />
      </span>
    )
  );
}

const ReadingPicture = ({ draft }: { draft: Draft }) => (
  <a
    href={linkToReview(draft.id)}
    className={PICTURE_BOX}
    title={draft.step}
    aria-label={draft.step ?? 'Reading'}
  >
    <DraftPicture item={draft.item} icon={SOURCE_ICONS[draft.from]} width={160} isSmall />
  </a>
);

interface ArrivingProps {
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
