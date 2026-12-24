// Receipts: photos, PDF, saved emails or pasted text.
import { useState } from 'react';
import type { Draft } from '../../../../../shared/types.ts';
import { FileButton } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { Textarea } from '../../../components/ui/textarea.tsx';
import { useApp } from '../../../lib/store.tsx';
import { useIsPhone } from '../../../lib/use-is-phone.ts';
import { isBought } from '../drafts/save-rules.ts';
import { addPapers, changePapers, PAPER_TYPES, usePapers } from './receipt-papers.ts';

const TEXT_EXAMPLE = '2 Nov 2026\nMerino crew neck, navy, M   39.90';

export function ReceiptWay({ drafts }: { drafts: Draft[] }) {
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
  const [isSending, setIsSending] = useState(false);
  const isEmpty = !files.length && !text.trim();
  const send = async () => {
    setIsSending(true);
    const answer = await act('POST', '/api/receipts', createForm(files, text.trim()));
    setIsSending(false);
    if (answer) {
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
      <Button
        type="button"
        className="justify-self-start"
        disabled={isSending || isEmpty}
        onClick={send}
      >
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
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Remove ${file.name}`}
          title="Remove"
          onClick={() => changePapers({ files: files.filter((_, at) => at !== index) })}
        >
          <Icon name="close" size={18} />
        </Button>
      </li>
    ))}
  </ul>
);
