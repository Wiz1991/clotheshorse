import { useEffect, useRef, useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { useApp } from '../../lib/store.tsx';

/** The photos a person can take of a garment. */
export type PhotoKind = 'front' | 'back' | 'texture' | 'label';

const READING_COLOUR = 'Reading the colour';
const LONGEST_WAIT = 90_000;

async function sendPhoto(kind: PhotoKind, file: File) {
  const form = new FormData();
  form.append('kind', kind);
  form.append('file', file);
  const { data } = await api<{ data: { id: string } }>('POST', '/api/media', form);
  return data.id;
}

/** Uploads a picture and lets the server do what follows from it: measure the colour of a front, read a label. `step` says what is going on. */
export function usePhotoUpload(item: Item) {
  const { act, say } = useApp();
  const [step, setStep] = useState('');
  const replacedCutOut = useRef<{ id?: string } | null>(null);
  const cutOut = item.photos.cut;
  const address = `/api/items/${item.id}`;

  // the colour is read from a cut-out that is never shown: it is done when another one is there
  useEffect(() => {
    if (step !== READING_COLOUR) {
      return;
    }
    if (replacedCutOut.current && cutOut && cutOut !== replacedCutOut.current.id) {
      setStep('');
      return;
    }
    const timer = setTimeout(() => setStep(''), LONGEST_WAIT);
    return () => clearTimeout(timer);
  }, [step, cutOut]);

  const readLabel = async (media: string) => {
    // the server puts a label in its place itself: it may be another page of the one before
    setStep('Reading label');
    await act('POST', `${address}/label`, { media }, 'Label read');
    setStep('');
  };
  const keepPhoto = async (kind: PhotoKind, media: string) => {
    const isSaved = await act('PATCH', address, { photos: { [kind]: media } }, 'Photo added');
    if (!isSaved || kind !== 'front') {
      setStep('');
      return;
    }
    replacedCutOut.current = { id: cutOut };
    setStep(READING_COLOUR);
    if (!(await act('POST', `${address}/cutout`, {}))) {
      setStep('');
    }
  };
  const upload = async (kind: PhotoKind, file?: File | null) => {
    if (!file) {
      return;
    }
    setStep('Saving');
    try {
      const media = await sendPhoto(kind, file);
      await (kind === 'label' ? readLabel(media) : keepPhoto(kind, media));
    } catch (error) {
      setStep('');
      say((error as Error).message, { bad: true });
    }
  };
  return { step, upload };
}
