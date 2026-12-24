import { useRef, useState } from 'react';
import type { Look } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { useApp } from '../../lib/store.tsx';
import { useLook } from './use-look.ts';

/** Where in the photo, from 0 to 1. */
export type Spot = [left: number, top: number];
export type FacePart = 'skin' | 'hair' | 'eyes' | 'white';
export type Spots = Partial<Record<FacePart, Spot>>;
type MeasuredLook = Pick<Look, 'skin' | 'hair' | 'eyes' | 'bald'>;

/** In this order one after the other. */
const PARTS: FacePart[] = ['skin', 'hair', 'eyes', 'white'];
const COLOURED_PARTS = ['skin', 'hair', 'eyes'] as const;

/** Only what was measured; the rest stays as it was. */
function toChanges({ skin, hair, eyes, bald }: MeasuredLook) {
  return {
    ...(skin && { skin }),
    ...(hair && { hair, bald: null }),
    ...(eyes && { eyes }),
    ...(bald && { bald: true }),
  };
}

export function useColourPoints(photoId: string, onSaved: () => void) {
  const { say } = useApp();
  const { look, save: saveLook } = useLook();
  const [spots, setSpots] = useState<Spots>({});
  const [part, setPart] = useState<FacePart>('skin');
  const [measured, setMeasured] = useState<MeasuredLook>({});
  const [isBusy, setIsBusy] = useState(false);
  const newestRequest = useRef(0);

  /** Without points the server looks for them itself. Only the newest answer counts. */
  const measure = async (points?: Spots) => {
    newestRequest.current += 1;
    const request = newestRequest.current;
    const isNewest = () => request === newestRequest.current;
    setIsBusy(true);
    try {
      const question = { photo: photoId, ...(points && { points }) };
      const { data } = await api('POST', '/api/style/colours', question);
      if (!isNewest()) {
        return;
      }
      setMeasured(data);
      if (!points) {
        setSpots(data.points);
      }
    } catch (error) {
      if (isNewest()) {
        say((error as Error).message, { bad: true });
      }
    } finally {
      if (isNewest()) {
        setIsBusy(false);
      }
    }
  };
  const mark = (spot: Spot) => {
    const next = { ...spots, [part]: spot };
    const nextPart = PARTS[PARTS.indexOf(part) + 1];
    setSpots(next);
    if (!spots[part] && nextPart) {
      setPart(nextPart);
    }
    if (next.skin) {
      measure(next);
    }
  };
  const save = async () => {
    const fromPhoto = COLOURED_PARTS.filter(name => measured[name]).map(name => [name, 'photo']);
    const src = { ...look.src, ...Object.fromEntries(fromPhoto) };
    if (await saveLook({ ...toChanges(measured), src })) {
      onSaved();
    }
  };
  return { spots, part, setPart, measured, isBusy, measure, mark, save };
}
