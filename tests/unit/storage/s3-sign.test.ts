import { describe, expect, it } from 'vitest';
import { sign, type ToSign } from '../../../server/storage/s3-sign.ts';

const HOST = 'https://examplebucket.s3.amazonaws.com';
const NOTHING_SENT = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

/** Signs with the key and the moment of the examples that AWS publishes. */
const signatureOf = (request: Partial<ToSign>) => {
  const { authorization } = sign({
    method: 'GET',
    url: HOST,
    hash: NOTHING_SENT,
    keyId: 'AKIAIOSFODNN7EXAMPLE',
    secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    region: 'us-east-1',
    at: new Date('2013-05-24T00:00:00Z'),
    ...request,
  });
  return authorization.split('Signature=')[1];
};

describe('the signature is the one AWS publishes as an example', () => {
  it('for a part of a file', () => {
    const signature = signatureOf({
      url: HOST + '/test.txt',
      headers: { range: 'bytes=0-9' },
    });

    expect(signature).toBe('f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41');
  });

  it('for a list', () => {
    const signature = signatureOf({ url: HOST + '/?max-keys=2&prefix=J' });

    expect(signature).toBe('34b48302e7b5fa45bde8084f4b7868a86f0a534bc59db6670ed5711ef69dc6f7');
  });

  it('for an upload', () => {
    const signature = signatureOf({
      method: 'PUT',
      url: HOST + '/test%24file.text',
      headers: {
        date: 'Fri, 24 May 2013 00:00:00 GMT',
        'x-amz-storage-class': 'REDUCED_REDUNDANCY',
      },
      hash: '44ce7dd67c959e0d3524ffac1771dfbba87d2b6b4b4e99e42034a8b803f8b072',
    });

    expect(signature).toBe('98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd');
  });
});
