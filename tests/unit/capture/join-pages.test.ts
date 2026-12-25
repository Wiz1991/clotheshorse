// One label on several photos, read without a model.
import { describe, expect, it } from 'vitest';
import { joinPages } from '../../../server/modules/capture/care-label/join-pages.ts';
import { parseLabel } from '../../../server/modules/capture/care-label/label-text.ts';

describe('the pages of a label', () => {
  it('give one answer, each with what it has', () => {
    const joined = joinPages([
      parseLabel('100% COTTON\nMADE IN PORTUGAL'),
      parseLabel('MACHINE WASH 30°C\nDO NOT TUMBLE DRY\nDO NOT IRON\nDO NOT BLEACH'),
      parseLabel('ZARA\nSIZE M\n5755/403/717'),
    ]);

    expect(joined).toMatchObject({
      parts: [{ comp: [{ fibre: 'cotton', pct: 100 }] }],
      origin: 'Portugal',
      care: { wash: 'machine', temp: 30, tumble: false },
      brand: 'Zara',
      size: 'M',
      code: '5755/403/717',
    });
  });
  it('are nothing when none was read', () => {
    expect(joinPages([])).toBeNull();
  });
});
