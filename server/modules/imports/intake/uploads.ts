// Uploaded PDFs and emails wait in the inbox folder until their job has read them. Pictures nobody uses any more are cleared here too.

import { basename } from 'node:path';
import { DAY } from '../../../../shared/time.ts';
import type { Dresser } from '../../../core/context.ts';
import { id } from '../../../core/store.ts';

export interface Upload {
  name: string;
  /** its name in the inbox. Earlier versions wrote a whole path there, so only the end of it counts. */
  path: string;
  type: 'pdf' | 'mail';
}
const inboxPath = (dresser: Dresser, upload: Pick<Upload, 'path'>) =>
  dresser.media.file('inbox/' + basename(upload.path));

export async function keepUpload(
  dresser: Dresser,
  data: Buffer,
  name: string,
  type: Upload['type'],
): Promise<Upload> {
  const upload = { name, path: id('f') + (type === 'pdf' ? '.pdf' : '.eml'), type };
  await dresser.media.files.put(inboxPath(dresser, upload), data);
  return upload;
}

export const readUpload = (dresser: Dresser, upload: Upload) =>
  dresser.media.files.get(inboxPath(dresser, upload));

export const forgetUploads = (dresser: Dresser, uploads: Upload[] = []) =>
  dresser.media.files.remove(uploads.map(upload => inboxPath(dresser, upload)));

/** Shop, receipt and cut-out pictures that no draft, garment, deal or undo step points to any more. */
export async function tidyMedia(dresser: Dresser, now = Date.now()) {
  const old = dresser.media.old(now - DAY, ['shop', 'receipt', 'cut']);
  if (!old.length) {
    return;
  }
  const used = dresser.store.mentions([], now);
  for (const mediaId of old) {
    if (!used.includes(mediaId)) {
      await dresser.media.remove(mediaId);
    }
  }
}

/** Uploads whose job was taken back. A job that still wants one gives up after a day. */
export async function tidyInbox(dresser: Dresser, now = Date.now()) {
  const { files } = dresser.media;
  const all = await files.list(dresser.media.file('inbox/'));
  const late = all.filter(one => one.at < now - 2 * DAY).map(one => one.key);
  if (late.length) {
    await files.remove(late);
  }
}
