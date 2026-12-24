import { useState } from 'react';
import { api } from '../../../lib/api.ts';
import { prepareUpload, readCode } from '../../../lib/photo/index.ts';
import { useApp } from '../../../lib/store.tsx';

export type CodeKind = 'barcode' | 'link';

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

export function useProductSearch(kind: CodeKind) {
  const { act, say } = useApp();
  const [text, setText] = useState(typedText[kind]);
  /** What is happening to the photo of a barcode. */
  const [scanning, setScanning] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const keepText = (typed: string) => {
    typedText[kind] = typed;
    setText(typed);
  };
  const find = async (query = text) => {
    const asked = query.trim();
    if (!asked) {
      return;
    }
    setIsBusy(true);
    if (await act('POST', '/api/lookup', { text: asked })) {
      keepText('');
    }
    setIsBusy(false);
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
