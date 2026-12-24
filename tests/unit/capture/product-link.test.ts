// The QR codes that brands print on care labels.
import { describe, expect, it } from 'vitest';
import { productLinkIn } from '../../../server/modules/capture/product-link.ts';

describe('the QR code of a care label', () => {
  it('gives the barcode number, the brand and the batch', () => {
    const url = 'https://id.northcote.com/01/05012345678900/10/4501000001';
    expect(productLinkIn(url)).toEqual({
      ean: '5012345678900',
      site: 'northcote.com',
      batch: '4501000001',
      url,
    });
  });
  it('keeps the whole name of a brand under a two-part ending', () => {
    expect(productLinkIn('https://qr.northcote.co.uk/01/05012345678900')?.site).toBe(
      'northcote.co.uk',
    );
  });
  it('knows that the address of the standard says nothing about the brand', () => {
    expect(productLinkIn('https://id.gs1.org/01/05012345678900')).not.toHaveProperty('site');
  });
  it.each([
    ['a shop page', 'https://northcote.com/shirts/12345678'],
    ['a number with a wrong check digit', 'https://id.northcote.com/01/05012345678901'],
    ['no address', '5012345678900'],
  ])('leaves %s alone', (_, text) => {
    expect(productLinkIn(text)).toBeNull();
  });
});
