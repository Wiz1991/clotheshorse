import { useEffect, useRef, useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { useApp } from '../../lib/store.tsx';

/** The photos a person can take of a garment. */
export type PhotoKind = 'front' | 'back' | 'texture' | 'label';

const READING_COLOUR = 'Reading the colour';
const LONGEST_WAIT = 90_000;
const MOST_LABEL_PHOTOS = 6;
/** Beside the first of each kind. */
const MOST_BESIDE = 12;

/** Every part of the label that was photographed. */
export const labelPhotos = ({ photos }: Pick<Item, 'photos'>) =>
  [photos.label, ...(photos.labelMore ?? [])].filter(id => !!id) as string[];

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

  const readLabel = async ([media, ...more]: string[]) => {
    // the server puts them beside the parts of the label that are there, and reads all of it
    setStep('Reading label');
    await act('POST', `${address}/label`, { media, more }, 'Label read');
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
  const saving = async (save: () => Promise<void>) => {
    setStep('Saving');
    try {
      await save();
    } catch (error) {
      setStep('');
      say((error as Error).message, { bad: true });
    }
  };
  const sendAll = (kind: PhotoKind, files: File[]) =>
    Promise.all(files.map(file => sendPhoto(kind, file)));

  /** Several at once only make sense for a label. */
  const upload = (kind: PhotoKind, files: File[]) =>
    saving(async () => {
      if (kind === 'label') {
        const count = labelPhotos(item).length;
        const taken = files.slice(0, Math.max(0, MOST_LABEL_PHOTOS - count));
        const leftOut = files.length - taken.length;
        if (!taken.length) {
          setStep('');
          say(`${MOST_LABEL_PHOTOS} at most, delete one first`, { bad: true });
          return;
        }
        await readLabel(await sendAll(kind, taken));
        if (leftOut) {
          say(`${MOST_LABEL_PHOTOS} at most, ${leftOut} left out`);
        }
      } else {
        await keepPhoto(kind, await sendPhoto(kind, files[0]));
      }
    });
  /** Beside the one of this kind that is there. */
  const addMore = (kind: PhotoKind, files: File[]) =>
    saving(async () => {
      const before = item.photos.more ?? [];
      const taken = files.slice(0, Math.max(0, MOST_BESIDE - before.length));
      const leftOut = files.length - taken.length;
      if (!taken.length) {
        setStep('');
        say(`${MOST_BESIDE} at most, delete one first`, { bad: true });
        return;
      }
      const added = await sendAll(kind, taken);
      const more = [...before, ...added];
      const isSaved = await act('PATCH', address, { photos: { more } }, 'Photo added');
      setStep('');
      if (isSaved && leftOut) {
        say(`${MOST_BESIDE} at most, ${leftOut} left out`);
      }
    });
  const deleteLabel = (media: string) =>
    act('DELETE', `${address}/label/${media}`, undefined, 'Photo deleted');
  return { step, upload, addMore, deleteLabel };
}
