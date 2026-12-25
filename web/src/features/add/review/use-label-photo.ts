import { useEffect, useState } from 'react';
import type { Draft } from '../../../../../shared/types.ts';
import { api } from '../../../lib/api.ts';
import { checkFile, findAdvice, prepareUpload } from '../../../lib/photo/index.ts';
import { useApp } from '../../../lib/store.tsx';
import { describeUnreadable } from '../photo-queue/describe-problem.ts';
import { MOST_OF_A_KIND } from '../photo-queue/queue-types.ts';
import { describeAdvice } from '../photos/shot-words.ts';

/** Photos that were not used, and why. The picture is of the first. */
interface HeldPhotos {
  files: Blob[];
  url: string;
  reason: string;
}

const countLabelPhotos = ({ item: { photos } }: Draft) =>
  (photos?.label ? 1 : 0) + (photos?.labelMore?.length ?? 0);

async function uploadLabel(file: Blob) {
  const form = new FormData();
  form.append('kind', 'label');
  form.append('file', await prepareUpload(file), 'label.jpg');
  const answer = await api<{ data: { id: string } }>('POST', '/api/media', form);
  return answer.data.id;
}

/** Photos of the care label for a draft, one or several parts of it. What was not used is held, for the person to decide. */
export function useLabelPhoto(draft: Draft) {
  const { act, say } = useApp();
  const [held, setHeld] = useState<HeldPhotos | null>(null);
  const [progress, setProgress] = useState('');
  useEffect(
    () => () => {
      if (held) {
        URL.revokeObjectURL(held.url);
      }
    },
    [held],
  );
  const hold = (files: Blob[], picture: Blob, reason: string) => {
    const count = files.length > 1 ? `${files.length} photos: ` : '';
    setHeld({ files, url: URL.createObjectURL(picture), reason: count + reason });
  };

  const upload = async (files: Blob[]) => {
    setProgress('Uploading');
    try {
      const [label, ...labelMore] = await Promise.all(files.map(uploadLabel));
      const photos = { label, ...(labelMore.length && { labelMore }) };
      return !!(await act('PATCH', `/api/drafts/${draft.id}`, { item: { photos } }));
    } catch (error) {
      say((error as Error).message, { bad: true });
      return false;
    }
  };
  /** The held ones, whatever the check said. */
  const send = async (files: Blob[]) => {
    if (await upload(files)) {
      setHeld(null);
    } else {
      hold(files, files[0], 'Not sent');
    }
    setProgress('');
  };
  const take = async (picked: File[]) => {
    const room = MOST_OF_A_KIND - countLabelPhotos(draft);
    const files = picked.slice(0, Math.max(0, room));
    if (files.length < picked.length) {
      say(`${MOST_OF_A_KIND} at most, ${picked.length - files.length} left out`);
    }
    setProgress('Checking');
    setHeld(null);
    const good: File[] = [];
    const bad: { file: File; thumb: Blob; reason: string }[] = [];
    for (const file of files) {
      try {
        const { check, thumb } = await checkFile(file, 'label');
        const advice = findAdvice(check);
        if (advice?.state === 'bad') {
          bad.push({ file, thumb, reason: describeAdvice(advice) });
        } else {
          good.push(file);
        }
      } catch (error) {
        say(describeUnreadable(error), { bad: true });
      }
    }
    const isSent = !good.length || (await upload(good));
    const left = [...(isSent ? [] : good), ...bad.map(({ file }) => file)];
    if (left.length) {
      hold(left, isSent ? bad[0].thumb : good[0], isSent ? bad[0].reason : 'Not sent');
    }
    setProgress('');
  };
  return { held, progress, send, take };
}
