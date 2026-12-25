// Names and colours from shops, in the language of the person.
import { beforeEach, describe, expect, it } from 'vitest';
import { type Shopping, startShopping } from '../../fixtures/shopping.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

let dresser: Shopping;
const answer = (...garments: { name?: string; colour?: string }[]) => {
  dresser.ai.answers.words = {
    garments: garments.map(({ name = null, colour = null }, index) => ({
      n: index + 1,
      name,
      colour,
    })),
  };
};
const asked = () => dresser.ai.calls.filter(call => call.what === 'words');
const keep = (details: Parameters<typeof anItem>[0]) => {
  const item = anItem(details);
  dresser.server.store.change(() => dresser.server.store.put('item', item));
  return item.id;
};
const wordAll = async () => {
  dresser.server.jobs.add('item.words', {}, { key: 'item.words' });
  await dresser.jobsDone();
};

beforeEach(async () => {
  dresser = await startShopping({ modules: ['wording', 'core'] });
  dresser.useAI();
});

const POLISH = {
  name: 'Koszula lniana',
  colour: 'Granatowy',
  src: { name: 'shop', colour: 'shop' },
} as const;

describe('a shop link', () => {
  const page = () => `${dresser.shop.url}/en_gb/productpage.1023456002.html`;

  it('has its name in the language of the settings before it is shown', async () => {
    answer({ name: 'linen shirt', colour: 'Navy' });
    await dresser.post('/api/lookup', { text: page() });

    const [{ state, item }] = await dresser.drafts();
    expect(state).toBe('ready');
    expect(item).toMatchObject({
      name: 'Linen shirt',
      colour: 'Navy',
      words: { name: { from: 'Regular Fit Oxford shirt', to: 'Linen shirt', lang: 'en' } },
    });
    expect(asked()).toHaveLength(1);
  });

  it('is added with the words of the shop when the model is away', async () => {
    dresser.ai.answers.words = { garments: 'nonsense' };
    await dresser.post('/api/lookup', { text: page() });

    const [{ state, item }] = await dresser.drafts();
    expect(state).toBe('ready');
    expect(item.name).toBe('Regular Fit Oxford shirt');
  });
});

describe('clothes that are there already', () => {
  it('get their name once', async () => {
    const id = keep(POLISH);
    answer({ name: 'Linen shirt', colour: 'Navy' });
    await wordAll();
    await wordAll();

    expect(await dresser.item(id)).toMatchObject({ name: 'Linen shirt', colour: 'Navy' });
    expect(asked()).toHaveLength(1);
  });

  it('keep a name that the person typed', async () => {
    const id = keep({ ...POLISH, src: { name: 'you', colour: 'shop' } });
    answer({ name: 'Linen shirt', colour: 'Navy' });
    await wordAll();

    expect(await dresser.item(id)).toMatchObject({ name: 'Koszula lniana', colour: 'Navy' });
  });

  it('follow the language, always from the words of the shop', async () => {
    const id = keep(POLISH);
    answer({ name: 'Linen shirt', colour: 'Navy' });
    await wordAll();
    answer({ name: 'Leinenhemd', colour: 'Marineblau' });
    await dresser.patch('/api/settings', { language: 'de' });
    await wordAll();

    expect(await dresser.item(id)).toMatchObject({
      name: 'Leinenhemd',
      words: { name: { from: 'Koszula lniana', lang: 'de' } },
    });
    expect(asked().at(-1)!.text).toContain('Koszula lniana');
  });

  it('are not asked about again when the answer cannot be used', async () => {
    const id = keep(POLISH);
    dresser.ai.answers.words = { garments: 'nonsense' };
    await wordAll();
    const before = asked().length;
    await wordAll();

    expect((await dresser.item(id)).name).toBe('Koszula lniana');
    expect(asked()).toHaveLength(before);
  });
});
