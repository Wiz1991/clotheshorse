import { cap } from '../../../../shared/logic.ts';
import type { Draft } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { DraftPicture } from './DraftPicture.tsx';
import { linkToReview, SOURCE_ICONS } from './drafts/draft-words.ts';
import { listSlots, type QueuedGarment } from './photo-queue/index.ts';
import { getFirstPicture, type Progress } from './use-progress.ts';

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
export function InProgress({ progress }: { progress: Progress }) {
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
