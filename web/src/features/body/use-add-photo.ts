import { useState } from 'react';
import type { ApiFail } from '../../lib/api.ts';
import type { Kind } from '../../lib/pose/index.ts';
import { useApp } from '../../lib/store.tsx';
import { saveBodyPhoto } from './save-body-photo.ts';

/** A photo the server is not sure about, and why. */
export interface DoubtfulPhoto {
  kind: Kind;
  file: File;
  reason: string;
}

export function useAddPhoto() {
  const { say, refresh } = useApp();
  const [sending, setSending] = useState<Kind | null>(null);
  const [doubt, setDoubt] = useState<DoubtfulPhoto | null>(null);
  const add = async (kind: Kind, file: File, isAccepted = false) => {
    setDoubt(null);
    setSending(kind);
    try {
      await saveBodyPhoto(kind, file, isAccepted);
      await refresh();
      say('Added');
    } catch (error) {
      const failure = error as ApiFail;
      if (failure.code === 'photo_check') {
        setDoubt({ kind, file, reason: failure.message });
      } else {
        say(failure.message, { bad: true });
      }
    }
    setSending(null);
  };
  return { sending, doubt, dropDoubt: () => setDoubt(null), add };
}
