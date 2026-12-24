import { useState } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { Textarea } from '../../../components/ui/textarea.tsx';
import { useApp } from '../../../lib/store.tsx';

export interface FailedNoteProps {
  draft: Draft;
  item: Partial<Item>;
  onAgain: () => void;
  isBusy: boolean;
}

/** Is there anything left to read once more? */
const canReadAgain = ({ photos, url, code }: Partial<Item>) =>
  !!(photos?.front || photos?.back || photos?.label || url || code);

/** Why it did not work, and the two ways on: once more, or the text of a page the shop does not let the server read. */
export function FailedNote({ draft, item, onAgain, isBusy }: FailedNoteProps) {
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
