import { useEffect, useState } from 'react';
import type { Draft } from '../../../../../shared/types.ts';
import { api } from '../../../lib/api.ts';
import { checkFile, findAdvice, prepareUpload } from '../../../lib/photo/index.ts';
import { useApp } from '../../../lib/store.tsx';
import { describeUnreadable } from '../photo-queue/describe-problem.ts';
import { describeAdvice } from '../photos/shot-words.ts';

/** A photo that was not used, and why. */
interface HeldPhoto {
  file: Blob;
  url: string;
  reason: string;
}

async function uploadLabel(file: Blob) {
  const form = new FormData();
  form.append('kind', 'label');
  form.append('file', await prepareUpload(file), 'label.jpg');
  const answer = await api<{ data: { id: string } }>('POST', '/api/media', form);
  return answer.data.id;
}

/** Taking a photo of the care label for a draft. A bad one is held, for the person to decide. */
export function useLabelPhoto(draft: Draft) {
  const { act, say } = useApp();
  const [held, setHeld] = useState<HeldPhoto | null>(null);
  const [progress, setProgress] = useState('');
  useEffect(
    () => () => {
      if (held) {
        URL.revokeObjectURL(held.url);
      }
    },
    [held],
  );
  const hold = (file: Blob, picture: Blob, reason: string) =>
    setHeld({ file, url: URL.createObjectURL(picture), reason });

  const send = async (file: Blob) => {
    setProgress('Uploading');
    try {
      const label = await uploadLabel(file);
      if (await act('PATCH', `/api/drafts/${draft.id}`, { item: { photos: { label } } })) {
        setHeld(null);
      }
    } catch (error) {
      say((error as Error).message, { bad: true });
      hold(file, file, 'Not sent');
    }
    setProgress('');
  };
  const take = async ([file]: File[]) => {
    setProgress('Checking');
    try {
      const { check, thumb } = await checkFile(file, 'label');
      const advice = findAdvice(check);
      if (advice?.state !== 'bad') {
        await send(file);
        return;
      }
      hold(file, thumb, describeAdvice(advice));
    } catch (error) {
      say(describeUnreadable(error), { bad: true });
    }
    setProgress('');
  };
  return { held, progress, send, take };
}
