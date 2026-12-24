import { useEffect, useRef, useState } from 'react';
import type { ApiFail } from '../../../lib/api.ts';
import { makeSmallCopy } from '../../../lib/photo/index.ts';
import type { Kind } from '../../../lib/pose/index.ts';
import { useApp } from '../../../lib/store.tsx';
import { saveBodyPhoto } from '../save-body-photo.ts';
import { type BodyShot, type BodyShots, findFaults } from './body-shot.ts';

/** Fails when the file is not a picture. */
const READABLE_SIZE = 40;

/** The photos that were taken or chosen, until they are saved. */
export function useBodyShots(kinds: Kind[], onSaved: () => void) {
  const { say, refresh } = useApp();
  const [shots, setShots] = useState<BodyShots>({});
  const [busy, setBusy] = useState<Kind | 'save' | null>(null);
  const latest = useRef(shots);
  latest.current = shots;
  useEffect(
    () => () => {
      for (const shot of Object.values(latest.current)) {
        URL.revokeObjectURL(shot.url);
      }
    },
    [],
  );

  /** Without a shot the one there was is taken away. */
  const put = (kind: Kind, shot?: BodyShot) =>
    setShots(({ [kind]: old, ...rest }) => {
      if (old && old.url !== shot?.url) {
        URL.revokeObjectURL(old.url);
      }
      return shot ? { ...rest, [kind]: shot } : rest;
    });

  const choose = async (kind: Kind, file?: File) => {
    if (!file) {
      return;
    }
    setBusy(kind);
    try {
      await makeSmallCopy(file, READABLE_SIZE);
      const url = URL.createObjectURL(file);
      put(kind, { file, url, faults: await findFaults(kind, file) });
    } catch (error) {
      say((error as Error).message, { bad: true });
    }
    setBusy(null);
  };

  const save = async () => {
    setBusy('save');
    try {
      for (const kind of kinds) {
        const shot = latest.current[kind];
        if (shot) {
          await saveBodyPhoto(kind, shot.file, true);
          put(kind);
        }
      }
      await refresh();
      say('Saved');
      onSaved();
    } catch (error) {
      await refresh();
      say((error as ApiFail).message, { bad: true });
      setBusy(null);
    }
  };

  return { shots, hasShots: Object.keys(shots).length > 0, busy, put, choose, save };
}
