// Several people on one server and in one database, with all modules. Nobody is signed in at the start, and nothing may lean on the stand-in user that other tests have.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Dresser } from '../../server/core/context.ts';
import { pretend } from '../../server/core/user.ts';
import { withEnv } from './environment.ts';
import { type Client, clientWith, cookieIn } from './requests.ts';
import { OWNER_EMAIL, signIn } from './session.ts';

export interface Person extends Client {
  id: string;
  email: string;
}
export type Household = Awaited<ReturnType<typeof startHousehold>>;

const NOTHING_SET = {
  ALLOWED_EMAILS: undefined,
  TRUST_PROXY: undefined,
  ANTHROPIC_API_KEY: undefined,
  FAL_KEY: undefined,
  GEMINI_API_KEY: undefined,
  FASHN_API_KEY: undefined,
  OPENAI_API_KEY: undefined,
  OPENROUTER_API_KEY: undefined,
  AI_PROVIDER: undefined,
  IMAGE_PROVIDER: undefined,
  DRESSER_MONTHLY_BUDGET_USD: undefined,
  DRESSER_PERSON_BUDGET_USD: undefined,
  DRESSER_SECRET: undefined,
};

/** Starts the app without signing anybody in, which startDresser() always does. Call close() in afterEach. */
export async function startHousehold() {
  pretend();
  const dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  withEnv({
    ...NOTHING_SET,
    WEB_DIR: join(dir, 'none'),
    MODELS_DIR: join(dir, 'none'),
    DRESSER_ALLOW_PRIVATE_FETCH: 'only',
    OPEN_METEO_BASE_URL: 'http://127.0.0.1:9',
    GEOCODE_BASE_URL: 'http://127.0.0.1:9',
  });
  // loaded late, so that mocks and the environment of the test are in place
  const { build } = await import('../../server/app.ts');
  const start = () => build({ db: join(dir, 'dresser.db'), dir, quiet: true });
  let server: Dresser | undefined = await start();

  const running = () => {
    if (!server) {
      throw new Error('The server is not running');
    }
    return server;
  };
  const stop = async () => {
    const stopping = server;
    server = undefined;
    await stopping?.app.close();
  };
  const client = (cookie: string) => clientWith(cookie, running);

  const household = {
    get server() {
      return running();
    },
    /** Somebody without a cookie. */
    stranger: client(''),
    client,
    /** Starts again with the same database, as after a change of the settings. */
    restart: async () => {
      await stop();
      server = await start();
    },
    /** Signs in with an address that is on the list. */
    enter: async (email: string): Promise<Person> => {
      const person = client(await signIn(running(), email));
      const { body } = await person.get('/api/session');
      return { ...person, email, id: body.who };
    },
    enterOwner: () => household.enter(OWNER_EMAIL),
    /** Puts an address on the list and signs in with it. */
    letIn: (email: string): Promise<Person> => {
      const list = [process.env.ALLOWED_EMAILS, email].filter(Boolean).join(', ');
      withEnv({ ALLOWED_EMAILS: list });
      return household.enter(email);
    },
    /** Pairs a new tablet with a person, or adds them to one that is already on a wall. */
    pairTablet: async (person: Client, options: { tablet?: Client; name?: string } = {}) => {
      const { tablet = household.stranger, name } = options;
      const { code } = (await person.post('/api/tablets/code')).body;
      const paired = await tablet.post('/api/tablets/pair', { code, ...(name && { name }) });
      if (paired.status !== 200) {
        throw new Error(`The tablet was not paired: ${paired.status} ${paired.text}`);
      }
      const cookie = paired.cookies.map(cookieIn).find(one => one.startsWith('dresser_wall='));
      return client(cookie ?? tablet.cookie);
    },
    close: async () => {
      await stop();
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    },
  };
  return household;
}
