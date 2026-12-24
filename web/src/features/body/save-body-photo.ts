import { api } from '../../lib/api.ts';
import { prepareUpload } from '../../lib/photo/index.ts';
import type { Kind } from '../../lib/pose/index.ts';

/** Stores one photo of the person. The server refuses a doubtful one, unless it `isAccepted` as it is. */
export async function saveBodyPhoto(kind: Kind, file: Blob, isAccepted: boolean) {
  const form = new FormData();
  form.append('kind', kind);
  if (isAccepted) {
    form.append('anyway', '1');
  }
  form.append('file', await prepareUpload(file), `${kind}.jpg`);
  await api('POST', '/api/body/photos', form);
}
