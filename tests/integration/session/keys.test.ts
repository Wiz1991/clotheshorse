// The keys of the server, which everybody shares and nobody sees.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { as } from '../../../server/core/user.ts';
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

describe('the consent to send photos of a person to a service', () => {
  beforeEach(async () => {
    withEnv({ OPENROUTER_API_KEY: 'x' });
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
    withEnv({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'x' });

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
