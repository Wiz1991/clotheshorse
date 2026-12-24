import { useEffect, useRef, useState } from 'react';
import { whose } from '../../../lib/api.ts';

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
export function useRestore(onRestored: () => void) {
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
