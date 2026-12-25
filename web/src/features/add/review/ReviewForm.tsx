import type { FormEvent } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { cn } from '../../../lib/cn.ts';
import { GarmentForm } from '../../garment/form/GarmentForm.tsx';
import { describeSource } from '../drafts/draft-words.ts';
import type { Twin } from '../drafts/find-twin.ts';
import { isMaterialKnown, listKnownFacts } from '../drafts/known-facts.ts';
import type { Drafts } from '../drafts/use-drafts.ts';
import { getHost } from '../get-host.ts';
import { DraftPictures } from './DraftPictures.tsx';
import { FailedNote } from './FailedNote.tsx';
import { KnownSources } from './KnownSources.tsx';
import { ReadingChoice } from './ReadingChoice.tsx';
import { ScanLabel } from './ScanLabel.tsx';
import { TwinNote } from './TwinNote.tsx';
import type { GoOnAfter } from './use-review.ts';
import { useReviewForm } from './use-review-form.ts';

export interface ReviewFormProps {
  draft: Draft;
  drafts: Drafts;
  goOnAfter: GoOnAfter;
  heading: 'h1' | 'h2';
}

type Form = ReturnType<typeof useReviewForm>;

export function ReviewForm({ draft, drafts, goOnAfter, heading: Heading }: ReviewFormProps) {
  const form = useReviewForm({ draft, drafts, goOnAfter });
  const { item, name, isBusy } = form;
  const isReading = draft.state === 'working';
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isBusy && !isReading) {
      form.save();
    }
  };
  return (
    <form
      ref={form.formRef}
      noValidate
      className="grid max-w-xl content-start gap-5"
      onSubmit={submit}
    >
      <DraftPictures draft={draft} item={item}>
        <header>
          <Heading className="text-base font-medium [overflow-wrap:anywhere]">
            {name || (isReading ? 'Reading' : 'New item')}
          </Heading>
          <p className="text-sm text-muted-foreground">{describeSource(draft, item)}</p>
          <ShopLink item={item} />
        </header>
      </DraftPictures>
      {isReading ? (
        <Spinner label={draft.step ?? 'Reading'} />
      ) : (
        <ReviewFields draft={draft} drafts={drafts} form={form} />
      )}
      <ReviewFooter
        isReading={isReading}
        isBusy={isBusy}
        onDelete={() => goOnAfter(() => drafts.remove(draft))}
      />
    </form>
  );
}

/** Whose it is: the shop that sells it, and its page. */
function ShopLink({ item: { url, store, brand } }: { item: Partial<Item> }) {
  if (!url || !/^https?:\/\//i.test(url)) {
    return null;
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 text-sm underline underline-offset-4"
    >
      <Icon name="link" size={14} />
      {store ?? brand ?? getHost(url)}
    </a>
  );
}

/** Notes that are not said here, because something else on this screen says it: the button that scans the label, and the piece that looks the same. */
const LABEL_NOTE = /^(Retake the label|The label could not be read)/;
const TWIN_NOTE = /^You may already have this/;

const listNotes = ({ notes = [] }: Draft, twin: Twin | null) =>
  notes.filter(note => !LABEL_NOTE.test(note) && !(twin && TWIN_NOTE.test(note)));

type ReviewFieldsProps = Pick<ReviewFormProps, 'draft' | 'drafts'> & { form: Form };

function ReviewFields({ draft, drafts, form }: ReviewFieldsProps) {
  const { item, doubts, twin, isBusy } = form;
  const canScanLabel = !isMaterialKnown(item) || !!item.photos?.label || !!draft.step;
  return (
    <>
      {draft.state === 'failed' && (
        <FailedNote draft={draft} item={item} onAgain={form.readAgain} isBusy={isBusy} />
      )}
      {twin && (
        <TwinNote twin={twin} isBusy={isBusy} onMerge={() => form.mergeInto(twin.item.id)} />
      )}
      {listNotes(draft, twin).map((note, index) => (
        <p className="flex gap-2 text-sm" key={index}>
          <span className="mt-0.5">
            <StateIcon state="warn" />
          </span>
          {note}
        </p>
      ))}
      {draft.either?.map(choice => (
        <ReadingChoice
          key={choice.k}
          choice={choice}
          item={item}
          onPick={change => drafts.edit(draft.id, change)}
        />
      ))}
      <div>
        <GarmentForm
          // a guess about the material is not shown as if somebody had read it
          value={isMaterialKnown(item) ? item : { ...item, comp: [] }}
          onChange={form.change}
          unsure={doubts}
          missing={form.missing}
          sizes={draft.sizes}
          extra={canScanLabel ? <ScanLabel draft={draft} item={item} /> : undefined}
        />
        <KnownSources facts={listKnownFacts(item, doubts)} />
      </div>
    </>
  );
}

interface ReviewFooterProps {
  isReading: boolean;
  isBusy: boolean;
  onDelete: () => void;
}

/** Stays at the bottom of the screen, above the bar of the app on a phone. */
const ReviewFooter = ({ isReading, isBusy, onDelete }: ReviewFooterProps) => (
  <footer
    id="dock"
    className={cn(
      !isReading && '-mt-[21px]',
      'sticky bottom-[calc(3.4rem+env(safe-area-inset-bottom,0px))] z-10 -mx-4 flex gap-2 border-t bg-background px-4 py-3 md:mx-0 md:px-0 lg:bottom-0',
    )}
  >
    {!isReading && (
      <Button className="flex-1" disabled={isBusy}>
        <Icon name="ok" size={18} />
        Save
      </Button>
    )}
    <Button type="button" variant="outline" disabled={isBusy} onClick={onDelete}>
      <Icon name="trash" size={18} />
      Delete
    </Button>
  </footer>
);
