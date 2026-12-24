// Keys, trying each connection, spending, backup and restore.

import { createWriteStream } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { z } from 'zod';
import type { Integration } from '../../../shared/types.ts';
import type { Dresser, Module, Req } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { PACKAGE_FILE } from '../../core/paths.ts';
import { safeFetch } from '../../core/safe-fetch.ts';
import { Fail, id } from '../../core/store.ts';
import { me, OWNER } from '../../core/user.ts';
import { room, sweep, temp } from '../../storage/temp.ts';
import { gmailAddress, hasGmail } from '../imports/gmail.ts';
import { testMail } from '../imports/mail.ts';
import { connected, googleEvents, hasGoogle } from '../session/google.ts';
import { exportZip, LIMITS, nightly, restoreZip } from './backup.ts';

const IDS = ['mail', 'calendar', 'weather', 'push', 'ntfy'] as const;
type Result = { state: Integration['state']; detail: string };
const on = (detail: string): Result => ({ state: 'on', detail });
const off = (detail: string): Result => ({ state: 'off', detail });
const err = (detail: string): Result => ({ state: 'error', detail });
const base = (env: string, usual: string) => (process.env[env] || usual).replace(/\/+$/, '');

const TESTS: Record<(typeof IDS)[number], (r: Dresser, req: Req) => Promise<Result>> = {
  async mail(r) {
    const m = r.secrets.json<{
      host: string;
      port: number;
      user: string;
      pass: string;
      tls?: boolean;
    }>('mail');
    if (hasGmail(r)) {
      try {
        return on(`Reads ${(await gmailAddress(r)).emailAddress}.`);
      } catch (e) {
        return err((e as Fail).message);
      }
    }
    if (!m) {
      return off('Connect a mailbox first.');
    }
    try {
      await testMail({ ...m, tls: m.tls !== false });
      return on(`Signed in as ${m.user}.`);
    } catch (e) {
      return err((e as Fail).message);
    }
  },
  async calendar(r) {
    const urls = r.store.settings().calendars;
    const google = connected(r, 'calendar');
    if (!urls.length && !google) {
      return off('Connect a calendar first.');
    }
    let events = 0;
    if (google) {
      try {
        events += (await googleEvents(r, Date.now(), Date.now() + 21 * 864e5)).length;
      } catch (e) {
        return err((e as Fail).message);
      }
    }
    for (const u of urls) {
      try {
        const f = await safeFetch(u.replace(/^webcal:/i, 'https:'), {
          max: 20 * 2 ** 20,
          timeout: 15_000,
        });
        const t = f.body.toString('utf8');
        if (f.status >= 400) {
          return err('The calendar address was refused. Copy the private iCal address again.');
        }
        if (!/BEGIN:VCALENDAR/.test(t)) {
          return err('That address is a web page, not a calendar. Copy the one that ends in .ics.');
        }
        events += t.split('BEGIN:VEVENT').length - 1;
      } catch (e) {
        return err(
          e instanceof Fail ? e.message : 'The calendar did not answer. Check the address.',
        );
      }
    }
    return on(events === 1 ? 'Found 1 event.' : `Found ${events} events.`);
  },
  async weather(r) {
    const p = r.store.settings().place;
    if (!p) {
      return off('Say where you live first.');
    }
    try {
      const x = await fetch(
        `${base('OPEN_METEO_BASE_URL', 'https://api.open-meteo.com')}/v1/forecast?latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}&current=temperature_2m`,
        { signal: AbortSignal.timeout(12_000) },
      );
      const t = x.ok && ((await x.json()) as any)?.current?.temperature_2m;
      return typeof t === 'number'
        ? on(`${Math.round(t)}° in ${p.name} now.`)
        : err('The weather service did not answer. Dresser tries again by itself.');
    } catch {
      return err('The weather service did not answer. Dresser tries again by itself.');
    }
  },
  // the planner module owns sending; ask it the way a screen would, as the same person
  async push(r, req) {
    const x = await r.app.inject({
      method: 'POST',
      url: '/api/push/test',
      headers: { 'x-dresser': '1', cookie: req.headers.cookie ?? '' },
    });
    return x.statusCode < 300
      ? on('A test alert is on its way.')
      : x.statusCode < 500
        ? off(x.json().error)
        : err('The alert could not be sent. Turn alerts off and on again on this device.');
  },
  async ntfy(r) {
    const u = r.store.settings().ntfy;
    if (!u) {
      return off('Add an ntfy address first.');
    }
    // typed by the owner, and often a server at home, so private addresses are allowed here
    const to = new URL(u);
    const auth =
      to.username &&
      'Basic ' +
        Buffer.from(
          `${decodeURIComponent(to.username)}:${decodeURIComponent(to.password)}`,
        ).toString('base64');
    to.username = to.password = '';
    if (to.pathname.length < 2) {
      return err('The address must end with a topic, like https://ntfy.sh/my-topic.');
    }
    try {
      const x = await fetch(to, {
        method: 'POST',
        body: 'Alerts from your wardrobe arrive here.',
        headers: { title: 'Dresser', ...(auth && { authorization: auth }) },
        signal: AbortSignal.timeout(10_000),
        redirect: 'error',
      });
      await x.body?.cancel();
      return x.ok
        ? on('A test alert was sent.')
        : err(
            x.status === 401 || x.status === 403
              ? 'That ntfy topic needs a sign-in. Put it in the address: https://user:password@server/topic.'
              : 'ntfy refused the message. Check the address.',
          );
    } catch {
      return err('That ntfy address did not answer. Check it and try again.');
    }
  },
};

export const system: Module = r => {
  const { app, store, jobs, media, secrets, log } = r;
  const { files } = media;
  const host = (u: string) => {
    try {
      return new URL(u).host;
    } catch {
      return '';
    }
  };
  const which = () => {
    const m = secrets.json<{ user?: string; host?: string }>('mail');
    const s = store.settings();
    return {
      mail: { set: !!m, user: m?.user, host: m?.host },
      google: {
        ready: hasGoogle(),
        mail: hasGmail(r),
        calendar: connected(r, 'calendar'),
        user: store.kv<string>('mail:address') ?? undefined,
      },
      calendar: { set: s.calendars.length > 0, hosts: s.calendars.map(host) },
      ntfy: { set: !!s.ntfy, host: s.ntfy ? host(s.ntfy) : undefined },
    };
  };

  app.get('/api/secrets', async () => ({ data: which() }));
  app.post<{ Params: { id: string } }>(
    '/api/integrations/:id/test',
    { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } },
    async req => {
      const i = z.enum(IDS, 'There is no connection with that name.').parse(req.params.id);
      const x = await TESTS[i](r, req);
      mark(r, i, x.state, x.detail);
      return { ok: true, rev: store.rev(), data: { id: i, ...x } };
    },
  );

  const version = readFile(PACKAGE_FILE, 'utf8').then(
    t => JSON.parse(t).version as string,
    () => '',
  );
  app.get('/api/system', async () => {
    const all = media.rows();
    const pictures = { n: all.length, bytes: all.reduce((a, m) => a + m.bytes, 0) };
    return { data: { version: await version, url: process.env.DRESSER_URL || null, pictures } };
  });

  app.get('/api/export', async (_req, reply) => {
    const { zip, name } = await exportZip(r);
    return reply
      .header('content-type', 'application/zip')
      .header('content-disposition', `attachment; filename="${name}"`)
      .header('x-accel-buffering', 'no')
      .send(zip);
  });
  let busy = false;
  app.post(
    '/api/restore',
    {
      bodyLimit: LIMITS.zip + 2 ** 20,
      config: { rateLimit: { max: 10, timeWindow: '5 minutes' } },
    },
    async req => {
      if (busy) {
        throw new Fail(409, 'busy', 'A restore is already running.');
      }
      busy = true;
      const full = () =>
        new Fail(
          507,
          'no_space',
          'There is not enough free space on the server for this file. Nothing was changed.',
        );
      // the list of what is in a zip stands at its end, so the file has to lie somewhere whole
      try {
        return await temp(async dir => {
          if (+(req.headers['content-length'] ?? 0) + 16 * 2 ** 20 > (await room())) {
            throw full();
          }
          const file = join(dir, 'backup.zip');
          const f = await req.file({ limits: { fileSize: LIMITS.zip, files: 1 } });
          if (!f) {
            throw new Fail(400, 'no_file', 'Choose a backup first.');
          }
          await pipeline(f.file, createWriteStream(file, { mode: 0o600 })).catch(e => {
            throw e?.code === 'ENOSPC' ? full() : e;
          });
          if (f.file.truncated) {
            throw new Fail(
              413,
              'too_big',
              'That file is larger than this server accepts. Nothing was changed.',
            );
          }
          const data = await restoreZip(r, file);
          app.server.emit('dresser:settings', store.settings());
          log.info({ items: data.items, pictures: data.pictures }, 'restored');
          return { ok: true, rev: store.rev(), data };
        });
      } finally {
        busy = false;
      }
    },
  );
  void sweep();
  void rm(join(files.root, 'restore-tmp'), { recursive: true, force: true }); // left over from a restart half way, now and in earlier versions
  jobs.every(
    36e5,
    () => {
      if (me() === OWNER) {
        return nightly(r);
      }
    },
    20_000,
  );
  files.start(log);
  app.addHook('onClose', () => files.stop());
};
