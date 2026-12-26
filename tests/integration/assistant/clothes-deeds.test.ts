// What the assistant does with clothes when the model (a stand-in) gives only the words of the person: which garment is meant, asking with pictures, and doing it in one step with a way back.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { as } from '../../../server/core/user.ts';
import type { ChatAsk, ChatDone, Outing } from '../../../shared/types.ts';
import {
  type AssistantServices,
  converse,
  doneIn,
  startAssistantServices,
} from '../../fixtures/assistant.ts';
import { DESCRIBED_CLOTHES } from '../../fixtures/assistant-clothes.ts';
import { messagesOf } from '../../fixtures/conversation.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { aTrip, NOW } from '../../fixtures/wardrobe.ts';

const HOUR = 36e5;
const HOME_CLOTHES = ['Uniqlo gray sweatpants', 'rock t-shirt'];

let services: AssistantServices;
let dresser: TestDresser;

beforeAll(async () => {
  services = await startAssistantServices();
});
afterAll(() => services.close());
beforeEach(async () => {
  services.prepare();
  withEnv({ ANTHROPIC_API_KEY: 'fake' });
  dresser = await startDresser({ modules: ['chat'] });
  const { store } = dresser.server;
  as('owner', () =>
    store.change(() => DESCRIBED_CLOTHES.forEach(garment => store.put('item', garment))),
  );
});
afterEach(() => dresser.close());

/** The person says it, and the model uses this tool on what they called the clothes. */
const uses = (tool: string, words: string[], more: object = {}, about?: string) => {
  const input = { pieces: words.map(one => ({ words: one })), ...more };
  services.usesThenSays([{ name: tool, input }], 'Noted.');
  return converse(dresser, words.join(' and '), { about });
};
const wear = (words: string[], more?: object) => uses('wear', words, more);
const put = (words: string, to: string) => uses('put_clothes', [words], { to });
const change = (words: string, more: object) => uses('change_clothes', [words], more);
const buys = (words: string) => {
  services.usesThenSays([{ name: 'add_clothes', input: { text: words } }], 'Noted.');
  return converse(dresser, words);
};
const remove = (words: string, about?: string) => uses('delete_clothes', [words], {}, about);
const garment = (id: string) => dresser.item(id);
const idsInWardrobe = async () => (await dresser.state()).items.map(one => one.id);
const homeSet = async () => (await dresser.state()).settings.homeSet.sort();
/** What is on right now. */
const worn = async () => {
  const outing = (await dresser.state()).day.findLast(one => !one.end);
  return outing && { home: !!outing.home, ids: [...outing.ids].sort() };
};
const undo = (done: ChatDone) => dresser.post('/api/chat/undo', { done: done.id });
/** Taps one of the pictures, or "None of these" without an item. */
const pick = (ask: ChatAsk, item?: string, group = 0) =>
  dresser.post('/api/chat/pick', { ask: ask.id, group, ...(item && { item }) });

describe('Saying that something has a stain', () => {
  it('marks it, and takes the mark off', async () => {
    await change('rock t-shirt', { stain: 'grease' });
    expect((await garment('rock')).tags).toContain('stain: grease');

    await change('rock t-shirt', { stain: 'none' });
    expect((await garment('rock')).tags).not.toContain('stain: grease');
  });
});

describe('Saying what is worn', () => {
  it('puts it on at home and keeps it as the home outfit', async () => {
    const reply = await wear(HOME_CLOTHES);

    expect(reply.done).toMatchObject({ text: 'At home', ids: ['sweats', 'rock'] });
    expect(await worn()).toEqual({ home: true, ids: ['rock', 'sweats'] });
    expect(await homeSet()).toEqual(['rock', 'sweats']);
    const { home } = await garment('rock');
    expect(home, 'worn at home is not the same as only for at home').toBeFalsy();
  });

  it('adds one more piece, and replaces one of the same kind', async () => {
    await wear(HOME_CLOTHES);

    await wear(['navy hoodie'], { on_top: true });
    expect((await worn())!.ids).toEqual(['hoodie', 'rock', 'sweats']);

    await wear(['Arket white t-shirt'], { at_home: true });
    expect((await worn())!.ids).toEqual(['hoodie', 'sweats', 'white2']);
  });

  it('has one undo for all of it, which works once', async () => {
    await wear(HOME_CLOTHES);
    await wear(['navy hoodie'], { on_top: true });
    await wear(['Arket white t-shirt'], { at_home: true });
    const done = doneIn((await messagesOf(dresser)).at(-1)!);

    expect((await undo(done)).status).toBe(200);
    expect((await worn())!.ids).toEqual(['hoodie', 'rock', 'sweats']);
    expect((await undo(done)).status).toBe(409);
  });

  it('takes good clothes and "to work" to be for outside', async () => {
    await wear(['green linen shirt', 'chinos', 'brown boots']);

    expect(await worn()).toEqual({ home: false, ids: ['boots', 'chinos', 'greenshirt'] });
  });

  it('takes nothing for home clothes on a trip, unless they say they are at home', async () => {
    await wear(HOME_CLOTHES, { at_home: true });
    const { store } = dresser.server;
    const trip = aTrip({ place: 'Oslo', from: NOW - HOUR, acts: [], packed: ['white2'] });
    store.change(() => store.put('trip', { ...trip, state: 'away' }));

    await wear(['Arket white t-shirt']);
    expect(await homeSet()).toEqual(['rock', 'sweats']);
    expect(await worn()).toMatchObject({ home: false, ids: ['white2'] });

    await wear(['Arket white t-shirt'], { at_home: true });
    expect(await homeSet()).toContain('white2');
  });
});

describe('Socks and underwear', () => {
  const lastOutput = () => services.ai.calls.at(-1)!.results.at(-1)!.output;

  it('are said to be not kept here', async () => {
    const replies = [
      await wear(['white socks']),
      await put('underwear', 'laundry'),
      await remove('black socks'),
      await buys('new boxer briefs'),
    ];

    for (const reply of replies) {
      expect(reply.done ?? reply.ask ?? reply.cards[0]).toBeUndefined();
    }
    expect(lastOutput().not_done).toContain('Socks and underwear are not kept here.');
    expect((await dresser.state()).drafts).toEqual([]);
  });

  it('are left out when there is something else', async () => {
    const reply = await wear([...HOME_CLOTHES, 'black socks']);

    expect(reply.done).toMatchObject({ ids: ['sweats', 'rock'] });
  });
});

describe('Home clothes that are dirty', () => {
  it('make way for a clean piece, and undo takes back both', async () => {
    await wear(HOME_CLOTHES, { at_home: true });

    const { done } = await put('rock t-shirt', 'laundry');
    expect((await garment('rock')).status).toBe('basket');
    expect((await worn())!.ids).not.toContain('rock');
    expect((await worn())!.ids).toHaveLength(2);

    expect((await undo(done!)).status).toBe(200);
    expect((await garment('rock')).status).toBe('ready');
    expect((await worn())!.ids).toEqual(['rock', 'sweats']);
    expect(await homeSet()).toEqual(['rock', 'sweats']);
  });

  it('stay home clothes when another piece joins', async () => {
    await wear(HOME_CLOTHES, { at_home: true });
    const { store } = dresser.server;
    store.change(() => {
      store.put('item', { ...store.need('item', 'rock'), status: 'basket' });
      const outings = store.kv<Outing[]>('day') ?? [];
      store.setKv(
        'day',
        outings.map(outing => ({ ...outing, did: { ...outing.did, rock: 'basket' } })),
      );
    });

    await wear(['navy hoodie'], { at_home: true, on_top: true });

    expect(await homeSet()).toEqual(['hoodie', 'rock', 'sweats']);
    expect((await worn())!.ids).toContain('hoodie');
    expect((await garment('rock')).status).toBe('basket');
  });

  it('go on again when the last piece of the day is put away, as with the button', async () => {
    await wear(HOME_CLOTHES, { at_home: true });
    await wear(['green linen shirt', 'chinos'], { at_home: false });
    expect((await worn())!.home).toBe(false);

    await put('green linen shirt', 'laundry');
    expect((await worn())!.home).toBe(false);

    await put('chinos', 'laundry');
    expect(await worn()).toEqual({ home: true, ids: ['rock', 'sweats'] });
  });
});

describe('When several garments could be meant', () => {
  it('shows pictures and does nothing yet', async () => {
    const reply = await remove('white t-shirt');

    expect(reply.done).toBeUndefined();
    expect(reply.ask!.groups).toEqual([
      { words: 'white t-shirt', ids: expect.arrayContaining(['white1', 'white2']) },
    ]);
    expect(await idsInWardrobe()).toHaveLength(DESCRIBED_CLOTHES.length);
    expect(JSON.stringify(reply.ask)).not.toContain('delete');
  });

  it('takes only one of those shown', async () => {
    const { ask } = await remove('white t-shirt');

    expect((await pick(ask!, 'jeans')).status).toBe(400);
  });

  it('does it with one tap, once, and with a way back', async () => {
    const { ask } = await remove('white t-shirt');

    const picked = await pick(ask!, 'white2');

    expect(picked.status).toBe(200);
    expect(await idsInWardrobe()).not.toContain('white2');
    expect(await idsInWardrobe()).toContain('white1');
    const done = doneIn(picked.body.data);
    expect(done).toMatchObject({ text: 'Deleted', was: [{ id: 'white2', name: 'Boxy tee' }] });
    expect((await pick(ask!, 'white1')).status).toBe(409);

    await undo(done);
    expect(await garment('white2')).toMatchObject({ name: 'Boxy tee', brand: 'Arket' });
  });

  it('asks only about the open one, and then puts both on', async () => {
    const { ask } = await wear(['grey sweatpants', 'white t-shirt'], { at_home: true });
    expect(ask!.groups.map(group => group.chosen)).toEqual(['sweats', undefined]);
    expect(await worn()).toBeUndefined();

    await pick(ask!, 'white1', 1);

    expect(await worn()).toEqual({ home: true, ids: ['sweats', 'white1'] });
  });

  it('does nothing after "None of these"', async () => {
    const { ask } = await remove('white t-shirt');

    await pick(ask!);

    expect(await idsInWardrobe()).toHaveLength(DESCRIBED_CLOTHES.length);
    expect((await pick(ask!, 'white1')).status).toBe(409);
  });

  it('asks as well when there is one that only might be meant', async () => {
    const reply = await remove('pirate hoodie');

    expect(reply.ask!.groups[0].ids).toEqual(['hoodie']);
    expect(await idsInWardrobe()).toContain('hoodie');
  });

  it('is not certain about a deletion because one was talked about before', async () => {
    await put('rock t-shirt', 'laundry');

    const { ask } = await remove('t-shirt');

    expect(ask!.groups[0].ids[0]).toBe('rock');
    expect(ask!.groups[0].ids.length).toBeGreaterThan(1);
    expect(await idsInWardrobe()).toContain('rock');
  });

  it('knows what "it" is right after a sentence about one garment', async () => {
    await put('rock t-shirt', 'laundry');
    await remove('t-shirt');
    await put('rock t-shirt', 'clean');

    expect((await remove('it')).done).toMatchObject({ text: 'Deleted' });
  });
});

describe('Saying something about a garment', () => {
  it('keeps a ruined one for at home', async () => {
    const reply = await change('green shirt', { only_at_home: true });

    expect(reply.done).toMatchObject({ text: 'Only at home', ids: ['greenshirt'] });
    expect((await garment('greenshirt')).home).toBe(true);
  });

  it('notes how it fits now, in place of how it did', async () => {
    await change('black jeans', { fits_now: 'small' });
    expect((await garment('jeans')).tags).toEqual(['too small']);

    await change('black jeans', { fits_now: 'snug' });
    expect((await garment('jeans')).tags).toEqual(['snug']);
  });

  it('notes the style as something they said', async () => {
    await change('chinos', { style: 'smartcasual' });

    expect(await garment('chinos')).toMatchObject({
      styles: ['smartcasual'],
      src: { styles: 'you' },
    });
  });

  it('notes that one is lent, and that it is back', async () => {
    await put('hoodie', 'lent_or_stored');
    expect((await garment('hoodie')).status).toBe('away');

    await put('hoodie', 'back');
    expect((await garment('hoodie')).status).toBe('ready');
  });

  it('understands "this" for the garment on the screen, and only there', async () => {
    await uses('change_clothes', ['this'], { fits_now: 'small' }, 'chinos');
    expect((await garment('chinos')).tags).toEqual(['too small']);

    await remove('this one', 'chinos');
    expect(await idsInWardrobe()).not.toContain('chinos');

    expect((await remove('this one')).done).toBeUndefined();
  });

  it('looks something new up, and waits for them to check it', async () => {
    const { cards } = await buys('navy linen shirt');

    const { drafts } = await dresser.state();
    expect(drafts).toHaveLength(1);
    expect(cards).toEqual([{ kind: 'draft', id: drafts[0].id }]);
  });
});

describe('Laundry', () => {
  const washDarks = () => {
    services.usesThenSays([{ name: 'start_wash', input: { load: 'dark' } }], 'Noted.');
    return converse(dresser, 'wash the darks');
  };

  it('goes into the basket, and one load comes out of it', async () => {
    await put('black jeans', 'laundry');
    await put('hoodie', 'laundry');
    expect((await garment('jeans')).status).toBe('basket');

    const { done } = await washDarks();
    expect(done).toMatchObject({ text: 'Washing' });
    expect(new Set(done!.ids)).toEqual(new Set(['jeans', 'hoodie']));
    expect((await garment('hoodie')).status).toBe('washing');

    expect((await washDarks()).done).toBeUndefined();

    await put('jeans', 'clean');
    expect((await garment('jeans')).status).toBe('ready');
  });
});
