// Who is calling. Signing in itself is done by Better Auth (modules/session/auth.ts); here a request gets its user, tablets are let in, and the owner keeps the list of addresses.
import { Readable } from 'node:stream';
import type { FastifyReply } from 'fastify';
import { z } from 'zod';
import type { Module, Req } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { month } from '../../core/time.ts';
import { as, me, OWNER } from '../../core/user.ts';
import { hasGoogle, wanted } from './google.ts';
import { ownerMail, plainMail, WALL } from './people.ts';

const https = (req: Req) =>
  req.protocol === 'https' ||
  /^https:/i.test(req.headers.origin ?? '') /* a proxy that TRUST_PROXY was not set for */;
const headersOf = (req: Req) => {
  const h = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v !== undefined) {
      for (const x of [v].flat()) {
        h.append(k, x);
      }
    }
  }
  return h;
};
export const auth: Module = async r => {
  const { app, store, people, log } = r;
  app.decorateRequest('role', null);
  app.decorateRequest('me', null);
  app.addHook('onRequest', async req => {
    // Judged by the route that will answer, never by the address as typed: "/%61pi/state" reaches the same route as "/api/state". Only the app's own files and addresses without a route are let through.
    const c = req.routeOptions.config;
    const route = req.routeOptions.url;
    if ((!route || route === '/*') && !/^\/(api|media)\//.test(req.url)) {
      return;
    }
    const s = /(?:^|;)\s*dresser\.session_token=/.test(req.headers.cookie ?? '')
      ? await r.auth.api.getSession({ headers: headersOf(req) })
      : null;
    // the list is looked at with every request: somebody who was taken off it is out, whatever else is still valid
    if (s && people.allowed(s.user.email)) {
      req.me = s.user.id;
      req.role = 'owner';
    } else {
      const w = people.tablet(req.raw);
      if (w) {
        req.me = w.userId;
        req.role = 'tablet';
        req.wall = w.hash;
      }
    }
    if (!['GET', 'HEAD'].includes(req.method) && req.headers['x-dresser'] !== '1') {
      throw new Fail(403, 'bad_origin', 'That request did not come from this app.');
    }
    if (c.open) {
      return;
    }
    if (!req.me) {
      throw new Fail(401, 'signed_out', 'Please sign in.');
    }
    if (req.role === 'tablet' && !c.tablet) {
      throw new Fail(403, 'owner_only', 'Do that on your phone or laptop.');
    }
    // a page that was opened by somebody else must not write here. It can only be refused by this, never let in
    const page = req.headers['x-dresser-who'];
    if (page && page !== req.me && !['GET', 'HEAD'].includes(req.method)) {
      throw new Fail(409, 'other_person', 'Somebody else is signed in here now.');
    }
  });
  // from here on everything runs for that user. Reading a body leaves the context, so it is entered again after it
  for (const hook of ['onRequest', 'preValidation', 'preHandler'] as const) {
    app.addHook(hook as 'onRequest', (req, _reply, done) => {
      if (req.me) {
        as(req.me, done);
      } else {
        done();
      }
    });
  }

  /* Better Auth answers everything under /api/auth */
  const few = { max: 60, timeWindow: '5 minutes' };
  app.route({
    method: ['GET', 'POST'],
    url: '/api/auth/*',
    config: { open: true, rateLimit: few },
    handler: async (req, reply) => {
      const url = `${https(req) ? 'https' : 'http'}://${req.host}${req.url}`;
      const h = headersOf(req);
      const body = req.method === 'POST' ? JSON.stringify(req.body ?? {}) : undefined;
      h.delete('content-length');
      if (body) {
        h.set('content-type', 'application/json');
      }
      const a = await r.auth.handler(new Request(url, { method: req.method, headers: h, body }));
      if (a.status >= 400) {
        log.warn({ ip: req.ip, status: a.status, path: req.url.split('?')[0] }, 'sign-in');
      }
      a.headers.forEach((v, k) => {
        if (k !== 'set-cookie') {
          reply.header(k, v);
        }
      });
      const set = a.headers.getSetCookie().map(x => (https(req) ? x + '; Secure' : x));
      if (set.length) {
        reply.header('set-cookie', set);
      }
      reply.code(a.status);
      return a.body ? reply.send(Readable.fromWeb(a.body as any)) : reply.send();
    },
  });
  app.get('/api/session', { config: { open: true } }, async req => ({
    role: req.role,
    google: hasGoogle(),
    owner: !!ownerMail(),
    ...(req.me && { who: req.me }),
  }));
  app.post('/api/logout', { config: { open: true } }, async (req, reply) => {
    if (req.role === 'tablet') {
      people.leave(req.wall!);
      reply.clearCookie(WALL, { path: '/' });
      return { ok: true };
    }
    const x = await r.auth.api
      .signOut({ headers: headersOf(req), returnHeaders: true })
      .catch(() => null);
    if (x) {
      reply.header('set-cookie', x.headers.getSetCookie());
    }
    return { ok: true };
  });

  /* order emails and the calendar: one press, then Google's own page */
  app.post<{ Params: { part: string } }>('/api/google/:part', async (req, reply) => {
    const { part } = z.object({ part: z.enum(['mail', 'calendar']) }).parse(req.params);
    if (!hasGoogle()) {
      throw new Fail(409, 'no_google', 'Google is not set up on this server');
    }
    const h = headersOf(req);
    const x = await r.auth.handler(
      new Request(`${https(req) ? 'https' : 'http'}://${req.host}/api/auth/link-social`, {
        method: 'POST',
        headers: (h.delete('content-length'), h.set('content-type', 'application/json'), h),
        body: JSON.stringify({
          provider: 'google',
          scopes: wanted(store.db, part),
          callbackURL: '/#you-settings',
          errorCallbackURL: '/#you-settings',
          additionalParams: {
            access_type: 'offline',
            prompt: 'consent',
            include_granted_scopes: 'false',
          },
        }),
      }),
    );
    const j = (await x.json().catch(() => null)) as { url?: string } | null;
    if (!x.ok || !j?.url) {
      throw new Fail(502, 'google', 'Google did not answer. Try again.');
    }
    reply.header(
      'set-cookie',
      x.headers.getSetCookie().map(c => (https(req) ? c + '; Secure' : c)),
    );
    return { data: { url: j.url } };
  });

  /* tablets: a person shows a six-digit code, the tablet types it in. One that is already paired goes on showing the others too */
  const slow = { config: { open: true, rateLimit: { max: 10, timeWindow: '5 minutes' } } };
  const cookie = (reply: FastifyReply, req: Req, x: { token: string; age: number }) =>
    reply.setCookie(WALL, x.token, {
      path: '/',
      httpOnly: true,
      sameSite: 'strict',
      secure: https(req),
      maxAge: x.age,
    });
  app.post('/api/tablets/code', async () => ({ code: people.code(), minutes: 10 }));
  app.post('/api/tablets/pair', slow, async (req, reply) => {
    const b = z
      .object({ code: z.string().trim(), name: z.string().trim().max(40).optional() })
      .parse(req.body);
    const who = people.claim(b.code);
    const now = people.tablet(req.raw);
    const wall = now ? people.wall(now.hash) : [];
    const had = wall.find(w => w.userId === who);
    const named = wall
      .map(w => as(w.userId, () => store.get('tablet', w.tablet)?.name))
      .find(Boolean);
    const tab = as(who, () => {
      const t = {
        ...((had && store.get('tablet', had.tablet)) ?? { id: id('t'), created: Date.now() }),
        name: b.name || named || 'Tablet',
        seen: Date.now(),
      };
      store.change(() => store.put('tablet', t));
      return t;
    });
    if (now) {
      people.pair(now.hash, who, tab.id);
      people.told([now.hash]);
    } else {
      cookie(reply, req, people.hang(who, tab.id));
    }
    return { ok: true };
  });
  app.delete<{ Params: { id: string } }>('/api/tablets/:id', async req => {
    const all = people.paired(me(), req.params.id);
    for (const h of all) {
      people.unpair(h, me());
    }
    people.told(all);
    return store.change(() => store.del('tablet', req.params.id));
  });
  /** Whose wall this tablet shows from now on. */
  app.post('/api/wall', { config: { tablet: true } }, async req => {
    const b = z.object({ person: z.string().max(60) }).parse(req.body);
    if (!req.wall) {
      throw new Fail(400, 'not_tablet', 'Only a paired tablet can do that.');
    }
    people.show(req.wall, b.person);
    return { ok: true };
  });
};
