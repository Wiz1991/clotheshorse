// Talking about trips and events without any model.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { as } from '../../../server/core/user.ts';
import { pack, pieces, slot, upcoming } from '../../../shared/logic.ts';
import type { Trip } from '../../../shared/types.ts';
import {
  type AssistantServices,
  converse,
  startAssistantServices,
} from '../../fixtures/assistant.ts';
import { TRAVEL_CLOTHES } from '../../fixtures/assistant-clothes.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { LISBON_IN_WORDS } from '../../fixtures/lisbon.ts';

let services: AssistantServices;
let dresser: TestDresser;

beforeAll(async () => {
  services = await startAssistantServices();
});
afterAll(() => services.close());
beforeEach(async () => {
  services.prepare();
  dresser = await startDresser({ modules: ['planner', 'chat'] });
  const { store } = dresser.server;
  as('owner', () =>
    store.change(() => TRAVEL_CLOTHES.forEach(garment => store.put('item', garment))),
  );
});
afterEach(() => dresser.close());

const say = (text: string, more?: { about?: string }) => converse(dresser, text, more);
const trips = async () => (await dresser.state()).trips;
const plans = async () => (await dresser.state()).plans;
const firstTrip = async () => (await trips())[0];
const tripTo = async (place: string) => (await trips()).find(trip => trip.place === place);
const weekday = (trip: Trip, day: number) => {
  const date = new Date(trip.from);
  date.setDate(date.getDate() + day);
  return date.toLocaleDateString('en-GB', { weekday: 'short' });
};

describe('A new trip', () => {
  it('is finished after one sentence', async () => {
    const reply = await say(LISBON_IN_WORDS);

    const trip = await firstTrip();
    expect(services.ai.calls).toHaveLength(0);
    expect(trip).toMatchObject({
      place: 'Lisbon',
      days: 5,
      acts: ['casual', 'sporty', 'sporty', 'smartcasual', 'casual'],
      how: { bag: 'hand' },
    });
    expect(trip.temp).toBeDefined();
    expect(trip.how!.sky!.days).toHaveLength(5);
    expect(pack(await dresser.state(), trip).stale).toEqual([]);
    expect(reply.text).toBe(
      `Hiking ${weekday(trip, 1)} and ${weekday(trip, 2)} and dinner ${weekday(trip, 3)}.`,
    );
    expect(reply.steps).toContain('Checking the weather in Lisbon');
    expect(reply.cards).toEqual([{ kind: 'trip', id: trip.id }]);
  });

  it('is made without the weather when that is not to be had, and says so', async () => {
    services.sky.down = true;

    const reply = await say('Lisbon, 3 to 7 January');

    expect(await firstTrip()).toMatchObject({ place: 'Lisbon', days: 5 });
    expect(reply.text).toContain('No weather for it yet.');
  });
});

describe('When something is missing, one short question', () => {
  it('asks when an event is', async () => {
    expect((await say('Something nice')).text).toBe('When?');

    await say('tomorrow');

    expect((await plans())[0]).toMatchObject({ title: 'Something nice', occ: 'casual' });
  });

  it('asks when a trip is, and names what was not understood', async () => {
    const reply = await say('Weekend trip to Oslo with my parents');
    expect(reply.text).toBe('Not understood: “with my parents”. When?');
    expect(await trips()).toEqual([]);

    await say('from Friday 8 January');

    expect(await firstTrip()).toMatchObject({ place: 'Oslo', days: 2 });
  });

  it('asks where a trip goes', async () => {
    expect((await say('a trip for 3 days from 20 January')).text).toBe('Where?');

    expect((await say('Berlin')).error).toBe('');

    expect(await tripTo('Berlin')).toMatchObject({ days: 3 });
  });

  it('asks how long a trip is', async () => {
    expect((await say('trip to London on Monday')).text).toBe('Until when?');

    await say('Wednesday');

    expect(await tripTo('London')).toMatchObject({ days: 3 });
  });

  it('puts each answer to its own question, one after the other', async () => {
    const sentences = [
      'Something nice',
      'tomorrow',
      'Weekend trip to Oslo with my parents',
      'from Friday 8 January',
      'a trip for 3 days from 20 January',
      'Berlin',
      'trip to London on Monday',
      'Wednesday',
    ];

    for (const sentence of sentences) {
      await say(sentence);
    }

    expect((await plans())[0]).toMatchObject({ title: 'Something nice', occ: 'casual' });
    expect(await tripTo('Oslo')).toMatchObject({ days: 2 });
    expect(await tripTo('Berlin')).toMatchObject({ days: 3 });
    expect(await tripTo('London')).toMatchObject({ days: 3 });
  });
});

describe('The trip that was just made', () => {
  let id: string;

  beforeEach(async () => {
    await say('Lisbon from the 3rd to the 7th, two days of hiking');
    id = (await firstTrip()).id;
  });

  it('is what the next sentences are about', async () => {
    expect((await say('no boots')).text).toMatch(/^Without boots\./);
    expect((await say("I'll sweat a lot on day 2")).cards).toEqual([{ kind: 'trip', id }]);
    expect((await say('can wash on day 3')).text).toContain('Washing on');
    expect((await say('hand luggage only')).text).toContain('Hand luggage');

    expect((await firstTrip()).how).toMatchObject({
      not: ['boot'],
      sweat: { 1: 2 },
      wash: [2],
      bag: 'hand',
    });
    expect(await trips()).toHaveLength(1);
  });

  it('gets longer, shorter, and a dinner', async () => {
    await say('one day longer');
    expect((await firstTrip()).days).toBe(6);

    await say('until the 6th');
    expect((await firstTrip()).days).toBe(4);

    await say('dinner on day 3');
    expect((await firstTrip()).acts[2]).toBe('smartcasual');
    expect(await trips()).toHaveLength(1);
  });

  it('is left alone by what is not understood', async () => {
    expect((await say('without the tuba')).text).toContain('Not understood: “tuba”.');
    expect((await say('I hate the blue shirt')).text).toBe(
      'Not understood: “I hate the blue shirt”.',
    );
    expect(await trips()).toHaveLength(1);
  });

  it('is left alone by something else entirely', async () => {
    await say('until the 6th');

    await say('dinner Friday at 8');
    expect(await plans()).toHaveLength(1);
    expect((await firstTrip()).days).toBe(4);

    expect((await say('What should I wear tomorrow?')).text).toMatch(/^Not understood\. Try/);
    expect((await firstTrip()).days).toBe(4);
  });

  it('is deleted when it is on the screen and they say so', async () => {
    await say('dinner Friday at 8');

    await say('delete it', { about: id });

    expect(await trips()).toEqual([]);
  });
});

describe('An event', () => {
  /** The outfit that is picked for the only event. */
  const outfit = async () => upcoming(await dresser.state())[0].pick!;

  it('is planned from one sentence', async () => {
    const reply = await say('Dinner with Anna on Saturday at 8pm');

    expect((await plans())[0]).toMatchObject({ title: 'Dinner with Anna', occ: 'smartcasual' });
    expect(reply.text).toBe('Planned.');
  });

  it('is moved to another time and another day', async () => {
    await say('Dinner with Anna on Saturday at 8pm');

    await say('at 9 instead');
    expect(new Date((await plans())[0].at).toString()).toMatch(/Sat Dec 26 2026 21:00/);

    await say('on Sunday');
    expect(new Date((await plans())[0].at).toString()).toMatch(/Sun Dec 27 2026 21:00/);
  });

  it('gets another outfit, and other shoes', async () => {
    await say('Dinner with Anna on Saturday at 8pm');
    await say('on Sunday');
    const before = await outfit();

    await say('another outfit');
    const after = await outfit();
    expect(await plans()).toHaveLength(1);
    expect(after.ids).not.toEqual(before.ids);

    const shoes = pieces(after.o).find(garment => slot(garment) === 'shoes')!;
    await say(`no ${shoes.name}`);
    expect((await outfit()).ids).not.toContain(shoes.id);
  });
});

it('A change to nothing in particular is answered with a question', async () => {
  const reply = await say('no boots');

  expect(reply.text).toBe('For which trip or event? Open it in the list first.');
});
