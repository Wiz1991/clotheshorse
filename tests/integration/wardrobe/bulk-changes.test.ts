// Changes to several items at once, copies, and the colour families behind the wardrobe filter.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { family, hexOf } from '../../../web/src/lib/colour.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { CLOTHES } from '../../fixtures/nothing-on.ts';

const { whiteTee, blackTee, stripedTee, whiteShirt, indigoJeans } = CLOTHES;

let dresser: TestDresser;
beforeEach(async () => {
  dresser = await startDresser({ sample: true });
});
afterEach(() => dresser.close());

const changeMany = (change: object) => dresser.post('/api/items/bulk', change);
const undo = (token: string) => dresser.post(`/api/undo/${token}`);
const itemIds = async () => (await dresser.state()).items.map(item => item.id);

describe('changing many items', () => {
  const change = {
    ids: [whiteTee, whiteShirt],
    set: { home: true, status: 'away' },
    tag: 'holiday',
  };

  it('changes all of them together', async () => {
    const answer = await changeMany(change);

    expect(answer.status).toBe(200);
    for (const id of change.ids) {
      expect(await dresser.item(id)).toMatchObject({
        home: true,
        status: 'away',
        tags: expect.arrayContaining(['holiday']),
      });
    }
  });

  it('puts all of them back with one undo', async () => {
    const before = (await dresser.state()).items;
    const { body } = await changeMany(change);

    await undo(body.undo);

    expect((await dresser.state()).items).toEqual(before);
  });

  it('refuses a status that needs more than a tap', async () => {
    const answer = await changeMany({ ids: [whiteTee], set: { status: 'washing' } });

    expect(answer.status).toBe(400);
  });

  it('refuses a change to nothing', async () => {
    expect((await changeMany({ ids: [] })).status).toBe(400);
  });
});

describe('tagging many items', () => {
  it('adds a tag only once', async () => {
    await changeMany({ ids: [whiteShirt], tag: 'winter' });
    await changeMany({ ids: [whiteShirt], tag: 'winter' });

    expect((await dresser.item(whiteShirt)).tags).toEqual(['dates', 'stain', 'winter']);
  });

  it('takes a tag off and leaves the others', async () => {
    await changeMany({ ids: [whiteShirt], tag: 'winter' });

    await changeMany({ ids: [whiteShirt], untag: 'winter' });

    expect((await dresser.item(whiteShirt)).tags).toEqual(['dates', 'stain']);
  });
});

describe('deleting many items', () => {
  beforeEach(async () => {
    await dresser.post('/api/wear', { ids: [whiteTee, indigoJeans] });
  });

  it('also takes them off', async () => {
    await changeMany({ ids: [whiteTee, stripedTee], remove: true });

    const ids = await itemIds();
    expect(ids).not.toContain(whiteTee);
    expect(ids).not.toContain(stripedTee);
    expect((await dresser.state()).wearing!.ids).toEqual([indigoJeans]);
  });

  it('brings them back, and on, with undo', async () => {
    const { body } = await changeMany({ ids: [whiteTee, stripedTee], remove: true });

    await undo(body.undo);

    expect(await itemIds()).toEqual(expect.arrayContaining([whiteTee, stripedTee]));
    expect((await dresser.state()).wearing!.ids).toEqual([whiteTee, indigoJeans]);
  });
});

describe('a second one of the same', () => {
  it('starts clean and unworn, and leaves the first as it was', async () => {
    const original = await dresser.item(blackTee);

    const { body } = await dresser.post(`/api/items/${blackTee}/copy`, {});

    const copy = await dresser.item(body.data.id);
    expect(copy.id).not.toBe(blackTee);
    expect(copy).toMatchObject({
      name: original.name,
      brand: original.brand,
      comp: original.comp,
      art: original.art,
      status: 'ready',
      wears: 0,
      total: 0,
    });
    expect(copy.last).toBeUndefined();
    expect(await dresser.item(blackTee)).toEqual(original);
  });
});

describe('colours', () => {
  it.each([
    ['#1c1d21', 'Black'],
    ['#f3f2ee', 'White'],
    ['#a4a7ab', 'Grey'],
    ['#3b3d42', 'Grey'],
    ['#26304f', 'Navy'],
    ['#a9c0dc', 'Blue'],
    ['#5b6247', 'Green'],
    ['#d6cbb6', 'Beige'],
    ['#6d2430', 'Red'],
    ['#5a3521', 'Brown'],
    ['#e3a3b1', 'Pink'],
    ['#2d4a4a', 'Green'],
  ])('finds %s under %s, where a person would look', (hex, expected) => {
    expect(family(hex)).toBe(expected);
  });

  it.each([
    ['Ecru and navy', '#efede6'],
    ['Off-white', '#f3f2ee'],
    ['Dark blue', '#26375e'],
    ['Zebra', null],
  ])('reads the name "%s" as %s', (name, expected) => {
    expect(hexOf(name)).toBe(expected);
  });
});
