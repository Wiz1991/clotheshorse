import { createHash } from 'node:crypto';
import { createReadStream, openAsBlob } from 'node:fs';
import { md5 } from './disk.ts';
import { sha256 } from './s3-sign.ts';
import type { Content } from './storage.ts';

export interface Upload {
  body: Buffer | Blob;
  bytes: number;
  sha256: string;
  md5: string;
}
/** Size and checksums of what is about to be sent. A file is read once for this and once more while it is sent, so it never has to fit in memory. */
export async function measure(content: Content): Promise<Upload> {
  if (Buffer.isBuffer(content)) {
    return { body: content, bytes: content.length, sha256: sha256(content), md5: md5(content) };
  }
  const shaHash = createHash('sha256');
  const md5Hash = createHash('md5');
  let bytes = 0;
  for await (const chunk of createReadStream(content.file)) {
    shaHash.update(chunk);
    md5Hash.update(chunk);
    bytes += chunk.length;
  }
  return {
    body: await openAsBlob(content.file),
    bytes,
    sha256: shaHash.digest('hex'),
    md5: md5Hash.digest('hex'),
  };
}
/** How the content-md5 header wants it. */
export const base64 = (hex: string) => Buffer.from(hex, 'hex').toString('base64');
