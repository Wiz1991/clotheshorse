import type { Fault } from '../../../../../shared/pose.ts';
import { api } from '../../../lib/api.ts';
import { makeSmallCopy } from '../../../lib/photo/index.ts';
import type { Kind } from '../../../lib/pose/index.ts';

/** A photo that is not saved yet. */
export interface BodyShot {
  file: Blob;
  url: string;
  faults: Fault[];
}

export type BodyShots = Partial<Record<Kind, BodyShot>>;

/** Ask the server what it thinks of a picture, before anything is kept. No answer means nothing is known, not that all is well. */
export async function findFaults(kind: Kind, file: Blob): Promise<Fault[]> {
  const form = new FormData();
  form.append('kind', kind);
  form.append('file', await makeSmallCopy(file), `${kind}.jpg`);
  try {
    return (await api<{ data: Fault[] }>('POST', '/api/body/check', form)).data;
  } catch {
    return [];
  }
}
