// What a garment measures, from a pasted chart or the page of the product, through the real route.
import { beforeEach, describe, expect, it } from 'vitest';
import { type Shopping, startShopping } from '../../fixtures/shopping.ts';

let dresser: Shopping;
beforeEach(async () => {
  dresser = await startShopping();
});

const ask = (question: object) => dresser.post('/api/fit/sizechart', question);
const answerTo = async (question: object) => (await ask(question)).body.data;
const SHIRT_M = { type: 'shirt', size: 'M' };

describe('a pasted size chart', () => {
  it('is used when it measures the garment', async () => {
    const reply = await ask({
      ...SHIRT_M,
      text: 'Garment measurements (cm)\nSize\tS\tM\tL\nChest width\t52\t55\t58\nBody length\t72\t74\t76\nSleeve length\t63\t64\t65',
    });

    expect(reply.status).toBe(200);
    expect(reply.body.data.fit).toMatchObject({ chest: 55 });
    expect(reply.body.data.note).toBeTruthy();
  });

  it('is not used when it measures the body, and the answer says so', async () => {
    const { fit, note } = await answerTo({
      ...SHIRT_M,
      text: 'Body measurements in cm\nSize S M L\nChest 88-92 96-100 104-108\nWaist 76-80 84-88 92-96',
    });

    expect(fit).toEqual({});
    expect(note).toMatch(/body/i);
  });
});

describe('a link to the product', () => {
  const shirt = () => `${dresser.shop.url}/en_gb/productpage.1023456002.html`;

  it('says first what the product is: type, name, sizes and picture', async () => {
    const answer = await answerTo({ url: shirt() });

    expect(answer).toMatchObject({
      type: 'shirt',
      name: 'Regular Fit Oxford shirt',
      fit: {},
      about: {
        price: expect.any(Number),
        currency: 'GBP',
        image: expect.any(String),
        item: {
          name: 'Regular Fit Oxford shirt',
          type: 'shirt',
          hex: expect.stringMatching(/^#/),
        },
      },
    });
    expect(dresser.server.media.row(answer.about.image)).toBeTruthy();
    expect(answer.sizes).toEqual(expect.arrayContaining(['S', 'M']));
    expect(answer.note).toBeUndefined();
  });

  it('is opened once for that and for every size', async () => {
    const url = shirt();

    await ask({ url });
    for (const size of ['S', 'M']) {
      expect((await answerTo({ url, type: 'shirt', size })).note).toBeTruthy();
    }

    const pages = dresser.shop.seen.filter(path => path.includes('productpage'));
    expect(pages).toHaveLength(1);
  });

  it('gives the type from the address when the shop does not let its page be read', async () => {
    const trousers = `${dresser.shop.url}/walled/pleated-wool-trousers-p0754.html`;

    expect(await answerTo({ url: trousers })).toMatchObject({
      type: 'trousers',
      fit: {},
      note: expect.any(String),
    });
    expect((await answerTo({ url: `${dresser.shop.url}/walled` })).type).toBeUndefined();
  });

  it('asks for the chart to be copied when the shop does not let its page be read', async () => {
    const { note } = await answerTo({ ...SHIRT_M, url: `${dresser.shop.url}/walled` });

    expect(note).toMatch(/copy|paste/i);
  });
});

describe('a question that is not complete', () => {
  it.each([
    ['without a chart or a link', SHIRT_M],
    ['with a type but no size', { url: 'https://shop.example/a', type: 'shirt' }],
    ['with a chart but no type', { text: 'Chest 54 cm', size: 'M' }],
  ])('is refused %s', async (_, question) => {
    expect((await ask(question)).status).toBe(400);
  });
});
