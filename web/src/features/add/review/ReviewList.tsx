// What was found and is not in the wardrobe yet, one row each. A row opens the form to check it, its button saves it as it is.
import { type ReactNode, useState } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { SectionHeading } from '../../../components/SectionHeading.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { MovingList } from '../../../components/ui/MovingList.tsx';
import { cn } from '../../../lib/cn.ts';
import { getMediaUrl } from '../../../lib/garment.ts';
import { n as countWord } from '../../../lib/words.ts';
import { DraftPicture } from '../DraftPicture.tsx';
import { describeDoubts, listDoubts } from '../drafts/draft-doubts.ts';
import { describeSource, linkToReview, SOURCE_ICONS, suggestName } from '../drafts/draft-words.ts';
import { findReasonNotToSave, isBought, isReadyToSave, isSaveable } from '../drafts/save-rules.ts';
import type { Drafts } from '../drafts/use-drafts.ts';
import { HeldPhotoRow, REVIEW_PICTURE, REVIEW_ROW, UnfinishedRow } from '../ProgressRows.tsx';
import { allowAll, listAllowable, type Progress } from '../use-progress.ts';

export interface ReviewListProps {
  drafts: Drafts;
  /** The drafts to show, in this order. */
  waiting: Draft[];
  /** The one that is open beside the list. */
  selectedId?: string;
  /** Photos that need a decision before they become a draft. */
  progress: Progress;
  onSaved: (items: Item[]) => void;
}

export function ReviewList({ drafts, waiting, selectedId, progress, onSaved }: ReviewListProps) {
  /** How many are still to be saved, while "Save all" is at work. */
  const [savesLeft, setSavesLeft] = useState(0);
  const { held, open } = progress;
  const count = waiting.length + held.length + (open ? 1 : 0);
  if (!count) {
    return null;
  }
  return (
    <section aria-label="To review">
      <SectionHeading title="To review" note={count}>
        <AllowAllButton held={held} />
        {!savesLeft && <DeleteUnwantedButton drafts={drafts} waiting={waiting} />}
        <SaveAllButton
          drafts={drafts}
          waiting={waiting}
          count={count}
          savesLeft={savesLeft}
          onProgress={setSavesLeft}
          onSaved={onSaved}
        />
      </SectionHeading>
      <MovingList className="divide-y border-y">
        {open && <UnfinishedRow garment={open} />}
        {held.map(garment => (
          <HeldPhotoRow key={garment.id} garment={garment} />
        ))}
        {waiting.map(draft => (
          <DraftRow
            key={draft.id}
            draft={draft}
            drafts={drafts}
            isSelected={draft.id === selectedId}
            isDisabled={savesLeft > 0}
          />
        ))}
      </MovingList>
    </section>
  );
}

function AllowAllButton({ held }: Pick<Progress, 'held'>) {
  const count = listAllowable(held).length;
  return (
    count > 1 && (
      <Button variant="outline" onClick={() => allowAll(held)}>
        Use all {count}
      </Button>
    )
  );
}

type DraftListProps = Pick<ReviewListProps, 'drafts' | 'waiting'>;

/** What went back to the shop, was never clothing, or is there already. */
function DeleteUnwantedButton({ drafts, waiting }: DraftListProps) {
  const unwanted = waiting.filter(
    draft =>
      isBought(draft) && findReasonNotToSave(draft, drafts.getItem(draft), drafts.state.items),
  );
  if (unwanted.length < 2) {
    return null;
  }
  const removeAll = async () => {
    for (const draft of unwanted) {
      if (!(await drafts.remove(draft, `${unwanted.length} deleted`))) {
        break;
      }
    }
  };
  return (
    <Button variant="ghost" className="text-muted-foreground" onClick={removeAll}>
      Delete {unwanted.length}
    </Button>
  );
}

interface SaveAllButtonProps extends DraftListProps {
  /** Everything in the list, also what cannot be saved yet. */
  count: number;
  savesLeft: number;
  onProgress: (left: number) => void;
  onSaved: (items: Item[]) => void;
}

function SaveAllButton({
  drafts,
  waiting,
  count,
  savesLeft,
  onProgress,
  onSaved,
}: SaveAllButtonProps) {
  const ready = waiting.filter(draft =>
    isReadyToSave(draft, drafts.getItem(draft), drafts.state.items),
  );
  if (ready.length < 2) {
    return null;
  }
  const getLabel = () => {
    if (savesLeft) {
      return `Saving ${savesLeft}`;
    }
    return ready.length === count ? 'Save all' : `Save ${ready.length}`;
  };
  const saveAll = async () => onSaved(await drafts.acceptAll(ready, onProgress));
  return (
    <Button variant="outline" disabled={savesLeft > 0} onClick={saveAll}>
      <Icon name="ok" size={18} />
      {getLabel()}
    </Button>
  );
}

interface DraftRowProps {
  draft: Draft;
  drafts: Drafts;
  isSelected: boolean;
  /** All of them are being saved. */
  isDisabled: boolean;
}

function DraftRow({ draft, drafts, isSelected, isDisabled }: DraftRowProps) {
  const [isSaving, setIsSaving] = useState(false);
  const item = drafts.getItem(draft);
  const name = item.name || suggestName(item) || item.code || 'New item';
  const href = linkToReview(draft.id);
  const save = async () => {
    setIsSaving(true);
    await drafts.accept(draft, item.name ? {} : { extra: { name } });
    setIsSaving(false);
  };
  return (
    <li className={cn(REVIEW_ROW, isSelected && 'bg-accent')}>
      <a
        href={href}
        aria-current={isSelected ? 'true' : undefined}
        className="flex min-w-0 flex-1 items-center gap-3.5 pl-2 no-underline max-lg:pl-0"
      >
        <span className={REVIEW_PICTURE}>
          <RowPicture draft={draft} item={item} />
        </span>
        <span className="min-w-0 text-[15px] leading-snug">
          <span className="line-clamp-2">{name}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {describeSource(draft, item)}
          </span>
          <DraftStatus draft={draft} item={item} owned={drafts.state.items} />
        </span>
      </a>
      {draft.candidates?.length ? (
        <Button asChild variant="outline">
          <a href={href} aria-label={`Choose ${name}`}>
            Choose
          </a>
        </Button>
      ) : (
        isSaveable(draft, item) && (
          <Button
            variant="outline"
            disabled={isDisabled || isSaving}
            aria-label={`Save ${name}`}
            onClick={save}
          >
            <Icon name="ok" size={18} />
            Save
          </Button>
        )
      )}
    </li>
  );
}

function RowPicture({ draft, item }: { draft: Draft; item: Partial<Item> }) {
  const match = !item.type && draft.candidates?.[0]?.image;
  if (match) {
    return <img src={getMediaUrl(match, 160)} alt="" className="size-full object-cover" />;
  }
  return <DraftPicture item={item} width={160} icon={SOURCE_ICONS[draft.from]} isSmall />;
}

const StatusLine = ({ tone, children }: { tone?: string; children: ReactNode }) => (
  <span className={cn('block truncate text-sm', tone)}>{children}</span>
);

interface DraftStatusProps {
  draft: Draft;
  item: Partial<Item>;
  owned: Item[];
}

function DraftStatus({ draft, item, owned }: DraftStatusProps) {
  const matchCount = draft.candidates?.length;
  if (matchCount) {
    return <StatusLine>{countWord(matchCount, 'match', 'matches')}</StatusLine>;
  }
  const reason = findReasonNotToSave(draft, item, owned);
  if (reason) {
    const tone = draft.state === 'failed' ? 'text-destructive' : 'text-warn';
    return <StatusLine tone={tone}>{reason}</StatusLine>;
  }
  const doubts = listDoubts(draft, item);
  if (doubts.length) {
    return <StatusLine tone="text-warn">{describeDoubts(doubts)}</StatusLine>;
  }
  if (item.photos?.worn === 'busy') {
    return <StatusLine tone="text-muted-foreground">Extracting</StatusLine>;
  }
  return null;
}
