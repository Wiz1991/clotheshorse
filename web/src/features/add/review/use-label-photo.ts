import { useEffect, useState } from 'react';
import type { Draft } from '../../../../../shared/types.ts';
import { api } from '../../../lib/api.ts';
import { checkFile, findAdvice, prepareUpload } from '../../../lib/photo/index.ts';
import { useApp } from '../../../lib/store.tsx';
import { describeUnreadable } from '../photo-queue/describe-problem.ts';
import { MOST_OF_A_KIND } from '../photo-queue/queue-types.ts';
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

/** Photos of the care label for a draft, one or several parts of it. The last bad one is held, for the person to decide. */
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

  const upload = async (files: Blob[]) => {
    setProgress('Uploading');
    try {
      const [label, ...labelMore] = await Promise.all(files.map(uploadLabel));
      const photos = { label, ...(labelMore.length && { labelMore }) };
      return !!(await act('PATCH', `/api/drafts/${draft.id}`, { item: { photos } }));
    } catch (error) {
      say((error as Error).message, { bad: true });
      hold(files[0], files[0], 'Not sent');
      return false;
    }
  };
  /** The held one, whatever the check said. */
  const send = async (file: Blob) => {
    if (await upload([file])) {
      setHeld(null);
    }
    setProgress('');
  };
  const take = async (files: File[]) => {
    setProgress('Checking');
    setHeld(null);
    const good: File[] = [];
    for (const file of files.slice(0, MOST_OF_A_KIND)) {
      try {
        const { check, thumb } = await checkFile(file, 'label');
        const advice = findAdvice(check);
        if (advice?.state === 'bad') {
          hold(file, thumb, describeAdvice(advice));
        } else {
          good.push(file);
        }
      } catch (error) {
        say(describeUnreadable(error), { bad: true });
      }
    }
    if (good.length) {
      await upload(good);
    }
    setProgress('');
  };
  return { held, progress, send, take };
}
