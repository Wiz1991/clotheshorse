// Connecting a mailbox, and asking for a look at it.
import { z } from 'zod';
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { Fail } from '../../core/store.ts';
import { hasGmail, leaveGmail } from './gmail.ts';
import { hasMail, hostFor, type MailLogin, testMail } from './mail.ts';
import { LIMITED, STRICTLY_LIMITED } from './request-limits.ts';

const LoginBody = z.object({
  host: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9.-]{3,200}$/, 'That is not the name of a mail server.')
    .optional(),
  port: z.number().int().min(1).max(65535).optional(),
  user: z.string().trim().min(3).max(200),
  pass: z.string().min(1, 'The password is missing.').max(400),
  tls: z.boolean().optional(),
});
const ScanBody = z.object({ months: z.number().int().min(1).max(120).optional() });

export function mailRoutes(dresser: Dresser) {
  loginRoutes(dresser);
  gmailRoutes(dresser);
  const { app, store, jobs } = dresser;

  app.post('/api/mail/scan', LIMITED, async request => {
    const { months } = ScanBody.parse(request.body ?? {});
    if (!hasMail(dresser)) {
      throw new Fail(409, 'no_mail', 'Connect a mailbox in Settings first.');
    }
    const busy = jobs.open('mail.scan').some(job => job.state === 'running');
    if (!busy) {
      jobs.clear('mail.scan');
      jobs.add('mail.scan', { months, quiet: true }, { key: 'mail.scan' });
      mark(dresser, 'mail', 'on', 'Looking for order emails');
    }
    return { ok: true, rev: store.rev(), data: { busy } };
  });
}

/** Any mailbox, with its own password. */
function loginRoutes(dresser: Dresser) {
  const { app, store, jobs, secrets } = dresser;

  app.get('/api/mail', async () => {
    const login = secrets.json<MailLogin>('mail');
    if (!login) {
      return { data: { set: false } };
    }
    const { host, port, user, tls } = login;
    return { data: { set: true, host, port, user, tls, last: store.kv<number>('mail:last') } };
  });

  app.put('/api/mail', STRICTLY_LIMITED, async request => {
    const login = loginFrom(LoginBody.parse(request.body));
    const { messages } = await testMail(login);
    const before = secrets.json<MailLogin>('mail');
    store.change(() => {
      secrets.set('mail', JSON.stringify(login));
      if (before?.user !== login.user) {
        store.setKv('mail:last', null);
      }
    });
    mark(dresser, 'mail', 'on', 'Connected');
    return { ok: true, rev: store.rev(), data: { host: login.host, user: login.user, messages } };
  });

  app.delete('/api/mail', async () => {
    store.change(() => {
      secrets.set('mail', null);
      store.setKv('mail:cursor', null);
      store.setKv('mail:last', null);
      jobs.cancel('mail.scan');
    });
    mark(dresser, 'mail', hasGmail(dresser) ? 'on' : 'off');
    return { ok: true, rev: store.rev() };
  });
}

function loginFrom({ user, pass, port, tls, ...body }: z.infer<typeof LoginBody>): MailLogin {
  const host = body.host ?? hostFor(user);
  if (!host) {
    throw new Fail(
      400,
      'mail_host',
      'Which mail server is it? It usually looks like imap.example.com.',
    );
  }
  // these show their app passwords with spaces in them
  const hasSpacedPasswords = /gmail|google|icloud|mail\.me|yahoo/.test(host);
  return {
    host,
    port: port ?? 993,
    user,
    pass: hasSpacedPasswords ? pass.replace(/\s/g, '') : pass,
    tls: tls ?? port !== 143,
  };
}

/** Gmail, with Google's permission. */
function gmailRoutes(dresser: Dresser) {
  const { app, store, jobs, secrets } = dresser;

  // somebody came back from Google's page with the permission
  app.server.on('dresser:google', (part: string) => {
    const isConnected =
      store.kv('mail:address') && store.get('integration', 'mail')?.state === 'on';
    if (part !== 'mail' || isConnected) {
      return; // it was the calendar that was connected
    }
    jobs.clear('mail.gmail');
    jobs.add('mail.gmail', {}, { key: 'mail.gmail' });
  });

  app.delete('/api/google/mail', async () => {
    await leaveGmail(dresser);
    store.change(() => {
      store.setKv('mail:address', null);
      store.setKv('mail:gmail', null);
      if (!secrets.has('mail')) {
        store.setKv('mail:last', null);
      }
      jobs.cancel('mail.scan');
    });
    mark(dresser, 'mail', secrets.has('mail') ? 'on' : 'off');
    return { ok: true, rev: store.rev() };
  });
}
