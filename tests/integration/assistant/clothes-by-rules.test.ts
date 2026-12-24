// Talking about clothes without a model: which garment is meant, asking with pictures, and doing it in one step with a way back.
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
import { aTrip, NOW } from '../../fixtures/wardrobe.ts';

const HOUR = 36e5;
const HOME_CLOTHES = "I'm wearing the Uniqlo gray sweatpants with the rock t-shirt at home";

let services: AssistantServices;
let dresser: TestDresser;

beforeAll(async () => {
  services = await startAssistantServices();
});
afterAll(() => services.close());
beforeEach(async () => {
  services.prepare();
  dresser = await startDresser({ modules: ['chat'] });
  const { store } = dresser.server;
  as('owner', () =>
    store.change(() => DESCRIBED_CLOTHES.forEach(garment => store.put('item', garment))),
  );
});
afterEach(() => dresser.close());

const say = (text: string, more?: { about?: string }) => converse(dresser, text, more);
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

describe('Saying what is worn', () => {
  it('puts it on at home and keeps it as the home outfit', async () => {
    const reply = await say("Hey, I'm wearing the Uniqlo gray sweatpants with the rock t-shirt");

    expect(reply.done).toMatchObject({ text: 'At home', ids: ['sweats', 'rock'] });
    expect(await worn()).toEqual({ home: true, ids: ['rock', 'sweats'] });
    expect(await homeSet()).toEqual(['rock', 'sweats']);
    const { home } = await garment('rock');
    expect(home, 'worn at home is not the same as only for at home').toBeFalsy();
  });

  it('adds one more piece, and replaces one of the same kind', async () => {
    await say("Hey, I'm wearing the Uniqlo gray sweatpants with the rock t-shirt");

    await say("I'm also wearing the navy hoodie");
    expect((await worn())!.ids).toEqual(['hoodie', 'rock', 'sweats']);

    await say("I'm wearing the Arket white t-shirt at home");
    expect((await worn())!.ids).toEqual(['hoodie', 'sweats', 'white2']);
  });

  it('has one undo for all of it, which works once', async () => {
    await say("Hey, I'm wearing the Uniqlo gray sweatpants with the rock t-shirt");
    await say("I'm also wearing the navy hoodie");
    await say("I'm wearing the Arket white t-shirt at home");
    const done = doneIn((await messagesOf(dresser)).at(-1)!);

    expect((await undo(done)).status).toBe(200);
    expect((await worn())!.ids).toEqual(['hoodie', 'rock', 'sweats']);
    expect((await undo(done)).status).toBe(409);
  });

  it('takes good clothes and "to work" to be for outside', async () => {
    await say("I'm wearing the green linen shirt, the chinos and the brown boots to work");

    expect(await worn()).toEqual({ home: false, ids: ['boots', 'chinos', 'greenshirt'] });
  });

  it('takes nothing for home clothes on a trip, unless they say they are at home', async () => {
    await say(HOME_CLOTHES);
    const { store } = dresser.server;
    const trip = aTrip({ place: 'Oslo', from: NOW - HOUR, acts: [], packed: ['white2'] });
    store.change(() => store.put('trip', { ...trip, state: 'away' }));

    await say("I'm wearing the Arket white t-shirt");
    expect(await homeSet()).toEqual(['rock', 'sweats']);
    expect(await worn()).toMatchObject({ home: false, ids: ['white2'] });

    await say("I'm wearing the Arket white t-shirt at home");
    expect(await homeSet()).toContain('white2');
  });
});

describe('Socks and underwear', () => {
  it.each([
    "I'm wearing white socks",
    'my socks are dirty',
    'I bought new boxer briefs',
    'wash the underwear',
    'delete the black socks',
  ])('are said to be not kept here: %s', async sentence => {
    const reply = await say(sentence);

    expect(reply.text).toBe('Socks and underwear are not kept here.');
    expect(reply.done ?? reply.ask ?? reply.cards[0]).toBeUndefined();
    expect((await dresser.state()).drafts).toEqual([]);
  });

  it('are left out when there is something else', async () => {
    const reply = await say(
      "I'm wearing the Uniqlo gray sweatpants, the rock t-shirt and black socks",
    );

    expect(reply.done).toMatchObject({ ids: ['sweats', 'rock'] });
    expect((await dresser.state()).drafts).toEqual([]);
  });
});

describe('Home clothes that are dirty', () => {
  it('make way for a clean piece, and undo takes back both', async () => {
    await say(HOME_CLOTHES);

    const { done } = await say('the rock t-shirt is dirty');
    expect((await garment('rock')).status).toBe('basket');
    expect((await worn())!.ids).not.toContain('rock');
    expect((await worn())!.ids).toHaveLength(2);

    expect((await undo(done!)).status).toBe(200);
    expect((await garment('rock')).status).toBe('ready');
    expect((await worn())!.ids).toEqual(['rock', 'sweats']);
    expect(await homeSet()).toEqual(['rock', 'sweats']);
  });

  it('stay home clothes when another piece joins', async () => {
    await say(HOME_CLOTHES);
    const { store } = dresser.server;
    store.change(() => {
      store.put('item', { ...store.need('item', 'rock'), status: 'basket' });
      const outings = store.kv<Outing[]>('day') ?? [];
      store.setKv(
        'day',
        outings.map(outing => ({ ...outing, did: { ...outing.did, rock: 'basket' } })),
      );
    });

    await say("I'm also wearing the navy hoodie at home");

    expect(await homeSet()).toEqual(['hoodie', 'rock', 'sweats']);
    expect((await worn())!.ids).toContain('hoodie');
    expect((await garment('rock')).status).toBe('basket');
  });

  it('go on again when the last piece of the day is put away, as with the button', async () => {
    await say(HOME_CLOTHES);
    await say("I'm wearing the green linen shirt and the chinos to work");
    expect((await worn())!.home).toBe(false);

    await say('the green linen shirt is dirty');
    expect((await worn())!.home).toBe(false);

    await say('the chinos are dirty');
    expect(await worn()).toEqual({ home: true, ids: ['rock', 'sweats'] });
  });
});

describe('When several garments could be meant', () => {
  it('shows pictures and does nothing yet', async () => {
    const reply = await say('I threw away the white t-shirt');

    expect(reply.text).toBe('Which one?');
    expect(reply.done).toBeUndefined();
    expect(reply.ask!.groups).toEqual([
      { words: 'white t-shirt', ids: expect.arrayContaining(['white1', 'white2']) },
    ]);
    expect(await idsInWardrobe()).toHaveLength(DESCRIBED_CLOTHES.length);
    expect(JSON.stringify(reply.ask)).not.toContain('delete');
  });

  it('takes only one of those shown', async () => {
    const { ask } = await say('I threw away the white t-shirt');

    expect((await pick(ask!, 'jeans')).status).toBe(400);
  });

  it('does it with one tap, once, and with a way back', async () => {
    const { ask } = await say('I threw away the white t-shirt');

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
    const { ask } = await say("I'm wearing the grey sweatpants and the white t-shirt at home");
    expect(ask!.groups.map(group => group.chosen)).toEqual(['sweats', undefined]);
    expect(await worn()).toBeUndefined();

    await pick(ask!, 'white1', 1);

    expect(await worn()).toEqual({ home: true, ids: ['sweats', 'white1'] });
  });

  it('does nothing after "None of these"', async () => {
    const { ask } = await say('delete the white t-shirt');

    await pick(ask!);

    expect(await idsInWardrobe()).toHaveLength(DESCRIBED_CLOTHES.length);
    expect((await pick(ask!, 'white1')).status).toBe(409);
  });

  it('asks as well when there is one that only might be meant', async () => {
    const reply = await say('I threw away the pirate hoodie');

    expect(reply.text).toBe('This one?');
    expect(reply.ask!.groups[0].ids).toEqual(['hoodie']);
    expect(await idsInWardrobe()).toContain('hoodie');
  });

  it('is not certain about a deletion because one was talked about before', async () => {
    await say('the rock t-shirt is dirty');

    const { ask } = await say('I threw away the t-shirt');

    expect(ask!.groups[0].ids[0]).toBe('rock');
    expect(ask!.groups[0].ids.length).toBeGreaterThan(1);
    expect(await idsInWardrobe()).toContain('rock');
  });

  it('knows what "it" is right after a sentence about one garment', async () => {
    await say('the rock t-shirt is dirty');
    await say('I threw away the t-shirt');
    await say('the rock t-shirt is dry');

    expect((await say('I threw it away')).done).toMatchObject({ text: 'Deleted' });
  });
});

describe('Saying something about a garment', () => {
  it('keeps a ruined one for at home', async () => {
    const reply = await say(
      "Oh, I just ruined the green shirt that I had. I'll only be able to wear it at home now.",
    );

    expect(reply.done).toMatchObject({ text: 'Only at home', ids: ['greenshirt'] });
    expect((await garment('greenshirt')).home).toBe(true);
  });

  it('notes how it fits now, in place of how it did', async () => {
    await say('the black jeans are too small');
    expect((await garment('jeans')).tags).toEqual(['too small']);

    await say('the black jeans are snug now');
    expect((await garment('jeans')).tags).toEqual(['snug']);
  });

  it('notes the style as something they said', async () => {
    await say('the chinos are smart casual');

    expect(await garment('chinos')).toMatchObject({
      styles: ['smartcasual'],
      src: { styles: 'you' },
    });
  });

  it('notes that one is lent, and that it is back', async () => {
    await say('I lent the hoodie to Tom');
    expect((await garment('hoodie')).status).toBe('away');

    await say('got the hoodie back');
    expect((await garment('hoodie')).status).toBe('ready');
  });

  it('understands "this" for the garment on the screen, and only there', async () => {
    await say('this is a bit small now', { about: 'chinos' });
    expect((await garment('chinos')).tags).toEqual(['too small']);

    await say('I threw this one away', { about: 'chinos' });
    expect(await idsInWardrobe()).not.toContain('chinos');

    expect((await say('I threw this one away')).text).not.toBe('Deleted.');
  });

  it('looks something new up, and waits for them to check it', async () => {
    const { cards } = await say('I bought a navy linen shirt');

    const { drafts } = await dresser.state();
    expect(drafts).toHaveLength(1);
    expect(cards).toEqual([{ kind: 'draft', id: drafts[0].id }]);
  });
});

describe('Laundry', () => {
  it('goes into the basket, and one load comes out of it', async () => {
    await say('put the black jeans in the laundry');
    await say('the hoodie is dirty');
    expect((await garment('jeans')).status).toBe('basket');

    const { done } = await say('wash the darks');
    expect(done).toMatchObject({ text: 'Washing' });
    expect(new Set(done!.ids)).toEqual(new Set(['jeans', 'hoodie']));
    expect((await garment('hoodie')).status).toBe('washing');

    expect((await say('wash the darks')).text).toBe('');

    await say('the jeans are dry');
    expect((await garment('jeans')).status).toBe('ready');
  });
});

describe('Questions', () => {
  it('are answered in words when nothing fits', async () => {
    expect((await say('I threw away the pink scarf')).text).toBe('Not found: “pink scarf”.');
    expect((await say('What am I wearing?')).text).toBe('Nothing is noted for today.');
  });

  it('about an event are left to the planner', async () => {
    await say('dinner Friday at 8');

    expect((await dresser.state()).plans).toHaveLength(1);
  });

  it('about what goes with a garment are answered with outfits', async () => {
    const { cards } = await say('what goes with the green linen shirt?');

    const [card] = cards;
    expect(card.kind).toBe('looks');
    expect(card.kind === 'looks' && card.looks[0].ids).toContain('greenshirt');
  });

  it('about what goes with one of several are answered after the tap', async () => {
    const { text, ask } = await say('what goes with the white t-shirt?');
    expect(text).toBe('Which one?');

    const picked = await pick(ask!, 'white1');

    expect(JSON.stringify(picked.body.data.parts)).toContain('"kind":"looks"');
  });
});
