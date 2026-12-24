// AWS Signature 4: every request to a bucket carries proof that whoever sends it knows the secret, without the secret itself.
import { createHash, createHmac } from 'node:crypto';

const hmac = (key: string | Buffer, text: string) =>
  createHmac('sha256', key).update(text).digest();
export const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
/** encodeURIComponent leaves a few characters alone that the signature wants encoded. */
export const encode = (text: string) =>
  encodeURIComponent(text).replace(
    /[!'()*]/g,
    character => '%' + character.charCodeAt(0).toString(16).toUpperCase(),
  );

export interface ToSign {
  method: string;
  url: string;
  headers?: Record<string, string>;
  /** SHA-256 of the body */
  hash: string;
  keyId: string;
  secret: string;
  region: string;
  at?: Date;
}

/** The headers with the signature added. Everything passed in is signed, so nothing in here may be changed on the way. accept-encoding is added afterwards, because Cloudflare rewrites it. */
export function sign(request: ToSign): Record<string, string> {
  const url = new URL(request.url);
  const time = (request.at ?? new Date()).toISOString().replace(/[-:]|\.\d+/g, '');
  const day = time.slice(0, 8);
  const scope = `${day}/${request.region}/s3/aws4_request`;
  const sent: Record<string, string> = {
    ...request.headers,
    'x-amz-content-sha256': request.hash,
    'x-amz-date': time,
  };

  // host is part of the signature, but fetch sends that header itself
  const signed: Record<string, string> = { ...sent, host: url.host };
  const names = Object.keys(signed).sort();
  const canonicalRequest = [
    request.method,
    url.pathname,
    url.search.slice(1),
    ...names.map(name => `${name}:${signed[name].trim()}`),
    '',
    names.join(';'),
    request.hash,
  ].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', time, scope, sha256(canonicalRequest)].join('\n');
  const signature = hmac(signingKey(request, day), toSign).toString('hex');

  return {
    ...sent,
    authorization: `AWS4-HMAC-SHA256 Credential=${request.keyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`,
  };
}

function signingKey({ secret, region }: ToSign, day: string) {
  const dayKey = hmac('AWS4' + secret, day);
  const regionKey = hmac(dayKey, region);
  const serviceKey = hmac(regionKey, 's3');
  return hmac(serviceKey, 'aws4_request');
}
