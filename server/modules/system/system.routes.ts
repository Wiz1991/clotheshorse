// Keys, trying each connection, spending, backup and restore.

import { createWriteStream } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { z } from 'zod';
import type { Dresser, Module, Req } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { PACKAGE_FILE } from '../../core/paths.ts';
import { Fail } from '../../core/store.ts';
import { me, OWNER } from '../../core/user.ts';
import { room, sweep, temp } from '../../storage/temp.ts';
import { hasGmail } from '../imports/gmail.ts';
import { connected, hasGoogle } from '../session/google.ts';
import { LIMITS } from './backup/common.ts';
import { nightly } from './backup/database-copies.ts';
import { exportZip } from './backup/export.ts';
import { restoreZip } from './backup/restore.ts';
import { CONNECTION_TESTS, CONNECTIONS } from './connection-tests.ts';

const HOUR = 36e5;
const MB = 2 ** 20;

export const system: Module = dresser => {
  const { app, store, jobs, media, log } = dresser;
  const { files } = media;

  app.get('/api/secrets', async () => ({ data: connectionsSet(dresser) }));

  app.post<{ Params: { id: string } }>(
    '/api/integrations/:id/test',
    { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } },
    async request => {
      const id = z
        .enum(CONNECTIONS, 'There is no connection with that name.')
        .parse(request.params.id);
      const result = await CONNECTION_TESTS[id](dresser, request);
      mark(dresser, id, result.state, result.detail);
      return { ok: true, rev: store.rev(), data: { id, ...result } };
    },
  );

  const version = readVersion();
  app.get('/api/system', async () => {
    const rows = media.rows();
    const pictures = { n: rows.length, bytes: rows.reduce((sum, row) => sum + row.bytes, 0) };
    return { data: { version: await version, url: process.env.DRESSER_URL || null, pictures } };
  });

  app.get('/api/export', async (_request, reply) => {
    const { zip, name } = await exportZip(dresser);
    return reply
      .header('content-type', 'application/zip')
      .header('content-disposition', `attachment; filename="${name}"`)
      .header('x-accel-buffering', 'no')
      .send(zip);
  });

  let isRestoring = false;
  app.post(
    '/api/restore',
    {
      bodyLimit: LIMITS.zip + MB,
      config: { rateLimit: { max: 10, timeWindow: '5 minutes' } },
    },
    async request => {
      if (isRestoring) {
        throw new Fail(409, 'busy', 'A restore is already running.');
      }
      isRestoring = true;
      try {
        return await temp(async dir => {
          const data = await restoreZip(dresser, await receiveBackup(request, dir));
          app.server.emit('dresser:settings', store.settings());
          log.info({ items: data.items, pictures: data.pictures }, 'restored');
          return { ok: true, rev: store.rev(), data };
        });
      } finally {
        isRestoring = false;
      }
    },
  );

  void sweep();
  // left over from a restart half way, now and in earlier versions
  void rm(join(files.root, 'restore-tmp'), { recursive: true, force: true });
  jobs.every(
    HOUR,
    () => {
      if (me() === OWNER) {
        return nightly(dresser);
      }
    },
    20_000,
  );
  files.start(log);
  app.addHook('onClose', () => files.stop());
};

/** Which personal connections are set. Never a key, a password or a whole address. */
function connectionsSet(dresser: Dresser) {
  const { store, secrets } = dresser;
  const mail = secrets.json<{ user?: string; host?: string }>('mail');
  const { calendars, ntfy } = store.settings();
  return {
    mail: { set: !!mail, user: mail?.user, host: mail?.host },
    google: {
      ready: hasGoogle(),
      mail: hasGmail(dresser),
      calendar: connected(dresser, 'calendar'),
      user: store.kv<string>('mail:address') ?? undefined,
    },
    calendar: { set: calendars.length > 0, hosts: calendars.map(hostOf) },
    ntfy: { set: !!ntfy, host: ntfy ? hostOf(ntfy) : undefined },
  };
}

function hostOf(address: string) {
  try {
    return new URL(address).host;
  } catch {
    return '';
  }
}

const readVersion = (): Promise<string> =>
  readFile(PACKAGE_FILE, 'utf8').then(
    text => JSON.parse(text).version,
    () => '',
  );

/** Saves the upload and gives its path. The list of what is in a zip stands at its end, so the file has to lie somewhere whole. */
async function receiveBackup(request: Req, dir: string): Promise<string> {
  const announced = +(request.headers['content-length'] ?? 0);
  if (announced + 16 * MB > (await room())) {
    throw noSpace();
  }
  const path = join(dir, 'backup.zip');
  const upload = await request.file({ limits: { fileSize: LIMITS.zip, files: 1 } });
  if (!upload) {
    throw new Fail(400, 'no_file', 'Choose a backup first.');
  }
  await pipeline(upload.file, createWriteStream(path, { mode: 0o600 })).catch(error => {
    throw error?.code === 'ENOSPC' ? noSpace() : error;
  });
  if (upload.file.truncated) {
    throw new Fail(
      413,
      'too_big',
      'That file is larger than this server accepts. Nothing was changed.',
    );
  }
  return path;
}

const noSpace = () =>
  new Fail(
    507,
    'no_space',
    'There is not enough free space on the server for this file. Nothing was changed.',
  );
