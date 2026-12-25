import type { FormEvent } from 'react';
import { useState } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { GarmentPicture } from '../../../components/GarmentPicture.tsx';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../../components/ui/accordion.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { Textarea } from '../../../components/ui/textarea.tsx';
import { cn } from '../../../lib/cn.ts';
import { linkToGarment } from '../../../lib/garment.ts';
import { useApp } from '../../../lib/store.tsx';
import { GarmentForm } from '../../garment/form/GarmentForm.tsx';
import { describeSource } from '../drafts/draft-words.ts';
import type { Twin } from '../drafts/find-twin.ts';
import { isMaterialKnown, type KnownFacts, listKnownFacts } from '../drafts/known-facts.ts';
import type { Drafts } from '../drafts/use-drafts.ts';
import { getHost } from '../get-host.ts';
import { DraftPictures } from './DraftPictures.tsx';
import { ScanLabel } from './ScanLabel.tsx';
import type { GoOnAfter } from './use-review.ts';
import { useReviewForm } from './use-review-form.ts';

interface FailedNoteProps {
  draft: Draft;
  item: Partial<Item>;
  onAgain: () => void;
  isBusy: boolean;
}

/** Is there anything left to read once more? */
const canReadAgain = ({ photos, url, code }: Partial<Item>) =>
  !!(photos?.front || photos?.back || photos?.label || url || code);

/** Why it did not work, and the two ways on: once more, or the text of a page the shop does not let the server read. */
function FailedNote({ draft, item, onAgain, isBusy }: FailedNoteProps) {
  const { act } = useApp();
  const [text, setText] = useState('');
  const isFromShop = draft.from === 'link' || draft.from === 'code';
  const page = item.url && /^https?:\/\//i.test(item.url) ? item.url : null;
  const readText = () => act('POST', '/api/lookup', { text: text.trim(), draft: draft.id });
  return (
    <div className="grid gap-3 rounded-md border p-3 text-sm">
      <p className="flex gap-2" role="alert">
        <span className="mt-0.5">
          <StateIcon state="bad" />
        </span>
        {draft.error ?? 'Could not be read'}
      </p>
      {isFromShop && (
        <Textarea
          aria-label="Page text or link"
          placeholder="Paste page text or link"
          rows={3}
          className="max-h-48 md:text-base md:pointer-fine:text-sm"
          value={text}
          onChange={event => setText(event.target.value)}
        />
      )}
      <div className="flex flex-wrap gap-2">
        {isFromShop && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!text.trim()}
            onClick={readText}
          >
            Read
          </Button>
        )}
        {page && (
          <Button asChild size="sm" variant="outline">
            <a href={page} target="_blank" rel="noopener noreferrer">
              Open page
            </a>
          </Button>
        )}
        {canReadAgain(item) && (
          <Button type="button" size="sm" variant="outline" disabled={isBusy} onClick={onAgain}>
            <Icon name="refresh" />
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

/** "From the shop page" becomes "Shop page". */
function shortenSource(text: string) {
  const source = text.replace(/^(From the |From |A )/, '');
  return source[0].toUpperCase() + source.slice(1);
}

/** Where the facts in the form came from, for who wants to know. */
function KnownSources({ facts }: { facts: KnownFacts[] }) {
  if (!facts.length) {
    return null;
  }
  return (
    <Accordion type="single" collapsible>
      <AccordionItem value="from" className="border-b!">
        <AccordionTrigger className="items-center py-4 font-normal hover:no-underline">
          Sources
        </AccordionTrigger>
        <AccordionContent className="pb-6">
          <dl className="grid grid-cols-[96px_minmax(0,1fr)] gap-y-2 text-sm [&_dt]:text-muted-foreground">
            {facts.map(({ from, what }) => (
              <div key={from} className="contents">
                <dt>{shortenSource(from)}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

interface TwinNoteProps {
  twin: Twin;
  isBusy: boolean;
  onMerge: () => void;
}

/** It may be in the wardrobe already. Merging adds what is new to the piece that is there. */
const TwinNote = ({ twin, isBusy, onMerge }: TwinNoteProps) => (
  <div className="flex items-center gap-3 rounded-md border p-3">
    <a
      href={linkToGarment(twin.item)}
      className="h-14 w-11 shrink-0 bg-tile"
      aria-label={`Open ${twin.item.name}`}
    >
      <GarmentPicture
        item={twin.item}
        width={160}
        alt=""
        className="size-full object-contain p-0.5"
      />
    </a>
    <div className="flex-1 text-sm">
      <p>{twin.sure ? 'Duplicate' : 'Similar item'}</p>
      <p className="truncate text-[13px] text-muted-foreground">
        {[twin.item.name, twin.item.size].filter(Boolean).join(' · ')}
      </p>
    </div>
    <Button type="button" variant="outline" size="sm" disabled={isBusy} onClick={onMerge}>
      Merge
    </Button>
  </div>
);

interface ReviewFormProps {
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
