// What was found and is not in the wardrobe yet, one row each. A row opens the form to check it, its button saves it as it is.
import { type ReactNode, useState } from 'react';
import type { Draft, Item } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { mediaUrl } from '../kit.tsx';
import { Face, FROM_ICON } from './Face.tsx';
import {
  autoName,
  type D,
  doubts,
  findReasonNotToSave,
  isReadyToSave,
  isSaveable,
  nameSource,
  toCheck,
} from './drafts.ts';
import { allowAll, canAllow, HeldRow, OpenRow, type Progress, ROW, ROW_PICTURE } from './Progress.tsx';

export interface ReviewListProps {
  drafts: Draft[];
  x: D;
  /** The one that is open beside the list. */
  selected?: string;
  /** Photos that need a decision before they become a draft. */
  progress?: Progress;
  onSaved?: (items: Item[]) => void;
}

export function ReviewList({ drafts, x, selected, progress, onSaved }: ReviewListProps) {
  const [savesLeft, setSavesLeft] = useState(0);
  const held = progress?.held ?? [];
  const open = progress?.open;
  const count = drafts.length + held.length + (open ? 1 : 0);
  if (!count) {
    return null;
  }
  const own = x.s.items;
  const ready = drafts.filter(draft => isReadyToSave(draft, x.itemOf(draft), own));
  const unwanted = drafts.filter(
    draft => isBought(draft) && findReasonNotToSave(draft, x.itemOf(draft), own),
  );
  const saveReady = async () => onSaved?.(await x.acceptAll(ready, setSavesLeft));
  const deleteUnwanted = async () => {
    for (const draft of unwanted) {
      if (!(await x.remove(draft, `${unwanted.length} deleted`))) {
        break;
      }
    }
  };
  return (
    <section aria-label="To review">
      <SectionHeading title="To review" note={count}>
        {canAllow(held).length > 1 && (
          <Button variant="outline" onClick={() => allowAll(held)}>
            Use all {canAllow(held).length}
          </Button>
        )}
        {unwanted.length > 1 && !savesLeft && (
          <Button variant="ghost" className="text-muted-foreground" onClick={deleteUnwanted}>
            Delete {unwanted.length}
          </Button>
        )}
        {ready.length > 1 && (
          <Button variant="outline" disabled={savesLeft > 0} onClick={saveReady}>
            <Icon name="ok" size={18} />
            {savesLeft
              ? `Saving ${savesLeft}`
              : ready.length === count
                ? 'Save all'
                : `Save ${ready.length}`}
          </Button>
        )}
      </SectionHeading>
      <ul className="divide-y border-y">
        {open && <OpenRow g={open} />}
        {held.map(garment => (
          <HeldRow key={garment.id} g={garment} />
        ))}
        {drafts.map(draft => (
          <DraftRow
            key={draft.id}
            draft={draft}
            x={x}
            isSelected={draft.id === selected}
            isBusy={savesLeft > 0}
          />
        ))}
      </ul>
    </section>
  );
}

/** Orders and receipts bring things nobody asked for, such as a parcel that went back. */
const isBought = (draft: Draft) => draft.from === 'mail' || draft.from === 'receipt';

interface DraftRowProps {
  draft: Draft;
  x: D;
  isSelected: boolean;
  isBusy: boolean;
}

function DraftRow({ draft, x, isSelected, isBusy }: DraftRowProps) {
  const [isSaving, setIsSaving] = useState(false);
  const item = x.itemOf(draft);
  const name = item.name || autoName(item) || item.code || 'New item';
  const href = `#add-review-${encodeURIComponent(draft.id)}`;
  const save = async () => {
    setIsSaving(true);
    await x.accept(draft, item.name ? {} : { extra: { name } });
    setIsSaving(false);
  };
  return (
    <li className={ROW + (isSelected ? ' bg-accent' : '')}>
      <a
        href={href}
        aria-current={isSelected ? 'true' : undefined}
        className="flex min-w-0 flex-1 items-center gap-3.5 pl-2 no-underline max-lg:pl-0"
      >
        <span className={ROW_PICTURE}>
          <DraftPicture draft={draft} item={item} />
        </span>
        <span className="min-w-0 text-[15px] leading-snug">
          <span className="line-clamp-2">{name}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {nameSource(draft, item)}
          </span>
          <DraftStatus draft={draft} item={item} own={x.s.items} />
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
            disabled={isBusy || isSaving}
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

function DraftPicture({ draft, item }: { draft: Draft; item: Partial<Item> }) {
  const match = !item.type && draft.candidates?.[0]?.image;
  if (match) {
    return <img src={mediaUrl(match, 160)} alt="" className="size-full object-cover" />;
  }
  return <Face i={item} w={160} icon={FROM_ICON[draft.from]} small />;
}

function DraftStatus({ draft, item, own }: { draft: Draft; item: Partial<Item>; own: Item[] }) {
  const line = (text: ReactNode, tone = '') => (
    <span className={`block truncate text-sm ${tone}`}>{text}</span>
  );
  const matches = draft.candidates?.length;
  if (matches) {
    return line(`${matches} ${matches === 1 ? 'match' : 'matches'}`);
  }
  const reason = findReasonNotToSave(draft, item, own);
  if (reason) {
    return line(reason, draft.state === 'failed' ? 'text-destructive' : 'text-warn');
  }
  const open = doubts(draft, item);
  if (open.length) {
    return line(toCheck(open), 'text-warn');
  }
  return item.photos?.worn === 'busy' ? line('Extracting', 'text-muted-foreground') : null;
}
