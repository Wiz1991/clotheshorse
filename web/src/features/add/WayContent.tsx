import { type Draft } from '../../../../shared/types.ts';
import { FileButton } from '../../components/FileButton.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { Textarea } from '../../components/ui/input.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { cn } from '../../lib/cn.ts';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { useBusy } from '../../lib/use-busy.ts';
import { useIsPhone } from '../../lib/use-is-phone.ts';
import type { Way } from './add-ways.ts';
import { isBought } from './drafts/save-rules.ts';
import type { Drafts } from './drafts/use-drafts.ts';
import {
  countFinished,
  findOpenGarment,
  finishGarment,
  type QueuedGarment,
  useQueue,
} from './photo-queue/index.ts';
import { AllShots } from './photos/AllShots.tsx';
import { OneShot } from './photos/OneShot.tsx';
import { type Say, type TakeFiles, useArrivals } from './photos/use-arrivals.tsx';
import { CodeWay } from './ways/CodeWay.tsx';
import { MailWay } from './ways/MailWay.tsx';
import { addPapers, changePapers, PAPER_TYPES, usePapers } from './ways/receipt-papers.ts';

// Receipts: photos, PDF, saved emails or pasted text.

const TEXT_EXAMPLE = '2 Nov 2026\nMerino crew neck, navy, M   39.90';

function ReceiptWay({ drafts }: { drafts: Draft[] }) {
  // a saved email comes back as mail
  const reading = drafts.find(draft => isBought(draft) && draft.state === 'working');
  return (
    <div className="grid gap-10">
      {reading && <Spinner label={reading.step ?? 'Reading receipt'} />}
      <ReceiptForm />
    </div>
  );
}

function ReceiptForm() {
  const { act } = useApp();
  const isPhone = useIsPhone();
  const { files, text } = usePapers();
  const [isSending, run] = useBusy();
  const isEmpty = !files.length && !text.trim();
  const send = async () => {
    if (await run(() => act('POST', '/api/receipts', createForm(files, text.trim())))) {
      changePapers({ files: [], text: '' });
    }
  };
  return (
    <div className="grid max-w-xl gap-4">
      <div className="flex flex-wrap gap-2">
        {isPhone && (
          <FileButton isCamera variant="outline" onFiles={addPapers}>
            <Icon name="camera" size={18} />
            Take photo
          </FileButton>
        )}
        <FileButton isMultiple variant="outline" accept={PAPER_TYPES} onFiles={addPapers}>
          <Icon name="receipt" size={18} />
          Choose files
        </FileButton>
      </div>
      {files.length > 0 && <PaperList files={files} />}
      <div className="grid gap-1.5">
        <label htmlFor="add-receipt-text" className="block text-sm font-normal">
          Text
        </label>
        <Textarea
          id="add-receipt-text"
          rows={5}
          className="min-h-32 md:text-base md:pointer-fine:text-sm"
          value={text}
          onChange={event => changePapers({ text: event.target.value })}
          placeholder={TEXT_EXAMPLE}
        />
      </div>
      <Button className="justify-self-start" disabled={isSending || isEmpty} onClick={send}>
        {isSending ? 'Uploading' : 'Read'}
      </Button>
    </div>
  );
}

function createForm(files: File[], text: string) {
  const form = new FormData();
  if (text) {
    form.append('text', text);
  }
  for (const file of files) {
    form.append('files', file, file.name);
  }
  return form;
}

const PaperList = ({ files }: { files: File[] }) => (
  <ul className="divide-y border-y">
    {files.map((file, index) => (
      // the same file can be in the list twice
      <li key={index} className="flex items-center gap-3 py-1 text-sm">
        <Icon name="receipt" size={18} />
        <span className="flex-1 truncate">{file.name}</span>
        <IconButton
          icon="close"
          label={`Remove ${file.name}`}
          title="Remove"
          iconSize={18}
          onClick={() => changePapers({ files: files.filter((_, at) => at !== index) })}
        />
      </li>
    ))}
  </ul>
);

// Taking the photos. On a phone one at a time with the button under the picture; on wider screens all four next to each other, to drop files on.

interface PhotoWayProps {
  say: Say;
  /** It stands beside the list, so there is a title to write and less room. */
  isInPanel?: boolean;
  /** The other ways stand below it. */
  isAtHome?: boolean;
}

function PhotoWay({ say, isInPanel, isAtHome }: PhotoWayProps) {
  const garment = findOpenGarment(useQueue());
  const isPhone = useIsPhone();
  const { take, sheet } = useArrivals(say);
  return (
    <>
      <PhotoHeader
        garment={garment}
        isInPanel={isInPanel}
        isAtHome={isAtHome}
        isPhone={isPhone}
        take={take}
      />
      {garment?.error && (
        <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Icon name="warn" size={16} />
          {garment.error}
        </p>
      )}
      {isPhone ? (
        <OneShot garment={garment} take={take} />
      ) : (
        <AllShots garment={garment} take={take} isInPanel={isInPanel} />
      )}
      {sheet}
    </>
  );
}

interface PhotoHeaderProps {
  garment?: QueuedGarment;
  isInPanel?: boolean;
  isAtHome?: boolean;
  isPhone: boolean;
  take: TakeFiles;
}

/** Which one it is, and going on to the next. */
function PhotoHeader({ garment, isInPanel, isAtHome, isPhone, take }: PhotoHeaderProps) {
  const number = countFinished() + 1;
  const isLater = number > 1 && !isAtHome;
  const hasPhotos = !!garment && Object.keys(garment.shots).length > 0;
  const finish = () => {
    if (garment) {
      finishGarment(garment.id);
    }
  };
  // on a phone the bar at the top has the title, and there is nothing else to show yet
  if (isPhone && !hasPhotos && !isLater) {
    return <h2 className="sr-only">Photos</h2>;
  }
  return (
    <header className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
      <h2
        className={cn(
          'flex items-baseline gap-2 text-lg font-medium',
          !isInPanel && !isAtHome && !isLater && 'sr-only',
        )}
      >
        {isLater ? `Item ${number}` : 'Photos'}
      </h2>
      <div className="ml-auto flex gap-2">
        {!isPhone && !hasPhotos && (
          <FileButton isMultiple variant="outline" onFiles={take}>
            Several items
          </FileButton>
        )}
        {(hasPhotos || isLater) && (
          <Button
            variant="outline"
            onClick={() => {
              finish();
              go('add');
            }}
          >
            Done
          </Button>
        )}
        {!isPhone && hasPhotos && (
          <Button
            onClick={() => {
              finish();
              scrollTo({ top: 0 });
            }}
          >
            Next item
          </Button>
        )}
      </div>
    </header>
  );
}

interface WayContentProps {
  way: Way;
  drafts: Drafts;
  /** It stands beside the list. */
  isInPanel?: boolean;
  /** The other ways stand below it. */
  isAtHome?: boolean;
}

export function WayContent({ way, drafts, isInPanel, isAtHome }: WayContentProps) {
  const listed = drafts.state.drafts;
  switch (way.id) {
    case 'photos':
      return <PhotoWay say={drafts.say} isInPanel={isInPanel} isAtHome={isAtHome} />;
    case 'receipt':
      return <ReceiptWay drafts={listed} />;
    case 'email':
      return <MailWay drafts={listed} />;
    default:
      return <CodeWay key={way.id} kind={way.id} drafts={listed} />;
  }
}
