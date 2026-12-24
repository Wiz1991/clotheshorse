// Which bucket, from the environment.
import { S3 } from './s3.ts';

const NEEDED = ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'];

/** The bucket from the environment, or null when there is none. Half a set-up stops the start: otherwise pictures would quietly land on the disk. */
export function bucketFrom(env: Record<string, string | undefined> = process.env): S3 | null {
  const read = (name: string) => env[name]?.trim() ?? '';
  const missing = NEEDED.filter(name => !read(name));
  if (missing.length === NEEDED.length) {
    return null;
  }
  if (missing.length) {
    throw new Error(
      `${missing.join(', ')} ${missing.length > 1 ? 'are' : 'is'} missing. A bucket needs ${NEEDED.join(', ')}.`,
    );
  }
  const bucket = read('S3_BUCKET');
  const endpoint = endpointFrom(read('S3_ENDPOINT'), bucket);
  return new S3({
    endpoint: endpoint.origin,
    bucket,
    keyId: read('S3_ACCESS_KEY_ID'),
    secret: read('S3_SECRET_ACCESS_KEY'),
    region: read('S3_REGION') || 'auto',
    prefix: read('S3_PREFIX'),
    pathStyle: usesPathStyle(read('S3_FORCE_PATH_STYLE'), endpoint, bucket),
  });
}

function endpointFrom(address: string, bucket: string): URL {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(address) ? address : 'https://' + address);
  } catch {
    throw new Error(
      'S3_ENDPOINT is not an address. For R2 it looks like https://<account id>.r2.cloudflarestorage.com',
    );
  }
  // Cloudflare shows the address with the bucket at its end
  if (!['/', `/${bucket}`, `/${bucket}/`].includes(url.pathname)) {
    throw new Error(
      'S3_ENDPOINT must end after the host name. The name of the bucket goes in S3_BUCKET.',
    );
  }
  return url;
}

function usesPathStyle(forced: string, endpoint: URL, bucket: string) {
  if (forced) {
    return !/^(0|false|no)$/i.test(forced);
  }
  const isAws = /\.amazonaws\.com$/.test(endpoint.hostname);
  return !isAws || bucket.includes('.');
}
