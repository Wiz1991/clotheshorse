// Google's sign-in and the Gmail API, as far as Dresser uses them. Better Auth always talks to the real addresses, so calls to them are caught on their way out.
import { createHash } from 'node:crypto';
export interface Account {
  sub: string;
  email: string;
  name: string;
  verified?: boolean /** raw messages of the mailbox */;
  mail?: {
    id: string;
    from: string;
    subject: string;
    days: number;
    raw: string;
  }[] /** events of the main calendar, as Google sends them */;
  events?: any[];
}
export function startGoogle(accounts: Account[]) {
  const real = globalThis.fetch;
  const codes = new Map<string, { who: Account; scope: string; challenge?: string }>();
  const access = new Map<string, { who: Account; scope: string; ends: number }>();
  const refresh = new Map<string, { who: Account; scope: string }>();
  const calls: string[] = [];
  let n = 0;
  const state = { off: false, revoked: false, down: false };
  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const give = (who: Account, scope: string) => {
    const t = 'ya29.access-' + ++n;
    access.set(t, { who, scope, ends: Date.now() + 36e5 });
    return t;
  };
  globalThis.fetch = async (input: any, init?: any) => {
    const q = new Request(input, init);
    const u = new URL(q.url);
    if (u.host === 'oauth2.googleapis.com' && u.pathname === '/token') {
      const f = new URLSearchParams(await q.text());
      calls.push('token ' + f.get('grant_type'));
      if (f.get('grant_type') === 'refresh_token') {
        const x = refresh.get(f.get('refresh_token')!);
        return x && !state.revoked
          ? json({
              access_token: give(x.who, x.scope),
              expires_in: 3600,
              scope: x.scope,
              token_type: 'Bearer',
            })
          : json({ error: 'invalid_grant' }, 400);
      }
      const x = codes.get(f.get('code')!);
      codes.delete(f.get('code')!);
      if (
        !x ||
        (x.challenge &&
          createHash('sha256')
            .update(f.get('code_verifier') ?? '')
            .digest('base64url') !== x.challenge)
      ) {
        return json({ error: 'invalid_grant' }, 400);
      }
      const offline = /gmail|calendar/.test(x.scope);
      const r = '1//refresh-' + ++n;
      if (offline) {
        refresh.set(r, x);
      }
      return json({
        access_token: give(x.who, x.scope),
        expires_in: 3600,
        scope: x.scope,
        token_type: 'Bearer',
        ...(offline && { refresh_token: r }),
        id_token: `${b64({ alg: 'RS256' })}.${b64({ iss: 'https://accounts.google.com', sub: x.who.sub, email: x.who.email, email_verified: x.who.verified ?? true, name: x.who.name, picture: 'https://lh3.example/x' })}.sig`,
      });
    }
    if (u.host === 'oauth2.googleapis.com' && u.pathname === '/revoke') {
      calls.push('revoke');
      return json({});
    }
    if (u.host === 'gmail.googleapis.com') {
      calls.push('gmail ' + u.pathname.slice('/gmail/v1/users/me'.length));
      if (state.down) {
        return json({ error: { status: 'UNAVAILABLE' } }, 503);
      }
      if (state.off) {
        return json(
          {
            error: {
              message: 'Gmail API has not been used in project 1 before or it is disabled.',
              details: [{ reason: 'SERVICE_DISABLED' }],
            },
          },
          403,
        );
      }
      const a = access.get((q.headers.get('authorization') ?? '').slice(7));
      if (!a || a.ends < Date.now()) {
        return json({ error: { code: 401 } }, 401);
      }
      if (!a.scope.includes('gmail.readonly')) {
        return json({ error: { details: [{ reason: 'ACCESS_TOKEN_SCOPE_INSUFFICIENT' }] } }, 403);
      }
      const box = a.who.mail ?? [];
      const path = u.pathname.slice('/gmail/v1/users/me'.length);
      if (path === '/profile') {
        return json({ emailAddress: a.who.email, messagesTotal: box.length });
      }
      if (path === '/messages') {
        const s = u.searchParams.get('q')!;
        const from = /from:\(([^)]*)\)/
          .exec(s)![1]
          .split(' OR ')
          .map(x => x.replace(/"/g, ''));
        const after = new Date(/after:(\S+)/.exec(s)![1]).getTime();
        const hit = box.filter(
          m => from.some(f => m.from.includes(f)) && Date.now() - m.days * 864e5 >= after,
        );
        return json(
          hit.length ? { messages: hit.map(m => ({ id: m.id })) } : { resultSizeEstimate: 0 },
        );
      }
      const m = box.find(m => path === '/messages/' + m.id);
      if (!m) {
        return json({ error: { code: 404 } }, 404);
      }
      return json(
        u.searchParams.get('format') === 'raw'
          ? { id: m.id, raw: Buffer.from(m.raw).toString('base64url') }
          : {
              id: m.id,
              internalDate: String(Date.now() - m.days * 864e5),
              sizeEstimate: m.raw.length,
              payload: { headers: [{ name: 'Subject', value: m.subject }] },
            },
      );
    }
    if (u.host === 'www.googleapis.com' && u.pathname.startsWith('/calendar/v3/')) {
      calls.push('calendar ' + u.pathname.slice('/calendar/v3'.length));
      if (state.off) {
        return json({ error: { errors: [{ reason: 'accessNotConfigured' }] } }, 403);
      }
      const a = access.get((q.headers.get('authorization') ?? '').slice(7));
      if (!a || a.ends < Date.now()) {
        return json({ error: { code: 401 } }, 401);
      }
      if (!/calendar/.test(a.scope)) {
        return json({ error: { errors: [{ reason: 'insufficientPermissions' }] } }, 403);
      }
      const from = Date.parse(u.searchParams.get('timeMin')!);
      const to = Date.parse(u.searchParams.get('timeMax')!);
      const time = (w: any) => Date.parse(w?.dateTime ?? w?.date);
      const hit = (a.who.events ?? []).filter(e => time(e.end) > from && time(e.start) < to);
      const n = +(u.searchParams.get('pageToken') ?? 0);
      return json({
        items: hit.slice(n, n + 2),
        ...(hit.length > n + 2 && { nextPageToken: String(n + 2) }),
      }); // short pages, so that turning them is tried
    }
    return real(input, init);
  };
  return {
    calls,
    state,
    /** as if an hour had gone by */ expire: () => {
      for (const a of access.values()) {
        a.ends = 0;
      }
    },
    /** What the person does on Google's page: picks an account and allows what is asked (or leaves out the mail box). Gives the address Google sends them back to. */
    allow(
      url: string,
      email: string,
      o: { /** leaves the boxes for mail and calendar unticked */ withoutMail?: boolean } = {},
    ) {
      const u = new URL(url);
      const who = accounts.find(a => a.email === email)!;
      const code = 'code-' + ++n;
      const scope = u.searchParams
        .get('scope')!
        .split(' ')
        .map(s =>
          s === 'email' || s === 'profile' ? 'https://www.googleapis.com/auth/userinfo.' + s : s,
        )
        .filter(s => !(o.withoutMail && /gmail|calendar/.test(s)))
        .join(' ');
      codes.set(code, { who, scope, challenge: u.searchParams.get('code_challenge') ?? undefined });
      return {
        asked: u.searchParams,
        back: `${new URL(u.searchParams.get('redirect_uri')!).pathname}?code=${code}&state=${encodeURIComponent(u.searchParams.get('state')!)}`,
        origin: new URL(u.searchParams.get('redirect_uri')!).origin,
      };
    },
    close() {
      globalThis.fetch = real;
    },
  };
}
