// Which pictures are fetched ahead, so that the wardrobe can be seen without a connection.
import { expect, test } from 'vitest';
import { listPicturesToKeep } from '../../../web/src/lib/offline/keep-pictures.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

const tee = anItem({ id: 'tee', photos: { front: 'tee-front', label: 'tee-label' } });
const coat = anItem({
  id: 'coat',
  photos: { flat: 'coat-flat', cut: 'coat-cut', front: 'coat-front' },
});

test('how each garment looks comes first, then the care labels, then the rest', () => {
  const urls = listPicturesToKeep({ items: [tee, coat], tryons: [] });

  const order = ['tee-front', 'coat-flat', 'tee-label', 'coat-front'];
  const places = urls.map(url => order.findIndex(id => url.includes(id)));
  // the photo with a ground comes twice: framed for its product box, and as it is
  expect(places).toEqual([0, 1, 0, 2, 3]);
  expect(urls.join(), 'the cut-out is never seen').not.toContain('coat-cut');
});

test('care labels are kept large enough to read', () => {
  const urls = listPicturesToKeep({ items: [tee], tryons: [] });
  expect(urls.find(url => url.includes('tee-label'))).toContain('960');
});

test('no picture is fetched twice, and a garment without a photo is no trouble', () => {
  const bare = anItem({ id: 'bare', photos: {} });
  const urls = listPicturesToKeep({ items: [tee, tee, bare], tryons: [] });
  expect(urls).toHaveLength(3);
});
