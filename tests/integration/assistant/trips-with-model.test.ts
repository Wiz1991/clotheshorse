// Planning trips and events with a model (stand-ins only): every service, what the model is told, and changes to what is there.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { as } from '../../../server/core/user.ts';
import { pack, pieces, slot, upcoming } from '../../../shared/logic.ts';
import {
  type AssistantServices,
  converse,
  startAssistantServices,
} from '../../fixtures/assistant.ts';
import { TRAVEL_CLOTHES } from '../../fixtures/assistant-clothes.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { LISBON, LISBON_IN_WORDS, plansLisbon, WORDS_ABOUT_LISBON } from '../../fixtures/lisbon.ts';

const KEYS = {
  anthropic: { ANTHROPIC_API_KEY: 'fake' },
  openai: { OPENAI_API_KEY: 'fake' },
  gemini: { GEMINI_API_KEY: 'fake' },
  openrouter: { OPENROUTER_API_KEY: 'fake' },
};
type Service = keyof typeof KEYS;

let services: AssistantServices;
let dresser: TestDresser;

beforeAll(async () => {
  services = await startAssistantServices();
});
afterAll(() => services.close());
beforeEach(async () => {
  services.prepare();
  services.script(plansLisbon);
  dresser = await startDresser({ modules: ['planner', 'chat'] });
  const { store } = dresser.server;
  as('owner', () =>
    store.change(() => TRAVEL_CLOTHES.forEach(garment => store.put('item', garment))),
  );
});
afterEach(() => dresser.close());

const useService = (service: Service) => withEnv(KEYS[service]);
const say = (text: string, more?: { about?: string }) => converse(dresser, text, more);
const trips = async () => (await dresser.state()).trips;
const plans = async () => (await dresser.state()).plans;
/** What the tools answered, as the model got it at this step. */
const resultsAt = (step: number): any[] =>
  services.ai.calls[step].results.map(result => result.output);
const undo = (token: string) => dresser.post(`/api/undo/${token}`);

describe('A trip in one sentence', () => {
  /** Several steps with tools, streamed, that end in a finished trip. */
  async function makesTheTrip(service: Service | 'other') {
    const reply = await say(LISBON_IN_WORDS);

    const { calls, seen } = services.ai;
    expect(seen.filter(request => request.startsWith('refused'))).toEqual([]);
    expect(reply.error).toBe('');
    expect(calls.map(call => call.from)).toEqual([service, service, service]);
    expect(calls[2].results.map(result => result.name)).toEqual([
      'weather',
      'wardrobe',
      'save_trip',
    ]);
    const [trip] = await trips();
    expect(trip).toMatchObject({
      place: 'Lisbon',
      lat: 38.72509,
      days: 5,
      acts: ['casual', 'sporty', 'sporty', 'smartcasual', 'casual'],
      how: { bag: 'hand', what: { 1: 'Hiking', 2: 'Hiking', 3: 'Dinner' }, sweat: { 1: 2 } },
    });
    expect(new Date(trip.from).toLocaleDateString('en-GB')).toBe('03/01/2027');
    for (const { outfit } of pack(await dresser.state(), trip).days) {
      expect(slotsOf(outfit!.o)).toEqual(expect.arrayContaining(['top', 'shoes']));
    }
    return { reply, trip };
  }
  const slotsOf = (outfit: Parameters<typeof pieces>[0]) => pieces(outfit).map(slot);

  it.each(Object.keys(KEYS) as Service[])('is planned with %s', async service => {
    useService(service);

    await makesTheTrip(service);
  });

  it('is planned with a server of their own', async () => {
    withEnv({ AI_BASE_URL: services.ai.home, AI_MODEL: 'llama-4' });

    await makesTheTrip('other');
  });

  it.each([...(Object.keys(KEYS) as Service[]), 'other' as const])(
    'shows words, what is being done and the card, and nothing of the tools of %s',
    async service => {
      if (service === 'other') {
        withEnv({ AI_BASE_URL: services.ai.home, AI_MODEL: 'llama-4' });
      } else {
        useService(service);
      }

      const { reply, trip } = await makesTheTrip(service);

      expect(reply.text).toBe(WORDS_ABOUT_LISBON);
      expect(reply.cards.at(-1)).toEqual({ kind: 'trip', id: trip.id });
      expect(reply.steps).toEqual(
        expect.arrayContaining([
          'Checking the weather in Lisbon',
          'Checking the wardrobe',
          'Packing for Lisbon',
        ]),
      );
      expect(new Set(reply.chunks.map(chunk => chunk.type))).toEqual(
        new Set([
          'start',
          'data-step',
          'data-card',
          'text-start',
          'text-delta',
          'text-end',
          'finish',
        ]),
      );
      expect(reply.raw).toContain('[DONE]');
      // the ids are random letters, and those can spell "gpt"
      const withoutIds = reply.raw.replace(/"(?:id|messageId)":"[^"]*"/g, '');
      expect(withoutIds).not.toMatch(
        /anthropic|openai|gemini|openrouter|llama|claude|gpt|merino|save_trip/i,
      );
    },
  );

  it('gets some words even when the model says none', async () => {
    useService('anthropic');
    services.usesThenSays([{ name: 'save_trip', input: LISBON }], '');

    expect((await say('Lisbon')).text).toMatch(/^Done\./);
  });
});

describe('What the model is told', () => {
  beforeEach(async () => {
    useService('anthropic');
    await say('Lisbon');
  });

  it('includes what the rules put right, so that it can say what is true', async () => {
    const told = resultsAt(2)[2];

    const changes = told.changed_by_the_rules.join('\n');
    expect(changes).toMatch(/day 3: merino needs a wash by then, tee\d instead/);
    expect(told.worn_although_not_fresh).toEqual(['hikers on day 3, nothing else is left']);
    expect(told.worn_more_than_once.length).toBeGreaterThan(0);
    expect(told.days).toHaveLength(5);
    expect(told.days[1]).toMatchObject({ what: 'Hiking', sweat: 'a lot' });
    const [trip] = await trips();
    const { stale } = pack(await dresser.state(), trip);
    expect(stale.map(one => one.item.id)).toEqual(['hikers']);
    expect(trip.swaps![2]).not.toContain('merino');
  });

  it('includes the material, whether it is clean and how long it lasts', () => {
    const { pieces: clothes } = resultsAt(1)[1];
    const told = (id: string) => clothes.find((one: { id: string }) => one.id === id);

    expect(told('merino')).toMatchObject({
      material: '100% Merino wool',
      wool: true,
      state: 'ready',
      can_be_worn: 'more than one day, one if sweaty',
    });
    expect(told('jeans').can_be_worn).toBe('several days');
  });
});

describe('Changing what is planned', () => {
  it('goes by the id of the trip and leaves the rest alone', async () => {
    useService('openai');
    await say('Lisbon');
    const [before] = await trips();
    const change = {
      id: before.id,
      place: null,
      country: null,
      from: null,
      to: null,
      leave: null,
      days: [{ day: 5, what: null, style: null, sweat: 'some', pieces: null }],
      wash_days: [3],
      hand_luggage: null,
      leave_at_home: ['boot', 'chinos'],
      temperature: null,
      rain: null,
    };
    services.usesThenSays([{ name: 'save_trip', input: change }], 'Without boots now.');

    await say('no boots', { about: before.id });

    const after = await trips();
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({
      id: before.id,
      from: before.from,
      days: 5,
      acts: before.acts,
      how: { bag: 'hand', wash: [2], not: ['boot', 'chinos'], sweat: { 1: 2, 4: 1 } },
    });
    const packed = pack(await dresser.state(), after[0]).list.map(garment => garment.id);
    expect(packed).not.toContain('boots');
    const last = services.ai.calls.at(-1)!;
    expect(last.text).toContain(before.id);
    expect(last.system).not.toContain('Lisbon');
  });

  it('takes the earlier turns along as words, without what the tools said then', async () => {
    useService('openai');
    await say('Lisbon');
    const [{ id }] = await trips();
    const change = { id, leave_at_home: ['boot'] };
    services.usesThenSays([{ name: 'save_trip', input: change }], 'Without boots now.');

    await say('no boots', { about: id });

    const earlier = JSON.stringify(services.ai.calls.at(-2)!.body.input.slice(1));
    expect(earlier).toContain('Jeans and jumper on most days');
    expect(earlier).not.toContain('function_call');
    expect(earlier).not.toContain('merino');
  });

  it('makes an event with its outfit, and deletes it with a way back', async () => {
    useService('gemini');
    const outfit = ['shirt', 'chinos', 'loafers', 'coat'];
    const event = {
      title: 'Dinner with Anna',
      date: '2026-12-25',
      time: '20:00',
      style: 'smartcasual',
      pieces: outfit,
    };
    services.usesThenSays([{ name: 'save_event', input: event }], 'Shirt and chinos.');

    const made = await say('dinner with Anna Friday at 8');
    const [plan] = await plans();
    expect(plan).toMatchObject({ title: 'Dinner with Anna', occ: 'smartcasual', source: 'you' });
    expect(plan.ids).toEqual(expect.arrayContaining(outfit));
    expect(made.cards).toEqual([{ kind: 'plan', id: plan.id }]);

    services.usesThenSays([{ name: 'delete_trip_or_event', input: { id: plan.id } }], 'Gone.');
    const { done } = await say('delete it');
    expect(await plans()).toEqual([]);
    expect(done).toMatchObject({ title: 'Dinner with Anna' });

    expect((await undo(done!.undo!)).status).toBe(200);
    expect((await plans())[0].id).toBe(plan.id);
  });

  it('moves an event to another hour or another day, and finds another outfit', async () => {
    useService('gemini');
    const save = (input: object) => {
      services.usesThenSays([{ name: 'save_event', input }], 'Done.');
      return say('the dinner');
    };
    await save({ title: 'Dinner', date: '2026-12-26', time: '20:00', style: 'smartcasual' });
    const [{ id }] = await plans();
    const when = async () => new Date((await plans())[0].at).toString();
    const outfit = async () => upcoming(await dresser.state())[0].pick!.ids;

    await save({ id, time: '21:00' });
    expect(await when()).toMatch(/Dec 26 2026 21:00/);
    await save({ id, date: '2026-12-27' });
    expect(await when()).toMatch(/Dec 27 2026 21:00/);

    const before = await outfit();
    await save({ id, another_outfit: true });
    expect(await outfit()).not.toEqual(before);
  });
});
