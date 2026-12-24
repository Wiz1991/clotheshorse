// What a bucket answers: small pieces of XML, and refusals that become a sentence for the person.
import { Away, type StoredFile } from './storage.ts';

export const NO_ANSWER = 'The bucket does not answer. Try again later';
export const MAY_NOT = 'The key may not read and write in this bucket';

const ENTITIES: Record<string, string> = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
/** The text of the first such tag, or nothing. */
export function textOf(xml: string, tag: string) {
  const raw = new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(xml)?.[1] ?? '';
  return raw.replace(/&(?:(lt|gt|quot|apos|amp)|#(\d+));/g, (_, name, number) =>
    name ? ENTITIES[name] : String.fromCodePoint(+number),
  );
}

/** The MD5 of a file, when that is what its ETag holds. */
export function sumFrom(etag: string | null): { sum?: string } {
  const sum = (etag ?? '').replaceAll('"', '');
  return /^[0-9a-f]{32}$/.test(sum) ? { sum } : {};
}

export function headOf(key: string, headers: Headers): StoredFile {
  return {
    key,
    bytes: +(headers.get('content-length') ?? 0),
    at: Date.parse(headers.get('last-modified') ?? '') || 0,
    ...sumFrom(headers.get('etag')),
  };
}

/** One page of a list. `next` is what to ask for the page after it, empty on the last one. */
export function pageOf(xml: string): { files: StoredFile[]; next: string } {
  const files = [...xml.matchAll(/<Contents>(.*?)<\/Contents>/gs)].map(([, entry]) => ({
    key: textOf(entry, 'Key'),
    bytes: +textOf(entry, 'Size'),
    at: Date.parse(textOf(entry, 'LastModified')) || 0,
    ...sumFrom(textOf(entry, 'ETag')),
  }));
  const hasMore = textOf(xml, 'IsTruncated') === 'true';
  return { files, next: hasMore ? textOf(xml, 'NextContinuationToken') : '' };
}

export interface Refusal {
  error: Away;
  /** whether another try can help */
  canRetry: boolean;
}
/** What went wrong, in words for the person. */
export function explainRefusal(
  answer: { status: number; code: string; xml: string },
  settings: { bucket: string; region: string },
): Refusal {
  const { status, code, xml } = answer;
  const because = (message: string): Refusal => ({
    error: new Away(message, `${status} ${code}`.trim()),
    canRetry: false,
  });
  const itsRegion = textOf(xml, 'Region');
  if (isPassing(status, code)) {
    return { ...because(NO_ANSWER), canRetry: true };
  }
  if (code === 'NoSuchBucket') {
    return because(`There is no bucket called ${settings.bucket}`);
  }
  if (code === 'RequestTimeTooSkewed') {
    return because('The clock of this server is wrong');
  }
  if (itsRegion && itsRegion !== settings.region) {
    return because(`The bucket is in another region. Set S3_REGION=${itsRegion}`);
  }
  if (isWrongKey(status, code, xml)) {
    return because('The bucket did not accept the key');
  }
  return because(status === 403 ? MAY_NOT : `The bucket refused this: ${code || status}`);
}

const isPassing = (status: number, code: string) =>
  status >= 500 ||
  status === 429 ||
  status === 408 ||
  // BadDigest: the bytes were hurt on the way, so they are sent once more
  ['BadDigest', 'XAmzContentSHA256Mismatch', 'RequestTimeout'].includes(code);

const isWrongKey = (status: number, code: string, xml: string) =>
  status === 401 ||
  ['InvalidAccessKeyId', 'SignatureDoesNotMatch', 'AuthorizationHeaderMalformed'].includes(code) ||
  // R2, for a key that is not one
  (code === 'InvalidArgument' && /credential/i.test(xml));
