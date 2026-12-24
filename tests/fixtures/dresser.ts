// The real app for a test: in memory, in a folder of its own, signed in, and with only the modules the test is about.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { InjectOptions } from 'fastify';
import type { Dresser } from '../../server/core/context.ts';
import type { ModuleName } from '../../server/modules/index.ts';
import type { State } from '../../shared/types.ts';
import { signIn } from './session.ts';

export interface StartOptions {
  /** 'core' (wardrobe, day, laundry, plans, settings) is always there. 'all' starts every module. */
  modules?: ModuleName[] | 'all';
  /** Fill the wardrobe with the sample clothes. */
  sample?: boolean;
  /** Run background jobs. Without it they only wait in the queue. */
  jobs?: boolean;
  /** Keep the database in a file, for tests that restart. The default is in memory. */
  onDisk?: boolean;
  /** A folder to use, and to leave alone afterwards. The default is a new one. */
  dir?: string;
}
export interface Answer {
  status: number;
  body: any;
  headers: Record<string, unknown>;
}
export interface UploadFile {
  name: string;
  type: string;
  data: Buffer;
  /** The name of the form field. The default is "file". */
  field?: string;
}
type Method = NonNullable<InjectOptions['method']>;

export type TestDresser = Awaited<ReturnType<typeof startDresser>>;

/** Starts the app. Set the environment (keys, addresses of fakes) before, and call close() in afterEach. */
export async function startDresser(options: StartOptions = {}) {
  const dir = options.dir ?? mkdtempSync(join(tmpdir(), 'dresser-'));
  // loaded late, so that mocks and the environment of the test are in place
  const { build } = await import('../../server/app.ts');
  const { MODULES } = await import('../../server/modules/index.ts');
  const names: ModuleName[] = [...new Set<ModuleName>(['core', ...namesOf(options.modules)])];
  const server: Dresser = await build({
    db: options.onDisk ? join(dir, 'dresser.db') : ':memory:',
    dir,
    quiet: true,
    modules: options.modules === 'all' ? undefined : names.map(name => MODULES[name]),
  });
  const cookie = await signIn(server);

  /** Sends a request the way the web app does. `cookie: ''` sends it as somebody who is not signed in. */
  const call = async (
    method: Method,
    url: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<Answer> => {
    const response = await server.app.inject({
      method,
      url,
      headers: { 'x-dresser': '1', cookie, ...headers },
      ...(body !== undefined && { payload: body as InjectOptions['payload'] }),
    });
    const isJson = String(response.headers['content-type']).includes('json');
    return {
      status: response.statusCode,
      body: isJson ? response.json() : response.body,
      headers: response.headers,
    };
  };

  const dresser = {
    server,
    dir,
    cookie,
    call,
    get: (url: string) => call('GET', url),
    post: (url: string, body?: unknown) => call('POST', url, body),
    patch: (url: string, body: unknown) => call('PATCH', url, body),
    delete: (url: string) => call('DELETE', url),
    /** What the web app loads after every change. */
    state: async (): Promise<State> => (await call('GET', '/api/state')).body,
    /** One garment as the web app sees it. Fails when it is not there. */
    item: async (id: string) => {
      const item = (await dresser.state()).items.find(one => one.id === id);
      if (!item) {
        throw new Error(`There is no item ${id}`);
      }
      return item;
    },
    upload: (url: string, files: UploadFile[], fields: Record<string, string> = {}) => {
      const form = multipart(files, fields);
      return call('POST', url, form.body, { 'content-type': form.type });
    },
    /** Waits until no background job is queued or running. */
    jobsDone: () => server.jobs.idle(60_000),
    close: async () => {
      await server.app.close();
      if (!options.dir) {
        rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
      }
    },
  };

  if (options.jobs) {
    server.jobs.start();
  }
  if (options.sample) {
    await dresser.post('/api/sample');
  }
  return dresser;
}

const namesOf = (modules: StartOptions['modules']) => (Array.isArray(modules) ? modules : []);

/** The body of a form with files, as a browser sends it. */
export function multipart(files: UploadFile[], fields: Record<string, string> = {}) {
  const boundary = 'dresser-test-boundary';
  const parts: Buffer[] = Object.entries(fields).map(([name, value]) =>
    Buffer.from(
      `--${boundary}\r\ncontent-disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`,
    ),
  );
  for (const file of files) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\ncontent-disposition: form-data; name="${file.field ?? 'file'}"; filename="${file.name}"\r\ncontent-type: ${file.type}\r\n\r\n`,
      ),
      file.data,
      Buffer.from('\r\n'),
    );
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return { body: Buffer.concat(parts), type: `multipart/form-data; boundary=${boundary}` };
}
