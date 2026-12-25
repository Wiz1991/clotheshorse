import { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Field } from '../../../components/ui/Field.tsx';
import { Input } from '../../../components/ui/input.tsx';
import { Progress } from '../../../components/ui/progress.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { whose } from '../../../lib/api.ts';
import { useApp } from '../../../lib/store.tsx';
import { n } from '../../../lib/words.ts';
import { SheetButtons, SheetNote, SheetProblem } from './SheetParts.tsx';

function describeFailure({ status, responseText }: XMLHttpRequest) {
  let answer: { error?: string } = {};
  try {
    answer = JSON.parse(responseText);
  } catch {
    /* a proxy answered */
  }
  if (answer.error != null) {
    return answer.error;
  }
  return status === 413
    ? 'File too large for the proxy. Raise its upload limit'
    : 'No answer from the server. Nothing was changed';
}

/** Sends a backup. `progress` is the part that was sent, from 0 to 1, or null while nothing is going on. */
function useRestore(onRestored: () => void) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const running = useRef<XMLHttpRequest | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  const send = (file: File) => {
    setError('');
    setProgress(0);
    const form = new FormData();
    form.append('file', file);
    // fetch cannot say how much has been sent
    const request = new XMLHttpRequest();
    running.current = request;
    request.open('POST', '/api/restore');
    request.setRequestHeader('x-dresser', '1');
    request.setRequestHeader('x-dresser-who', whose());
    request.upload.onprogress = event =>
      setProgress(event.lengthComputable ? event.loaded / event.total : 0);
    request.onload = () => {
      setProgress(null);
      if (request.status === 200) {
        onRestored();
      } else {
        setError(describeFailure(request));
      }
    };
    request.onerror = () => {
      setProgress(null);
      setError('Connection lost. Nothing was changed');
    };
    request.send(form);
  };
  return { progress, error, send, clearError: () => setError('') };
}

interface RestoreSheetProps {
  /** How many would be replaced. */
  pictureCount: number;
  close: () => void;
}

export function RestoreSheet({ pictureCount, close }: RestoreSheetProps) {
  const { s: state, refresh, say } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const { progress, error, send, clearError } = useRestore(() => {
    say('Restored');
    refresh();
    close();
  });
  const isBusy = progress !== null;
  /** Everything has arrived and is being replaced: too late to stop. */
  const isBeingReplaced = isBusy && progress >= 1;
  return (
    <Sheet
      title="Restore"
      close={() => {
        if (!isBeingReplaced) {
          close();
        }
      }}
    >
      <p className="text-sm">
        Replaces {n(state.items.length, 'item')}
        {', '}
        {pictureCount > 0 && `${n(pictureCount, 'picture')}, `}
        plans and history.
      </p>
      {/* stays in the page while sending, or the browser forgets which file was chosen */}
      <div hidden={isBusy}>
        <Field label="Backup file">
          <Input
            type="file"
            accept=".zip,application/zip"
            className="h-11 cursor-pointer py-1.5 text-sm file:mr-3"
            onChange={event => {
              setFile(event.target.files?.[0] ?? null);
              clearError();
            }}
          />
        </Field>
      </div>
      {isBusy ? (
        <UploadProgress progress={progress} />
      ) : (
        <>
          <SheetProblem text={error} />
          <SheetNote>Connections and tablets stay.</SheetNote>
          <SheetButtons>
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!file}
              onClick={() => file && send(file)}
            >
              Replace
            </Button>
          </SheetButtons>
        </>
      )}
    </Sheet>
  );
}

function UploadProgress({ progress }: { progress: number }) {
  const percent = progress * 100;
  return (
    <div className="grid gap-2" role="status">
      <Progress value={percent} aria-label="Upload" />
      <SheetNote>
        {progress < 1 ? `Uploading ${Math.round(percent)}%` : 'Checking pictures'}
      </SheetNote>
    </div>
  );
}
