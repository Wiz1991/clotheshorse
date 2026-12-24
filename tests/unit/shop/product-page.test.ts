import { describe, expect, it } from 'vitest';
import {
  leadsToOneProduct,
  sameSize,
  sizeAmong,
} from '../../../server/modules/shop/product-page.ts';

const offered = (...sizes: string[]) => sizes.map(size => ({ size, inStock: size !== '32/30' }));
const pick = (sizes: string[], wanted: string) => sizeAmong(offered(...sizes), wanted)?.size;

describe('sizes of a shop', () => {
  it('reads EU 43 as 43 and W32 L32 as 32/32', () => {
    expect(sameSize('EU 43', '43')).toBe(true);
    expect(sameSize('W32 L32', '32/32')).toBe(true);
    expect(sameSize('m', 'L')).toBe(false);
  });
  it('takes the waist where a shop sells no lengths', () => {
    expect(pick(['30', '32', '34'], '32/32')).toBe('32');
  });
  it('takes a length that is in stock when only a waist is wanted', () => {
    expect(pick(['32/30', '32/32'], '32')).toBe('32/32');
  });
  it('does not take another length for the wanted one', () => {
    expect(pick(['32/30', '32/34'], '32/32')).toBeUndefined();
  });
  it('finds no waist among shoe sizes', () => {
    expect(pick(['38', '40'], '32/32')).toBeUndefined();
  });
});

describe('the address of one product', () => {
  it.each([
    'https://www.zara.com/uk/en/wool-trousers-p01234567.html',
    'https://shop.example/products/raincoat',
    'https://shop.example/collections/men/products/raincoat',
  ])('accepts %s', address => {
    expect(leadsToOneProduct(address)).toBe(true);
  });
  it.each([
    'https://shop.example/men/trousers?q=wool',
    'https://shop.example/collections/coats',
    'https://shop.example/trousers',
  ])('refuses the list %s', address => {
    expect(leadsToOneProduct(address)).toBe(false);
  });
});
