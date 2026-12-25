// The keys and the monthly limit of the server, which everybody shares and nobody sees.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ask, budget, hold, needBudget } from '../../../server/ai/language.ts';
import { afford } from '../../../server/ai/picture-models.ts';
import { as } from '../../../server/core/user.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { type Household, type Person, startHousehold } from '../../fixtures/household.ts';

let household: Household;
let ann: Person;
let ben: Person;

beforeEach(async () => {
  household = await startHousehold();
  ann = await household.enterOwner();
  ben = await household.letIn('ben@example.com');
});
afterEach(() => household.close());

describe('the AI keys of the server', () => {
  const KEY_OR_SERVICE =
    /anthropic|claude|openai|gpt|gemini|google\/|openrouter|fashn|\bfal\b|sk-ant|-from-the-server/i;

  beforeEach(async () => {
    withEnv({
      ANTHROPIC_API_KEY: 'sk-ant-from-the-server',
      GEMINI_API_KEY: 'gem-from-the-server',
    });
    await household.restart();
    const mailbox = { host: 'x', user: 'ann@example.com', pass: 'annsecret' };
    as(ann.id, () => household.server.secrets.set('mail', JSON.stringify(mailbox)));
  });

  it.each(['/api/state', '/api/secrets', '/api/system'])(
    'are not in %s, nor are names of services and passwords',
    async url => {
      for (const person of [ann, ben]) {
        const { text } = await person.get(url);

        expect(text, person.email).not.toMatch(KEY_OR_SERVICE);
        expect(text, person.email).not.toContain('annsecret');
      }
    },
  );

  it.each([{ anthropic: 'sk-ant-mine' }, { openai: 'x' }, { fal: 'x' }, { gemini: null }])(
    'cannot be entered or changed in the app: %j',
    async key => {
      for (const person of [ann, ben]) {
        const { status } = await person.request('PUT', '/api/secrets', key);

        expect(status, person.email).toBeGreaterThanOrEqual(400);
      }
    },
  );

  it('come with models that nobody sees or chooses', async () => {
    for (const person of [ann, ben]) {
      const saved = await person.patch('/api/settings', { models: { flat: 'x' } });

      expect(saved.text).not.toContain('models');
      expect((await person.state()).settings).not.toHaveProperty('models');
      expect((await person.get('/api/usage')).status).toBe(404);
      expect((await person.get('/api/images/models')).status).toBe(404);
    }
  });

  it('are shared, but what belongs to one person is never lent to another', async () => {
    const pushKeyOf = async (person: Person) => (await person.get('/api/push/key')).body.key;

    for (const name of ['mail', 'calendar', 'ntfy', 'vapid'] as const) {
      const secret = as(ben.id, () => household.server.secrets.get(name));
      expect(secret, name).toBeNull();
    }
    expect(await pushKeyOf(ann)).not.toBe(await pushKeyOf(ben));
  });
});

describe('one monthly limit for everybody together', () => {
  beforeEach(() => {
    withEnv({
      DRESSER_MONTHLY_BUDGET_USD: '10',
      DRESSER_PERSON_BUDGET_USD: '10',
      ANTHROPIC_API_KEY: 'fake',
    });
    as(ann.id, () => household.server.store.spend('label', 4));
    as(ben.id, () => household.server.store.spend('label', 5));
  });

  it('adds up what each of them has spent', () => {
    expect(as(ann.id, () => budget(household.server))).toMatchObject({
      spent: 9,
      left: 1,
      reached: false,
    });
  });

  it('counts what is held for one person against everybody, until it is let go', () => {
    const { server } = household;

    const letGo = as(ben.id, () => hold(server, 1));

    for (const person of [ann, ben]) {
      expect(() => as(person.id, () => needBudget(server))).toThrow(/until the 1st/);
    }
    letGo();
    letGo();
    expect(() => as(ann.id, () => needBudget(server))).not.toThrow();
  });

  it('lets nobody but the owner use more than their share, half of it when nothing is said', () => {
    const { server } = household;
    withEnv({ DRESSER_MONTHLY_BUDGET_USD: '100', DRESSER_PERSON_BUDGET_USD: undefined });
    const spentByBen = as(ben.id, () => server.store.spent(0));
    const leftFor = (person: Person) => as(person.id, () => budget(server).left);

    expect(leftFor(ben)).toBe(50 - spentByBen);
    expect(leftFor(ann)).toBe(91);

    withEnv({ DRESSER_PERSON_BUDGET_USD: String(spentByBen) });
    expect(() => as(ben.id, () => needBudget(server))).toThrow(/until the 1st/);
    expect(() => as(ann.id, () => needBudget(server))).not.toThrow();
  });

  it('writes down the cost of a question for whoever asked it', async () => {
    const { server } = household;
    const ai = await startFakeAI({ t: { ok: true } });
    try {
      withEnv({ ANTHROPIC_BASE_URL: ai.url });
      const before = server.people.spent(0);

      const question = { what: 't', text: 'x', schema: z.object({ ok: z.boolean() }) };
      await as(ben.id, () => ask(server, question));

      expect(server.people.spent(0)).toBeGreaterThan(before);
      expect(as(ann.id, () => server.store.spent(0))).toBe(4);
    } finally {
      await ai.close();
    }
  });

  it('says when it goes on, not what it costs', () => {
    as(ann.id, () => household.server.store.spend('label', 1));

    const message = messageOf(() => as(ann.id, () => needBudget(household.server)));

    expect(message).toMatch(/until the 1st/);
    expect(message).not.toMatch(/\$|10|limit/);
  });
});

describe('orders running side by side', () => {
  let ai: FakeAI;
  beforeEach(async () => {
    ai = await startFakeAI();
    withEnv({
      ANTHROPIC_BASE_URL: ai.url,
      ANTHROPIC_API_KEY: 'fake',
      DRESSER_MONTHLY_BUDGET_USD: '0.05',
    });
  });
  afterEach(() => ai.close());

  it('cannot pass the monthly limit together with questions', async () => {
    const { server } = household;
    ai.answers.t = async () => {
      await new Promise(done => setTimeout(done, 150));
      return { ok: true };
    };
    const question = {
      what: 't',
      text: 'x'.repeat(9000),
      schema: z.object({ ok: z.boolean() }),
    };

    const results = await as(ann.id, () =>
      Promise.allSettled(Array.from({ length: 12 }, () => ask(server, question))),
    );

    const refused = results.filter(result => result.status === 'rejected');
    expect(ai.calls.length).toBeLessThan(12);
    expect(refused.length).toBe(12 - ai.calls.length);
    expect(refused.every(result => result.reason.code === 'budget')).toBe(true);
    const { left, spent } = as(ann.id, () => budget(server));
    expect(left).toBeCloseTo(0.05 - spent, 6);
  });

  it('cannot pass it with pictures either, and what was let go can be used again', async () => {
    const { server } = household;
    withEnv({ DRESSER_MONTHLY_BUDGET_USD: String(server.people.spent(0) + 1) });
    const affordPicture = () => as(ann.id, () => afford(server, 0.6, true));

    const letGo = await affordPicture();

    await expect(affordPicture()).rejects.toMatchObject({ code: 'budget' });
    letGo();
    letGo();
    const letGoAgain = await affordPicture();
    letGoAgain();
  });
});

describe('the consent to send photos of a person to a service', () => {
  beforeEach(async () => {
    withEnv({ FAL_KEY: 'x' });
    await household.restart();
    expect((await ann.get('/api/ai/where')).body.data.tryon).toBeTruthy();
    await ann.patch('/api/settings', { adultConfirmed: true });
  });

  it('stays for the same service', async () => {
    await household.restart();

    expect((await ann.state()).settings.adultConfirmed).toBe(true);
  });

  it('is asked for again with another service', async () => {
    await household.restart();
    withEnv({ FAL_KEY: undefined, OPENAI_API_KEY: 'x' });

    await household.restart();

    expect((await ann.state()).settings.adultConfirmed).toBe(false);
  });
});

function messageOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}
