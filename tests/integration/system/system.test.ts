// What belongs to the server: keys, trying connections and the budget. Backup and restore are in backup.test.ts.

import { createServer as createHttpServer } from 'node:http';
import { type AddressInfo, createServer as createTcpServer, type Server } from 'node:net';
import fastify from 'fastify';
import { afterEach, beforeEach, describe, expect, it, onTestFinished } from 'vitest';
import { abilities, report } from '../../../server/ai/abilities.ts';
import { ai } from '../../../server/ai/ai.routes.ts';
import { budget, needBudget } from '../../../server/ai/language.ts';
import type { Dresser } from '../../../server/core/context.ts';
import { spend } from '../../../server/core/schema.ts';
import { OWNER } from '../../../server/core/user.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { pairTablet } from '../../fixtures/tablet.ts';

const DAY = 864e5;

const NOTHING_SET = {
  AI_PROVIDER: undefined,
  AI_BASE_URL: undefined,
  AI_API_KEY: undefined,
  AI_MODEL: undefined,
  IMAGE_PROVIDER: undefined,
  IMAGE_MODEL: undefined,
  IMAGE_BASE_URL: undefined,
  IMAGE_API_KEY: undefined,
  ANTHROPIC_BASE_URL: undefined,
  ANTHROPIC_API_KEY: undefined,
  OPENAI_BASE_URL: undefined,
  OPENAI_API_KEY: undefined,
  OPENROUTER_BASE_URL: undefined,
  OPENROUTER_API_KEY: undefined,
  GEMINI_BASE_URL: undefined,
  GEMINI_API_KEY: undefined,
  FAL_BASE_URL: undefined,
  FAL_KEY: undefined,
  FASHN_BASE_URL: undefined,
  FASHN_API_KEY: undefined,
  OPEN_METEO_BASE_URL: undefined,
  DRESSER_MONTHLY_BUDGET_USD: undefined,
  DRESSER_PASSWORD: undefined,
  DRESSER_ALLOW_PRIVATE_FETCH: undefined,
};

let dresser: TestDresser;
beforeEach(async () => {
  withEnv(NOTHING_SET);
  dresser = await startDresser({ modules: ['ai', 'system'] });
});
afterEach(() => dresser.close());

const testConnection = async (id: string) =>
  (await dresser.post(`/api/integrations/${id}/test`)).body.data as {
    state: string;
    detail: string;
  };

describe('keys for AI belong to the deployment', () => {
  it.each([[{ anthropic: 'sk-ant-very-secret-123' }], [{ openai: null }]])(
    'none go in: %j',
    async keys => {
      expect((await dresser.call('PUT', '/api/secrets', keys)).status).toBe(404);
    },
  );

  it.each(['/api/usage', '/api/images/models'])('%s does not exist any more', async url => {
    expect((await dresser.get(url)).status).toBe(404);
  });

  it.each(['claude', 'ai', 'images'])('%s is not a connection to try', async id => {
    expect((await dresser.post(`/api/integrations/${id}/test`)).status).toBe(400);
  });

  it('none come out, only what can be done with them', async () => {
    withEnv({ OPENAI_API_KEY: 'sk-from-the-server' });

    const secrets = (await dresser.get('/api/secrets')).body;
    const state = await dresser.state();

    expect(JSON.stringify([secrets, state])).not.toMatch(/sk-from|openai|anthropic|gemini|fashn/i);
    expect(state.can).toEqual({
      read: true,
      search: true,
      pictures: true,
      tryon: true,
      hear: true,
    });
  });

  it('those of earlier versions are dropped at the start, and nothing else', async () => {
    const { store, secrets } = dresser.server;
    store.change(() => {
      store.setKv('secret:anthropic', 'x');
      store.setKv('secret:gemini', 'x');
      secrets.set('mail', '{"user":"sam"}');
      store.setKv('settings', {
        name: 'Sam',
        models: { read: 'claude-sonnet-5-6' },
        prices: { x: 1 },
      });
      store.put('integration', { id: 'claude' as 'mail', state: 'on' });
      store.put('integration', { id: 'mail', state: 'on' });
    });

    await ai({ ...dresser.server, app: fastify() } as Dresser);

    expect(store.kv('secret:anthropic')).toBeNull();
    expect(store.kv('secret:gemini')).toBeNull();
    expect(store.kv('settings')).toEqual({ name: 'Sam' });
    expect(store.all('integration').map(({ id }) => id)).toEqual(['mail']);
    expect(secrets.json('mail')).toEqual({ user: 'sam' });
  });
});

describe('the question before a photo is sent', () => {
  const whereItGoes = async () => (await dresser.get('/api/ai/where')).body.data;

  it('names nothing when there is no service', async () => {
    expect(await whereItGoes()).toEqual({});
  });

  it('names the service', async () => {
    withEnv({ ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'k', IMAGE_PROVIDER: 'openai' });

    expect(await whereItGoes()).toEqual({ read: 'Anthropic', tryon: 'OpenAI' });
  });

  it('says when it is a server of its own, which cannot search', async () => {
    withEnv({
      ANTHROPIC_API_KEY: 'k',
      OPENAI_API_KEY: 'k',
      IMAGE_PROVIDER: 'openai',
      AI_PROVIDER: 'other',
      AI_BASE_URL: 'http://192.168.1.5:11434',
      AI_MODEL: 'llama-4',
    });

    expect((await whereItGoes()).read).toBe('a server of its own');
    expect((await dresser.state()).can).toMatchObject({ read: true, search: false });
  });

  it('names the address of a server elsewhere', async () => {
    withEnv({
      AI_PROVIDER: 'other',
      AI_BASE_URL: 'https://models.example.com/v1',
      AI_MODEL: 'llama-4',
    });

    expect((await whereItGoes()).read).toBe('models.example.com');
  });
});

describe('what is said at the start about the setup', () => {
  const warningsFor = (variables: Record<string, string>) => {
    withEnv({ ...NOTHING_SET, ...variables });
    const warnings: string[] = [];
    report({ info: () => {}, warn: (text: string) => warnings.push(text) });
    return warnings.join(' ');
  };

  it('is nothing when nothing is set', () => {
    expect(warningsFor({})).toBe('');
  });

  it('is that a key is missing, and that part stays off', () => {
    expect(warningsFor({ AI_PROVIDER: 'openai', ANTHROPIC_API_KEY: 'k' })).toBe(
      'AI_PROVIDER is openai, but OPENAI_API_KEY is empty. That part stays off.',
    );
    expect(abilities()).toMatchObject({ read: false });
  });

  it.each([
    [
      'the provider is unknown',
      { AI_PROVIDER: 'chatty' },
      /"chatty", which is unknown\. Use one of: anthropic, openai/,
    ],
    ['the provider cannot do it', { AI_PROVIDER: 'fal', FAL_KEY: 'k' }, /cannot do this/],
    ['an address is missing', { IMAGE_PROVIDER: 'other' }, /IMAGE_BASE_URL is empty/],
    ['a model is missing', { AI_BASE_URL: 'http://ollama:11434' }, /AI_MODEL is empty/],
    ['a model is not used', { AI_MODEL: 'gpt-6-luna', OPENAI_API_KEY: 'k' }, /AI_MODEL is ignored/],
  ] as [string, Record<string, string>, RegExp][])('is that %s', (_what, variables, warning) => {
    expect(warningsFor(variables)).toMatch(warning);
  });

  it('is nothing when everything fits, also with spaces and capitals', () => {
    const warnings = warningsFor({
      AI_PROVIDER: ' OpenAI ',
      AI_MODEL: 'gpt-6-luna',
      OPENAI_API_KEY: 'k',
      IMAGE_PROVIDER: 'openai',
    });

    expect(warnings).toBe('');
    expect(abilities()).toEqual({
      read: true,
      search: true,
      pictures: true,
      tryon: true,
      hear: true,
    });
  });
});

describe('trying a connection', () => {
  /** Listens until the end of the test. Gives the port. */
  const listen = async (server: Server) => {
    await new Promise<void>(ready => server.listen(0, '127.0.0.1', ready));
    onTestFinished(() => {
      server.close();
    });
    return (server.address() as AddressInfo).port;
  };

  it('says how warm it is where somebody lives', async () => {
    const weather = createHttpServer((request, response) => {
      const isForecast = request.url!.startsWith('/v1/forecast');
      response
        .writeHead(isForecast ? 200 : 404, { 'content-type': 'application/json' })
        .end(JSON.stringify(isForecast ? { current: { temperature_2m: 7.4 } } : {}));
    });
    withEnv({ OPEN_METEO_BASE_URL: `http://127.0.0.1:${await listen(weather)}` });

    expect((await testConnection('weather')).state, 'before there is a place').toBe('off');

    await dresser.patch('/api/settings', { place: { name: 'Leeds', lat: 53.8, lon: -1.55 } });
    expect((await testConnection('weather')).detail).toBe('7° in Leeds now.');
  });

  describe('to ntfy', () => {
    let address: string;
    let posted: string;
    beforeEach(async () => {
      posted = '';
      const ntfy = createHttpServer(async (request, response) => {
        for await (const chunk of request) {
          posted += chunk;
        }
        response
          .writeHead(request.url === '/locked' ? 403 : 200, { 'content-type': 'application/json' })
          .end('{}');
      });
      address = `http://127.0.0.1:${await listen(ntfy)}`;
    });

    it('sends a test alert', async () => {
      await dresser.patch('/api/settings', { ntfy: `${address}/topic` });

      expect((await testConnection('ntfy')).state).toBe('on');
      expect(posted).toContain('wardrobe');
    });

    it('says when the topic needs a sign-in', async () => {
      await dresser.patch('/api/settings', { ntfy: `${address}/locked` });

      expect((await testConnection('ntfy')).detail).toContain('sign-in');
    });
  });

  /** A mail server that refuses every password. */
  const refusingMailServer = () =>
    createTcpServer(socket => {
      const answerTo = (line: string) => {
        const [tag] = line.split(' ');
        if (/CAPABILITY/i.test(line)) {
          return `* CAPABILITY IMAP4rev1 AUTH=PLAIN SASL-IR\r\n${tag} OK\r\n`;
        }
        if (/LOGOUT/i.test(line)) {
          return `* BYE\r\n${tag} OK\r\n`;
        }
        return `${tag} NO [AUTHENTICATIONFAILED] no\r\n`;
      };
      socket.on('error', () => {});
      socket.write('* OK [CAPABILITY IMAP4rev1 AUTH=PLAIN SASL-IR] hi\r\n');
      socket.on('data', data => {
        for (const line of String(data).split('\r\n').filter(Boolean)) {
          socket.write(answerTo(line));
        }
      });
    });

  it('says when a mailbox refuses the password, and never shows the password', async () => {
    // without encryption a mail server is only talked to in tests
    withEnv({ DRESSER_ALLOW_PRIVATE_FETCH: '1' });
    const login = {
      host: '127.0.0.1',
      port: await listen(refusingMailServer()),
      user: 'sam@example.com',
      pass: 'nope-nope',
      tls: false,
    };
    dresser.server.secrets.set('mail', JSON.stringify(login));

    const result = await testConnection('mail');

    expect(result.state).toBe('error');
    expect(result.detail).toContain('did not accept');
    const secrets = (await dresser.get('/api/secrets')).body;
    expect(JSON.stringify(secrets)).not.toContain('nope-nope');
  });

  it('is refused for a name that is not a connection', async () => {
    expect((await dresser.post('/api/integrations/nothing/test')).status).toBe(400);
  });
});

describe('the monthly limit', () => {
  beforeEach(() => {
    const { store } = dresser.server;
    store.spend('label', 0.5);
    store.spend('flatlay', 1);
    store.db
      .insert(spend)
      .values({ userId: OWNER, at: Date.now() - 40 * DAY, what: 'mail', usd: 9 })
      .run();
  });

  it('counts what was spent this month', () => {
    expect(budget(dresser.server).spent).toBeCloseTo(1.5);
    expect(() => needBudget(dresser.server)).not.toThrow();
  });

  it('stops paid calls, in words without money', () => {
    withEnv({ DRESSER_MONTHLY_BUDGET_USD: '1.5' });

    expect(() => needBudget(dresser.server)).toThrow('Not available until the 1st.');
  });
});

describe('only the owner', () => {
  it.each([
    ['GET', '/api/export'],
    ['GET', '/api/secrets'],
    ['POST', '/api/restore'],
    ['GET', '/api/system'],
    ['POST', '/api/integrations/mail/test'],
  ] as const)('may call %s %s', async (method, url) => {
    const { cookie } = await pairTablet(dresser);

    const asTablet = await dresser.call(method, url, undefined, { cookie });
    const asStranger = await dresser.call(method, url, undefined, { cookie: '' });

    expect(asTablet.status).toBe(403);
    expect(asStranger.status).toBe(401);
  });
});
