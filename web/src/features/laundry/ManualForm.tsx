import { SheetFooter } from '../../components/ui/Sheet.tsx';
// Which manual: one that was found, a link, a PDF or photos of its pages.

import { type FormEvent, useState } from 'react';
import type { Machine } from '../../../../shared/types.ts';
import { FileButton } from '../../components/FileButton.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/ui/field.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { prepareUpload } from '../../lib/photo/index.ts';
import { useApp } from '../../lib/store.tsx';
import { useBusy } from '../../lib/use-busy.ts';
import { getMachineUrl, type Which } from './machine-text.ts';

const PDF = 'application/pdf,.pdf';
const MAX_FILES = 12;

const isPdf = (file: File) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

async function packFiles(files: File[]) {
  const form = new FormData();
  for (const file of files.slice(0, MAX_FILES)) {
    form.append('file', isPdf(file) ? file : await prepareUpload(file), file.name);
  }
  return form;
}

function useManual(of: Which, { brand }: Machine, onDone?: () => void) {
  const { act, say } = useApp();
  const [isBusy, run] = useBusy();
  const send = async (manual: FormData | { url: string; title?: string }) => {
    const isSent = await run(() => act('POST', getMachineUrl(of, '/manual'), manual));
    if (isSent) {
      onDone?.();
    }
    return !!isSent;
  };
  const sendFiles = async (files: File[]) => {
    let isSent: boolean;
    try {
      isSent = await send(await run(() => packFiles(files)));
    } catch (error) {
      // one of them cannot be opened as a picture
      say((error as Error).message, { bad: true });
      return;
    }
    if (isSent && files.length > MAX_FILES) {
      say(`Only the first ${MAX_FILES} pages were read`, { bad: true });
    }
  };
  const chooseModel = (model: string) =>
    run(() => act('POST', getMachineUrl(of), { brand, model }));
  return { isBusy, send, sendFiles, chooseModel };
}

interface ManualFormProps {
  of: Which;
  machine: Machine;
  onDone?: () => void;
  onChangeModel: () => void;
}

export function ManualForm({ of, machine, onDone, onChangeModel }: ManualFormProps) {
  const { act } = useApp();
  const { isBusy, send, sendFiles, chooseModel } = useManual(of, machine, onDone);
  const hasFailed = machine.state === 'failed';
  return (
    <div className="grid gap-5">
      {hasFailed && (
        <p className="flex items-center gap-3 text-sm" role="alert">
          <Icon name="warn" size={18} stroke="var(--warn)" />
          {machine.error}
        </p>
      )}
      {!!machine.models?.length && (
        <ModelChoices
          models={machine.models}
          isBusy={isBusy}
          onChoose={chooseModel}
          onPhoto={onChangeModel}
        />
      )}
      {!!machine.found?.length && (
        <FoundManuals manuals={machine.found} isBusy={isBusy} onUse={send} />
      )}
      <LinkForm isBusy={isBusy} onSend={url => send({ url })} />
      <div className="flex flex-wrap gap-2">
        <FileButton onFiles={sendFiles} accept={PDF} variant="outline">
          Choose PDF
        </FileButton>
        <FileButton onFiles={sendFiles} isMultiple variant="outline">
          <Icon name="camera" size={18} />
          Photos of pages
        </FileButton>
      </div>
      <SheetFooter>
        {hasFailed ? (
          <>
            <Button variant="outline" onClick={onChangeModel}>
              Change model
            </Button>
            <Button variant="outline" onClick={() => act('PATCH', getMachineUrl(of), {})}>
              Enter by hand
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={onDone}>
            Cancel
          </Button>
        )}
      </SheetFooter>
    </div>
  );
}

/** What was typed is a series: which of its models is it? */
const ModelChoices = ({
  models,
  isBusy,
  onChoose,
  onPhoto,
}: {
  models: string[];
  isBusy: boolean;
  onChoose: (model: string) => void;
  onPhoto: () => void;
}) => (
  <div className="grid gap-3">
    <div className="flex flex-wrap gap-2" role="group" aria-label="Model">
      {models.map(model => (
        <Button key={model} variant="outline" disabled={isBusy} onClick={() => onChoose(model)}>
          {model}
        </Button>
      ))}
    </div>
    <p className="text-[13px] text-muted-foreground">The number is on a sticker inside the door</p>
    <Button className="justify-self-start" variant="outline" onClick={onPhoto}>
      <Icon name="camera" size={18} />
      Photo of the sticker
    </Button>
  </div>
);

function getHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const FoundManuals = ({
  manuals,
  isBusy,
  onUse,
}: {
  manuals: NonNullable<Machine['found']>;
  isBusy: boolean;
  onUse: (manual: { url: string; title: string }) => void;
}) => (
  <ul className="divide-y border-y">
    {manuals.map(({ url, title, exact: isExact }) => (
      <li key={url} className="flex items-center gap-4 py-3">
        <p className="min-w-0 flex-1 text-sm">
          <a href={url} target="_blank" rel="noreferrer" className="line-clamp-2">
            {title}
          </a>
          <span className="block truncate text-[13px] text-muted-foreground">
            {getHost(url)}
            {!isExact && ', other model'}
          </span>
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={isBusy}
          aria-label={`Use ${title}`}
          onClick={() => onUse({ url, title })}
        >
          Use
        </Button>
      </li>
    ))}
  </ul>
);

function LinkForm({ isBusy, onSend }: { isBusy: boolean; onSend: (url: string) => void }) {
  const [url, setUrl] = useState('');
  const send = (event: FormEvent) => {
    event.preventDefault();
    onSend(url.trim());
  };
  return (
    <form className="flex items-end gap-2" onSubmit={send}>
      <div className="flex-1">
        <Field label="Link">
          <Input
            type="url"
            inputMode="url"
            value={url}
            onChange={event => setUrl(event.target.value)}
            placeholder="https://"
            required
          />
        </Field>
      </div>
      <Button type="submit" variant="outline" disabled={isBusy || !url.trim()}>
        Read
      </Button>
    </form>
  );
}
