// A barcode, a number on a tag, a shop link or a few words. All of them go to the same place, which works out what it was given.

import { type ClipboardEvent, useState } from 'react';
import type { Draft } from '../../../../../shared/types.ts';
import { FileButton } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Input } from '../../../components/ui/input.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { api } from '../../../lib/api.ts';
import { prepareUpload, readCode } from '../../../lib/photo/index.ts';
import { useApp } from '../../../lib/store.tsx';
import { useBusy } from '../../../lib/use-busy.ts';
import { getHost } from '../get-host.ts';

type CodeKind = 'barcode' | 'link';

/** What was typed stays while the app is open. */
const typedText: Record<CodeKind, string> = { barcode: '', link: '' };

const isBadPicture = (error: unknown) =>
  (error as Error | undefined)?.constructor?.name === 'BadPicture';

/** The browser reads it if it can. When it cannot, the server tries. */
async function readBarcode(file: File) {
  const code = await readCode(file).catch(error => {
    if (isBadPicture(error)) {
      throw error;
    }
    return null;
  });
  if (code) {
    return code.text;
  }
  const form = new FormData();
  form.append('file', await prepareUpload(file), 'tag.jpg');
  const answer = await api<{ data: { text: string; format: string } | null }>(
    'POST',
    '/api/capture/code',
    form,
  );
  return answer.data?.text;
}

function useProductSearch(kind: CodeKind) {
  const { act, say } = useApp();
  const [text, setText] = useState(typedText[kind]);
  /** What is happening to the photo of a barcode. */
  const [scanning, setScanning] = useState('');
  const [isBusy, run] = useBusy();

  const keepText = (typed: string) => {
    typedText[kind] = typed;
    setText(typed);
  };
  const find = async (query = text) => {
    const asked = query.trim();
    if (!asked) {
      return;
    }
    if (await run(() => act('POST', '/api/lookup', { text: asked }))) {
      keepText('');
    }
  };
  const scan = async ([file]: File[]) => {
    setScanning('Reading barcode');
    try {
      const code = await readBarcode(file);
      if (code === undefined) {
        say('No barcode found, move closer', { bad: true });
      } else {
        keepText(code);
        setScanning('');
        await find(code);
      }
    } catch (error) {
      say((error as Error).message, { bad: true });
    }
    setScanning('');
  };
  return { text, setText: keepText, find, scan, scanning, isBusy };
}

interface CodeWayProps {
  kind: CodeKind;
  drafts: Draft[];
}

export function CodeWay({ kind, drafts }: CodeWayProps) {
  const search = useProductSearch(kind);
  const isLink = kind === 'link';
  const searching = drafts.filter(
    ({ from, state }) => (from === 'code' || from === 'link') && state === 'working',
  );
  return (
    <div className="grid gap-10">
      <form
        className="grid max-w-xl gap-4"
        onSubmit={event => {
          event.preventDefault();
          search.find();
        }}
      >
        {!isLink && (
          <FileButton isCamera className="justify-self-start" onFiles={search.scan}>
            <Icon name="code" size={18} />
            Scan
          </FileButton>
        )}
        <SearchField search={search} isLink={isLink} />
        {search.scanning && <Spinner label={search.scanning} />}
      </form>
      {searching.length > 0 && (
        <div className="grid gap-2">
          {searching.map(draft => (
            <Spinner key={draft.id} label={describeSearch(draft)} />
          ))}
        </div>
      )}
    </div>
  );
}

/** "Searching · Uniqlo 450531" */
function describeSearch({ step, item }: Draft) {
  const what = item.name ?? item.code ?? (item.url && getHost(item.url));
  return [step ?? 'Searching', what].filter(Boolean).join(' · ');
}

interface SearchFieldProps {
  search: ReturnType<typeof useProductSearch>;
  isLink: boolean;
}

function SearchField({ search, isLink }: SearchFieldProps) {
  /** The text of a whole page: this field would drop the line breaks it is read by. */
  const findPastedPage = (event: ClipboardEvent) => {
    const pasted = event.clipboardData.getData('text').trim();
    if (/\n/.test(pasted)) {
      event.preventDefault();
      search.find(pasted);
    }
  };
  return (
    <div className="grid gap-1.5">
      <label htmlFor="add-find" className="block text-sm">
        {isLink ? 'Product page' : 'Number or name'}
      </label>
      <div className="flex gap-2">
        <Input
          id="add-find"
          type="text"
          inputMode={isLink ? 'url' : 'text'}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          className="h-11 md:text-base pointer-fine:h-10 md:pointer-fine:text-sm"
          value={search.text}
          onChange={event => search.setText(event.target.value)}
          onPaste={findPastedPage}
          placeholder={isLink ? 'https://' : 'Uniqlo 450531'}
        />
        <Button
          type="submit"
          variant={isLink ? 'default' : 'outline'}
          disabled={search.isBusy || !search.text.trim()}
        >
          Find
        </Button>
      </div>
    </div>
  );
}
