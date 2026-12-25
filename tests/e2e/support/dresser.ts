// One Dresser container per test, started from the built image exactly as compose.yaml runs it, plus a small client for its API.
import type { Changed, Item, State } from '../../../shared/types.ts';
import { docker, IMAGE, LABEL, NAME_PREFIX, run } from './docker.ts';
import { fakes, fromContainer } from './fakes.ts';
import { pause, testZone } from './time.ts';

export const OWNER = 'ann@example.com';

const STOP_SECONDS = '15';
const PORT_TRIES = 6;
/** A minute, for a computer that is busy with something else. */
const START_TRIES = 1200;

export interface DresserOptions {
  env?: Record<string, string>;
  /** start with the stand-ins and their keys (true), or as someone without any key (false) */
  keys?: boolean;
  /** more for docker run, such as a memory limit */
  args?: string[];
}

export class Dresser {
  name = `${NAME_PREFIX}${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  port = 0;
  cookie = '';
  options: DresserOptions;

  constructor(options: DresserOptions = {}) {
    this.options = options;
  }

  get url() {
    return `http://localhost:${this.port}`;
  }

  /* ---------- the container ---------- */

  async start(image = IMAGE) {
    for (let attempt = 1; ; attempt++) {
      this.port ||= 18100 + Math.floor(Math.random() * 1800);
      try {
        await this.runContainer(image);
        break;
      } catch (error) {
        await docker('rm', '-f', this.name).catch(() => '');
        const portIsTaken = /port is already allocated|address already in use/.test(String(error));
        if (attempt >= PORT_TRIES || !portIsTaken) {
          throw error;
        }
        this.port = 0;
      }
    }
    await this.waitUntilReady();
    return this;
  }

  private runContainer(image: string) {
    const variables = Object.entries(this.environment()).flatMap(([name, value]) => [
      '-e',
      `${name}=${value}`,
    ]);
    return docker(
      'run',
      '-d',
      ...['--name', this.name],
      ...['--label', LABEL],
      ...['-p', `127.0.0.1:${this.port}:8080`],
      ...['-v', `${this.name}:/data`],
      ...['--add-host', 'host.docker.internal:host-gateway'],
      '--init',
      '--read-only',
      ...['--tmpfs', '/tmp:size=256m,mode=1777'],
      ...['--cap-drop', 'ALL'],
      ...['--security-opt', 'no-new-privileges:true'],
      ...(this.options.args ?? []),
      ...variables,
      image,
    );
  }

  private environment() {
    const env: Record<string, string> = {
      TZ: testZone(),
      OWNER_EMAIL: OWNER,
      DRESSER_ALLOW_PRIVATE_FETCH: '1',
      // nobody there, until setup.ts says where the stand-in is
      RATES_URL: 'http://127.0.0.1:9/',
    };
    // Addresses always point at the fakes, so no test can reach a real service; the keys decide what is switched on.
    for (const [name, value] of Object.entries(fakes().env)) {
      const isAddress = /_URL$|_HOST$|_PORT$/.test(name);
      if (isAddress) {
        env[name] = fromContainer(value);
      } else if (this.options.keys) {
        env[name] = name === 'S3_ENDPOINT' ? fromContainer(value) : value;
      }
    }
    if (env.S3_BUCKET) {
      // all of them share one stand-in for the bucket
      env.S3_PREFIX = this.name;
    }
    return { ...env, ...this.options.env };
  }

  async waitUntilReady() {
    for (let attempt = 1; attempt <= START_TRIES; attempt++) {
      try {
        const health = await fetch(`${this.url}/healthz`);
        if (health.ok) {
          return;
        }
      } catch {
        // not yet
      }
      if (attempt % 40 === 0 && !(await this.isRunning())) {
        break;
      }
      await pause(50);
    }
    throw new Error(`Komoda did not start:\n${await this.logs()}`);
  }

  private async isRunning() {
    return (await docker('inspect', '-f', '{{.State.Running}}', this.name)) === 'true';
  }

  async logs() {
    try {
      const { stdout, stderr } = await run('docker', ['logs', this.name]);
      return stdout + stderr;
    } catch (error) {
      return String(error);
    }
  }

  /** What whoever runs the server puts into its data folder by hand. */
  async putFile(name: string, text: string) {
    const script = `require('node:fs').writeFileSync(${JSON.stringify(`/data/${name}`)}, ${JSON.stringify(text)})`;
    await docker('exec', this.name, 'node', '-e', script);
  }

  async restart() {
    await docker('restart', '-t', STOP_SECONDS, this.name);
    await this.waitUntilReady();
  }

  /** What an update does: the old container goes, a new one takes over the same volume. */
  async replace(image = IMAGE) {
    await this.stop();
    await docker('rm', this.name);
    await this.start(image);
  }

  async stop() {
    await docker('stop', '-t', STOP_SECONDS, this.name);
  }

  async remove() {
    await docker('rm', '-f', this.name).catch(() => '');
    await docker('volume', 'rm', '-f', this.name).catch(() => '');
  }

  /** Runs a small script with Node inside the container. */
  private runInside(script: string) {
    return docker('exec', this.name, 'node', '-e', script);
  }

  /** Dresser sends a mail password without TLS to nobody but its own machine, so make a mailbox on this one appear there: a passage inside the container. */
  async openPassageTo(port: string) {
    const passage = `
      const net = require('net');
      net.createServer(inside => {
        const outside = net.connect(${port}, 'host.docker.internal');
        inside.pipe(outside).pipe(inside);
        inside.on('error', () => outside.destroy());
        outside.on('error', () => inside.destroy());
      }).listen(${port}, '127.0.0.1')`;
    const knock = `
      require('net').connect(${port}, '127.0.0.1')
        .on('connect', () => process.exit(0))
        .on('error', () => process.exit(1))`;

    await docker('exec', '-d', this.name, 'node', '-e', passage);
    for (let attempt = 0; attempt < 60; attempt++) {
      const isOpen = await this.runInside(knock).then(
        () => true,
        () => false,
      );
      if (isOpen) {
        return;
      }
      await pause(250);
    }
    throw new Error(`The passage to port ${port} did not open`);
  }

  /* ---------- signing in ---------- */

  /** The link that opens Dresser for one address, as somebody at the server would print it. */
  async signInLink(email = OWNER) {
    const output = await docker('exec', this.name, 'node', 'server/sign-in.ts', email);
    const link = /http\S+/.exec(output)![0];
    const path = link.slice(new URL(link).origin.length);
    return this.url + path;
  }

  /** Signs an address in and gives back its cookie. */
  async signIn(email = OWNER) {
    const answer = await fetch(await this.signInLink(email), { redirect: 'manual' });
    const cookie = answer.headers
      .getSetCookie()
      .find(header => header.startsWith('dresser.session_token='));
    if (!cookie) {
      const location = answer.headers.get('location');
      throw new Error(`${email} was not signed in: ${answer.status} ${location}`);
    }
    return withoutAttributes(cookie);
  }

  /** From here on the calls below are made as the owner. */
  async signInAsOwner() {
    this.cookie = await this.signIn();
  }

  /* ---------- the API ---------- */

  /** One API call as the owner. Throws the sentence the person would see. */
  async call<T = any>(
    method: string,
    path: string,
    body?: unknown,
    cookie = this.cookie,
  ): Promise<T> {
    const isForm = body instanceof FormData;
    const isJson = body !== undefined && !isForm;
    const answer = await fetch(this.url + path, {
      method,
      headers: {
        'x-dresser': '1',
        cookie,
        ...(isJson && { 'content-type': 'application/json' }),
      },
      body: isJson ? JSON.stringify(body) : (body as FormData | undefined),
    });

    const newCookie = answer.headers.getSetCookie().find(header => /^dresser[._]/.test(header));
    if (newCookie && !cookie) {
      this.cookie = withoutAttributes(newCookie);
    }

    const hasJson = answer.headers.get('content-type')?.includes('json');
    const content: any = hasJson ? await answer.json() : null;
    if (!answer.ok) {
      const error = new Error(`${method} ${path}: ${answer.status} ${content?.error ?? ''}`);
      throw Object.assign(error, { status: answer.status, code: content?.code });
    }
    return content;
  }

  /** A call that answers with what it changed. */
  change(method: string, path: string, body?: unknown) {
    return this.call<Changed<any>>(method, path, body);
  }

  /** What anybody gets for an address, with nothing but these headers. */
  get(path: string, headers: Record<string, string> = {}) {
    return fetch(this.url + path, { headers });
  }

  state(cookie = this.cookie) {
    return this.call<State>('GET', '/api/state', undefined, cookie);
  }

  /** A garment as it is now. */
  async item(id: string) {
    return itemIn(await this.state(), id);
  }

  /** Poll the state until something is true, for work that runs in the background. Gives what was found. */
  async until<T>(find: (state: State) => T, milliseconds = 10_000): Promise<NonNullable<T>> {
    const end = Date.now() + milliseconds;
    for (;;) {
      const found = find(await this.state());
      if (found) {
        return found;
      }
      if (Date.now() > end) {
        throw new Error(`Waited too long for: ${find}`);
      }
      await pause(200);
    }
  }

  /** The same, but gives the whole state at that moment. */
  untilState(isSo: (state: State) => unknown, milliseconds?: number) {
    return this.until(state => (isSo(state) ? state : null), milliseconds);
  }

  /** How often something was paid for. Nobody sees that in the app, so it is read from the database. */
  async countPaid(what: string) {
    const count = await this.runInside(`
      const Database = require('better-sqlite3');
      const database = new Database('/data/dresser.db', { readonly: true });
      const { n } = database.prepare('select count(*) n from spend where what=?').get('${what}');
      console.log(n)`);
    return Number(count);
  }
}

/** A cookie as a browser sends it back. */
const withoutAttributes = (setCookie: string) => setCookie.split(';')[0];

export const itemIn = (state: State, id: string): Item => state.items.find(item => item.id === id)!;

/** The outfits of today that somebody went out in. The clothes for at home are in the same list. */
export const outingsIn = (state: State) => state.day.filter(outing => !outing.home);

/** What is on at home. */
export const homeOutfitIn = (state: State) =>
  state.day.findLast(outing => outing.home && !outing.end);
