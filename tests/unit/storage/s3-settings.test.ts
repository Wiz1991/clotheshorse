import { describe, expect, it } from 'vitest';
import { bucketFrom } from '../../../server/storage/s3-settings.ts';

const CLOUDFLARE = {
  S3_ENDPOINT: 'https://abc.eu.r2.cloudflarestorage.com/wardrobe',
  S3_BUCKET: 'wardrobe',
  S3_ACCESS_KEY_ID: 'k',
  S3_SECRET_ACCESS_KEY: 's',
};

describe('the settings of a bucket', () => {
  it('take the address as Cloudflare shows it, with the bucket at its end', () => {
    expect(bucketFrom(CLOUDFLARE)).toMatchObject({
      name: 'R2',
      settings: {
        endpoint: 'https://abc.eu.r2.cloudflarestorage.com',
        pathStyle: true,
        region: 'auto',
      },
    });
  });

  it.each([
    ['nothing is set', {}],
    ['everything is left empty', { S3_ENDPOINT: '', S3_BUCKET: ' ' }],
  ])('give no bucket when %s', (_, env) => {
    expect(bucketFrom(env)).toBeNull();
  });

  it('stop the start when one is missing', () => {
    expect(() => bucketFrom({ ...CLOUDFLARE, S3_BUCKET: '' })).toThrow('S3_BUCKET is missing');
  });

  it('refuse an address that ends in something else than the bucket', () => {
    expect(() => bucketFrom({ ...CLOUDFLARE, S3_ENDPOINT: 'https://x.com/other' })).toThrow(
      'must end after the host',
    );
  });

  it('put the bucket in front of the host at AWS', () => {
    const bucket = bucketFrom({ ...CLOUDFLARE, S3_ENDPOINT: 's3.eu-west-1.amazonaws.com' });

    expect(bucket!.settings.pathStyle).toBe(false);
  });

  it('put the bucket in front of the host when that is asked for', () => {
    const bucket = bucketFrom({ ...CLOUDFLARE, S3_FORCE_PATH_STYLE: '0' });

    expect(bucket!.settings.pathStyle).toBe(false);
  });
});
